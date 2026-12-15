import { Before, After, BeforeAll, Status, setDefaultTimeout } from '@cucumber/cucumber';
import { selectors } from 'playwright';
import * as fs from 'fs';
import * as path from 'path';
import { loadConfig, type EnvConfig } from './config';
import { getProfile, type ViewportProfile } from './profiles';
import { getCredentials } from './credentials';
import { launchSession } from './browserLauncher';
import type { CustomWorld } from './world';

// Immutable per-worker state only. Everything mutable lives on the World.
let config: EnvConfig;
let profile: ViewportProfile;

// Must run at module load: Cucumber reads the default timeout when steps are defined/run, before BeforeAll.
setDefaultTimeout(loadConfig().stepTimeoutMs);

const TRACE_DIR = path.join('reports', 'traces');

// Resolved at runtime so this file compiles before LoginPage exists (task 10.6).
const LOGIN_PAGE_MODULE = '../pages/LoginPage';

function safeName(s: string): string {
  return s.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 80) || 'scenario';
}

async function logoutIfPossible(world: CustomWorld): Promise<void> {
  let mod: { LoginPage?: new (page: unknown, profile: unknown) => { logout?: () => Promise<void> } };
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = require(LOGIN_PAGE_MODULE);
  } catch {
    return; // LoginPage not added yet
  }
  const login = mod.LoginPage ? new mod.LoginPage(world.page, world.profile) : undefined;
  if (login && typeof login.logout === 'function') {
    await login.logout();
  }
}

BeforeAll(function () {
  selectors.setTestIdAttribute('data-qa-id');
  config = loadConfig();
  profile = getProfile(config.profile);
});

Before(async function (this: CustomWorld, scenario) {
  const tags = scenario.pickle.tags.map((t) => t.name);
  const other = profile.name === 'desktop' ? '@mobile' : '@desktop';
  if (tags.includes(other)) {
    return 'skipped';
  }

  if (tags.includes('@requires-account') && !getCredentials()) {
    console.log(
      `Skipping "${scenario.pickle.name}": @requires-account needs KQ_EMAIL and KQ_PASSWORD to be set.`,
    );
    return 'skipped';
  }

  this.config = config;
  this.profile = profile;
  this.loggedIn = false;
  this.session = await launchSession(config, profile);
  this.page = await this.session.context.newPage();
  this.page.setDefaultTimeout(config.timeoutMs);
  this.page.setDefaultNavigationTimeout(config.timeoutMs);
  try {
    await this.session.context.tracing.start({ screenshots: true, snapshots: true });
  } catch (err) {
    console.error('Failed to start tracing:', err);
  }
});

After(async function (this: CustomWorld, scenario) {
  const failed = scenario.result?.status === Status.FAILED;

  // 1. Log out
  if (this.loggedIn && this.page) {
    try {
      await logoutIfPossible(this);
    } catch (err) {
      console.error('Failed to log out:', err);
    }
  }

  // 2. Screenshot on failure
  if (failed && this.page) {
    try {
      const png = await this.page.screenshot();
      this.attach(png, 'image/png');
    } catch (err) {
      console.error('Failed to capture screenshot:', err);
    }
  }

  // 3. Stop tracing: save on failure, discard otherwise
  if (this.session) {
    try {
      if (failed) {
        fs.mkdirSync(TRACE_DIR, { recursive: true });
        const file = path.join(TRACE_DIR, `${safeName(scenario.pickle.name)}-${Date.now()}.zip`);
        await this.session.context.tracing.stop({ path: file });
        this.attach(`Playwright trace: ${file}`, 'text/plain');
      } else {
        await this.session.context.tracing.stop();
      }
    } catch (err) {
      console.error('Failed to stop tracing:', err);
    }
  }

  // 4. Close session
  if (this.session) {
    try {
      await this.session.close();
    } catch (err) {
      console.error('Failed to close browser session:', err);
    }
  }
});
