<?php
/**
 * Settings validation and sanitization.
 *
 * @package NXT_Affiliate
 */

if (! defined('ABSPATH') ) {
    exit;
}

/**
 * Class NXTAF_Settings_Validator
 */
class NXTAF_Settings_Validator
{


    /**
     * Sanitize a settings tab.
     *
     * @param  string $tab Raw tab key.
     * @return string
     */
    public function sanitize_tab( $tab )
    {
        $allowed_tabs = array_keys(NXTAF_Config::get_settings_tabs());
        $tab          = sanitize_key(wp_unslash((string) $tab));

        if (! in_array($tab, $allowed_tabs, true) ) {
            return 'registration';
        }

        return $tab;
    }

    /**
     * Sanitize settings for storage.
     *
     * @param  array $raw_settings      Raw settings.
     * @param  array $existing_settings Existing settings.
     * @return array<string, mixed>
     */
    public function sanitize_settings( $raw_settings, $existing_settings = array() )
    {
        $settings     = wp_parse_args(
            is_array($existing_settings) ? $existing_settings : array(),
            NXTAF_Config::get_settings_defaults()
        );
        $raw_settings = is_array($raw_settings) ? $raw_settings : array();

        if (array_key_exists('application_number_prefix', $raw_settings) ) {
            $prefix                                = NXTAF_Sanitizer::clean_text($raw_settings['application_number_prefix']);
            $settings['application_number_prefix'] = '' !== $prefix ? $prefix : NXTAF_Config::get_settings_defaults()['application_number_prefix'];
        }

        if (array_key_exists('terms_conditions_page_id', $raw_settings) ) {
            $settings['terms_conditions_page_id'] = $this->sanitize_page_id($raw_settings['terms_conditions_page_id']);
        }

        return $settings;
    }

    /**
     * Sanitize a page ID setting.
     *
     * @param  mixed $page_id Raw page ID.
     * @return int
     */
    protected function sanitize_page_id( $page_id )
    {
        $page_id = absint($page_id);

        if ($page_id < 1 ) {
            return 0;
        }

        $page = get_post($page_id);

        if (! $page || 'page' !== $page->post_type ) {
            return 0;
        }

        return $page_id;
    }
}
