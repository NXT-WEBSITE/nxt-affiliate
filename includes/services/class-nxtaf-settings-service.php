<?php
/**
 * Plugin settings business logic.
 *
 * @package NXT_Affiliate
 */

if (! defined('ABSPATH') ) {
    exit;
}

/**
 * Class NXTAF_Settings_Service
 */
class NXTAF_Settings_Service
{


    /**
     * Settings validator.
     *
     * @var NXTAF_Settings_Validator
     */
    protected $validator;

    /**
     * Constructor.
     *
     * @param NXTAF_Settings_Validator $validator Settings validator.
     */
    public function __construct( $validator )
    {
        $this->validator = $validator;
    }

    /**
     * Get merged settings.
     *
     * @return array<string, mixed>
     */
    public function get_settings()
    {
        return NXTAF_Config::get_settings();
    }

    /**
     * Get the active settings tab.
     *
     * @param  string $tab Raw tab key.
     * @return string
     */
    public function get_active_tab( $tab )
    {
        return $this->validator->sanitize_tab($tab);
    }

    /**
     * Save settings for the current tab.
     *
     * @param  string $tab          Active tab.
     * @param  array  $raw_settings Raw settings payload.
     * @return array<string, mixed>
     */
    public function save_settings( $tab, $raw_settings )
    {
        $tab      = $this->get_active_tab($tab);
        $settings = $this->get_settings();

        switch ( $tab ) {
        case 'registration':
        default:
            $settings = $this->validator->sanitize_settings($raw_settings, $settings);
            break;
        }

        update_option(NXTAF_Config::get_settings_option_name(), $settings, false);

        return $settings;
    }
}
