<?php
/**
 * Admin bootstrap.
 *
 * @package NXT_Affiliate
 */

if (! defined('ABSPATH') ) {
    exit;
}

/**
 * Class NXTAF_Admin
 */
class NXTAF_Admin
{


    /**
     * Applications controller instance.
     *
     * @var NXTAF_Applications_Controller
     */
    protected $applications_controller;

    /**
     * Applications AJAX instance.
     *
     * @var NXTAF_Applications_Ajax
     */
    protected $applications_ajax;

    /**
     * Settings controller instance.
     *
     * @var NXTAF_Settings_Controller
     */
    protected $settings_controller;

    /**
     * Constructor.
     *
     * @param NXTAF_Application_Service $application_service Applications service.
     * @param NXTAF_Settings_Service    $settings_service    Settings service.
     * @param NXTAF_Assets              $assets              Assets manager.
     */
    public function __construct( $application_service, $settings_service, $assets )
    {
        include_once NXTAF_PATH . 'admin/pages/views/class-nxtaf-applications-page.php';
        include_once NXTAF_PATH . 'admin/pages/controllers/applications/class-nxtaf-applications-controller.php';
        include_once NXTAF_PATH . 'admin/pages/views/class-nxtaf-settings-page.php';
        include_once NXTAF_PATH . 'admin/pages/controllers/settings/class-nxtaf-settings-controller.php';

        $this->applications_controller = new NXTAF_Applications_Controller($application_service, $assets);
        $this->applications_ajax       = new NXTAF_Applications_Ajax($application_service);
        $this->settings_controller     = new NXTAF_Settings_Controller($settings_service);
    }

    /**
     * Register admin hooks.
     *
     * @param  NXTAF_Loader $loader Loader instance.
     * @return void
     */
    public function register( $loader )
    {
        $this->applications_controller->register($loader);
        $this->applications_ajax->register($loader);
        $this->settings_controller->register($loader);
    }

    /**
     * Get the applications controller.
     *
     * @return NXTAF_Applications_Controller
     */
    public function get_applications_controller()
    {
        return $this->applications_controller;
    }

    /**
     * Get the settings controller.
     *
     * @return NXTAF_Settings_Controller
     */
    public function get_settings_controller()
    {
        return $this->settings_controller;
    }
}
