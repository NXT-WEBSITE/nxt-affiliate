<?php
/**
 * Asset registration and enqueueing.
 *
 * @package NXT_Affiliate
 */

if (! defined('ABSPATH') ) {
    exit;
}

/**
 * Class NXTAF_Assets
 */
class NXTAF_Assets
{


    /**
     * Register shared asset hooks.
     *
     * @param  NXTAF_Loader $loader Loader instance.
     * @return void
     */
    public function register( $loader )
    {
        $loader->add_action('admin_enqueue_scripts', $this, 'register_admin_assets', 5);
        $loader->add_action('wp_enqueue_scripts', $this, 'register_frontend_assets', 5);
    }

    /**
     * Register admin assets.
     *
     * @return void
     */
    public function register_admin_assets()
    {
        wp_register_style(
            'nxtaf-applications',
            NXTAF_URL . 'assets/admin/css/nxtaf-applications.css',
            array(),
            NXTAF_VERSION
        );

        wp_register_script(
            'nxtaf-applications',
            NXTAF_URL . 'assets/admin/js/nxtaf-applications.js',
            array( 'jquery' ),
            NXTAF_VERSION,
            true
        );
    }

    /**
     * Register frontend assets.
     *
     * @return void
     */
    public function register_frontend_assets()
    {
        wp_register_style(
            'nxtaf-registration',
            NXTAF_URL . 'assets/frontend/css/nxtaf-registration.css',
            array(),
            NXTAF_VERSION
        );

        wp_register_script(
            'nxtaf-registration',
            NXTAF_URL . 'assets/frontend/js/nxtaf-registration.js',
            array( 'jquery' ),
            NXTAF_VERSION,
            true
        );
    }

    /**
     * Enqueue applications admin assets.
     *
     * @return void
     */
    public function enqueue_admin_applications_assets()
    {
        $this->register_admin_assets();

        wp_enqueue_style('nxtaf-applications');
        wp_enqueue_script('nxtaf-applications');

        wp_localize_script(
            'nxtaf-applications',
            'nxtafApplications',
            array(
            'ajaxUrl'        => admin_url('admin-ajax.php'),
            'nonce'          => wp_create_nonce('nxtaf_admin_nonce'),
            'pageSlug'       => NXTAF_Config::get_applications_page_slug(),
            'defaultColumns' => NXTAF_Config::get_default_visible_columns(),
            'confirmations'  => array(
            'approve'      => __('Approve the selected application(s)?', 'nxt-affiliate'),
            'reject'       => __('Reject the selected application(s)?', 'nxt-affiliate'),
            'request_info' => __('Move the selected application(s) to Pending Info?', 'nxt-affiliate'),
            'block'        => __('Block the selected application(s)?', 'nxt-affiliate'),
            'delete'       => __('Delete the selected application(s)? This cannot be undone.', 'nxt-affiliate'),
            ),
            'strings'        => array(
                    'selectAction' => __('Select an action first.', 'nxt-affiliate'),
                    'selectStatus' => __('Select a status action first.', 'nxt-affiliate'),
                    'selectRows'   => __('Select at least one application.', 'nxt-affiliate'),
                    'loading'      => __('Loading...', 'nxt-affiliate'),
                    'saving'       => __('Saving...', 'nxt-affiliate'),
                    'reviewFailed' => __('We could not load the application details.', 'nxt-affiliate'),
                    'actionFailed' => __('The requested action could not be completed.', 'nxt-affiliate'),
                    'columnsSaved' => __('Column preferences saved.', 'nxt-affiliate'),
                    'noteSaved'    => __('Admin note saved.', 'nxt-affiliate'),
            ),
            )
        );
    }

    /**
     * Enqueue registration frontend assets.
     *
     * @return void
     */
    public function enqueue_registration_assets()
    {
        $this->register_frontend_assets();

        wp_enqueue_style('nxtaf-registration');
        wp_enqueue_script('nxtaf-registration');

        wp_localize_script(
            'nxtaf-registration',
            'nxtafRegistration',
            array(
            'strings' => array(
            'required'        => __('This field is required.', 'nxt-affiliate'),
            'email'           => __('Enter a valid email address.', 'nxt-affiliate'),
            'url'             => __('Enter a valid website or profile URL.', 'nxt-affiliate'),
            'promotionMethod' => __('Select at least one promotion method.', 'nxt-affiliate'),
            'otherDetails'    => __('Please describe your other promotion methods.', 'nxt-affiliate'),
            'terms'           => __('You must accept the terms and conditions.', 'nxt-affiliate'),
            'submitting'      => __('Submitting...', 'nxt-affiliate'),
            ),
            )
        );
    }
}
