import 'dotenv/config';
import type { ProfileName } from './profiles';

export interface EnvConfig {
  baseUrl: string; // BASE_URL, default https://kumparan.com
  headless: boolean; // HEADLESS, default true
  timeoutMs: number; // TIMEOUT_MS, default 30000 (>= 1)
  profile: ProfileName; // PROFILE, default desktop
  stealth: boolean; // STEALTH, default false
  chromePath?: string; // CHROME_PATH, optional override
  retry: number; // RETRY, default 1
  parallel: number; // PARALLEL, default 2 (>= 1)
  stepTimeoutMs: number; // STEP_TIMEOUT_MS, default 60000 (>= 1)
}

const VALID_PROFILES: readonly ProfileName[] = ['desktop', 'mobile'];

function parseBool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value.trim() === '') return fallback;
  const v = value.trim().toLowerCase();
  if (['true', '1', 'yes', 'on'].includes(v)) return true;
  if (['false', '0', 'no', 'off'].includes(v)) return false;
  return fallback;
}

function parseIntOr(value: string | undefined, fallback: number): number {
  if (value === undefined || value.trim() === '') return fallback;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

function parsePositiveInt(value: string | undefined, fallback: number): number {
  const n = parseIntOr(value, fallback);
  return n >= 1 ? n : fallback;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): EnvConfig {
  const profile = (env.PROFILE?.trim() || 'desktop') as ProfileName;
  if (!VALID_PROFILES.includes(profile)) {
    throw new Error(`Unknown profile "${profile}". Valid: ${VALID_PROFILES.join(', ')}`);
  }
  const chromePath = env.CHROME_PATH?.trim();
  return {
    baseUrl: env.BASE_URL?.trim() || 'https://kumparan.com',
    headless: parseBool(env.HEADLESS, true),
    timeoutMs: parsePositiveInt(env.TIMEOUT_MS, 30000),
    profile,
    stealth: parseBool(env.STEALTH, false),
    chromePath: chromePath ? chromePath : undefined,
    retry: parseIntOr(env.RETRY, 1),
    parallel: parsePositiveInt(env.PARALLEL, 2),
    stepTimeoutMs: parsePositiveInt(env.STEP_TIMEOUT_MS, 60000),
  };
}

let cached: EnvConfig | undefined;

/** Returns the config parsed once from process.env and reused by every caller. */
export function getConfig(): EnvConfig {
  return (cached ??= loadConfig());
}
