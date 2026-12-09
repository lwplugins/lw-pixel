# Changelog

## [1.5.7] - 2026-12-09

### Changed
- Tested up to WordPress 7.2.
- Development dependencies updated for open security advisories (build and test tooling only; the plugin code and the admin build are unchanged).

## [1.5.6] - 2026-12-03

### Added
- Consent works with cookie banners that support the WP Consent API, not only LW Cookie: pixels and server-side events follow the consent the banner reports, also on cached pages. Before, without LW Cookie every pixel fired for every visitor (#38).
- Consent tab: **Track only with consent**. Without LW Cookie or a WP Consent API banner, pixels in a consent category do not load at all. Off by default, so sites without a consent banner keep tracking (#38).

## [1.5.5] - 2026-11-26

### Added
- Google Ads: **Other conversions** sends a Google Ads conversion for events other than the purchase, one `EventName=label` per line: form submissions and thank-you pages (`Lead`), phone and email clicks (`Contact`) or a custom event, which also sends its value (#28).
- Google tab → Consent Mode v2: **Load the Google tag before consent**. With LW Cookie's Google Consent Mode on, the GA4 and Google Ads tag (gtag.js) loads for every visitor, so Google Ads and Google's tag checks find it; Consent Mode keeps it cookieless and LW Pixel sends no events until the visitor consents. Off by default; needs LW Cookie 1.9.18 (#28).

## [1.5.4] - 2026-11-25

### Fixed
- Page and post titles reach GA4, Meta and the other providers as plain text. The page title (PageView) and the post title (ViewContent) were sent HTML-encoded, so reports showed `&#8211;`, `&#8217;` or `&amp;` instead of the dash, apostrophe or ampersand (#32).

## [1.5.3] - 2026-11-05

### Fixed
- Admin quick search: moving the mouse over a result no longer breaks the dialog (a console error, and Enter or the arrow keys stopped working); the result under the pointer becomes the selected one.

## [1.5.2] - 2026-11-03

### Fixed
- GA4 counted every page view twice: the GA4 configuration sent its own automatic `page_view` next to LW Pixel's. The automatic one is now off, so each page load is one page view, with the visitor's own URL and the event ID (#20).
- Snapchat Pixel: the pixel never started since 1.0.0, because its loader failed in the browser before it loaded the Snapchat library. It now loads and sends its events.
- TikTok Pixel: each page load sent three page views, and the loader requested the TikTok library a second time with an invalid ID. It now loads once and sends one page view.
- Reddit Pixel: each page load sent the page visit twice; now once.
- Snapchat, TikTok and Reddit page views now follow the PageView event setting, like the other pixels.
- Pinterest Tag: a started checkout was reported as Pinterest's `checkout` event, which Pinterest counts as a completed purchase. Started checkouts are no longer sent to Pinterest; the `checkout` event is the purchase only, as in the Conversions API.
- When a pixel fails in the browser, the console now shows which one, instead of failing silently.

## [1.5.1] - 2026-11-02

### Fixed
- GA4 sends hits again when another script defined `gtag()` before LW Pixel, most commonly LW Cookie with Google Consent Mode. LW Pixel only queued gtag.js's required `js` command when it created `gtag()` itself, so the tag loaded but sent no page views or events and set no `_ga` cookie. The command is now queued once, whoever defined `gtag()` (#14). Google Ads tags loaded through the same `gtag()` get the same fix.

## [1.5.0] - 2026-11-01

### Added
- Pinterest Conversions API: purchases, add-to-carts, page visits, leads, searches and sign-ups are also sent server-side, deduplicated with the Pinterest Tag through a shared event ID, with consent, medical-traffic and limited-data-processing handling like the other server-side providers.

### Fixed
- Browser events now report the visitor's own URL as `page_location`. On full-page-cached sites the page carried the URL of the request that built the cache entry, so later visitors reported someone else's click ID and campaign parameters (#11).
- The Pinterest Tag now sends the event ID with its events, so Pinterest can deduplicate them against the server-side copies.

## [1.4.3] - 2026-11-01

### Added
- Admin quick search: a search field at the top of the sidebar (also Cmd/Ctrl+K) finds sections, cards and settings by name or help text, accent-insensitive, and opens the match: it switches to the tab, scrolls to the setting and highlights it. Recently opened results are listed first.
- Google Tag Manager: "Purchase item prices with tax" option under the GA4 ecommerce dataLayer. When on, the purchase items carry the tax-inclusive unit price after discounts (matching a Merchant Center feed with gross prices); the purchase value stays net, without tax and shipping, the same as the GA4 purchase. Off by default; the GA4 tag and the Measurement Protocol keep net prices.

## [1.4.2] - 2026-11-01

### Added
- Google Tag Manager: GA4 ecommerce dataLayer option. When on, the WooCommerce events go to the dataLayer in the GA4 ecommerce format (`ecommerce: null`, then `event` + `ecommerce`): view_item, add_to_cart, begin_checkout and purchase, the purchase once per order with the order number as transaction_id and the same net value and items as the GA4 purchase. GA4 and Google Ads tags in GTM can read it with "Send ecommerce data". Off by default; other events stay flat.

## [1.4.1] - 2026-10-03

### Fixed
- The admin Docs link now opens the plugin's page on docs.lwplugins.com, in Hungarian for Hungarian admin users.

## [1.4.0] - 2026-10-02

### Added
- Barion Pixel. Loads bp.js and sends the WooCommerce shop events Barion asks for (contentView, addToCart, initiateCheckout, purchase with the order number, categorySelection, search) in the exact shape bp.js validates, plus the SHA-1 hash of the billing email on purchase (switchable). The base pixel can load without consent, as Barion uses it for fraud prevention (switchable); the shop events wait for marketing consent, and the visitor's answer in LW Cookie is passed to Barion as grantConsent / rejectConsent. If another plugin or Tag Manager already loads bp.js, it is not loaded twice. The Barion Payment Gateway plugin's own base pixel (printed without consent when its Pixel ID field is filled) is switched off while this one is configured.
- Pixel providers can load a consent-free base script while their events still wait for consent (`BaseWithoutConsentInterface`).
- `lw_pixel_barion_email_hash` filter. Medical mode sends no email hash to Barion.

## [1.3.1] - 2026-09-26

### Changed
- The LW Plugins overview page is now a searchable table showing each LW plugin's status and version, with one-click activation for installed plugins; it always uses the newest version shipped by any active LW plugin.

### Fixed
- LW Site Manager's MCP server now lists this plugin's abilities (they were only reachable through REST).

## [1.3.0] - 2026-09-26

### Added
- ChatGPT Ads conversion tracking. The ChatGPT Ads measurement pixel in the browser and the Conversions API from the server, deduplicated with a shared event ID: product views, add to cart, checkout started, orders (once per order), form leads, signups, page views and custom events. Consent-gated, optional hashed advanced matching, debug mode and a connection test. The API key can also be set as LW_PIXEL_CHATGPT_API_KEY in wp-config.php.
- Redesigned settings screen: grouped side navigation, overview page, Save / Discard with Ctrl/Cmd+S, unsaved-change tracking, loading skeletons, mobile layout. Secret keys are write-only and shown masked.
- Custom event editor in the settings screen (the old screen was not linked from anywhere) with trigger-dependent fields and selector checks.
- Consent page: choose the consent category of every pixel.
- Server-side events now work as promised: the Meta Conversion API sends every standard event (not only the order Purchase), the GA4 Measurement Protocol sends when GA4 is not loaded by LW Pixel, and the ChatGPT Ads Conversions API sends. Browser and server copies share one event ID, so each is counted once.

### Security
- Server-side Purchase events respect the visitor's cookie consent; nothing is sent from the server when marketing cookies were refused.
- The server-side Purchase sends the customer's own checkout data. Before, an admin, cron job or payment webhook changing the order status could send that request's IP, browser and cookies.
- The Conversion API token and Measurement Protocol secret are no longer shown in plaintext by the Site Manager ability, WP-CLI or the importer preview.
- Removed an unused AJAX endpoint that let logged-out visitors read the name, price and SKU of draft and private products.
- Pending events of logged-out visitors are tied to a short-lived cookie token instead of IP + browser, so visitors behind the same network no longer receive each other's events.
- Checkout data stored for server-side sending is included in WooCommerce's personal data export and erasure, and deleted once every provider has sent the Purchase.

### Fixed
- The Purchase event reaches the browser on classic themes, and an order is marked as tracked only after the event was printed.
- GA4 no longer counts a purchase twice: the browser purchase carries transaction ID, items and value (without shipping and tax), and the Measurement Protocol does not repeat it while the GA4 tag runs.
- No Purchase for failed or cancelled orders.
- Form leads fire for forms submitted over AJAX or REST (Contact Form 7, Elementor Pro, Fluent Forms, Ninja Forms, Forminator, WS Form, WPForms), on the visitor's next page view. Elementor Pro and Forminator leads include the form ID and name, and WS Form leads fire at all.
- Server-side sending no longer slows down checkout or page loads, retries a failed provider without resending to the others, and never sends a purchase twice.
- Add to cart from AJAX and block carts reaches the browser pixels on the next page view.
- Meta advanced matching: phone numbers get the billing country's calling code, accented names are lowercased correctly, postcodes are normalised.
- Backslashes in custom head, body and footer code are no longer removed on every save; WP-CLI reports an error instead of "Success" when it may not change custom code.
- Saving the settings no longer switches off the WooCommerce events while WooCommerce is inactive.
- The settings importer sanitises what it imports and never replaces a configured ID with an empty value.
- Custom events: URL patterns ignore query strings, an invalid CSS selector no longer throws on every click, and the events are cached instead of queried on every page.
- Medical mode also covers ChatGPT Ads, the GA4 Measurement Protocol and Meta server event names.
- The Conversion API uses a supported Meta Graph API version (v26.0), changeable with the lw_pixel_capi_api_version filter.

### Changed
- Requires PHP 8.0 (was 8.2) and WordPress 6.6.
- Removed four settings that had no effect (debug mode, Google Ads remarketing, Pinterest enhanced match, consent mode) and the lw_pixel_settings_tabs filter.
- Meta server-side Purchase with "Order Enrich" off is sent from the thank-you page; hashed customer data is sent only with Advanced Matching on.

## [1.2.4] - 2026-09-25

### Fixed
- Notices from themes and other plugins (for example a theme's purchase-code or recommended-plugins notice) could show on the LW Pixel screen. They are now kept off every LW Plugins screen, whatever their markup.

## [1.2.3] - 2026-09-17

### Fixed
- Client-side consent gating never recognised consent from LW Cookie: `runtime.js` parsed the `lw_cookie_consent` cookie as plain JSON, but LW Cookie stores it as base64-encoded JSON. Every analytics/marketing pixel stayed blocked even after the visitor accepted all cookies. Affected 1.1.0–1.2.2.

## [1.2.2] - 2026-09-06

### Fixed
- The release package and the Composer/Packagist dist no longer ship tests, docs or development configuration (`.gitattributes` export-ignore plus unified release excludes). A hosting malware scanner had flagged a unit-test fixture on a customer site

## [1.2.1] - 2026-08-20

### Changed
- Tested up to WordPress 7.1.

## [1.2.0] - 2026-07-19

### Added
- Phone click tracking: clicking a `tel:` link fires the standard `Contact` event with `contact_method: phone` and the dialled number as `contact_target`. Off by default. (#1)
- Email click tracking: clicking a `mailto:` link fires `Contact` with `contact_method: email`. Off by default. (#1)
- Thank-you page tracking: configure URL fragments (one per line, e.g. `koszonjuk`) and a matching page fires the standard `Lead` event with the page URL. Off by default. (#1)

### Fixed
- Runtime event parameters (the clicked link, scroll depth, downloaded file) now reach every pixel, not just Google Tag Manager — each provider merges them over the server-mapped parameters.

## [1.1.0] - 2026-07-18

### Fixed
- Consent is now evaluated in the browser instead of at render time, so the frontend payload is identical for every visitor and safe to full-page cache. Previously, under nginx/Varnish/CDN HTML caching, the consent state of whoever filled the cache was served to everyone — either dropping tracking for consented visitors or firing pixels for non-consented ones (a GDPR risk). When LW Cookie is active, every configured pixel is emitted with its consent category and `runtime.js` gates per-visitor, re-initialising pixels when consent changes. (#3)

### Changed
- Minimum PHP is now 8.2.

### Added
- PHPStan level 5 static analysis and a PHPUnit test suite in CI.

## [1.0.6] - 2026-05-14

### Changed
- Save Changes button now renders inside every settings tab panel that has editable fields, so it sits with the form fields on the active tab instead of hanging off the bottom of the whole form. Tools (migrator launchers) and System Report (read-only diagnostics) skip the button — they have nothing to save.

## [1.0.5] - 2026-04-29

### Added
- PixelYourSite migrator now imports the cross-cutting auto-event toggles stored in `pys_facebook`: `general_event_enabled` → `event_pageview`, `automatic_event_search_enabled` → `event_search`, `automatic_event_form_enabled` → `event_lead`, plus login / signup / comment / download / scroll / time-on-page
- Migrator imports the WooCommerce event toggles: `woo_view_content_enabled` → `woo_view_product`, `woo_view_category_enabled`, `woo_add_to_cart_enabled`, `woo_initiate_checkout_enabled`, `woo_purchase_enabled`, plus `woo_content_id_prefix`
- Migrator picks up Meta's QA `test_api_event_code` (PYS stores it as a single-element array — handled by the same array-unwrap as `pixel_id`)

## [1.0.4] - 2026-04-29

### Fixed
- PixelYourSite migrator was importing only the boolean toggles, leaving Pixel IDs and Measurement IDs blank. PYS stores `pixel_id`, `tracking_id`, `tag_id`, `server_access_api_token` etc. as single-element arrays (`["123…"]`) for multi-pixel support, and `PysMigrator::cast()` fell through to `(string) $default` for any non-scalar input. Cast now unwraps arrays and takes the first non-empty scalar entry

### Added
- PixelYourSite migrator now also maps `pys_facebook.use_server_api` → `fb_capi_enabled` and `pys_facebook.server_access_api_token` → `fb_capi_token`, so the Conversion API setup transfers in the same import

## [1.0.3] - 2026-04-29

### Added
- WP-CLI support — full CLI surface for headless / scripted deployments, sharing the same `Options` + `SettingsSanitizer` layer as the admin UI so writes from CLI go through the exact same validation and head/body/footer protections
- `wp lw-pixel status` — version, configured-pixel count, consent mode, Medical / LDU compliance state, Meta CAPI and GA4 Measurement Protocol toggles
- `wp lw-pixel list [--configured] [--format=table|json|csv|yaml]` — every registered pixel with `enabled` and `configured` flags
- `wp lw-pixel config list [--changed] [--format=…]` / `get <key>` / `set <key> <value>` / `reset [--yes]` — booleans accept `true/false/1/0/yes/no/on/off`, array options accept comma-separated values
- `wp lw-pixel migrate list` / `preview <id> [--format=…]` / `run <id> [--yes]` — drives the existing `MigratorRegistry`, so the PixelYourSite (Free + Pro) importer is now available without opening the Tools tab

## [1.0.2] - 2026-04-26

### Changed
- Brand color updated to `#2b65f6` and title icon replaced with the circle-small mark, matching the other LW plugins
- Settings page header now shows the brand icon next to the "Lightweight Pixel" title (LW Cookie / LW ZenAdmin pattern)
- Active tab left-border uses the new brand color

### Fixed
- Tab navigation no longer shows the browser focus outline when a tab is clicked

### Docs
- README updated with PHP / WordPress / License / Packagist badges and a settings screenshot

## [1.0.1] - 2026-04-26

### Added
- Tools tab on the Pixel settings page (LW Plugins → Pixel → Tools), keeping all plugin admin under a single page
- PixelYourSite (Free + Pro) migrator — preview-diff UI plus one-click import. Reads from both `wp_options` and the legacy `pys_options` table; maps Meta / GA4 / GTM / Pinterest / Bing / Reddit pixel IDs and core toggles to the matching LW Pixel options

### Changed
- TabEvents extracted EventsAutoSection partial to keep the file under 200 lines

## [1.0.0] - 2026-04-26

### Added
- Initial release
- 10 pixel providers: Meta (Facebook), Google Analytics 4, Google Ads, Google Tag Manager, TikTok, Pinterest, Microsoft Bing UET, Reddit, Snapchat, X (Twitter)
- WooCommerce ecommerce events: ViewProduct, ViewCategory, ViewCart, AddToCart, InitiateCheckout, AddPaymentInfo, Purchase (idempotent)
- 9 form integrations: Contact Form 7, WPForms, Elementor Pro, Forminator, Formidable, Ninja Forms, Fluent Forms, WS Form, Gravity Forms
- Custom Event editor (CPT metabox): name, trigger type (page_load/click/scroll/time), CSS selector, page URL pattern, value/currency, fire-once-per-session
- Auto-tracked frontend events: scroll depth (configurable thresholds), time on page (configurable thresholds), file download (configurable extensions)
- Server-side flagged events: Login, Signup (CompleteRegistration), Comment — replayed on the visitor's next page load
- Meta Conversion API server-side dispatch with Advanced Matching (SHA-256 hashed: email, phone, name, city, state, zip, country, gender, DOB), External ID, Order Enrich
- GA4 Measurement Protocol server-side dispatch
- Compliance: Medical traffic mode (HIPAA-friendly: strips PII from payloads + CAPI user_data)
- Compliance: Limited Data Use mode (auto / force California) for CCPA
- GDPR consent integration via LW Cookie + generic filter API
- System Report admin tab: environment, pixel status, integration detection, redacted options snapshot
- LW Site Manager Abilities API integration (get-options, set-options, list-pixels)
- Standalone smoke test (`composer smoke` / `php bin/smoke-test.php`) — 41 assertions, no WP required
