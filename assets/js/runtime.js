/**
 * LW Pixel — frontend runtime.
 *
 * Reads the inline JSON payload printed in <head>, loads the configured
 * pixel libraries, and dispatches queued events to each provider.
 */
(function () {
	'use strict';

	var DATA_NODE_ID = 'lw-pixel-data';
	var LATE_NODE_ID = 'lw-pixel-late';
	var payload      = null;
	var initialized  = {};
	var active       = {};
	var lastAllowed  = {};

	/**
	 * Read the visitor's consent categories from the lw-cookie cookie.
	 * Cache-safe: this runs per-visitor in the browser, so full-page caching
	 * cannot bake one visitor's consent into the HTML served to another.
	 */
	function readConsentCookie() {
		var match = document.cookie.match( /(?:^|;\s*)lw_cookie_consent=([^;]+)/ );
		return match ? match[1] : null;
	}

	function getConsentCategories() {
		try {
			var match = readConsentCookie();
			if ( ! match) {
				return { necessary: true };
			}
			// lw-cookie stores base64( JSON ) — consent.js btoa(), Consent\Storage base64_encode().
			var data = JSON.parse( window.atob( decodeURIComponent( match ) ) );
			return (data && data.categories) ? data.categories : { necessary: true };
		} catch (e) {
			return { necessary: true };
		}
	}

	// LW Pixel category => WP Consent API category.
	var WP_CONSENT_CATEGORY = { analytics: 'statistics', marketing: 'marketing', functional: 'functional' };

	function wpConsentPrefix() {
		return (window.consent_api && window.consent_api.cookie_prefix) || 'wp_consent';
	}

	/**
	 * WP Consent API: a banner that supports it sets the consent type and the
	 * per-category cookies. Without a banner the API allows everything, which
	 * does not count as consent when the site requires it.
	 */
	function wpConsentAllows(category) {
		if (typeof window.wp_has_consent !== 'function') {
			return ! payload.consentNeeded;
		}
		if (payload.consentNeeded && ! (window.wp_consent_type || window.wp_fallback_consent_type)) {
			return false;
		}
		return window.wp_has_consent( WP_CONSENT_CATEGORY[category] || category ) === true;
	}

	function categoryAllowed(category) {
		if (payload.consentSource === 'wp-consent-api') {
			return wpConsentAllows( category );
		}
		if (payload.consentSource === 'deny') {
			return false;
		}
		return getConsentCategories()[category] === true;
	}

	/**
	 * Whether the visitor has answered the consent question yet.
	 */
	function hasConsentAnswer() {
		if (payload && payload.consentSource === 'wp-consent-api') {
			return new RegExp( '(?:^|;\\s*)' + wpConsentPrefix() + '_(?:statistics|marketing)=' ).test( document.cookie );
		}
		return readConsentCookie() !== null;
	}

	/**
	 * Whether a pixel may fire for the current visitor.
	 * When the payload was built without client-side gating, the server already
	 * filtered — allow everything present. Otherwise gate by the pixel's
	 * consent category (uncategorized pixels are always allowed).
	 */
	function pixelAllowed(id) {
		if ( ! payload || ! payload.consentClient) {
			return true;
		}
		var category = (payload.categories || {})[id];
		if ( ! category) {
			return true;
		}
		return categoryAllowed( category );
	}

	/**
	 * Whether a pixel's base script may load: consent for its category, or a
	 * base that needs none (Barion's fraud-prevention pixel). Its events
	 * still wait for pixelAllowed().
	 */
	function pixelLoadable(id) {
		var config = payload.pixels[id] || {};
		return pixelAllowed( id ) || config.baseWithoutConsent === true;
	}

	function readJson(id) {
		var node = document.getElementById( id );
		if ( ! node) {
			return null;
		}
		try {
			return JSON.parse( node.textContent || '{}' );
		} catch (e) {
			return null;
		}
	}

	/**
	 * Read the head payload and merge the events of the late (footer) island,
	 * which carries events known only after <head> was printed — e.g. the
	 * WooCommerce Purchase on classic themes.
	 */
	function readPayload() {
		var data = readJson( DATA_NODE_ID );
		var late = readJson( LATE_NODE_ID );
		if (data && late && late.events && late.events.length) {
			data.events = (data.events || []).concat( late.events );
		}
		if (data) {
			[ data.events || [], (data.auto_events || {}).pending || [] ].forEach( useCurrentLocation );
		}
		return data;
	}

	/**
	 * The page may come from a full-page cache, so a server-resolved
	 * page_location can be another visitor's URL (with their click ids).
	 * Replace it with the URL this visitor loaded. Only an existing key is
	 * replaced: when a compliance mode stripped it, it stays out.
	 */
	function useCurrentLocation(list) {
		list.forEach(
			function (entry) {
				if (entry && entry.params && Object.prototype.hasOwnProperty.call( entry.params, 'page_location' )) {
					entry.params.page_location = window.location.href;
				}
			}
		);
	}

	/**
	 * A random event id. Shared by every provider's copy of one event and,
	 * when the server printed one, by the server-side copy (deduplication).
	 */
	function newEventId() {
		try {
			var bytes = new Uint8Array( 16 );
			window.crypto.getRandomValues( bytes );
			return Array.prototype.map.call( bytes, function (b) { return ('0' + b.toString( 16 )).slice( -2 ); } ).join( '' );
		} catch (e) {
			return String( Date.now() ) + String( Math.random() ).slice( 2 );
		}
	}

	function loadScript(src, attrs) {
		var s   = document.createElement( 'script' );
		s.src   = src;
		s.async = true;
		if (attrs) {
			Object.keys( attrs ).forEach(
				function (k) {
					s.setAttribute( k, attrs[k] ); }
			);
		}
		document.head.appendChild( s );
		return s;
	}

	function ensureGtag() {
		window.dataLayer = window.dataLayer || [];
		if (typeof window.gtag !== 'function') {
			window.gtag = function () {
				window.dataLayer.push( arguments ); };
		}
		// Another script (e.g. a consent banner's Consent Mode defaults) may
		// have defined gtag first: gtag.js sends nothing without the js command.
		var hasJs = window.dataLayer.some( function (entry) {
			return entry && entry[0] === 'js';
		} );
		if ( ! hasJs) {
			window.gtag( 'js', new Date() );
		}
	}

	/**
	 * A provider call failed: say so in the console instead of failing
	 * silently (a broken snippet must not stop the other providers).
	 *
	 * @param {string} id    Provider id.
	 * @param {Error}  error Error.
	 */
	function warn(id, error) {
		if (window.console && window.console.warn) {
			window.console.warn( 'LW Pixel: ' + id + ' failed.', error );
		}
	}

	/**
	 * Merge server-mapped params with the runtime params captured at fire time.
	 */
	function mergeParams(mapped, params) {
		var base = (mapped && mapped.params) || {};
		var out  = {};
		Object.keys( base ).forEach( function (k) { out[k] = base[k]; } );
		Object.keys( params || {} ).forEach( function (k) { out[k] = params[k]; } );
		return out;
	}

	var providers = {

		fb: {
			loaded: false,
			init: function (config) {
				if ( ! config.pixelId || this.loaded) {
					return;
				}
				/* eslint-disable */
				! function (f,b,e,v,n,t,s) {
					if (f.fbq) {
						return;
					}n = f.fbq = function () {
						n.callMethod ? n.callMethod.apply( n,arguments ) : n.queue.push( arguments )};if ( ! f._fbq) {
						f._fbq = n;
						}n.push = n;n.loaded = ! 0;n.version = '2.0';n.queue = [];t = b.createElement( e );t.async = ! 0;t.src = v;s = b.getElementsByTagName( e )[0];s.parentNode.insertBefore( t,s )}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
				/* eslint-enable */
				window.fbq( 'init', config.pixelId );
				this.loaded = true;
			},
			fire: function (mapped, params, eventId) {
				if ( ! window.fbq || ! mapped) {
					return;
				}
				window.fbq( mapped.type || 'track', mapped.name, mergeParams( mapped, params ), eventId ? { eventID: eventId } : {} );
			}
		},

		ga4: {
			init: function (config) {
				if ( ! config.measurementId) {
					return;
				}
				ensureGtag();
				loadScript( 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent( config.measurementId ) );
				window.gtag(
					'config',
					config.measurementId,
					{
						anonymize_ip: ! ! config.anonymizeIp,
						debug_mode: ! ! config.debug,
						// The PageView event sends page_view (cache-safe
						// page_location, event id): no automatic second one.
						send_page_view: false
					}
				);
			},
			fire: function (mapped, params, eventId) {
				if ( ! window.gtag || ! mapped) {
					return;
				}
				// `exact`: the server built the full GA4 shape (the purchase);
				// the generic params must not overwrite its value or items.
				var gaParams = mapped.exact ? mergeParams( mapped, {} ) : mergeParams( mapped, params );
				if (eventId) {
					gaParams.event_id = eventId;
				}
				window.gtag( 'event', mapped.name, gaParams );
			}
		},

		gads: {
			init: function (config) {
				if ( ! config.conversionId) {
					return;
				}
				ensureGtag();
				loadScript( 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent( config.conversionId ) );
				window.gtag( 'config', config.conversionId );
			},
			/**
			 * Unlike every other provider, `mapped` here IS the flat gtag conversion
			 * payload (send_to, value, currency, transaction_id) — not a
			 * {name, params} pair. mergeParams() reads mapped.params, which does not
			 * exist for this provider, so merging would silently drop send_to and
			 * transaction_id. There are also no runtime-captured params to merge for
			 * this provider: map_event() only maps the purchase and the events of the
			 * conversion list, with their value baked in server-side. Pass mapped
			 * straight through.
			 */
			fire: function (mapped) {
				if ( ! window.gtag || ! mapped) {
					return;
				}
				window.gtag( 'event', 'conversion', mapped );
			}
		},

		gtm: {
			loaded: false,
			init: function (config) {
				if ( ! config.containerId) {
					return;
				}
				window.dataLayer = window.dataLayer || [];
				window.dataLayer.push( { 'gtm.start': new Date().getTime(), event: 'gtm.js' } );
				if (config.dataLayerOnly || this.loaded) {
					this.loaded = true;
					return;
				}
				loadScript( 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent( config.containerId ) );
				this.loaded = true;
			},
			fire: function (mapped, params) {
				window.dataLayer = window.dataLayer || [];
				// GA4 ecommerce: clear the previous ecommerce object first, as
				// Google's GTM ecommerce guide asks, then push the server-built one.
				if (mapped.ecommerce) {
					window.dataLayer.push( { ecommerce: null } );
					window.dataLayer.push( { event: mapped.event, ecommerce: mapped.ecommerce } );
					return;
				}
				window.dataLayer.push( Object.assign( { event: mapped.event }, params || {} ) );
			}
		},

		tiktok: {
			init: function (config) {
				if ( ! config.pixelId) {
					return;
				}
				/* eslint-disable */
				! function (w,d,t) {
					w.TiktokAnalyticsObject = t;var ttq = w[t] = w[t] || [];ttq.methods = ["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"];ttq.setAndDefer = function (t,e) {
						t[e] = function () {
							t.push( [e].concat( Array.prototype.slice.call( arguments,0 ) ) )}};for (var i = 0;i < ttq.methods.length;i++) {
										ttq.setAndDefer( ttq,ttq.methods[i] );
							}ttq.instance           = function (t) {
								for (var e = ttq._i[t] || [],n = 0;n < ttq.methods.length;n++) {
									ttq.setAndDefer( e,ttq.methods[n] );
								}return e};ttq.load = function (e,n) {
									var r = "https://analytics.tiktok.com/i18n/pixel/events.js",o = n && n.partner;ttq._i = ttq._i || {};ttq._i[e] = [];ttq._i[e]._u = r;ttq._t = ttq._t || {};ttq._t[e] = +new Date;ttq._o = ttq._o || {};ttq._o[e] = n || {};var i = document.createElement( "script" );i.type = "text/javascript";i.async = ! 0;i.src = r + "?sdkid=" + e + "&lib=" + t;var a = document.getElementsByTagName( "script" )[0];a.parentNode.insertBefore( i,a )}}(window,document,'ttq');
				/* eslint-enable */
				window.ttq.load( config.pixelId );
			},
			fire: function (mapped, params) {
				if ( ! window.ttq || ! mapped) {
					return;
				}
				// TikTok's page view is ttq.page(), not a tracked event.
				if (mapped.name === 'Pageview') {
					window.ttq.page();
					return;
				}
				window.ttq.track( mapped.name, mergeParams( mapped, params ) );
			}
		},

		pinterest: {
			init: function (config) {
				if ( ! config.tagId) {
					return;
				}
				/* eslint-disable */
				! function (e) {
					if ( ! window.pintrk) {
						window.pintrk = function () {
							window.pintrk.queue.push( Array.prototype.slice.call( arguments ) );};var n = window.pintrk;n.queue = [],n.version = "3.0";var t = document.createElement( "script" );t.async = ! 0,t.src = e;var r = document.getElementsByTagName( "script" )[0];r.parentNode.insertBefore( t,r )}}('https://s.pinimg.com/ct/core.js');
				/* eslint-enable */
				window.pintrk( 'load', config.tagId );
				window.pintrk( 'page' );
			},
			fire: function (mapped, params, eventId) {
				if ( ! window.pintrk || ! mapped) {
					return;
				}
				var pinParams = mergeParams( mapped, params );
				// Shared with the Conversions API copy, so Pinterest keeps one.
				if (eventId) {
					pinParams.event_id = eventId;
				}
				window.pintrk( 'track', mapped.name, pinParams );
			}
		},

		bing: {
			init: function (config) {
				if ( ! config.tagId) {
					return;
				}
				/* eslint-disable */
				(function (w,d,t,r,u) {
					var f,n,i;w[u] = w[u] || [],f = function () {
						var o = {ti:config.tagId};o.q = w[u],w[u] = new UET( o ),w[u].push( "pageLoad" )},n = d.createElement( t ),n.src = r,n.async = 1,n.onload = n.onreadystatechange = function () {
							var s = this.readyState;s && s !== "loaded" && s !== "complete" || (f(),n.onload = n.onreadystatechange = null)},i = d.getElementsByTagName( t )[0],i.parentNode.insertBefore( n,i )})( window,document,"script","//bat.bing.com/bat.js","uetq" );
				/* eslint-enable */
			},
			fire: function (mapped, params) {
				if ( ! window.uetq || ! mapped) {
					return;
				}
				window.uetq.push( 'event', mapped.name, mergeParams( mapped, params ) );
			}
		},

		reddit: {
			init: function (config) {
				if ( ! config.pixelId) {
					return;
				}
				/* eslint-disable */
				!function (w,d) {if ( ! w.rdt) {var p = w.rdt = function () {p.sendEvent ? p.sendEvent.apply( p,arguments ) : p.callQueue.push( arguments )};p.callQueue = [];var t = d.createElement( "script" );t.src = "https://www.redditstatic.com/ads/pixel.js",t.async = ! 0;var s = d.getElementsByTagName( "script" )[0];s.parentNode.insertBefore( t,s )}}(window,document);
				/* eslint-enable */
				window.rdt( 'init', config.pixelId );
			},
			fire: function (mapped, params) {
				if ( ! window.rdt || ! mapped) {
					return;
				}
				window.rdt( 'track', mapped.name, mergeParams( mapped, params ) );
			}
		},

		snapchat: {
			init: function (config) {
				if ( ! config.pixelId) {
					return;
				}
				/* eslint-disable */
				(function (e,t,n) {if (e.snaptr) return;var a = e.snaptr = function () {a.handleRequest ? a.handleRequest.apply( a,arguments ) : a.queue.push( arguments )};a.queue = [];var s = 'script';var r = t.createElement( s );r.async = ! 0;r.src = n;var u = t.getElementsByTagName( s )[0];u.parentNode.insertBefore( r,u )})( window,document,'https://sc-static.net/scevent.min.js' );
				/* eslint-enable */
				window.snaptr( 'init', config.pixelId, { user_email: config.email || '' } );
			},
			fire: function (mapped, params) {
				if ( ! window.snaptr || ! mapped) {
					return;
				}
				window.snaptr( 'track', mapped.name, mergeParams( mapped, params ) );
			}
		},

		barion: {
			loaded: false,
			init: function (config) {
				if ( ! config.pixelId || this.loaded) {
					return;
				}
				this.loaded = true;
				// Another source (the theme, a Tag Manager tag, a payment
				// gateway) already set the pixel up: two copies of bp.js stop
				// events from reaching Barion, and a second init double counts.
				if (typeof window.bp !== 'undefined') {
					return;
				}
				// bp.js names its iframe after this global (or a short inline
				// script holding the ID) and ignores the init call for that:
				// without it the iframe reports "Base code implementaion not
				// found" and no event is sent. bp.js builds the iframe on the
				// window load event, so a pixel first loaded after that event
				// (consent given without a reload) starts on the next page.
				window.barion_pixel_id = config.pixelId;
				/* eslint-disable */
				(function (b, a, r, i, o, n, p) {
					b['BarionAnalyticsObject'] = o;
					b[o] = b[o] || function () { (b[o].q = b[o].q || []).push( arguments ); };
					n = a.createElement( r ); p = a.getElementsByTagName( r )[0];
					n.async = 1; n.src = i; p.parentNode.insertBefore( n, p );
				})( window, document, 'script', 'https://pixel.barion.com/bp.js', 'bp' );
				/* eslint-enable */
				window.bp( 'init', 'addBarionPixelId', config.pixelId );
			},
			/**
			 * `mapped` is {name, data, email}: the Barion event, its data in
			 * the strict shape bp.js validates (built server-side, so runtime
			 * params are not merged) and, on purchase, the SHA-1 email hash.
			 */
			fire: function (mapped) {
				if ( ! window.bp || ! mapped) {
					return;
				}
				if (mapped.email) {
					window.bp( 'identity', 'setEncryptedEmail', mapped.email );
				}
				// bp.js deletes keys it does not know from the object it gets.
				window.bp( 'track', mapped.name, JSON.parse( JSON.stringify( mapped.data || {} ) ) );
			},
			consent: function (granted) {
				if (window.bp) {
					window.bp( 'consent', granted ? 'grantConsent' : 'rejectConsent' );
				}
			}
		},

		chatgpt: {
			loaded: false,
			init: function (config) {
				if ( ! config.pixelId || this.loaded) {
					return;
				}
				/* eslint-disable */
				(function (w, d, s, u) {
					if (w.oaiq) return;
					var q = function () { q.q.push( arguments ); };
					q.q = []; w.oaiq = q;
					var js = d.createElement( s ); js.async = true; js.src = u;
					var f = d.getElementsByTagName( s )[0]; f.parentNode.insertBefore( js, f );
				})( window, document, 'script', 'https://bzrcdn.openai.com/sdk/oaiq.min.js' );
				/* eslint-enable */
				var options = { pixelId: config.pixelId };
				if (config.debug) {
					options.debug = true;
				}
				if (config.user) {
					options.user = config.user;
				}
				window.oaiq( 'init', options );
				this.loaded = true;
			},
			/**
			 * `mapped` is {name, data, options}: the event type, its data shape
			 * (built server-side, amounts in minor units) and custom options.
			 * Runtime params are not merged — the data shape is strict.
			 */
			fire: function (mapped, params, eventId) {
				if ( ! window.oaiq || ! mapped) {
					return;
				}
				var options = {};
				Object.keys( mapped.options || {} ).forEach( function (k) { options[k] = mapped.options[k]; } );
				if (eventId) {
					options.event_id = eventId;
				}
				window.oaiq( 'measure', mapped.name, mapped.data || {}, options );
			}
		},

		x: {
			init: function (config) {
				if ( ! config.pixelId) {
					return;
				}
				/* eslint-disable */
				!function (e,t,n,s,u,a) {e.twq || (s = e.twq = function () {s.exe ? s.exe.apply( s,arguments ) : s.queue.push( arguments );},s.version = '1.1',s.queue = [],u = t.createElement( n ),u.async = ! 0,u.src = 'https://static.ads-twitter.com/uwt.js',a = t.getElementsByTagName( n )[0],a.parentNode.insertBefore( u,a ))}(window,document,'script');
				/* eslint-enable */
				window.twq( 'config', config.pixelId );
			},
			fire: function (mapped, params) {
				if ( ! window.twq || ! mapped) {
					return;
				}
				window.twq( 'event', mapped.name, mergeParams( mapped, params ) );
			}
		}
	};

	/**
	 * Initialise every configured pixel the visitor currently allows (or whose
	 * base needs no consent) and has not been initialised yet, then activate
	 * events for the allowed ones. Returns the ids activated on this pass so
	 * the caller can fire their base/pending events.
	 */
	function initAllowedPixels() {
		var newly = [];

		Object.keys( payload.pixels ).forEach(
			function (id) {
				var provider = providers[id];
				if ( ! provider) {
					return;
				}
				if ( ! initialized[id] && pixelLoadable( id )) {
					try {
						provider.init( payload.pixels[id] );
						initialized[id] = true;
					} catch (e) {
						warn( id, e );
					}
				}
				if (initialized[id] && ! active[id] && pixelAllowed( id )) {
					active[id] = true;
					newly.push( id );
				}
			}
		);

		return newly;
	}

	/**
	 * Tell providers with their own consent API (Barion) about the visitor's
	 * answer. Only on a banner answer, never on page load: an answer given on
	 * an earlier visit is already stored by the provider. Sent when the
	 * visitor answers for the first time or changes the answer.
	 *
	 * @param {boolean} hadAnswer Whether a consent cookie existed before.
	 */
	function signalConsent(hadAnswer) {
		Object.keys( payload.pixels ).forEach(
			function (id) {
				var provider = providers[id];
				if ( ! initialized[id] || ! provider || typeof provider.consent !== 'function') {
					return;
				}
				var allowed = pixelAllowed( id );
				if (hadAnswer && lastAllowed[id] === allowed) {
					return;
				}
				lastAllowed[id] = allowed;
				try { provider.consent( allowed ); } catch (e) { warn( id, e ); }
			}
		);
	}

	/**
	 * Fire the queued page-load and pending events, but only for the given
	 * (just-initialised) pixels — so a pixel that gains consent later still
	 * receives its PageView.
	 */
	function fireQueuedEventsFor(ids) {
		var allow = {};
		ids.forEach( function (id) { allow[id] = true; } );

		var lists = [ payload.events || [] ];
		var auto  = payload.auto_events || {};
		lists.push( auto.pending || [] );

		lists.forEach(
			function (list) {
				list.forEach(
					function (entry) {
						// Kept on the entry: a pixel initialised later (consent
						// given) must reuse the same id for this event.
						entry.event_id = entry.event_id || newEventId();
						Object.keys( entry.mapped || {} ).forEach(
							function (pixelId) {
								if ( ! allow[pixelId]) { return; }
								var provider = providers[pixelId];
								if ( ! provider || typeof provider.fire !== 'function') { return; }
								try { provider.fire( entry.mapped[pixelId], entry.params || {}, entry.event_id ); } catch (e) { warn( pixelId, e ); }
							}
						);
					}
				);
			}
		);
	}

	function init() {
		payload = readPayload();
		if ( ! payload || ! payload.pixels) {
			return;
		}

		fireQueuedEventsFor( initAllowedPixels() );

		var hadAnswer = hasConsentAnswer();
		Object.keys( payload.pixels ).forEach( function (id) { lastAllowed[id] = pixelAllowed( id ); } );

		(payload.custom_events || []).forEach(
			function (cev) {
				scheduleCustomEvent( cev );
			}
		);

		var auto = payload.auto_events || {};
		setupAutoScroll( auto.scroll );
		setupAutoTime( auto.time );
		setupAutoDownload( auto.download );
		setupAutoContactClick( auto.phone, 'tel:', 'phone' );
		setupAutoContactClick( auto.email, 'mailto:', 'email' );

		// Re-evaluate on a consent change (lw-cookie and the WP Consent API
		// fire these): initialise any newly-allowed pixel, pass the answer to
		// providers with a consent API, then fire the base/pending events of
		// the newly active pixels. Auto-event listeners gate on `active` at
		// fire time, so they start working for the pixel automatically.
		var onConsentChange = function () {
			var newly = initAllowedPixels();
			if (payload.consentClient) {
				signalConsent( hadAnswer );
				hadAnswer = true;
			}
			if (newly.length) {
				fireQueuedEventsFor( newly );
			}
		};
		window.addEventListener( 'lwCookieConsent', onConsentChange );
		document.addEventListener( 'wp_listen_for_consent_change', onConsentChange );
	}

	function fireMapped(mapped, params) {
		var eventId = newEventId();
		Object.keys( mapped || {} ).forEach(
			function (pixelId) {
				if ( ! active[pixelId]) { return; }
				var provider = providers[pixelId];
				if ( ! provider || typeof provider.fire !== 'function') { return; }
				try { provider.fire( mapped[pixelId], params || {}, eventId ); } catch (e) { warn( pixelId, e ); }
			}
		);
	}

	function setupAutoScroll(cfg) {
		if ( ! cfg || ! cfg.enabled || ! cfg.thresholds || ! cfg.thresholds.length) { return; }
		var fired   = {};
		var handler = function () {
			var doc    = document.documentElement;
			var scroll = (window.scrollY || doc.scrollTop) + window.innerHeight;
			var height = doc.scrollHeight || document.body.scrollHeight;
			if (height <= 0) { return; }
			var pct = Math.round( (scroll / height) * 100 );
			cfg.thresholds.forEach(
				function (t) {
					if (pct >= t && ! fired[t]) {
						fired[t] = true;
						fireMapped( cfg.mapped, { scroll_depth: t } );
					}
				}
			);
		};
		window.addEventListener( 'scroll', handler, { passive: true } );
	}

	function setupAutoTime(cfg) {
		if ( ! cfg || ! cfg.enabled || ! cfg.thresholds) { return; }
		cfg.thresholds.forEach(
			function (seconds) {
				setTimeout(
					function () { fireMapped( cfg.mapped, { time_seconds: seconds } ); },
					Math.max( 1, seconds | 0 ) * 1000
				);
			}
		);
	}

	function setupAutoDownload(cfg) {
		if ( ! cfg || ! cfg.enabled || ! cfg.extensions || ! cfg.extensions.length) { return; }
		document.addEventListener(
			'click',
			function (e) {
				var link = e.target.closest && e.target.closest( 'a[href]' );
				if ( ! link) { return; }
				var href = link.getAttribute( 'href' ) || '';
				var ext  = (href.split( '?' )[0].split( '#' )[0].split( '.' ).pop() || '').toLowerCase();
				if (cfg.extensions.indexOf( ext ) === -1) { return; }
				fireMapped( cfg.mapped, { file_url: href, file_extension: ext } );
			}
		);
	}

	/**
	 * Fire a Contact event when a visitor clicks a tel:/mailto: link.
	 *
	 * @param {Object} cfg    Auto-event config block ({enabled, mapped}).
	 * @param {string} scheme Link scheme to match, e.g. 'tel:'.
	 * @param {string} method Value reported as contact_method.
	 */
	function setupAutoContactClick(cfg, scheme, method) {
		if ( ! cfg || ! cfg.enabled) { return; }
		document.addEventListener(
			'click',
			function (e) {
				// The " i" flag matters: TEL:/Mailto: are valid, and would not match otherwise.
				var link = e.target.closest && e.target.closest( 'a[href^="' + scheme + '" i]' );
				if ( ! link) { return; }
				var href = link.getAttribute( 'href' ) || '';
				fireMapped(
					cfg.mapped,
					{ contact_method: method, contact_target: href.slice( scheme.length ) }
				);
			}
		);
	}

	function fireCustomEvent(cev) {
		var eventId = newEventId();
		Object.keys( cev.mapped || {} ).forEach(
			function (pixelId) {
				if ( ! active[pixelId]) { return; }
				var provider = providers[pixelId];
				if ( ! provider || typeof provider.fire !== 'function') {
					return;
				}
				try { provider.fire( cev.mapped[pixelId], cev.params || {}, eventId ); } catch (e) { warn( pixelId, e ); }
			}
		);

		if (cev.fire_once) {
			markFired( cev.id );
		}
	}

	function alreadyFired(id) {
		try {
			return window.sessionStorage.getItem( 'lw_pixel_ce_' + id ) === '1';
		} catch (e) { return false; }
	}

	function markFired(id) {
		try { window.sessionStorage.setItem( 'lw_pixel_ce_' + id, '1' ); } catch (e) { /* noop */ }
	}

	function scheduleCustomEvent(cev) {
		if (cev.fire_once && alreadyFired( cev.id )) {
			return;
		}

		switch (cev.trigger_type) {
			case 'page_load':
				fireCustomEvent( cev );
				return;
			case 'click':
				if ( ! cev.selector || ! isValidSelector( cev.selector )) { return; }
				document.addEventListener(
					'click',
					function (e) {
						var target = e.target.closest && e.target.closest( cev.selector );
						if (target) { fireCustomEvent( cev ); }
					}
				);
				return;
			case 'scroll':
				attachScrollTrigger( cev );
				return;
			case 'time':
				setTimeout( function () { fireCustomEvent( cev ); }, Math.max( 1, cev.time_seconds | 0 ) * 1000 );
				return;
		}
	}

	/**
	 * An invalid selector would make closest() throw on every click.
	 *
	 * @param {string} selector CSS selector.
	 * @return {boolean}
	 */
	function isValidSelector(selector) {
		try {
			document.createDocumentFragment().querySelector( selector );
			return true;
		} catch (e) {
			return false;
		}
	}

	function attachScrollTrigger(cev) {
		var fired   = false;
		var pct     = Math.max( 1, Math.min( 100, cev.scroll_pct | 0 ) );
		var handler = function () {
			if (fired) { return; }
			var doc    = document.documentElement;
			var scroll = (window.scrollY || doc.scrollTop) + window.innerHeight;
			var height = doc.scrollHeight || document.body.scrollHeight;
			if (height <= 0) { return; }
			var reached = (scroll / height) * 100;
			if (reached >= pct) {
				fired = true;
				fireCustomEvent( cev );
				window.removeEventListener( 'scroll', handler );
			}
		};
		window.addEventListener( 'scroll', handler, { passive: true } );
	}

	if (document.readyState === 'loading') {
		document.addEventListener( 'DOMContentLoaded', init );
	} else {
		init();
	}
})();
