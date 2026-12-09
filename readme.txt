=== LW Pixel ===
Contributors: lwplugins
Tags: pixel, conversion tracking, chatgpt ads, facebook, google analytics
Requires at least: 6.6
Tested up to: 7.2
Requires PHP: 8.0
Stable tag: 1.5.7
License: GPL-2.0-or-later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

ChatGPT Ads conversion tracking (browser + server), Meta, GA4, TikTok and 7 more ad networks in one lightweight pixel manager.

== Description ==

LW Pixel manages all your tracking pixels from a single, clean settings page, and sends conversions from the browser and from your server.

**ChatGPT Ads conversion tracking**

Measure the results of your ChatGPT Ads campaigns with the official measurement pixel and the Conversions API:

* Browser pixel and server-side Conversions API, deduplicated with a shared event ID
* WooCommerce: product views, add to cart, checkout started and orders (sent once per order, amounts in the currency's minor units)
* Form submissions as leads, signups as registrations, page views, and your own custom events
* Consent-aware: fires only after the visitor accepts marketing cookies (LW Cookie or a cookie banner that supports the WP Consent API)
* Optional hashed advanced matching, debug mode and a one-click connection test

**Features:**

* Admin quick search (Cmd/Ctrl+K) across all sections and settings
* Google Tag Manager: optional GA4 ecommerce dataLayer (view_item, add_to_cart, begin_checkout, purchase) for GA4 and Google Ads tags in GTM
* Google Ads conversions for any event (form submissions, thank-you pages, phone and email clicks, custom events), each with its own conversion label
* Google Consent Mode v2: the GA4 / Google Ads tag can load before consent (cookieless until consent, with LW Cookie), so Google's tag checks find it
* 12 pixel providers — ChatGPT Ads, Meta (Facebook), Google Analytics 4, Google Ads, Google Tag Manager, TikTok, Pinterest, Microsoft Bing UET, Reddit, Snapchat, X (Twitter), Barion
* Server-side events — ChatGPT Ads Conversions API, Meta Conversion API for every standard event, Pinterest Conversions API, GA4 Measurement Protocol; browser and server copies share one event ID so they are counted once
* WooCommerce integration — ViewProduct, ViewCategory, ViewCart, AddToCart, InitiateCheckout, AddPaymentInfo, Purchase (sent once per order, from the browser and the server)
* 9 form integrations — Contact Form 7, WPForms, Elementor Pro, Forminator, Formidable, Ninja Forms, Fluent Forms, WS Form, Gravity Forms
* Custom Event editor — page_load / click / scroll / time triggers, URL patterns, fire-once-per-session
* Auto-tracked events — scroll depth, time on page, file download, login, signup, comment, phone clicks, email clicks, thank-you pages
* Advanced Matching (SHA-256 hashed) for Meta, ChatGPT Ads and Pinterest, External ID, Order Enrich
* Compliance — Medical traffic + LDU (California / CCPA)
* GDPR-compliant — works with LW Cookie out of the box, for browser and server-side events
* Settings importer from a previous pixel plugin, with a preview before anything changes
* No bloat, no upsell, no tracking of your data

**Why LW Pixel?**

Most pixel plugins are bloated with upsells, premium features, and tracking. LW Pixel does one thing well: it loads your pixels efficiently and tracks the right events. That's it.

== Installation ==

1. Upload `lw-pixel` to `/wp-content/plugins/`
2. Activate the plugin through the 'Plugins' menu
3. Go to LW Plugins → Pixel and configure your pixel IDs

== Frequently Asked Questions ==

= How do I set up ChatGPT Ads? =

1. Copy your pixel ID from the ChatGPT Ads Manager.
2. In LW Plugins → Pixel, open the ChatGPT Ads settings, enable the pixel, paste the pixel ID and save.
3. For server-side tracking, create a Conversions API key in the Ads Manager, paste it (or define `LW_PIXEL_CHATGPT_API_KEY` in `wp-config.php`), turn on "Send events server-side" and use the connection test.
4. While testing, turn on debug mode to see every pixel call in the browser console. Turn it off on a live site.

The pixel is in the marketing consent category: with LW Cookie it loads only after the visitor accepts marketing cookies. If your site sends a Content Security Policy, allow `https://bzrcdn.openai.com` (script-src, connect-src) and `https://bzr.openai.com` (connect-src, img-src).

= How does the Barion Pixel handle consent? =

Barion uses its base pixel (bp.js and the page view) for payment fraud prevention, so by default it loads for every visitor. The shop events (product view, add to cart, checkout, purchase) wait for marketing consent, and the visitor's answer in the LW Cookie banner is passed to Barion (grantConsent / rejectConsent) when they answer. Turn off "Base pixel without consent" to make the whole pixel wait for consent. While it is on, do not block `pixel.barion.com` in your cookie banner. Find the Pixel ID in your Barion wallet; an ID that starts with `BPT` is not a Pixel ID.

= Does this work with WooCommerce? =

Yes. LW Pixel auto-detects WooCommerce and fires ecommerce events.

= Is it GDPR-compliant? =

Yes. It integrates with LW Cookie, with cookie banners that support the WP Consent API, and with any plugin that hooks the `lw_pixel_is_category_allowed` filter. Server-side events respect the same consent: nothing is sent for a provider the visitor did not allow. Without any of these every pixel fires, unless you turn on "Track only with consent" on the Consent tab.

= Can I use server-side events? =

Yes. Turn on the server-side option of a provider:

* Meta Conversion API — every standard event (PageView, ViewContent, Search, Lead, Contact, AddToCart, InitiateCheckout, AddPaymentInfo, Purchase, CompleteRegistration).
* ChatGPT Ads Conversions API — the same events as the ChatGPT Ads pixel.
* Pinterest Conversions API — purchases (once per order), add-to-carts, page visits, category views, leads, searches and sign-ups. Needs the ad account ID and a conversion access token (or `LW_PIXEL_PINTEREST_TOKEN` in `wp-config.php`); has a test mode and a connection test.
* GA4 Measurement Protocol — the purchase; other events too when GA4 is loaded by something else (for example Tag Manager), because GA4 would otherwise count them twice.

The browser and the server copy of an event share one event ID, so each platform counts it once. Requests are sent after the page was delivered (or in the background through Action Scheduler) and never slow down the visitor. Page views are sent server-side only on pages that a page cache cannot serve to other visitors (for example for logged-in users); cart, checkout, form, signup and purchase events are always sent.

== Screenshots ==

1. Settings page
2. Pixel configuration
3. Event configuration

== Changelog ==

= 1.5.7 =
* Update: Tested up to WordPress 7.2.
* Update: Development dependencies updated for open security advisories (build and test tooling only; the plugin code and the admin build are unchanged).

= 1.5.6 =
* New: Consent works with cookie banners that support the WP Consent API, not only LW Cookie: pixels and server-side events follow the consent the banner reports, also on cached pages. Before, without LW Cookie every pixel fired for every visitor (#38).
* New: Consent tab: **Track only with consent**. Without LW Cookie or a WP Consent API banner, pixels in a consent category do not load at all. Off by default, so sites without a consent banner keep tracking (#38).

= 1.5.5 =
* New: Google Ads: **Other conversions** sends a Google Ads conversion for events other than the purchase, one `EventName=label` per line: form submissions and thank-you pages (`Lead`), phone and email clicks (`Contact`) or a custom event, which also sends its value (#28).
* New: Google tab → Consent Mode v2: **Load the Google tag before consent**. With LW Cookie's Google Consent Mode on, the GA4 and Google Ads tag (gtag.js) loads for every visitor, so Google Ads and Google's tag checks find it; Consent Mode keeps it cookieless and LW Pixel sends no events until the visitor consents. Off by default; needs LW Cookie 1.9.18 (#28).

= 1.5.4 =
* Fix: Page and post titles reach GA4, Meta and the other providers as plain text. The page title (PageView) and the post title (ViewContent) were sent HTML-encoded, so reports showed `&#8211;`, `&#8217;` or `&amp;` instead of the dash, apostrophe or ampersand (#32).

= 1.5.3 =
* Fix: Admin quick search: moving the mouse over a result no longer breaks the dialog (a console error, and Enter or the arrow keys stopped working); the result under the pointer becomes the selected one.

= 1.5.2 =
* Fix: GA4 counted every page view twice: the GA4 configuration sent its own automatic `page_view` next to LW Pixel's. The automatic one is now off, so each page load is one page view, with the visitor's own URL and the event ID (#20).
* Fix: Snapchat Pixel: the pixel never started since 1.0.0, because its loader failed in the browser before it loaded the Snapchat library. It now loads and sends its events.
* Fix: TikTok Pixel: each page load sent three page views, and the loader requested the TikTok library a second time with an invalid ID. It now loads once and sends one page view.
* Fix: Reddit Pixel: each page load sent the page visit twice; now once.
* Fix: Snapchat, TikTok and Reddit page views now follow the PageView event setting, like the other pixels.
* Fix: Pinterest Tag: a started checkout was reported as Pinterest's `checkout` event, which Pinterest counts as a completed purchase. Started checkouts are no longer sent to Pinterest; the `checkout` event is the purchase only, as in the Conversions API.
* Fix: When a pixel fails in the browser, the console now shows which one, instead of failing silently.

= 1.5.1 =
* Fix: GA4 sends hits again when another script defined `gtag()` before LW Pixel, most commonly LW Cookie with Google Consent Mode. LW Pixel only queued gtag.js's required `js` command when it created `gtag()` itself, so the tag loaded but sent no page views or events and set no `_ga` cookie. The command is now queued once, whoever defined `gtag()` (#14). Google Ads tags loaded through the same `gtag()` get the same fix.

= 1.5.0 =
* New: Pinterest Conversions API: purchases, add-to-carts, page visits, leads, searches and sign-ups are also sent server-side, deduplicated with the Pinterest Tag through a shared event ID, with consent, medical-traffic and limited-data-processing handling like the other server-side providers.
* Fix: Browser events now report the visitor's own URL as `page_location`. On full-page-cached sites the page carried the URL of the request that built the cache entry, so later visitors reported someone else's click ID and campaign parameters (#11).
* Fix: The Pinterest Tag now sends the event ID with its events, so Pinterest can deduplicate them against the server-side copies.

= 1.4.3 =
* New: Admin quick search: a search field at the top of the sidebar (also Cmd/Ctrl+K) finds sections, cards and settings by name or help text, accent-insensitive, and opens the match: it switches to the tab, scrolls to the setting and highlights it. Recently opened results are listed first.
* New: Google Tag Manager: "Purchase item prices with tax" option under the GA4 ecommerce dataLayer. When on, the purchase items carry the tax-inclusive unit price after discounts (matching a Merchant Center feed with gross prices); the purchase value stays net, without tax and shipping, the same as the GA4 purchase. Off by default; the GA4 tag and the Measurement Protocol keep net prices.

= 1.4.2 =
* New: Google Tag Manager: GA4 ecommerce dataLayer option. When on, the WooCommerce events go to the dataLayer in the GA4 ecommerce format (`ecommerce: null`, then `event` + `ecommerce`): view_item, add_to_cart, begin_checkout and purchase, the purchase once per order with the order number as transaction_id and the same net value and items as the GA4 purchase. GA4 and Google Ads tags in GTM can read it with "Send ecommerce data". Off by default; other events stay flat.

= 1.4.1 =
* Fix: The admin Docs link now opens the plugin's page on docs.lwplugins.com, in Hungarian for Hungarian admin users.

= 1.4.0 =
* New: Barion Pixel. Loads bp.js and sends the WooCommerce shop events Barion asks for (contentView, addToCart, initiateCheckout, purchase with the order number, categorySelection, search) in the exact shape bp.js validates, plus the SHA-1 hash of the billing email on purchase (switchable). The base pixel can load without consent, as Barion uses it for fraud prevention (switchable); the shop events wait for marketing consent, and the visitor's answer in LW Cookie is passed to Barion as grantConsent / rejectConsent. If another plugin or Tag Manager already loads bp.js, it is not loaded twice. The Barion Payment Gateway plugin's own base pixel (printed without consent when its Pixel ID field is filled) is switched off while this one is configured.
* New: pixel providers can load a consent-free base script while their events still wait for consent (`BaseWithoutConsentInterface`).
* New: `lw_pixel_barion_email_hash` filter. Medical mode sends no email hash to Barion.

= 1.3.1 =
* Change: the LW Plugins overview page is now a searchable table showing each LW plugin's status and version, with one-click activation for installed plugins; it always uses the newest version shipped by any active LW plugin.
* Fix: LW Site Manager's MCP server now lists this plugin's abilities (they were only reachable through REST).

= 1.3.0 =
* New: ChatGPT Ads conversion tracking. The ChatGPT Ads measurement pixel in the browser and the Conversions API from the server, deduplicated with a shared event ID: product views, add to cart, checkout started, orders (once per order), form leads, signups, page views and custom events. Consent-gated, optional hashed advanced matching, debug mode and a connection test. The API key can also be set as LW_PIXEL_CHATGPT_API_KEY in wp-config.php.
* New: Redesigned settings screen: grouped side navigation, overview page, Save / Discard with Ctrl/Cmd+S, unsaved-change tracking, loading skeletons, mobile layout. Secret keys are write-only and shown masked.
* New: Custom event editor in the settings screen (the old screen was not linked from anywhere) with trigger-dependent fields and selector checks.
* New: Consent page: choose the consent category of every pixel.
* New: Server-side events now work as promised: the Meta Conversion API sends every standard event (not only the order Purchase), the GA4 Measurement Protocol sends when GA4 is not loaded by LW Pixel, and the ChatGPT Ads Conversions API sends. Browser and server copies share one event ID, so each is counted once.
* Security: Server-side Purchase events respect the visitor's cookie consent; nothing is sent from the server when marketing cookies were refused.
* Security: The server-side Purchase sends the customer's own checkout data. Before, an admin, cron job or payment webhook changing the order status could send that request's IP, browser and cookies.
* Security: The Conversion API token and Measurement Protocol secret are no longer shown in plaintext by the Site Manager ability, WP-CLI or the importer preview.
* Security: Removed an unused AJAX endpoint that let logged-out visitors read the name, price and SKU of draft and private products.
* Security: Pending events of logged-out visitors are tied to a short-lived cookie token instead of IP + browser, so visitors behind the same network no longer receive each other's events.
* Security: Checkout data stored for server-side sending is included in WooCommerce's personal data export and erasure, and deleted once every provider has sent the Purchase.
* Fix: The Purchase event reaches the browser on classic themes, and an order is marked as tracked only after the event was printed.
* Fix: GA4 no longer counts a purchase twice: the browser purchase carries transaction ID, items and value (without shipping and tax), and the Measurement Protocol does not repeat it while the GA4 tag runs.
* Fix: No Purchase for failed or cancelled orders.
* Fix: Form leads fire for forms submitted over AJAX or REST (Contact Form 7, Elementor Pro, Fluent Forms, Ninja Forms, Forminator, WS Form, WPForms), on the visitor's next page view. Elementor Pro and Forminator leads include the form ID and name, and WS Form leads fire at all.
* Fix: Server-side sending no longer slows down checkout or page loads, retries a failed provider without resending to the others, and never sends a purchase twice.
* Fix: Add to cart from AJAX and block carts reaches the browser pixels on the next page view.
* Fix: Meta advanced matching: phone numbers get the billing country's calling code, accented names are lowercased correctly, postcodes are normalised.
* Fix: Backslashes in custom head, body and footer code are no longer removed on every save; WP-CLI reports an error instead of "Success" when it may not change custom code.
* Fix: Saving the settings no longer switches off the WooCommerce events while WooCommerce is inactive.
* Fix: The settings importer sanitises what it imports and never replaces a configured ID with an empty value.
* Fix: Custom events: URL patterns ignore query strings, an invalid CSS selector no longer throws on every click, and the events are cached instead of queried on every page.
* Fix: Medical mode also covers ChatGPT Ads, the GA4 Measurement Protocol and Meta server event names.
* Fix: The Conversion API uses a supported Meta Graph API version (v26.0), changeable with the lw_pixel_capi_api_version filter.
* Change: Requires PHP 8.0 (was 8.2) and WordPress 6.6.
* Change: Removed four settings that had no effect (debug mode, Google Ads remarketing, Pinterest enhanced match, consent mode) and the lw_pixel_settings_tabs filter.
* Change: Meta server-side Purchase with "Order Enrich" off is sent from the thank-you page; hashed customer data is sent only with Advanced Matching on.

= 1.2.4 =
* Fix: notices from themes and other plugins (for example a theme's purchase-code or recommended-plugins notice) could show on the LW Pixel screen. They are now kept off every LW Plugins screen, whatever their markup.

= 1.2.3 =
* Fix: pixels never fired with LW Cookie consent — the runtime read the base64-encoded consent cookie as plain JSON, so every analytics/marketing pixel stayed blocked even after the visitor accepted all cookies

= 1.2.2 =
* Fix: the release package and Composer dist no longer ship tests, docs or development configuration

= 1.2.1 =
* Update: Tested up to WordPress 7.1.

= 1.2.0 =
* New: Phone click tracking — a click on a tel: link fires the standard Contact event (off by default) (#1)
* New: Email click tracking — a click on a mailto: link fires the standard Contact event (off by default) (#1)
* New: Thank-you page tracking — list URL fragments (e.g. koszonjuk) and a matching page fires the standard Lead event (off by default) (#1)
* Fix: Runtime event parameters (clicked link, scroll depth, downloaded file) now reach every pixel, not just Google Tag Manager

= 1.1.0 =
* Fix: Consent is now evaluated in the browser, so consent-filtered pixels are no longer baked into full-page-cached HTML. Under page caching this previously dropped tracking for consented visitors or fired pixels for non-consented ones. With LW Cookie active, all configured pixels are output and runtime.js gates each one per visitor (#3)
* Update: Minimum PHP is now 8.2; added PHPStan level 5 and a PHPUnit test suite to CI

= 1.0.6 =
* Change: Save Changes button now renders inside every settings tab that has editable fields, not just below the entire form. Tools (migrator launchers) and System Report (read-only diagnostics) still skip it.

= 1.0.5 =
* New: PixelYourSite migrator now also imports auto-event toggles (PageView, Search, Lead/form, Login, Signup, Comment, Download, Scroll, Time on Page) and WooCommerce event toggles (ViewProduct, ViewCategory, AddToCart, InitiateCheckout, Purchase, content_id_prefix), so a full PYS → LW Pixel switch keeps your existing tracking surface
* New: Migrator picks up the Meta `test_api_event_code` so QA event codes don't get lost in the migration

= 1.0.4 =
* Fix: PixelYourSite migrator now imports the actual Pixel ID, GA4 Measurement ID and Bing/Pinterest/Reddit IDs — PYS stores those as single-element arrays (`["123…"]`) and the migrator was discarding non-scalar values. The fix unwraps any array, taking the first non-empty entry
* New: Migrator also imports the Meta Conversion API toggle (`use_server_api` → `fb_capi_enabled`) and access token (`server_access_api_token` → `fb_capi_token`)

= 1.0.3 =
* New: WP-CLI support — full CLI surface for headless / scripted setups, sharing the same Options + SettingsSanitizer layer as the admin UI
* New: `wp lw-pixel status` — version, configured-pixel count, consent mode, compliance flags, Meta CAPI / GA4 MP state
* New: `wp lw-pixel list [--configured] [--format=…]` — every registered pixel with enabled/configured flags
* New: `wp lw-pixel config list|get|set|reset` — booleans accept true/false/1/0/yes/no/on/off, array options accept comma-separated values
* New: `wp lw-pixel migrate list|preview|run` — runs the PixelYourSite (Free + Pro) importer (and any future migrators) from the CLI

= 1.0.2 =
* Update: Brand color updated to #2b65f6 and title icon replaced with the circle-small mark, matching the other LW plugins
* Update: Settings page header now shows the brand icon next to the "Lightweight Pixel" title (LW Cookie / LW ZenAdmin pattern)
* Fix: Tab navigation no longer shows the browser focus outline when a tab is clicked
* Update: Active tab left-border uses the new brand color
* Docs: README updated with PHP / WordPress / License / Packagist badges and a settings screenshot

= 1.0.1 =
* New: Tools tab on the Pixel settings page (LW Plugins → Pixel → Tools)
* New: PixelYourSite (Free + Pro) migrator — preview diff with one-click import. Reads from both wp_options and the legacy pys_options table. Maps Meta / GA4 / GTM / Pinterest / Bing / Reddit pixel IDs and core toggles to LW Pixel options.

= 1.0.0 =
* New: Initial release
* New: 10 pixel providers — Meta, Google Analytics 4, Google Ads, Google Tag Manager, TikTok, Pinterest, Microsoft Bing UET, Reddit, Snapchat, X (Twitter)
* New: WooCommerce ecommerce events — ViewProduct, ViewCategory, ViewCart, AddToCart, InitiateCheckout, AddPaymentInfo, Purchase
* New: 9 form integrations — Contact Form 7, WPForms, Elementor Pro, Forminator, Formidable, Ninja Forms, Fluent Forms, WS Form, Gravity Forms
* New: Custom Event editor — page_load / click / scroll / time triggers, page URL patterns, fire-once-per-session
* New: Auto-tracked frontend events — scroll depth, time on page, file download
* New: Server-side replayed events — Login, Signup, Comment
* New: Meta Conversion API with Advanced Matching (SHA-256), External ID, Order Enrich
* New: GA4 Measurement Protocol server-side dispatch
* New: Compliance modes — Medical traffic + LDU (California / CCPA)
* New: GDPR consent integration via LW Cookie
* New: System Report admin tab for diagnostics
* New: LW Site Manager Abilities API integration
