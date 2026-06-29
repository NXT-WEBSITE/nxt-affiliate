<?php
/**
 * Frontend bootstrap.
 *
 * @package NXT_Affiliate
 */

if (! defined('ABSPATH') ) {
    exit;
}

/**
 * Class NXTAF_Frontend
 */
class NXTAF_Frontend
{


    /**
     * Registration shortcode manager.
     *
     * @var NXTAF_Registration_Shortcode
     */
    protected $registration_shortcode;

    /**
     * Constructor.
     *
     * @param NXTAF_Registration_Service $registration_service Registration service.
     * @param NXTAF_Assets               $assets               Assets manager.
     */
    public function __construct( $registration_service, $assets )
    {
        include_once NXTAF_PATH . 'frontend/pages/registration/class-nxtaf-registration-page.php';
        include_once NXTAF_PATH . 'frontend/pages/registration/class-nxtaf-registration-controller.php';

        $controller                   = new NXTAF_Registration_Controller($registration_service, $assets);
        $this->registration_shortcode = new NXTAF_Registration_Shortcode($controller);
    }

    /**
     * Register frontend hooks.
     *
     * @param  NXTAF_Loader $loader Loader instance.
     * @return void
     */
    public function register( $loader )
    {
        $this->registration_shortcode->register($loader);
    }
}
