import type { CustomWorld } from './world';

/** Auth-like cookies, ignoring the analytics cookies the site sets for every visitor (web_tracker_*, _twsid). */
export async function sessionCookies(world: CustomWorld): Promise<string[]> {
  const pattern = new RegExp(world.props.get('security.auth.cookie.pattern'), 'i');
  const cookies = await world.session.context.cookies();
  return cookies.filter((c) => pattern.test(c.name) && !/^(web_tracker_|_twsid$)/i.test(c.name)).map((c) => c.name);
}
