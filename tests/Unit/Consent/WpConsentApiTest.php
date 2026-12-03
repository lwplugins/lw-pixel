<?php
/**
 * Tests for the WP Consent API bridge (#38).
 *
 * @package LightweightPlugins\Pixel
 */

declare(strict_types=1);

namespace LightweightPlugins\Pixel\Tests\Unit\Consent;

use Brain\Monkey\Functions;
use LightweightPlugins\Pixel\Consent\WpConsentApi;
use LightweightPlugins\Pixel\Tests\Unit\MonkeyTestCase;

/**
 * @covers \LightweightPlugins\Pixel\Consent\WpConsentApi
 */
final class WpConsentApiTest extends MonkeyTestCase {

	public function test_categories_map_to_the_wp_consent_api_names(): void {
		$this->assertSame( 'statistics', WpConsentApi::category( 'analytics' ) );
		$this->assertSame( 'marketing', WpConsentApi::category( 'marketing' ) );
		$this->assertSame( 'functional', WpConsentApi::category( 'functional' ) );
	}

	public function test_asks_the_wp_consent_api_with_its_category_name(): void {
		Functions\when( 'wp_get_consent_type' )->justReturn( 'optin' );
		Functions\expect( 'wp_has_consent' )->once()->with( 'statistics', 'lw-pixel' )->andReturn( false );

		$this->assertFalse( WpConsentApi::is_allowed( 'analytics', false ) );
	}

	/**
	 * The WP Consent API allows everything while no banner sets a consent
	 * type; with consent required that must not count as consent.
	 */
	public function test_no_banner_counts_as_no_consent_when_consent_is_required(): void {
		Functions\when( 'wp_get_consent_type' )->justReturn( '' );
		Functions\when( 'wp_has_consent' )->justReturn( true );

		$this->assertFalse( WpConsentApi::is_allowed( 'marketing', true ) );
		$this->assertTrue( WpConsentApi::is_allowed( 'marketing', false ) );
	}
}
