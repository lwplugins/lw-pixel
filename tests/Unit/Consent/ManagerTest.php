<?php
/**
 * Tests for the consent manager (cache-safe client gating — issue #3).
 *
 * @package LightweightPlugins\Pixel
 */

declare(strict_types=1);

namespace LightweightPlugins\Pixel\Tests\Unit\Consent;

use Brain\Monkey\Filters;
use Brain\Monkey\Functions;
use LightweightPlugins\Pixel\Consent\Manager;
use LightweightPlugins\Pixel\Consent\Source;
use LightweightPlugins\Pixel\Options;
use LightweightPlugins\Pixel\Tests\Unit\MonkeyTestCase;

/**
 * @covers \LightweightPlugins\Pixel\Consent\Manager
 */
final class ManagerTest extends MonkeyTestCase {

	protected function setUp(): void {
		parent::setUp();
		Options::clear_cache();
	}

	protected function tearDown(): void {
		Options::clear_cache();
		parent::tearDown();
	}

	public function test_client_gating_on_when_lw_cookie_hook_is_present(): void {
		Functions\when( 'has_filter' )->justReturn( 10 );

		$this->assertTrue( ( new Manager() )->has_client_gating() );
	}

	public function test_client_gating_off_without_a_consent_plugin(): void {
		Functions\when( 'has_filter' )->justReturn( false );
		$this->options( array() );

		$this->assertFalse( ( new Manager() )->has_client_gating() );
	}

	/**
	 * has_filter() returns 0 for a filter hooked at priority 0 — that is a real
	 * hook, not "absent", so a naive (bool) cast would be a bug.
	 */
	public function test_client_gating_on_at_priority_zero(): void {
		Functions\when( 'has_filter' )->justReturn( 0 );

		$this->assertTrue( ( new Manager() )->has_client_gating() );
	}

	public function test_pixel_categories_map_from_options(): void {
		Functions\when( 'wp_parse_args' )->alias(
			static fn ( $args, $defaults = array() ) => array_merge( (array) $defaults, (array) $args )
		);
		Functions\when( 'get_option' )->justReturn(
			array(
				'consent_marketing_pixels'    => array( 'fb', 'tiktok' ),
				'consent_analytics_pixels'    => array( 'ga4' ),
				'consent_unclassified_pixels' => array( 'gtm' ),
			)
		);

		$map = ( new Manager() )->get_pixel_categories();

		$this->assertSame( 'marketing', $map['fb'] );
		$this->assertSame( 'marketing', $map['tiktok'] );
		$this->assertSame( 'analytics', $map['ga4'] );
		$this->assertSame( 'functional', $map['gtm'] );
	}

	/**
	 * Lists saved before ChatGPT Ads existed do not contain it; it must not
	 * become an uncategorized (always allowed) pixel.
	 */
	public function test_provider_missing_from_saved_lists_gets_its_default_category(): void {
		Functions\when( 'wp_parse_args' )->alias(
			static fn ( $args, $defaults = array() ) => array_merge( (array) $defaults, (array) $args )
		);
		Functions\when( 'get_option' )->justReturn(
			array(
				'consent_marketing_pixels'    => array( 'fb' ),
				'consent_analytics_pixels'    => array( 'ga4', 'tiktok' ),
				'consent_unclassified_pixels' => array( 'gtm' ),
			)
		);

		$map = ( new Manager() )->get_pixel_categories();

		$this->assertSame( 'marketing', $map['chatgpt'] );
		$this->assertSame( 'analytics', $map['tiktok'], 'An explicit saved category wins.' );
	}

	/**
	 * Without any consent tool, pixels fire unless "Track only with consent"
	 * is on (#38).
	 */
	public function test_no_consent_tool_allows_by_default(): void {
		Functions\when( 'has_filter' )->justReturn( false );
		$this->options( array( 'consent_required' => false ) );

		$manager = new Manager();

		$this->assertTrue( $manager->is_category_allowed( 'marketing' ) );
		$this->assertFalse( $manager->has_client_gating() );
		$this->assertSame( '', $manager->client_source() );
	}

	public function test_no_consent_tool_with_consent_required_blocks_and_gates_in_the_browser(): void {
		Functions\when( 'has_filter' )->justReturn( false );
		$this->options( array( 'consent_required' => true ) );

		$manager = new Manager();

		$this->assertFalse( $manager->is_category_allowed( 'marketing' ) );
		$this->assertFalse( $manager->is_category_allowed( 'analytics' ) );
		$this->assertTrue( $manager->is_category_allowed( 'necessary' ) );
		$this->assertTrue( $manager->has_client_gating(), 'Cache-safe: the browser gates, the HTML is the same for everyone.' );
		$this->assertSame( 'deny', $manager->client_source() );
	}

	public function test_wp_consent_api_gates_in_the_browser(): void {
		Functions\when( 'has_filter' )->justReturn( false );
		Filters\expectApplied( 'lw_pixel_consent_source' )->andReturn( Source::WP_CONSENT_API );
		$this->options( array( 'consent_required' => false ) );

		$manager = new Manager();

		$this->assertTrue( $manager->has_client_gating() );
		$this->assertSame( 'wp-consent-api', $manager->client_source() );
	}

	public function test_lw_cookie_wins_over_consent_required(): void {
		Functions\when( 'has_filter' )->justReturn( 10 );
		$this->options( array( 'consent_required' => true ) );

		$this->assertSame( 'lw-cookie', ( new Manager() )->client_source() );
	}

	/**
	 * Stub the saved options.
	 *
	 * @param array<string, mixed> $saved Saved options.
	 */
	private function options( array $saved ): void {
		Functions\when( 'wp_parse_args' )->alias(
			static fn ( $args, $defaults = array() ) => array_merge( (array) $defaults, (array) $args )
		);
		Functions\when( 'get_option' )->justReturn( $saved );
	}
}
