import * as fs from 'fs';
import * as path from 'path';

export interface FlakyScenario {
  testCaseId: string;
  name: string;
  attempts: number;
}

/** The parts of a Cucumber message envelope this script reads. */
interface Envelope {
  pickle?: { id: string; name: string; tags?: { name: string }[] };
  testCase?: { id: string; pickleId: string };
  testCaseStarted?: { id: string; testCaseId: string };
  testStepFinished?: { testCaseStartedId: string; testStepResult?: { status?: string } };
}

const BAD = new Set(['FAILED', 'AMBIGUOUS', 'UNDEFINED']);

/** Finds scenarios whose last attempt passed after at least one failed attempt. */
export function findFlaky(ndjson: string): FlakyScenario[] {
  const pickles = new Map<string, { name: string; tags: string[] }>();
  const testCaseToPickle = new Map<string, string>();
  // pickleId -> ordered ids of its attempts (testCaseStarted)
  const attempts = new Map<string, string[]>();
  const startedIndex = new Map<string, { failed: boolean }>();

  for (const line of ndjson.split('\n')) {
    if (!line.trim()) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(line);
    } catch {
      continue;
    }
    if (typeof parsed !== 'object' || parsed === null) continue;
    const env = parsed as Envelope;
    if (env.pickle) {
      pickles.set(env.pickle.id, {
        name: env.pickle.name,
        tags: (env.pickle.tags ?? []).map((t: { name: string }) => t.name),
      });
    } else if (env.testCase) {
      testCaseToPickle.set(env.testCase.id, env.testCase.pickleId);
    } else if (env.testCaseStarted) {
      const s = env.testCaseStarted;
      const pickleId = testCaseToPickle.get(s.testCaseId);
      if (!pickleId) continue;
      startedIndex.set(s.id, { failed: false });
      const list = attempts.get(pickleId) ?? [];
      list.push(s.id);
      attempts.set(pickleId, list);
    } else if (env.testStepFinished) {
      const f = env.testStepFinished;
      if (BAD.has(f.testStepResult?.status ?? '')) {
        const entry = startedIndex.get(f.testCaseStartedId);
        if (entry) entry.failed = true;
      }
    }
  }

  const result: FlakyScenario[] = [];
  for (const [pickleId, list] of attempts) {
    if (list.length < 2) continue;
    // Skip attempts without a start record (out-of-order or malformed input).
    const failedFlags = list.flatMap((id) => {
      const attempt = startedIndex.get(id);
      return attempt ? [attempt.failed] : [];
    });
    if (failedFlags.length < 2) continue;
    const last = failedFlags[failedFlags.length - 1];
    if (last || !failedFlags.some(Boolean)) continue;
    const pickle = pickles.get(pickleId);
    const tc = pickle?.tags.find((t) => /^@TC-\d+$/i.test(t));
    result.push({
      testCaseId: tc ? tc.slice(1) : 'unknown',
      name: pickle?.name ?? '',
      attempts: list.length,
    });
  }
  return result;
}

function main(): void {
  const input = path.resolve('reports', 'messages.ndjson');
  if (!fs.existsSync(input)) {
    console.log(`No ${input} found; run the tests first. No flaky summary produced.`);
    return;
  }
  const flaky = findFlaky(fs.readFileSync(input, 'utf8'));
  fs.mkdirSync(path.dirname(input), { recursive: true });
  fs.writeFileSync(path.resolve('reports', 'flaky.json'), JSON.stringify(flaky, null, 2));
  if (flaky.length === 0) {
    console.log('No flaky scenarios.');
    return;
  }
  console.log('Flaky scenarios (failed, then passed):');
  for (const f of flaky) console.log(`- ${f.testCaseId} "${f.name}": ${f.attempts} attempts`);
}

if (require.main === module) main();
