<?php
/**
 * Which consent tool decides for LW Pixel.
 *
 * @package LightweightPlugins\Pixel
 */

declare(strict_types=1);

namespace LightweightPlugins\Pixel\Consent;

/**
 * Detects the consent source: LW Cookie, the WP Consent API, a plugin that
 * hooks lw_pixel_is_category_allowed, or none.
 */
final class Source {

	public const LW_COOKIE      = 'lw-cookie';
	public const WP_CONSENT_API = 'wp-consent-api';
	public const FILTER         = 'filter';
	public const NONE           = 'none';

	/**
	 * Detect the active consent source.
	 *
	 * The WP Consent API counts only when its plugin is loaded (its version
	 * constant), not when something merely defines wp_has_consent().
	 *
	 * @return string One of the class constants.
	 */
	public static function detect(): string {
		if ( false !== has_filter( 'lw_cookie_is_category_allowed' ) ) {
			$source = self::LW_COOKIE;
		} elseif ( defined( 'WP_CONSENT_API_VERSION' ) && function_exists( 'wp_has_consent' ) ) {
			$source = self::WP_CONSENT_API;
		} elseif ( false !== has_filter( 'lw_pixel_is_category_allowed' ) ) {
			$source = self::FILTER;
		} else {
			$source = self::NONE;
		}

		$filtered = (string) apply_filters( 'lw_pixel_consent_source', $source );

		return in_array( $filtered, [ self::LW_COOKIE, self::WP_CONSENT_API, self::FILTER, self::NONE ], true ) ? $filtered : $source;
	}
}
