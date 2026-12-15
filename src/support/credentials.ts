export interface Credentials {
  email: string;
  password: string;
}

export const REDACTED = '***';

/** Reads KQ_EMAIL and KQ_PASSWORD; returns undefined if either is missing or empty. */
export function getCredentials(): Credentials | undefined {
  const email = process.env.KQ_EMAIL;
  const password = process.env.KQ_PASSWORD;
  if (!email || !password) return undefined;
  return { email, password };
}

/** Masks the email and password values (when set) in the given text. */
export function redact(text: string): string {
  const secrets = [process.env.KQ_EMAIL, process.env.KQ_PASSWORD]
    .filter((v): v is string => !!v)
    .sort((a, b) => b.length - a.length);
  let out = text;
  for (const secret of secrets) {
    out = out.split(secret).join(REDACTED);
  }
  return out;
}
