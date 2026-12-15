import * as fs from 'fs';

export class Properties {
  private constructor(
    private readonly file: string,
    private readonly values: Map<string, string>,
  ) {}

  static load(path = 'src/data/test-data.properties'): Properties {
    const values = new Map<string, string>();
    const content = fs.readFileSync(path, 'utf8');
    for (const raw of content.split(/\r?\n/)) {
      const line = raw.trim();
      if (line === '' || line.startsWith('#')) continue;
      const idx = line.indexOf('=');
      if (idx < 0) continue;
      const key = line.slice(0, idx).trim();
      if (key === '') continue;
      values.set(key, line.slice(idx + 1).trim());
    }
    return new Properties(path, values);
  }

  private static envName(key: string): string {
    return key.toUpperCase().replace(/\./g, '_');
  }

  private has(key: string): boolean {
    return process.env[Properties.envName(key)] !== undefined || this.values.has(key);
  }

  get(key: string): string {
    const env = process.env[Properties.envName(key)];
    if (env !== undefined) return env;
    const value = this.values.get(key);
    if (value === undefined) {
      throw new Error(`Property "${key}" not found in ${this.file}`);
    }
    return value;
  }

  getList(key: string): string[] {
    return this.get(key)
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s !== '');
  }

  /** Returns the property value when `value` is a known key; otherwise returns `value` unchanged. */
  resolve(value: string): string {
    return this.has(value) ? this.get(value) : value;
  }
}
