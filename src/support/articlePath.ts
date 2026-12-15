// Article links look like /<author>/<slug>-<id>; these first segments are not articles.
const NON_ARTICLE_SEGMENTS = new Set([
  'topic', 'channel', 'user', 'breakingnews', 'feed', 'video-story', 'audio-story',
  'kumparan-plus', 'opini-cerita', 'search', 'login', 'register', 'trending', 'tag',
]);

/** True when `pathname` looks like an article URL path. The one definition shared by every page object. */
export function isArticlePath(pathname: string): boolean {
  const parts = pathname.split('/').filter(Boolean);
  return parts.length === 2 && !NON_ARTICLE_SEGMENTS.has(parts[0]) && /-[0-9A-Za-z]{8,}$/.test(parts[1]);
}
