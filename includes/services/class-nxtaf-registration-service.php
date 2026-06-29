<?php
/**
 * Frontend registration business logic.
 *
 * @package NXT_Affiliate
 */

if (! defined('ABSPATH') ) {
    exit;
}

/**
 * Class NXTAF_Registration_Service
 */
class NXTAF_Registration_Service
{


    /**
     * Registration validator.
     *
     * @var NXTAF_Registration_Validator
     */
    protected $validator;

    /**
     * Application service.
     *
     * @var NXTAF_Application_Service
     */
    protected $application_service;

    /**
     * Constructor.
     *
     * @param NXTAF_Registration_Validator $validator           Registration validator.
     * @param NXTAF_Application_Service    $application_service Application service.
     */
    public function __construct( $validator, $application_service )
    {
        $this->validator           = $validator;
        $this->application_service = $application_service;
    }

    /**
     * Get default form values.
     *
     * @return array<string, mixed>
     */
    public function get_default_form_values()
    {
        return array(
        'full_name'               => '',
        'email'                   => '',
        'gender'                  => '',
        'phone_number'            => '',
        'whatsapp_number'         => '',
        'website_profile_url'     => '',
        'address_line_1'          => '',
        'address_line_2'          => '',
        'town_city'               => '',
        'state_county'            => '',
        'country_region'          => '',
        'postcode_zip'            => '',
        'promotion_methods'       => array(),
        'other_promotion_details' => '',
        'other_selected'          => false,
        'terms_accepted'          => false,
        );
    }

    /**
     * Process a registration submission.
     *
     * @param  array $raw_request Raw form data.
     * @return array<string, mixed>
     */
    public function process_shortcode_submission( $raw_request )
    {
        $validation = $this->validator->validate_submission($raw_request);

        if (! NXTAF_Response::is_success($validation) ) {
            $values = isset($validation['data']['values']) && is_array($validation['data']['values'])
            ? $validation['data']['values']
            : $this->get_default_form_values();

            return NXTAF_Response::error(
                $validation['message'],
                $validation['errors'],
                array(
                'values' => $values,
                )
            );
        }

        $validated = $validation['data']['validated'];
        $payload   = $this->prepare_db_payload($validated);
        $result    = $this->application_service->create_application($payload);

        if (! NXTAF_Response::is_success($result) ) {
            return NXTAF_Response::error(
                $result['message'],
                $result['errors'],
                array(
                'values' => $validated,
                )
            );
        }

        return NXTAF_Response::success(
            $result['message'],
            array(
            'application' => $result['data']['application'],
            'values'      => $this->get_default_form_values(),
            )
        );
    }

    /**
     * Prepare a database payload from validated data.
     *
     * @param  array $validated Validated data.
     * @return array<string, mixed>
     */
    public function prepare_db_payload( $validated )
    {
        $promotion_data = array(
        'methods'        => isset($validated['promotion_methods']) ? $validated['promotion_methods'] : array(),
        'other_selected' => ! empty($validated['other_selected']),
        'other_details'  => isset($validated['other_promotion_details']) ? $validated['other_promotion_details'] : '',
        );

        return array(
        'full_name'           => isset($validated['full_name']) ? $validated['full_name'] : '',
        'username'            => '',
        'email'               => isset($validated['email']) ? $validated['email'] : '',
        'gender'              => isset($validated['gender']) ? $validated['gender'] : '',
        'website_profile_url' => isset($validated['website_profile_url']) ? $validated['website_profile_url'] : '',
        'phone_number'        => isset($validated['phone_number']) ? $validated['phone_number'] : '',
        'whatsapp_number'     => isset($validated['whatsapp_number']) ? $validated['whatsapp_number'] : '',
        'address_line_1'      => isset($validated['address_line_1']) ? $validated['address_line_1'] : '',
        'address_line_2'      => isset($validated['address_line_2']) ? $validated['address_line_2'] : '',
        'town_city'           => isset($validated['town_city']) ? $validated['town_city'] : '',
        'state_county'        => isset($validated['state_county']) ? $validated['state_county'] : '',
        'country_region'      => isset($validated['country_region']) ? $validated['country_region'] : '',
        'postcode_zip'        => isset($validated['postcode_zip']) ? $validated['postcode_zip'] : '',
        'promotion_data_json' => NXTAF_Json_Helper::encode($promotion_data),
        'custom_data_json'    => NXTAF_Json_Helper::encode(array()),
        'status'              => 'pending',
        'ip_address'          => $this->get_request_ip(),
        'user_agent'          => $this->get_request_user_agent(),
        );
    }

    /**
     * Get the current request IP address.
     *
     * REMOTE_ADDR is a server-set variable, not user-supplied input. It is
     * sanitized immediately on read as a defence-in-depth measure.
     *
     * @return string
     */
    protected function get_request_ip()
    {
     // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotValidated,WordPress.Security.ValidatedSanitizedInput.MissingUnslash -- REMOTE_ADDR is server-set; sanitized immediately below.
        $remote_address = isset($_SERVER['REMOTE_ADDR']) ? sanitize_text_field(wp_unslash($_SERVER['REMOTE_ADDR'])) : '';

        return $remote_address;
    }

    /**
     * Get the current request user agent.
     *
     * HTTP_USER_AGENT is a server-set variable populated from the request
     * header. It is sanitized immediately on read.
     *
     * @return string
     */
    protected function get_request_user_agent()
    {
     // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotValidated,WordPress.Security.ValidatedSanitizedInput.MissingUnslash -- HTTP_USER_AGENT is server-set; sanitized immediately below.
        $user_agent = isset($_SERVER['HTTP_USER_AGENT']) ? sanitize_textarea_field(wp_unslash($_SERVER['HTTP_USER_AGENT'])) : '';

        if (strlen($user_agent) > 1000 ) {
            return substr($user_agent, 0, 1000);
        }

        return $user_agent;
    }
}
