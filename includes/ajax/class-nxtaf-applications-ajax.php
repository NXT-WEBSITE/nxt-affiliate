<?php
/**
 * AJAX endpoints for the Applications admin page.
 *
 * @package NXT_Affiliate
 */

if (! defined('ABSPATH') ) {
    exit;
}

/**
 * Class NXTAF_Applications_Ajax
 */
class NXTAF_Applications_Ajax
{


    /**
     * Application service.
     *
     * @var NXTAF_Application_Service
     */
    protected $application_service;

    /**
     * Constructor.
     *
     * @param NXTAF_Application_Service $application_service Application service.
     */
    public function __construct( $application_service )
    {
        $this->application_service = $application_service;
    }

    /**
     * Register AJAX hooks.
     *
     * @param  NXTAF_Loader $loader Loader instance.
     * @return void
     */
    public function register( $loader )
    {
        $loader->add_action('wp_ajax_nxtaf_get_application_detail', $this, 'get_application_detail');
        $loader->add_action('wp_ajax_nxtaf_update_application_status', $this, 'update_application_status');
        $loader->add_action('wp_ajax_nxtaf_save_application_note', $this, 'save_application_note');
        $loader->add_action('wp_ajax_nxtaf_save_application_columns', $this, 'save_column_preferences');
        $loader->add_action('wp_ajax_nxtaf_bulk_application_action', $this, 'bulk_action');
    }

    /**
     * Fetch the detail HTML for one application.
     *
     * @return void
     */
    public function get_application_detail()
    {
        $this->authorize_request();

        $application_id = $this->get_posted_absint('id');
        $application    = $this->application_service->get_application($application_id);

        if (empty($application) ) {
            wp_send_json_error(
                array(
                'message' => __('Application not found.', 'nxt-affiliate'),
                ),
                404
            );
        }

        ob_start();
        NXTAF_Applications_Page::render_review_panel($application);
        $html = ob_get_clean();

        wp_send_json_success(
            array(
            'html' => is_string($html) ? $html : '',
            )
        );
    }

    /**
     * Update an application status.
     *
     * @return void
     */
    public function update_application_status()
    {
        $this->authorize_request();

        $application_id = $this->get_posted_absint('id');
        $action_type    = sanitize_key($this->get_posted_string('action_type'));

        switch ( $action_type ) {
        case 'approve':
            $result = $this->application_service->approve_application($application_id);
            break;
        case 'reject':
            $result = $this->application_service->reject_application($application_id);
            break;
        case 'request_info':
            $result = $this->application_service->request_info($application_id);
            break;
        case 'block':
            $result = $this->application_service->block_application($application_id);
            break;
        default:
            $result = NXTAF_Response::error(__('Invalid action.', 'nxt-affiliate'));
            break;
        }

        $this->send_service_response($result);
    }

    /**
     * Save an admin note.
     *
     * @return void
     */
    public function save_application_note()
    {
        $this->authorize_request();

        $application_id = $this->get_posted_absint('id');
        $note           = $this->get_posted_string('note');
        $result         = $this->application_service->save_note($application_id, $note);

        $this->send_service_response($result);
    }

    /**
     * Save column preferences.
     *
     * @return void
     */
    public function save_column_preferences()
    {
        $this->authorize_request();

        $columns = $this->get_posted_array('columns');
        $result  = $this->application_service->save_column_preferences(get_current_user_id(), $columns);

        $this->send_service_response($result);
    }

    /**
     * Run a bulk action.
     *
     * @return void
     */
    public function bulk_action()
    {
        $this->authorize_request();

        $action_type = sanitize_key($this->get_posted_string('action_type'));
        $ids         = $this->get_posted_array('ids');
        $result      = $this->application_service->perform_bulk_action($action_type, $ids);

        $this->send_service_response($result);
    }

    /**
     * Validate capability and nonce.
     *
     * @return void
     */
    protected function authorize_request()
    {
        if (! current_user_can(NXTAF_Config::get_capability()) ) {
            wp_send_json_error(
                array(
                'message' => __('You are not allowed to manage applications.', 'nxt-affiliate'),
                ),
                403
            );
        }

        if (false === check_ajax_referer('nxtaf_admin_nonce', 'nonce', false) ) {
            wp_send_json_error(
                array(
                'message' => __('Security check failed. Please refresh and try again.', 'nxt-affiliate'),
                ),
                403
            );
        }
    }

    /**
     * Get an integer value from the current POST request.
     *
     * Nonce and capability are verified by authorize_request() before any
     * public handler method reads POST data.
     *
     * @param  string $key Request key.
     * @return int
     */
    protected function get_posted_absint( $key )
    {
     // phpcs:ignore WordPress.Security.NonceVerification.Missing -- Nonce verified in authorize_request() via check_ajax_referer().
        $value = isset($_POST[ $key ]) ? sanitize_text_field(wp_unslash($_POST[ $key ])) : '';

        return absint($value);
    }

    /**
     * Get a string value from the current POST request.
     *
     * Nonce and capability are verified by authorize_request() before any
     * public handler method reads POST data.
     *
     * @param  string $key Request key.
     * @return string
     */
    protected function get_posted_string( $key )
    {
     // phpcs:ignore WordPress.Security.NonceVerification.Missing -- Nonce verified in authorize_request() via check_ajax_referer().
        $value = isset($_POST[ $key ]) ? sanitize_text_field(wp_unslash($_POST[ $key ])) : '';

        return $value;
    }

    /**
     * Get an array value from the current POST request.
     *
     * Nonce and capability are verified by authorize_request() before any
     * public handler method reads POST data.
     *
     * @param  string $key Request key.
     * @return array<int|string, mixed>
     */
    protected function get_posted_array( $key )
    {
     // phpcs:disable WordPress.Security.NonceVerification.Missing
        $value = isset($_POST[ $key ]) && is_array($_POST[ $key ])
        ? array_map('sanitize_text_field', wp_unslash($_POST[ $key ]))
        : array();
     // phpcs:enable WordPress.Security.NonceVerification.Missing
        return $value;
    }

    /**
     * Send a normalized AJAX response.
     *
     * @param  array $result Service response.
     * @return void
     */
    protected function send_service_response( $result )
    {
        if (NXTAF_Response::is_success($result) ) {
            wp_send_json_success(
                array(
                'message' => $result['message'],
                'data'    => isset($result['data']) ? $result['data'] : array(),
                )
            );
        }

        wp_send_json_error(
            array(
            'message' => $result['message'],
            'errors'  => isset($result['errors']) ? $result['errors'] : array(),
            'data'    => isset($result['data']) ? $result['data'] : array(),
            ),
            400
        );
    }
}
