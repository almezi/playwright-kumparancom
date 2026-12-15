import { spawn, ChildProcess } from 'child_process';
import * as fs from 'fs';
import * as net from 'net';
import * as os from 'os';
import * as path from 'path';
import { chromium, type Browser, type BrowserContext } from 'playwright';
import type { EnvConfig } from './config';
import type { ViewportProfile } from './profiles';
import type { BrowserSession } from './browserLauncher';

const READY_TIMEOUT_MS = 15000;
const POLL_INTERVAL_MS = 200;

function defaultChromePaths(): string[] {
  switch (process.platform) {
    case 'darwin':
      return [
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        '/Applications/Chromium.app/Contents/MacOS/Chromium',
      ];
    case 'win32': {
      const roots = [
        process.env['PROGRAMFILES'],
        process.env['PROGRAMFILES(X86)'],
        process.env['LOCALAPPDATA'],
      ].filter((r): r is string => !!r);
      return roots.map((r) => path.join(r, 'Google', 'Chrome', 'Application', 'chrome.exe'));
    }
    default:
      return [
        '/usr/bin/google-chrome',
        '/usr/bin/google-chrome-stable',
        '/usr/bin/chromium',
        '/usr/bin/chromium-browser',
        '/opt/google/chrome/chrome',
      ];
  }
}

function findChrome(cfg: EnvConfig): string {
  const candidates = cfg.chromePath ? [cfg.chromePath] : defaultChromePaths();
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) {
    throw new Error(
      `Chrome executable not found. Paths checked: ${candidates.join(', ')}. ` +
        'Install Google Chrome or set CHROME_PATH to its executable.'
    );
  }
  return found;
}

function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as net.AddressInfo;
      server.close(() => resolve(port));
    });
  });
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function waitForCdp(port: number, chrome: ChildProcess, spawnError: () => Error | undefined): Promise<void> {
  const url = `http://127.0.0.1:${port}/json/version`;
  const deadline = Date.now() + READY_TIMEOUT_MS;
  let lastError: unknown = new Error('no attempt made');
  while (Date.now() < deadline) {
    const failed = spawnError();
    if (failed) throw failed; // e.g. a bad CHROME_PATH: no point polling for 15 s
    if (chrome.exitCode !== null) {
      throw new Error(`Chrome exited early with code ${chrome.exitCode}`);
    }
    try {
      const res = await fetch(url);
      if (res.ok) return;
      lastError = new Error(`HTTP ${res.status}`);
    } catch (e) {
      lastError = e;
    }
    await sleep(POLL_INTERVAL_MS);
  }
  const msg = lastError instanceof Error ? lastError.message : String(lastError);
  throw new Error(`Timed out after ${READY_TIMEOUT_MS}ms waiting for ${url}: ${msg}`);
}

function removeDir(dir: string): void {
  try {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  } catch (e) {
    console.warn(`Could not remove temp profile ${dir}: ${(e as Error).message}`);
  }
}

async function killChrome(chrome: ChildProcess): Promise<void> {
  if (chrome.exitCode !== null || chrome.signalCode !== null) return;
  await new Promise<void>((resolve) => {
    const timer = setTimeout(() => {
      try {
        chrome.kill('SIGKILL');
      } catch {
        /* ignore */
      }
      resolve();
    }, 3000);
    chrome.once('exit', () => {
      clearTimeout(timer);
      resolve();
    });
    try {
      chrome.kill();
    } catch {
      clearTimeout(timer);
      resolve();
    }
  });
}

export async function launchStealth(cfg: EnvConfig, profile: ViewportProfile): Promise<BrowserSession> {
  const chromePath = findChrome(cfg);
  const port = await getFreePort();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'stealth-chrome-'));
  const viewport = profile.contextOptions.viewport ?? { width: 1440, height: 900 };

  const args = [
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    `--window-size=${viewport.width},${viewport.height}`,
  ];
  if (cfg.headless) args.push('--headless=new');
  args.push('about:blank');

  const chrome = spawn(chromePath, args, { stdio: 'ignore' });
  let spawnError: Error | undefined;
  chrome.on('error', (e) => {
    spawnError = e;
  });

  let browser: Browser;
  try {
    await waitForCdp(port, chrome, () => spawnError);
    browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
  } catch (e) {
    await killChrome(chrome);
    removeDir(userDataDir);
    throw new Error(
      `Failed to connect to Chrome over CDP on port ${port}: ${e instanceof Error ? e.message : String(e)}`
    );
  }

  let context: BrowserContext;
  try {
    context = await browser.newContext({ ...profile.contextOptions, baseURL: cfg.baseUrl });
  } catch (e) {
    await browser.close().catch(() => undefined);
    await killChrome(chrome);
    removeDir(userDataDir);
    throw new Error(`Failed to create browser context: ${e instanceof Error ? e.message : String(e)}`);
  }

  return {
    context,
    async close(): Promise<void> {
      await context.close().catch((e) => console.warn(`Context close failed: ${e.message}`));
      await browser.close().catch((e) => console.warn(`CDP disconnect failed: ${e.message}`));
      await killChrome(chrome);
      removeDir(userDataDir);
    },
  };
}
