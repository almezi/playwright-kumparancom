import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { Properties } from '../../src/support/properties';

// Validates: Requirements 4.2, 4.4, 4.5, 4.8
describe('Properties', () => {
  let dir: string;
  let file: string;

  beforeAll(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'props-'));
    file = path.join(dir, 'test.properties');
    fs.writeFileSync(
      file,
      [
        '# a comment',
        '',
        'plain.key=value',
        '  spaced.key  =  spaced value  ',
        'url.key=https://x.com/?a=b',
        '#commented.key=nope',
        'list.key= a, b ,,c ',
        'empty.list=',
        'test.override=fromfile',
      ].join('\r\n'),
    );
  });

  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));
  afterEach(() => {
    delete process.env.TEST_OVERRIDE;
  });

  it('parses key=value and trims whitespace', () => {
    const p = Properties.load(file);
    expect(p.get('plain.key')).toBe('value');
    expect(p.get('spaced.key')).toBe('spaced value');
  });

  it('splits only on the first "="', () => {
    expect(Properties.load(file).get('url.key')).toBe('https://x.com/?a=b');
  });

  it('skips comments and blank lines', () => {
    const p = Properties.load(file);
    expect(() => p.get('commented.key')).toThrow();
    expect(() => p.get('# a comment')).toThrow();
  });

  it('parses comma-separated lists, trimming and dropping empties', () => {
    const p = Properties.load(file);
    expect(p.getList('list.key')).toEqual(['a', 'b', 'c']);
    expect(p.getList('empty.list')).toEqual([]);
  });

  it('throws a clear error naming the missing key', () => {
    expect(() => Properties.load(file).get('missing.key')).toThrow(/missing\.key/);
  });

  it('lets an environment variable override the file value', () => {
    const p = Properties.load(file);
    expect(p.get('test.override')).toBe('fromfile');
    process.env.TEST_OVERRIDE = 'fromenv';
    expect(p.get('test.override')).toBe('fromenv');
  });

  it('resolve returns the value for a known key and the input otherwise', () => {
    const p = Properties.load(file);
    expect(p.resolve('plain.key')).toBe('value');
    expect(p.resolve('literal text')).toBe('literal text');
  });
});
