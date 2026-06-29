<?php
/**
 * Shared plugin configuration.
 *
 * @package NXT_Affiliate
 */

if (! defined('ABSPATH') ) {
    exit;
}

/**
 * Class NXTAF_Config
 */
class NXTAF_Config
{


    /**
     * Get the text domain.
     *
     * @return string
     */
    public static function get_text_domain()
    {
        return 'nxt-affiliate';
    }

    /**
     * Get the management capability.
     *
     * @return string
     */
    public static function get_capability()
    {
        return (string) apply_filters('nxtaf_manage_capability', 'manage_options');
    }

    /**
     * Get the top-level admin page slug.
     *
     * @return string
     */
    public static function get_admin_page_slug()
    {
        return self::get_applications_page_slug();
    }

    /**
     * Get the applications page slug.
     *
     * @return string
     */
    public static function get_applications_page_slug()
    {
        return 'nxtaf-applications';
    }

    /**
     * Get the settings page slug.
     *
     * @return string
     */
    public static function get_settings_page_slug()
    {
        return 'nxtaf-settings';
    }

    /**
     * Get application statuses.
     *
     * @return array<string, string>
     */
    public static function get_application_statuses()
    {
        return array(
        'pending'      => __('Pending', 'nxt-affiliate'),
        'pending_info' => __('Pending Info', 'nxt-affiliate'),
        'approved'     => __('Approved', 'nxt-affiliate'),
        'rejected'     => __('Rejected', 'nxt-affiliate'),
        'blocked'      => __('Blocked', 'nxt-affiliate'),
        );
    }

    /**
     * Get a label for a status key.
     *
     * @param  string $status Status key.
     * @return string
     */
    public static function get_status_label( $status )
    {
        $statuses = self::get_application_statuses();
        return isset($statuses[ $status ]) ? $statuses[ $status ] : __('Unknown', 'nxt-affiliate');
    }

    /**
     * Get gender options.
     *
     * @return array<string, string>
     */
    public static function get_gender_options()
    {
        return array(
        'female'            => __('Female', 'nxt-affiliate'),
        'male'              => __('Male', 'nxt-affiliate'),
        'non_binary'        => __('Non-binary', 'nxt-affiliate'),
        'prefer_not_to_say' => __('Prefer not to say', 'nxt-affiliate'),
        'other'             => __('Other', 'nxt-affiliate'),
        );
    }

    /**
     * Get a label for a gender key.
     *
     * @param  string $gender Gender key.
     * @return string
     */
    public static function get_gender_label( $gender )
    {
        $genders = self::get_gender_options();
        return isset($genders[ $gender ]) ? $genders[ $gender ] : __('Not provided', 'nxt-affiliate');
    }

    /**
     * Get promotion methods.
     *
     * @return array<string, string>
     */
    public static function get_promotion_methods()
    {
        return array(
        'youtube_videos'     => __('YouTube Videos', 'nxt-affiliate'),
        'social_media'       => __('Social Media', 'nxt-affiliate'),
        'blog_posts'         => __('Blog Posts', 'nxt-affiliate'),
        'email_marketing'    => __('Email Marketing', 'nxt-affiliate'),
        'communities_forums' => __('Communities / Forums', 'nxt-affiliate'),
        'podcasts'           => __('Podcasts', 'nxt-affiliate'),
        'paid_ads'           => __('Paid Ads', 'nxt-affiliate'),
        'other'              => __('Other', 'nxt-affiliate'),
        );
    }

    /**
     * Get applications list columns.
     *
     * @return array<string, string>
     */
    public static function get_available_columns()
    {
        return array(
        'application_number'  => __('Application ID', 'nxt-affiliate'),
        'applied_date'        => __('Applied Date', 'nxt-affiliate'),
        'full_name'           => __('Applicant Name', 'nxt-affiliate'),
        'username'            => __('Username', 'nxt-affiliate'),
        'email'               => __('Email', 'nxt-affiliate'),
        'gender'              => __('Gender', 'nxt-affiliate'),
        'website_profile_url' => __('Website / Profile URL', 'nxt-affiliate'),
        'country_region'      => __('Country / Region', 'nxt-affiliate'),
        'phone_number'        => __('Phone Number', 'nxt-affiliate'),
        'whatsapp_number'     => __('WhatsApp Number', 'nxt-affiliate'),
        'address_line_1'      => __('Address Line 1', 'nxt-affiliate'),
        'address_line_2'      => __('Address Line 2', 'nxt-affiliate'),
        'town_city'           => __('Town / City', 'nxt-affiliate'),
        'state_county'        => __('State / County', 'nxt-affiliate'),
        'postcode_zip'        => __('Postcode / ZIP', 'nxt-affiliate'),
        'promotion_summary'   => __('Promotion Summary', 'nxt-affiliate'),
        'status'              => __('Status', 'nxt-affiliate'),
        'actions'             => __('Actions', 'nxt-affiliate'),
        );
    }

    /**
     * Get default visible columns.
     *
     * @return string[]
     */
    public static function get_default_visible_columns()
    {
        return array(
        'application_number',
        'applied_date',
        'full_name',
        'username',
        'email',
        'gender',
        'website_profile_url',
        'country_region',
        'status',
        'actions',
        );
    }

    /**
     * Get bulk actions.
     *
     * @return array<string, string>
     */
    public static function get_bulk_actions()
    {
        return array(
        'approve'      => __('Approve', 'nxt-affiliate'),
        'reject'       => __('Reject', 'nxt-affiliate'),
        'request_info' => __('Request Info', 'nxt-affiliate'),
        'block'        => __('Block', 'nxt-affiliate'),
        'delete'       => __('Delete', 'nxt-affiliate'),
        );
    }

    /**
     * Get settings tabs.
     *
     * @return array<string, string>
     */
    public static function get_settings_tabs()
    {
        return array(
        'registration' => __('Registration', 'nxt-affiliate'),
        );
    }

    /**
     * Get the settings option name.
     *
     * @return string
     */
    public static function get_settings_option_name()
    {
        return 'nxtaf_settings';
    }

    /**
     * Get settings defaults.
     *
     * @return array<string, mixed>
     */
    public static function get_settings_defaults()
    {
        return array(
        'application_number_prefix' => 'APP-',
        'terms_conditions_page_id'  => 0,
        );
    }

    /**
     * Get merged plugin settings.
     *
     * @return array<string, mixed>
     */
    public static function get_settings()
    {
        $settings = get_option(self::get_settings_option_name(), array());
        $settings = is_array($settings) ? $settings : array();

        return wp_parse_args($settings, self::get_settings_defaults());
    }

    /**
     * Get the application number prefix.
     *
     * @return string
     */
    public static function get_application_number_prefix()
    {
        $settings = self::get_settings();
        $prefix   = 'APP-';

        if (! empty($settings['application_number_prefix']) ) {
            $prefix = sanitize_text_field($settings['application_number_prefix']);
        }

        return (string) apply_filters('nxtaf_application_number_prefix', $prefix);
    }

    /**
     * Get the application number padding length.
     *
     * @return int
     */
    public static function get_application_number_padding()
    {
        return (int) apply_filters('nxtaf_application_number_padding', 6);
    }

    /**
     * Get list items per page.
     *
     * @return int
     */
    public static function get_applications_per_page()
    {
        return (int) apply_filters('nxtaf_applications_per_page', 20);
    }

    /**
     * Get the configured terms page ID.
     *
     * @return int
     */
    public static function get_terms_conditions_page_id()
    {
        $settings = self::get_settings();
        return isset($settings['terms_conditions_page_id']) ? absint($settings['terms_conditions_page_id']) : 0;
    }

    /**
     * Get the configured terms page URL.
     *
     * @return string
     */
    public static function get_terms_conditions_page_url()
    {
        $page_id = self::get_terms_conditions_page_id();

        if ($page_id < 1 || 'page' !== get_post_type($page_id) || 'publish' !== get_post_status($page_id) ) {
            return '';
        }

        $page_url = get_permalink($page_id);
        return $page_url ? (string) $page_url : '';
    }

    /**
     * Get a namespaced user-meta key.
     *
     * @param  string $suffix Meta key suffix.
     * @return string
     */
    public static function get_user_meta_key( $suffix )
    {
        return 'nxtaf_' . sanitize_key($suffix);
    }
}
