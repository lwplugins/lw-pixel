<?php
/**
 * Consent manager — bridges to LW Cookie, the WP Consent API or filters.
 *
 * @package LightweightPlugins\Pixel
 */

declare(strict_types=1);

namespace LightweightPlugins\Pixel\Consent;

use LightweightPlugins\Pixel\DefaultOptions;
use LightweightPlugins\Pixel\Options;

/**
 * Resolves consent state per pixel/category.
 */
final class Manager {

	private const CATEGORIES = [ 'necessary', 'functional', 'analytics', 'marketing' ];

	/**
	 * Categorized pixel map (cached).
	 *
	 * @var array<string, string>|null
	 */
	private ?array $pixel_categories = null;

	/**
	 * Detected consent source (cached).
	 *
	 * @var string|null
	 */
	private ?string $source = null;

	/**
	 * Whether a pixel id is allowed to fire.
	 *
	 * @param string $pixel_id Pixel slug (e.g. 'fb', 'ga4').
	 * @return bool
	 */
	public function is_pixel_allowed( string $pixel_id ): bool {
		$category = $this->category_for_pixel( $pixel_id );

		if ( '' === $category ) {
			return true;
		}

		return $this->is_category_allowed( $category );
	}

	/**
	 * Whether a consent category is allowed.
	 *
	 * @param string $category Category slug.
	 * @return bool
	 */
	public function is_category_allowed( string $category ): bool {
		if ( 'necessary' === $category ) {
			return true;
		}

		switch ( $this->source() ) {
			case Source::LW_COOKIE:
				return (bool) apply_filters( 'lw_cookie_is_category_allowed', false, $category ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- third-party (lw-cookie) hook.
			case Source::WP_CONSENT_API:
				return WpConsentApi::is_allowed( $category, $this->requires_consent() );
		}

		// Generic filter for other consent plugins; without one, the
		// "Track only with consent" option decides.
		return (bool) apply_filters( 'lw_pixel_is_category_allowed', ! $this->requires_consent(), $category );
	}

	/**
	 * The consent source (Source::* constant), detected once.
	 *
	 * @return string
	 */
	public function source(): string {
		if ( null === $this->source ) {
			$this->source = Source::detect();
		}

		return $this->source;
	}

	/**
	 * Whether pixels must wait for consent even without a consent tool.
	 *
	 * @return bool
	 */
	public function requires_consent(): bool {
		return (bool) Options::get( 'consent_required' );
	}

	/**
	 * The source runtime.js reads consent from: lw-cookie, wp-consent-api,
	 * deny (no consent tool, consent required) or '' (server decided).
	 *
	 * @return string
	 */
	public function client_source(): string {
		$source = $this->source();

		if ( Source::LW_COOKIE === $source || Source::WP_CONSENT_API === $source ) {
			return $source;
		}

		return ( Source::NONE === $source && $this->requires_consent() ) ? 'deny' : '';
	}

	/**
	 * Whether consent can be evaluated CLIENT-SIDE (cache-safe).
	 *
	 * The WP Consent API keeps consent in JS-readable cookies too, and with
	 * no consent tool but consent required every gated pixel waits.
	 *
	 * LW Cookie publishes the visitor's consent in a JS-readable cookie
	 * (`lw_cookie_consent`) and fires a `lwCookieConsent` event, so runtime.js
	 * can decide per-visitor which pixels fire — without the server baking a
	 * cache-filler's consent into the HTML. We detect it via lw-cookie's PHP
	 * hook. When true, PayloadBuilder emits every configured pixel plus a
	 * pixel→category map and lets the browser gate; when false it keeps the
	 * server-side filter (no client-readable consent source to defer to).
	 *
	 * @return bool
	 */
	public function has_client_gating(): bool {
		return '' !== $this->client_source();
	}

	/**
	 * Current consent state per category.
	 *
	 * @return array<string, bool>
	 */
	public function get_state(): array {
		$state = [];

		foreach ( self::CATEGORIES as $category ) {
			$state[ $category ] = $this->is_category_allowed( $category );
		}

		return $state;
	}

	/**
	 * Map of pixel id → consent category.
	 *
	 * @return array<string, string>
	 */
	public function get_pixel_categories(): array {
		if ( null === $this->pixel_categories ) {
			$this->pixel_categories = $this->build_pixel_categories();
		}

		return $this->pixel_categories;
	}

	/**
	 * Build the pixel → category map from options.
	 *
	 * @return array<string, string>
	 */
	private function build_pixel_categories(): array {
		$map = self::categorize(
			(array) Options::get( 'consent_marketing_pixels' ),
			(array) Options::get( 'consent_analytics_pixels' ),
			(array) Options::get( 'consent_unclassified_pixels' )
		);

		// A provider added in a later version is missing from lists saved by
		// an earlier one, and an uncategorized pixel is always allowed. Give
		// such pixels their default category, so a new provider (e.g.
		// ChatGPT Ads) never fires before consent.
		$defaults = DefaultOptions::all();
		$fallback = self::categorize(
			(array) $defaults['consent_marketing_pixels'],
			(array) $defaults['consent_analytics_pixels'],
			(array) $defaults['consent_unclassified_pixels']
		);

		return $map + $fallback;
	}

	/**
	 * Build a pixel id → category map from the three lists.
	 *
	 * @param array<int|string, mixed> $marketing    Marketing pixel ids.
	 * @param array<int|string, mixed> $analytics    Analytics pixel ids.
	 * @param array<int|string, mixed> $unclassified Unclassified pixel ids.
	 * @return array<string, string>
	 */
	private static function categorize( array $marketing, array $analytics, array $unclassified ): array {
		$map = [];

		foreach ( $marketing as $id ) {
			$map[ (string) $id ] = 'marketing';
		}

		foreach ( $analytics as $id ) {
			$map[ (string) $id ] = 'analytics';
		}

		foreach ( $unclassified as $id ) {
			$map[ (string) $id ] = 'functional';
		}

		return $map;
	}

	/**
	 * Resolve category for a pixel id.
	 *
	 * @param string $pixel_id Pixel slug.
	 * @return string Category slug or empty string when uncategorized.
	 */
	private function category_for_pixel( string $pixel_id ): string {
		$map = $this->get_pixel_categories();
		return $map[ $pixel_id ] ?? '';
	}
}
