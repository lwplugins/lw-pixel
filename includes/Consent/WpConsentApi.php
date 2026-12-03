<?php
/**
 * WP Consent API bridge.
 *
 * @package LightweightPlugins\Pixel
 */

declare(strict_types=1);

namespace LightweightPlugins\Pixel\Consent;

/**
 * Reads consent through the WP Consent API, which consent banners that
 * support it fill in.
 */
final class WpConsentApi {

	/**
	 * LW Pixel category => WP Consent API category.
	 */
	private const CATEGORIES = [
		'analytics'  => 'statistics',
		'marketing'  => 'marketing',
		'functional' => 'functional',
	];

	/**
	 * Declare LW Pixel compatible with the WP Consent API (Site Health lists
	 * plugins that do not).
	 *
	 * @return void
	 */
	public static function register(): void {
		add_filter( 'wp_consent_api_registered_' . plugin_basename( LW_PIXEL_FILE ), '__return_true' );
	}

	/**
	 * The WP Consent API name of an LW Pixel category.
	 *
	 * @param string $category LW Pixel category.
	 * @return string
	 */
	public static function category( string $category ): string {
		return self::CATEGORIES[ $category ] ?? $category;
	}

	/**
	 * Whether the visitor allowed a category.
	 *
	 * Without a banner that sets a consent type the WP Consent API allows
	 * everything; with "Track only with consent" on, that counts as no
	 * consent.
	 *
	 * @param string $category LW Pixel category.
	 * @param bool   $required Whether consent is required without a banner.
	 * @return bool
	 */
	public static function is_allowed( string $category, bool $required ): bool {
		if ( ! function_exists( 'wp_has_consent' ) ) {
			return ! $required;
		}

		if ( $required && function_exists( 'wp_get_consent_type' ) && '' === (string) wp_get_consent_type() ) {
			return false;
		}

		return (bool) wp_has_consent( self::category( $category ), 'lw-pixel' );
	}
}
