<?php
/**
 * Main plugin composition root.
 *
 * @package NXT_Affiliate
 */

if (! defined('ABSPATH') ) {
    exit;
}

/**
 * Class NXTAF_Plugin
 */
class NXTAF_Plugin
{


    /**
     * Singleton instance.
     *
     * @var NXTAF_Plugin|null
     */
    protected static $instance = null;

    /**
     * Hook loader.
     *
     * @var NXTAF_Loader
     */
    protected $loader;

    /**
     * Whether the plugin has been booted.
     *
     * @var bool
     */
    protected $booted = false;

    /**
     * Get the singleton instance.
     *
     * @return NXTAF_Plugin
     */
    public static function get_instance()
    {
        if (null === self::$instance ) {
            self::$instance = new self();
        }

        return self::$instance;
    }

    /**
     * Constructor.
     */
    protected function __construct()
    {
        $this->loader = new NXTAF_Loader();
        $this->register_components();
    }

    /**
     * Run the plugin.
     *
     * @return void
     */
    public function run()
    {
        if ($this->booted ) {
            return;
        }

        $this->loader->run();
        $this->booted = true;
    }

    /**
     * Register plugin components.
     *
     * @return void
     */
    protected function register_components()
    {
        $assets                 = new NXTAF_Assets();
        $application_dao        = new NXTAF_Application_DAO();
        $application_validator  = new NXTAF_Application_Validator();
        $registration_validator = new NXTAF_Registration_Validator();
        $settings_validator     = new NXTAF_Settings_Validator();
        $audit_service          = new NXTAF_Audit_Service();
        $application_service    = new NXTAF_Application_Service($application_dao, $application_validator, $audit_service);
        $registration_service   = new NXTAF_Registration_Service($registration_validator, $application_service);
        $settings_service       = new NXTAF_Settings_Service($settings_validator);
        $privacy_service        = new NXTAF_Privacy_Service($application_dao);
        $admin                  = new NXTAF_Admin($application_service, $settings_service, $assets);
        $frontend               = new NXTAF_Frontend($registration_service, $assets);
        $menu                   = new NXTAF_Menu(
            $admin->get_applications_controller(),
            $admin->get_settings_controller()
        );

        $assets->register($this->loader);
        $admin->register($this->loader);
        $frontend->register($this->loader);
        $privacy_service->register($this->loader);
        $menu->register($this->loader);
    }
}
