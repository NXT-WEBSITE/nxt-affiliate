<?php
/**
 * Registration shortcode controller.
 *
 * @package NXT_Affiliate
 */

if (! defined('ABSPATH') ) {
    exit;
}

/**
 * Class NXTAF_Registration_Controller
 */
class NXTAF_Registration_Controller
{


    /**
     * Registration service.
     *
     * @var NXTAF_Registration_Service
     */
    protected $registration_service;

    /**
     * Assets manager.
     *
     * @var NXTAF_Assets
     */
    protected $assets;

    /**
     * Constructor.
     *
     * @param NXTAF_Registration_Service $registration_service Registration service.
     * @param NXTAF_Assets               $assets               Assets manager.
     */
    public function __construct( $registration_service, $assets )
    {
        $this->registration_service = $registration_service;
        $this->assets               = $assets;
    }

    /**
     * Render the registration shortcode.
     *
     * @param  array  $atts          Shortcode attributes.
     * @param  string $content       Shortcode content.
     * @param  string $shortcode_tag Shortcode tag.
     * @return string
     */
    public function render( $atts = array(), $content = null, $shortcode_tag = '' )
    {
        unset($atts, $content, $shortcode_tag);

        $this->assets->enqueue_registration_assets();

        $view_data = array(
        'message'           => '',
        'errors'            => array(),
        'success'           => false,
        'values'            => $this->registration_service->get_default_form_values(),
        'gender_options'    => NXTAF_Config::get_gender_options(),
        'promotion_methods' => NXTAF_Config::get_promotion_methods(),
        'terms_page_url'    => NXTAF_Config::get_terms_conditions_page_url(),
        );

        if ($this->is_form_submission() ) {
            $result = $this->registration_service->process_shortcode_submission($this->get_form_submission_data());

            $view_data['message'] = isset($result['message']) ? $result['message'] : '';
            $view_data['success'] = NXTAF_Response::is_success($result);
            $view_data['errors']  = isset($result['errors']) && is_array($result['errors']) ? $result['errors'] : array();

            if (isset($result['data']['values']) && is_array($result['data']['values']) ) {
                $view_data['values'] = $result['data']['values'];
            }
        }

        ob_start();
        NXTAF_Registration_Page::render($view_data);
        return (string) ob_get_clean();
    }

    /**
     * Determine whether the current request is a registration submission.
     *
     * Performs an early nonce check so that POST data is only read after the
     * submission is confirmed to be both intentional and unexpired. The full
     * nonce verification with error messaging is also carried out inside
     * NXTAF_Registration_Validator::validate_submission().
     *
     * @return bool
     */
    protected function is_form_submission()
    {
     // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotValidated,WordPress.Security.ValidatedSanitizedInput.MissingUnslash,WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- REQUEST_METHOD contains no user-supplied data; it is a server-set variable.
        if ('POST' !== strtoupper(isset($_SERVER['REQUEST_METHOD']) ? $_SERVER['REQUEST_METHOD'] : '') ) {
            return false;
        }

     // phpcs:ignore WordPress.Security.NonceVerification.Missing -- Nonce is verified immediately below via wp_verify_nonce().
        $action = isset($_POST['nxtaf_registration_action']) ? sanitize_key(wp_unslash($_POST['nxtaf_registration_action'])) : '';

        if ('submit' !== $action ) {
            return false;
        }

        // Verify the nonce before any further POST data is read.
     // phpcs:ignore WordPress.Security.NonceVerification.Missing -- Nonce IS verified here.
        $nonce = isset($_POST['nxtaf_registration_nonce']) ? sanitize_text_field(wp_unslash($_POST['nxtaf_registration_nonce'])) : '';

        return (bool) wp_verify_nonce($nonce, 'nxtaf_registration_submit');
    }

    /**
     * Get the current registration form submission data.
     *
     * Only called after is_form_submission() has confirmed the request is a
     * valid, nonce-verified POST submission.
     *
     * @return array<string, mixed>
     */
    protected function get_form_submission_data()
    {
        // Nonce was already verified in is_form_submission(); reading POST data here is safe.
     // phpcs:disable WordPress.Security.NonceVerification.Missing
        return array(
        'nxtaf_registration_action' => isset($_POST['nxtaf_registration_action']) ? sanitize_key(wp_unslash($_POST['nxtaf_registration_action'])) : '',
        'nxtaf_registration_nonce'  => isset($_POST['nxtaf_registration_nonce']) ? sanitize_text_field(wp_unslash($_POST['nxtaf_registration_nonce'])) : '',
        'full_name'                 => isset($_POST['full_name']) ? sanitize_text_field(wp_unslash($_POST['full_name'])) : '',
        'email'                     => isset($_POST['email']) ? sanitize_email(wp_unslash($_POST['email'])) : '',
        'gender'                    => isset($_POST['gender']) ? sanitize_key(wp_unslash($_POST['gender'])) : '',
        'phone_number'              => isset($_POST['phone_number']) ? sanitize_text_field(wp_unslash($_POST['phone_number'])) : '',
        'whatsapp_number'           => isset($_POST['whatsapp_number']) ? sanitize_text_field(wp_unslash($_POST['whatsapp_number'])) : '',
        'website_profile_url'       => isset($_POST['website_profile_url']) ? sanitize_text_field(wp_unslash($_POST['website_profile_url'])) : '',
        'address_line_1'            => isset($_POST['address_line_1']) ? sanitize_text_field(wp_unslash($_POST['address_line_1'])) : '',
        'address_line_2'            => isset($_POST['address_line_2']) ? sanitize_text_field(wp_unslash($_POST['address_line_2'])) : '',
        'town_city'                 => isset($_POST['town_city']) ? sanitize_text_field(wp_unslash($_POST['town_city'])) : '',
        'state_county'              => isset($_POST['state_county']) ? sanitize_text_field(wp_unslash($_POST['state_county'])) : '',
        'country_region'            => isset($_POST['country_region']) ? sanitize_text_field(wp_unslash($_POST['country_region'])) : '',
        'postcode_zip'              => isset($_POST['postcode_zip']) ? sanitize_text_field(wp_unslash($_POST['postcode_zip'])) : '',
        'promotion_methods'         => isset($_POST['promotion_methods']) && is_array($_POST['promotion_methods'])
        ? array_map('sanitize_key', wp_unslash($_POST['promotion_methods']))
        : array(),
        'other_promotion_details'   => isset($_POST['other_promotion_details']) ? sanitize_textarea_field(wp_unslash($_POST['other_promotion_details'])) : '',
        'terms_accepted'            => isset($_POST['terms_accepted']) ? sanitize_text_field(wp_unslash($_POST['terms_accepted'])) : '',
        );
     // phpcs:enable WordPress.Security.NonceVerification.Missing
    }
}
