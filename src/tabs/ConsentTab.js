/**
 * WordPress dependencies
 */
import { SelectControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import Callout from '../components/Callout';
import FieldErrors from '../components/FieldErrors';
import Section from '../components/Section';
import SettingRow from '../components/SettingRow';
import StatusBadge from '../components/StatusBadge';
import { OptionSwitch, SwitchList } from '../components/Switches';
import { CONSENT_LISTS, categoryOf, withCategory } from '../data/consent';

/**
 * What the detected consent source means for the pixels.
 *
 * @param {Object}  props
 * @param {string}  props.source   Detected source (lw-cookie, wp-consent-api, filter, none).
 * @param {boolean} props.required Whether "Track only with consent" is on.
 */
function ConsentSourceCallout( { source, required } ) {
	if ( 'lw-cookie' === source ) {
		return (
			<Callout>
				{ __(
					'LW Cookie is active: every pixel waits until the visitor accepts its category, also on cached pages.',
					'lw-pixel'
				) }
			</Callout>
		);
	}
	if ( 'wp-consent-api' === source ) {
		return (
			<Callout>
				{ __(
					'WP Consent API detected: pixels follow the consent your cookie banner reports through it, also on cached pages. Your banner must support the WP Consent API.',
					'lw-pixel'
				) }
			</Callout>
		);
	}
	if ( 'filter' === source ) {
		return (
			<Callout>
				{ __(
					'A consent plugin decides through the lw_pixel_is_category_allowed filter.',
					'lw-pixel'
				) }
			</Callout>
		);
	}
	if ( required ) {
		return (
			<Callout tone="warning">
				{ __(
					'No consent tool detected and "Track only with consent" is on: pixels in a consent category do not load at all.',
					'lw-pixel'
				) }
			</Callout>
		);
	}
	return (
		<Callout tone="warning">
			{ __(
				'No consent tool detected: every pixel fires for every visitor. Use LW Cookie or a cookie banner that supports the WP Consent API, or turn on "Track only with consent".',
				'lw-pixel'
			) }
		</Callout>
	);
}

/**
 * Consent: which LW Cookie category each pixel waits for (stored as the
 * three consent_*_pixels lists).
 *
 * @param {Object} props
 * @param {Object} props.store Settings store.
 */
export default function ConsentTab( { store } ) {
	const { options, meta } = store.data;
	const choices = [
		{ value: 'marketing', label: __( 'Marketing', 'lw-pixel' ) },
		{ value: 'analytics', label: __( 'Analytics', 'lw-pixel' ) },
		{ value: 'functional', label: __( 'Functional', 'lw-pixel' ) },
	];
	const errors = Object.values( CONSENT_LISTS ).flatMap(
		( key ) => store.errors[ key ] || []
	);

	return (
		<>
			<ConsentSourceCallout
				source={ meta.consentSource }
				required={ !! options.consent_required }
			/>
			<Section
				title={ __( 'Without a consent banner', 'lw-pixel' ) }
				description={ __(
					'Applies when neither LW Cookie nor a banner that supports the WP Consent API is active.',
					'lw-pixel'
				) }
			>
				<SwitchList>
					<OptionSwitch
						store={ store }
						name="consent_required"
						title={ __( 'Track only with consent', 'lw-pixel' ) }
						help={ __(
							'Pixels in the marketing, analytics and functional categories do not load until a consent tool reports the visitor’s consent. Without a consent tool they never load, so only turn this on together with a consent banner.',
							'lw-pixel'
						) }
					/>
				</SwitchList>
			</Section>
			<Section
				title={ __( 'Consent categories', 'lw-pixel' ) }
				description={ __(
					'Choose the cookie category each pixel belongs to. A pixel fires only after the visitor accepts that category.',
					'lw-pixel'
				) }
			>
				<FieldErrors errors={ errors } />
				{ meta.pixels.map( ( pixel ) => {
					const current = categoryOf( options, pixel );
					const own = pixel.defaultCategory
						? choices
						: [
								...choices,
								{
									value: '',
									label: __(
										'Not gated (always fires)',
										'lw-pixel'
									),
								},
							];

					return (
						<SettingRow
							key={ pixel.id }
							title={ pixel.label }
							help={
								pixel.enabled ? null : (
									<StatusBadge status="idle">
										{ __( 'Off', 'lw-pixel' ) }
									</StatusBadge>
								)
							}
						>
							<SelectControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								label={ pixel.label }
								hideLabelFromVision
								value={ current }
								options={ own }
								onChange={ ( value ) =>
									store.setMany(
										withCategory( options, pixel.id, value )
									)
								}
							/>
						</SettingRow>
					);
				} ) }
			</Section>
		</>
	);
}
