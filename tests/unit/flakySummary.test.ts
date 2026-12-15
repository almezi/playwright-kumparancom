import { describe, it, expect } from 'vitest';
import { findFlaky } from '../../scripts/flakySummary';

// Validates: Requirements 14.10
function build(statuses: string[], tags = ['@TC-003', '@P1']): string {
  const lines: any[] = [
    { pickle: { id: 'p1', name: 'Scenario A', tags: tags.map((name) => ({ name })) } },
    { testCase: { id: 'tc1', pickleId: 'p1' } },
  ];
  statuses.forEach((status, i) => {
    lines.push({ testCaseStarted: { id: `s${i}`, testCaseId: 'tc1', attempt: i } });
    lines.push({ testStepFinished: { testCaseStartedId: `s${i}`, testStepResult: { status } } });
    lines.push({ testCaseFinished: { testCaseStartedId: `s${i}` } });
  });
  return lines.map((l) => JSON.stringify(l)).join('\n');
}

describe('findFlaky', () => {
  it('does not report a first-attempt pass', () => {
    expect(findFlaky(build(['PASSED']))).toEqual([]);
  });

  it('reports fail then pass with 2 attempts', () => {
    expect(findFlaky(build(['FAILED', 'PASSED']))).toEqual([
      { testCaseId: 'TC-003', name: 'Scenario A', attempts: 2 },
    ]);
  });

  it('does not report when all attempts fail', () => {
    expect(findFlaky(build(['FAILED', 'FAILED']))).toEqual([]);
  });

  it('extracts the TC tag and ignores other tags', () => {
    const r = findFlaky(build(['FAILED', 'PASSED'], ['@flaky', '@TC-021', '@P2']));
    expect(r[0].testCaseId).toBe('TC-021');
  });
});
