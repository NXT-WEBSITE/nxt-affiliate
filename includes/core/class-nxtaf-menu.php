<?php
/**
 * Admin menu registration.
 *
 * @package NXT_Affiliate
 */

if (! defined('ABSPATH') ) {
    exit;
}

/**
 * Class NXTAF_Menu
 */
class NXTAF_Menu
{


    /**
     * Applications controller.
     *
     * @var NXTAF_Applications_Controller
     */
    protected $applications_controller;

    /**
     * Settings controller.
     *
     * @var NXTAF_Settings_Controller
     */
    protected $settings_controller;

    /**
     * Constructor.
     *
     * @param NXTAF_Applications_Controller $applications_controller Applications controller.
     * @param NXTAF_Settings_Controller     $settings_controller     Settings controller.
     */
    public function __construct( $applications_controller, $settings_controller )
    {
        $this->applications_controller = $applications_controller;
        $this->settings_controller     = $settings_controller;
    }

    /**
     * Register menu hooks.
     *
     * @param  NXTAF_Loader $loader Loader instance.
     * @return void
     */
    public function register( $loader )
    {
        $loader->add_action('admin_menu', $this, 'register_menu');
    }

    /**
     * Register plugin menus.
     *
     * @return void
     */
    public function register_menu()
    {
        $capability        = NXTAF_Config::get_capability();
        $applications_slug = NXTAF_Config::get_applications_page_slug();
        $settings_slug     = NXTAF_Config::get_settings_page_slug();

        add_menu_page(
            __('Applications', 'nxt-affiliate'),
            __('NXT Affiliate', 'nxt-affiliate'),
            $capability,
            $applications_slug,
            array( $this->applications_controller, 'render_page' ),
            'dashicons-groups',
            56
        );

        add_submenu_page(
            $applications_slug,
            __('Applications', 'nxt-affiliate'),
            __('Applications', 'nxt-affiliate'),
            $capability,
            $applications_slug,
            array( $this->applications_controller, 'render_page' )
        );

        add_submenu_page(
            $applications_slug,
            __('Settings', 'nxt-affiliate'),
            __('Settings', 'nxt-affiliate'),
            $capability,
            $settings_slug,
            array( $this->settings_controller, 'render_page' )
        );
    }
}
