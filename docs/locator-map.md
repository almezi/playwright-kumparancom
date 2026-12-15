# Locator Map

This map lists the locator for every element the scenarios use on the home, channel, article, login, and not-found pages, under the `desktop` (1366x768) and `mobile` (Playwright `iPhone 16`) Viewport_Profiles. It is the Locator_Map of Requirement 12.8.

## How the survey was run

A throwaway Node script outside the repo loaded each page under both profiles, waited about 4 seconds after `domcontentloaded`, and collected every `[data-qa-id]` element with its tag, text, `href`, and visibility. It also counted `[data-testid]`, `[data-test]`, and `[data-qa]`. A second script submitted the login form with invalid values and looked up the elements that hold the error and not-found texts.

Pages surveyed:

| Page | Path | Desktop result | Mobile result |
| --- | --- | --- | --- |
| Home | `/` | 200, `kumparan.com` | 200, redirected to `m.kumparan.com` |
| Channel | `/channel/news` | 200 | 200 |
| Article | First article link on home (`/kumparanbisnis/prabowo-di-ktt-g20-...-28liI3C3DZo` on the survey day) | 200 | 200 |
| Login | `/login` | 200 | 200 |
| Not found | `/halaman-tidak-ada-xyz` | 404 | 404 |

### Bot blocking

The site blocks automation on the desktop host:

| Browser | Desktop (`kumparan.com`) | Mobile (`m.kumparan.com`) |
| --- | --- | --- |
| Playwright bundled Chromium, headless | HTTP 403 on every page, a 3-link block page, no `data-qa-id` | 200, full page |
| Real Chrome over CDP (Stealth_Mode approach), `--headless=new` | HTTP 403 on every page | 200, full page |
| Real Chrome over CDP, headed window | 200, full page | 200, full page |

All `data-qa-id` values below come from the headed real Chrome run. Desktop scenarios need `STEALTH=true` with `HEADLESS=false`, or they get the 403 block page. Mobile scenarios work in every mode.

What could not be observed:

- The logged-in header and the logout control, because no test account was available (TC-008).
- The kumparanPLUS paywall, for the same reason (TC-026, `@blocked`).
- A successful login submit. The login form includes Cloudflare Turnstile (hidden input `cf-turnstile-response`). On mobile, `btn-save` stayed disabled even after a valid email and an 8-character password were entered, probably because Turnstile had not passed. On desktop, `btn-save` was enabled and clicking it with invalid values kept the URL on `/login`.

### Other test attributes

`data-testid`, `data-test`, and `data-qa` were not found on any surveyed page under either profile (count 0 everywhere). `data-qa-id` is the only test attribute.

## Locator map

Fallback_Locator entries follow the Locator_Fallback_Chain: ARIA role and name, label or placeholder, visible text, stable attribute, scoped CSS. "none" means the element itself has no `data-qa-id`; the nearest ancestor with one is named in brackets where it helps scoping. `qa(...)` is the `BasePage.qa` helper (`getByTestId` with `data-qa-id`).

### Shared header (all pages)

| Page | Element | Desktop `data-qa-id` | Mobile `data-qa-id` | Fallback_Locator |
| --- | --- | --- | --- | --- |
| All | Site logo link to `/` | `hd-logo` (2 nodes) | `hd-logo` (2 nodes) | `getByRole('link', { name: /kumparan/i })`, then `a[href="/"]` |
| All | Burger menu button | `burger-menu` | `burger-menu` | none needed |
| All | Main content area | `main-section` | `main-section` | `page.locator('main')` |
| All | Header block | `header-section` | none (mobile has no element with this id) | `page.locator('header')` |
| All | "Masuk" login link (logged-out state, TC-008) | none [`header-section`], `a[href="/login"]` with text "Masuk" | none; only inside the drawer opened by `burger-menu` | `getByRole('link', { name: 'Masuk', exact: true })`. Mobile: click `qa('burger-menu')` first. Scope to `header` on desktop, because `/login` also has a "Masuk" button. |

### Home page (`/`)

| Page | Element | Desktop `data-qa-id` | Mobile `data-qa-id` | Fallback_Locator |
| --- | --- | --- | --- | --- |
| Home | Page title (TC-001) | not applicable | not applicable | `page.title()` |
| Home | Final host (TC-001, TC-009) | not applicable | not applicable | `new URL(page.url()).host` |
| Home | HTTP response status | not applicable | not applicable | `page.goto()` response |
| Home | Section nav links `/breakingnews`, `/feed`, `/video-story`, `/kumparan-plus` (TC-002, TC-028) | none [`navbar`] | none [`navbar`] | `qa('navbar').getByRole('link', { name: 'Breaking News' })` (and "Feed", "Video Story", "kumparanPLUS"); for a DOM-only count use stable attribute `a[href="/<target>"]` |
| Home | Channel News link `/channel/news` (TC-002, TC-012) | none [`first-sub-navbar`] | none [`navbar`] | `getByRole('link', { name: 'News', exact: true })` scoped to the profile container: `qa({ desktop: 'first-sub-navbar', mobile: 'navbar' })`; stable attribute `a[href="/channel/news"]` |
| Home | Topic links `/topic/*` (TC-013) | none [`second-sub-navbar`] | none [`first-sub-navbar`] | stable attribute `a[href^="/topic/"]`, optionally scoped with `qa({ desktop: 'second-sub-navbar', mobile: 'first-sub-navbar' })` |
| Home | Article card link (TC-002, TC-003, TC-024) | `media-card-media` (12 nodes, `a` with article `href`) | `media-card-media` (3 nodes) | `qaOr('media-card-media', ...)` with stable attribute `a[href]` filtered by the `/<author>/<slug>-<id>` pattern |
| Home | Article card title | `media-card-title` | `media-card-title` | visible text of the card |
| Home | All links count (TC-027) | none (all anchors) | none (all anchors) | stable attribute `a[href]` |
| Home | Infinite scroll loader (TC-027) | `loader` | `loader` | none needed |
| Home | Horizontal overflow (TC-029) | not applicable | not applicable | `document.documentElement.scrollWidth` and `clientWidth` |
| Home | Auth cookies (TC-006) | not applicable | not applicable | `context.cookies()` |
| Home | XSS dialog and page source (TC-004) | not applicable | not applicable | `page.on('dialog')`, `page.content()` |
| Home | DOMContentLoaded time (TC-032) | not applicable | not applicable | Navigation Timing API |

### Channel page (`/channel/<name>`, sections)

| Page | Element | Desktop `data-qa-id` | Mobile `data-qa-id` | Fallback_Locator |
| --- | --- | --- | --- | --- |
| Channel | HTTP response status (TC-010, TC-011) | not applicable | not applicable | `page.goto()` response |
| Channel | Page title (TC-010, TC-011) | not applicable | not applicable | `page.title()` |
| Channel | All links count (TC-010) | none (all anchors) | none (all anchors) | stable attribute `a[href]` |
| Channel | Article card link | `media-card-media` (19 nodes) | `media-card-media` (22 nodes) | stable attribute `a[href]` with the article path pattern |
| Channel | Visible page text with XHR and fetch aborted (TC-019) | `main-section` | `main-section` | `page.locator('main')`, then `body` inner text |
| Channel | Final URL path (TC-012) | not applicable | not applicable | `new URL(page.url()).pathname` |

### Article page (first article from home)

| Page | Element | Desktop `data-qa-id` | Mobile `data-qa-id` | Fallback_Locator |
| --- | --- | --- | --- | --- |
| Article | HTTP response status (TC-003, TC-017) | not applicable | not applicable | `page.goto()` response |
| Article | `og:title` meta (TC-003) | not applicable | not applicable | stable attribute `meta[property="og:title"]` |
| Article | `og:image` meta (TC-003) | not applicable | not applicable | stable attribute `meta[property="og:image"]` |
| Article | Canonical link (TC-003) | not applicable | not applicable | stable attribute `link[rel="canonical"]` |
| Article | No redirect to login (TC-024) | not applicable | not applicable | `new URL(page.url()).pathname` |
| Article | Article title | `story-title` (`span`) | `story-title` (`span`) | visible text of `og:title`; heading role was not checked in the survey |
| Article | Article paragraphs | `story-paragraph` (9 nodes) | `story-paragraph` (9 nodes) | scoped CSS `main p` |
| Article | Topic chips | `topic-0` to `topic-3` (count varies per article) | `topic-0` to `topic-3` | visible text |
| Article | kumparanPLUS paywall (TC-026) | not observed (no account, `@blocked`) | not observed | to be surveyed when an account exists |

### Login page (`/login`)

| Page | Element | Desktop `data-qa-id` | Mobile `data-qa-id` | Fallback_Locator |
| --- | --- | --- | --- | --- |
| Login | Email input (TC-020, TC-021, TC-022, TC-036) | none (wrapper `uikit-input` is shared with the password field) | none (same) | `getByRole('textbox', { name: 'Email' })` (1 match on desktop), then `getByPlaceholder('Email')` |
| Login | Password input (TC-020, TC-021, TC-022) | none (wrapper `uikit-input`) | none (same) | `getByPlaceholder('Password')` (a password input has no textbox role) |
| Login | Submit button "Masuk" | `btn-save` | `btn-save` | `getByRole('button', { name: 'Masuk', exact: true })`. Mobile: disabled until Turnstile passes. |
| Login | Show password toggle | `eye-off` (icon `img`) | `eye-off` | none needed |
| Login | Error "Format email salah" (TC-020) | none [`main-section`], `span` | none [`main-section`], `span` | `getByText(props.get('login.error.email'))` scoped to `qa('main-section')` |
| Login | Error "Minimal 8 karakter" (TC-020, TC-022) | none [`main-section`], `span` | none [`main-section`], `span` | `getByText(props.get('login.error.password'))` scoped to `qa('main-section')` |
| Login | URL stays on `/login` (TC-020, TC-021) | not applicable | not applicable | `new URL(page.url()).pathname` |
| Login | Session cookie absent (TC-021) | not applicable | not applicable | `context.cookies()` |
| Login | Guest redirect from protected paths (TC-005, TC-023) | not applicable | not applicable | final URL and response status |
| Login | Logout control (TC-008) | not observed (no account) | not observed | to be surveyed when an account exists |

Other login `data-qa-id` values: `btn-forgot-password`, `btn-login-fb`, `btn-login-google`, `btn-login-phone`.

### Not-found page (`/halaman-tidak-ada-xyz`)

| Page | Element | Desktop `data-qa-id` | Mobile `data-qa-id` | Fallback_Locator |
| --- | --- | --- | --- | --- |
| Not found | HTTP 404 status (TC-016) | not applicable | not applicable | `page.goto()` response |
| Not found | Text "Maaf, halaman tidak ditemukan" (TC-016) | none [`main-section`], `span` | none [`main-section`], `span` | `qa('main-section').getByText(props.get('notfound.text'))`. It is not a heading (0 heading matches). |
| Not found | "Lihat konten lain" link to `/` | `back-to-home` | `back-to-home` | `getByRole('link', { name: 'Lihat konten lain' })` |

### HTTP-only checks

| Page | Element | Desktop `data-qa-id` | Mobile `data-qa-id` | Fallback_Locator |
| --- | --- | --- | --- | --- |
| Search | Response status for `/search?q=jokowi` (TC-018) | not applicable | not applicable | `page.goto()` response |
| robots.txt, sitemap.xml | Status and sitemap reference (TC-030) | not applicable | not applicable | `APIRequestContext` |
| `http://kumparan.com/` | 3xx with `https` location (TC-031) | not applicable | not applicable | `APIRequestContext` with `maxRedirects: 0` |
| Long path | Status below 500 (TC-035) | not applicable | not applicable | `page.goto()` response |

## Profile differences

The same elements carry different container ids per profile, so Page_Objects must pick the id per profile (Req 12.6) or use `qaOr` (Req 12.5):

- Channel links sit in `first-sub-navbar` on desktop and in `navbar` on mobile.
- Topic links sit in `second-sub-navbar` on desktop and in `first-sub-navbar` on mobile.
- `header-section` exists on desktop only. The mobile header has no wrapper id and shows `bell` instead of `moon`.
- The "Masuk" login link is in the desktop header and only in the burger drawer on mobile.
- The mobile article page has no `navbar` or sub-navbars.
- Ad slots use profile prefixes (`desktop-*`, `mobile-*`). No scenario uses them.

## Full `data-qa-id` inventory

Unique values per page and profile, in DOM order. Ad slots and icon images are included because the task asks for every value.

### Home

- Desktop (61): `background-image-ads`, `desktop-background-image-1`, `out-of-page-ads`, `left-skyscrapper-1`, `right-skyscrapper-1`, `over-the-page-ads`, `desktop-over-the-page-1`, `header-section`, `burger-menu`, `menu-line`, `search`, `moon`, `header-title`, `hd-logo`, `navbar`, `first-sub-navbar`, `second-sub-navbar`, `tag`, `alert-container`, `main-section`, `layout-advertisement`, `desktop-homepage-billboard-banner-1`, `layout-snap-section-item`, `arrow-right`, `snap-container`, `snap-cover`, `snap-breakingnews`, `snap-title`, `layout-separator`, `layout-promoted-topic-section`, `promoted-topic-section`, `topic-card-title`, `summary-card`, `summary-card-info-button`, `ai`, `info`, `summary-text-content`, `topic-card-audio-play`, `volume-fill`, `hero-media-card-story`, `media-card-media`, `media-card-cover-container`, `media-card-cover-image`, `media-card-header`, `avatar-header`, `avatar-header-picture`, `avatar-header-title`, `check-fill`, `avatar-header-info`, `media-card-title`, `layout-premium-topic-horizontal-section-item`, `layout-headline-section`, `headline-section`, `chevron-right-button`, `chevron-right`, `listicle-media-card-story`, `topic-card`, `topic-card-image`, `listicle-media-card-quick-story`, `play`, `loader`
- Mobile (50): `animated-mobile-mega-billboard`, `out-of-page-ads`, `mobile-out-of-page-1`, `animated-mega-billboard-container`, `mobile-animated-mega-billboard-1`, `over-the-page-ads`, `mobile-over-the-page-1`, `burger-menu`, `menu-line`, `search`, `bell`, `header-title`, `hd-logo`, `navbar`, `first-sub-navbar`, `tag`, `alert-container`, `main-section`, `mobile-article-page-billboard-1`, `snap-section-item`, `snap-container`, `snap-cover`, `snap-breakingnews`, `snap-title`, `separator`, `promoted-topic-section`, `topic-card`, `topic-card-image`, `topic-card-title`, `summary-card`, `summary-card-info-button`, `ai`, `info`, `summary-text-content`, `topic-card-audio-play`, `volume-fill`, `hero-media-card-story`, `media-card-media`, `media-card-cover-container`, `media-card-cover-image`, `media-card-header`, `avatar-header`, `avatar-header-picture`, `avatar-header-title`, `check-fill`, `avatar-header-info`, `media-card-title`, `loader`, `sticky-bottom-ads-1`, `close`

### Channel (`/channel/news`)

- Desktop (63): `background-image-ads`, `desktop-background-image-1`, `out-of-page-ads`, `left-skyscrapper-1`, `right-skyscrapper-1`, `over-the-page-ads`, `desktop-over-the-page-1`, `header-section`, `burger-menu`, `menu-line`, `search`, `moon`, `header-title`, `hd-logo`, `navbar`, `first-sub-navbar`, `second-sub-navbar`, `tag`, `alert-container`, `main-section`, `desktop-article-page-billboard-1`, `chevron-right`, `hero-media-card-story`, `media-card-media`, `media-card-cover-container`, `media-card-cover-image`, `media-card-header`, `avatar-header`, `avatar-header-picture`, `avatar-header-title`, `check-fill`, `avatar-header-info`, `media-card-title`, `media-card-caption`, `listicle-media-card-story`, `promoted-topic-section`, `topic-card-title`, `summary-card`, `summary-card-info-button`, `ai`, `info`, `summary-text-content`, `topic-card-audio-play`, `volume-fill`, `topic-card`, `topic-card-image`, `play-circle-fill`, `pin-fill`, `media-card-story`, `compartment-polling`, `polling-option-item`, `polling-submit-button`, `desktop-channel-page-cards-1`, `camera-fill`, `media-card-footer`, `add-emoji`, `message-circle`, `whatsapp`, `copy`, `send`, `loader`, `desktop-sidebar-banner-1`, `desktop-sidebar-banner-2`
- Mobile (66): `animated-mobile-mega-billboard`, `out-of-page-ads`, `mobile-out-of-page-1`, `animated-mega-billboard-container`, `mobile-animated-mega-billboard-1`, `over-the-page-ads`, `mobile-over-the-page-1`, `burger-menu`, `menu-line`, `search`, `bell`, `header-title`, `hd-logo`, `navbar`, `first-sub-navbar`, `tag`, `alert-container`, `main-section`, `mobile-article-page-billboard-1`, `chevron-right`, `hero-media-card-story`, `media-card-media`, `media-card-cover-container`, `media-card-cover-image`, `media-card-header`, `avatar-header`, `avatar-header-picture`, `avatar-header-title`, `check-fill`, `avatar-header-info`, `media-card-title`, `media-card-caption`, `listicle-media-card-story`, `camera-fill`, `promoted-topic-section`, `topic-card`, `topic-card-image`, `topic-card-title`, `summary-card`, `summary-card-info-button`, `ai`, `info`, `summary-text-content`, `topic-card-audio-play`, `volume-fill`, `hero-media-card-video-story`, `video-story-card-player`, `video-story-card-cover`, `media-card-footer`, `add-emoji`, `message-circle`, `whatsapp`, `send`, `flag`, `btn-mute`, `volume-x`, `media-card-story`, `compartment-polling`, `polling-option-item`, `polling-submit-button`, `mobile-channel-page-cards-1`, `instagram`, `copy`, `loader`, `sticky-bottom-ads-1`, `close`

### Article (first article on home)

- Desktop (79): `background-image-ads`, `desktop-background-image-1`, `out-of-page-ads`, `left-skyscrapper-1`, `right-skyscrapper-1`, `over-the-page-ads`, `desktop-over-the-page-1`, `header-section`, `burger-menu`, `menu-line`, `search`, `moon`, `header-title`, `hd-logo`, `navbar`, `first-sub-navbar`, `second-sub-navbar`, `tag`, `alert-container`, `main-section`, `desktop-article-page-billboard-1`, `top-cover`, `image-cover`, `story-title`, `story-author-section`, `story-author-avatar-view`, `avatar-header`, `avatar-header-picture`, `avatar-header-title`, `check-fill`, `avatar-header-description`, `google-add-preference-view`, `google-add-preference-button`, `google-colorful`, `info`, `google-add-preference-tooltip`, `desktop-article-page-below-images-1`, `story-paragraph`, `story-page-0`, `desktop-article-page-inline-1`, `story-page-1`, `story-page-2`, `image-figure`, `image-embed`, `zoom-in`, `story-page-3`, `desktop-article-page-inline-2`, `story-minor-subtitle`, `story-page-4`, `story-page-5`, `end_of_article`, `topic-0`, `topic-1`, `topic-2`, `topic-3`, `story-footer-view`, `story-organisation-info`, `chevron-down`, `desktop-article-page-intermezzo-1`, `desktop-sidebar-banner-1`, `desktop-sidebar-banner-2`, `desktop-channel-page-cards-1`, `promoted-topic-section`, `topic-card`, `topic-card-image`, `topic-card-title`, `summary-card`, `summary-card-info-button`, `ai`, `summary-text-content`, `topic-card-audio-play`, `volume-fill`, `thumb-up-line`, `share-container`, `add-emoji`, `message-circle`, `whatsapp`, `copy`, `send`
- Mobile (74): `animated-mobile-mega-billboard`, `out-of-page-ads`, `mobile-out-of-page-1`, `animated-mega-billboard-container`, `mobile-animated-mega-billboard-1`, `over-the-page-ads`, `mobile-over-the-page-1`, `burger-menu`, `menu-line`, `search`, `bell`, `header-title`, `hd-logo`, `alert-container`, `main-section`, `mobile-article-page-billboard-1`, `top-cover`, `image-cover`, `story-title`, `story-author-section`, `story-author-avatar-view`, `avatar-header`, `avatar-header-picture`, `avatar-header-title`, `check-fill`, `avatar-header-description`, `google-add-preference-view`, `google-add-preference-button`, `google-colorful`, `info`, `mobile-article-page-below-images-1`, `story-paragraph`, `story-page-0`, `mobile-article-page-inline-1`, `story-page-1`, `story-page-2`, `image-figure`, `image-embed`, `zoom-in`, `story-page-3`, `mobile-article-page-inline-2`, `story-minor-subtitle`, `story-page-4`, `story-page-5`, `end_of_article`, `topic-0`, `topic-1`, `topic-2`, `topic-3`, `story-footer-view`, `story-organisation-info`, `chevron-down`, `mobile-article-page-intermezzo-1`, `mobile-channel-page-cards-1`, `promoted-topic-section`, `topic-card`, `topic-card-image`, `topic-card-title`, `summary-card`, `summary-card-info-button`, `ai`, `summary-text-content`, `topic-card-audio-play`, `volume-fill`, `thumb-up-line`, `share-container`, `add-emoji`, `message-circle`, `whatsapp`, `instagram`, `copy`, `send`, `sticky-bottom-ads-1`, `close`

The `story-page-*` and `topic-*` counts depend on the article's length and topics.

### Login

- Desktop (22): `background-image-ads`, `header-section`, `burger-menu`, `menu-line`, `search`, `moon`, `header-title`, `hd-logo`, `navbar`, `first-sub-navbar`, `alert-container`, `main-section`, `uikit-input`, `eye-off`, `btn-forgot-password`, `btn-save`, `btn-login-fb`, `facebook-square-colorful`, `btn-login-google`, `google-colorful`, `btn-login-phone`, `smartphone`
- Mobile (20): `animated-mobile-mega-billboard`, `burger-menu`, `menu-line`, `search`, `bell`, `header-title`, `hd-logo`, `navbar`, `alert-container`, `main-section`, `uikit-input`, `eye-off`, `btn-forgot-password`, `btn-save`, `btn-login-fb`, `facebook-square-colorful`, `btn-login-google`, `google-colorful`, `btn-login-phone`, `smartphone`

### Not found

- Desktop (17): `background-image-ads`, `desktop-background-image-1`, `out-of-page-ads`, `over-the-page-ads`, `desktop-over-the-page-1`, `header-section`, `burger-menu`, `menu-line`, `search`, `moon`, `header-title`, `hd-logo`, `navbar`, `first-sub-navbar`, `alert-container`, `main-section`, `back-to-home`
- Mobile (19): `animated-mobile-mega-billboard`, `out-of-page-ads`, `mobile-out-of-page-1`, `animated-mega-billboard-container`, `mobile-animated-mega-billboard-1`, `over-the-page-ads`, `mobile-over-the-page-1`, `burger-menu`, `menu-line`, `search`, `bell`, `header-title`, `hd-logo`, `navbar`, `alert-container`, `main-section`, `back-to-home`, `sticky-bottom-ads-1`, `close`

## Updating this map

Re-run the survey when the site layout changes or a scenario starts using a new element. Use a headed real Chrome over CDP for the desktop profile, because headless browsers get HTTP 403 there.
