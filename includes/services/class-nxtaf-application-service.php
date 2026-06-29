<?php
/**
 * Applications business logic.
 *
 * @package NXT_Affiliate
 */

if (! defined('ABSPATH') ) {
    exit;
}

/**
 * Class NXTAF_Application_Service
 */
class NXTAF_Application_Service
{


    /**
     * Applications DAO.
     *
     * @var NXTAF_Application_DAO
     */
    protected $application_dao;

    /**
     * Applications validator.
     *
     * @var NXTAF_Application_Validator
     */
    protected $validator;

    /**
     * Audit service.
     *
     * @var NXTAF_Audit_Service
     */
    protected $audit_service;

    /**
     * Constructor.
     *
     * @param NXTAF_Application_DAO       $application_dao DAO instance.
     * @param NXTAF_Application_Validator $validator       Validator instance.
     * @param NXTAF_Audit_Service         $audit_service   Audit service.
     */
    public function __construct( $application_dao, $validator, $audit_service )
    {
        $this->application_dao = $application_dao;
        $this->validator       = $validator;
        $this->audit_service   = $audit_service;
    }

    /**
     * Create a new application.
     *
     * @param  array $data Application payload.
     * @return array<string, mixed>
     */
    public function create_application( $data )
    {
        $timestamp = NXTAF_Datetime_Helper::get_current_utc_mysql();
        $payload   = wp_parse_args(
            $data,
            array(
            'application_number'  => $this->generate_temporary_application_number(),
            'applied_date'        => $timestamp,
            'username'            => '',
            'promotion_data_json' => NXTAF_Json_Helper::encode(
                array(
                'methods'        => array(),
                'other_selected' => false,
                'other_details'  => '',
                    )
            ),
            'custom_data_json'    => NXTAF_Json_Helper::encode(array()),
            'status'              => 'pending',
            'admin_notes'         => '',
            'created_at'          => $timestamp,
            'updated_at'          => $timestamp,
            )
        );

        if (! empty($payload['email']) ) {
            $existing = $this->application_dao->get_application_by_email($payload['email']);

            if (! empty($existing) ) {
                return NXTAF_Response::error(
                    __('An application already exists for this email address.', 'nxt-affiliate'),
                    array(
                    'email' => __('This email address has already been used for an affiliate application.', 'nxt-affiliate'),
                    )
                );
            }
        }

        $application_id = $this->application_dao->insert_application($payload);

        if (! $application_id ) {
            if (! empty($payload['email']) ) {
                $existing = $this->application_dao->get_application_by_email($payload['email']);

                if (! empty($existing) ) {
                    return NXTAF_Response::error(
                        __('An application already exists for this email address.', 'nxt-affiliate'),
                        array(
                        'email' => __('This email address has already been used for an affiliate application.', 'nxt-affiliate'),
                        )
                    );
                }
            }

            return NXTAF_Response::error(
                __('We could not save the application right now. Please try again.', 'nxt-affiliate'),
                array(
                'form' => __('Database insert failed.', 'nxt-affiliate'),
                )
            );
        }

        $this->application_dao->update_application(
            $application_id,
            array(
            'application_number' => $this->format_application_number($application_id),
            'updated_at'         => $timestamp,
            )
        );

        $application = $this->get_application($application_id);

        if (empty($application) ) {
            return NXTAF_Response::error(
                __('The application was saved, but we could not load it afterwards.', 'nxt-affiliate')
            );
        }

        $this->audit_service->application_submitted($application);

        return NXTAF_Response::success(
            sprintf(
            /* translators: %s: application number */
                __('Your application has been submitted successfully. Application number: %s.', 'nxt-affiliate'),
                isset($application['application_number']) ? $application['application_number'] : ''
            ),
            array(
            'application' => $application,
            )
        );
    }

    /**
     * Approve an application.
     *
     * @param  int $application_id Application ID.
     * @return array<string, mixed>
     */
    public function approve_application( $application_id )
    {
        return $this->transition_application_status($application_id, 'approved', 'application_approved');
    }

    /**
     * Reject an application.
     *
     * @param  int $application_id Application ID.
     * @return array<string, mixed>
     */
    public function reject_application( $application_id )
    {
        return $this->transition_application_status($application_id, 'rejected', 'application_rejected');
    }

    /**
     * Block an application.
     *
     * @param  int $application_id Application ID.
     * @return array<string, mixed>
     */
    public function block_application( $application_id )
    {
        return $this->transition_application_status($application_id, 'blocked', 'application_blocked');
    }

    /**
     * Move an application to Pending Info.
     *
     * @param  int $application_id Application ID.
     * @return array<string, mixed>
     */
    public function request_info( $application_id )
    {
        return $this->transition_application_status($application_id, 'pending_info', 'application_info_requested');
    }

    /**
     * Save an admin note.
     *
     * @param  int    $application_id Application ID.
     * @param  string $note           Note text.
     * @return array<string, mixed>
     */
    public function save_note( $application_id, $note )
    {
        $id_validation = $this->validator->validate_application_id($application_id);

        if (! NXTAF_Response::is_success($id_validation) ) {
            return $id_validation;
        }

        $note_validation = $this->validator->validate_note($note);

        if (! NXTAF_Response::is_success($note_validation) ) {
            return $note_validation;
        }

        $application = $this->application_dao->get_application($id_validation['data']['id']);

        if (empty($application) ) {
            return NXTAF_Response::error(__('Application not found.', 'nxt-affiliate'));
        }

        $updated = $this->application_dao->update_application(
            $id_validation['data']['id'],
            array(
            'admin_notes' => $note_validation['data']['note'],
            'updated_at'  => NXTAF_Datetime_Helper::get_current_utc_mysql(),
            )
        );

        if (! $updated ) {
            return NXTAF_Response::error(__('The admin note could not be saved.', 'nxt-affiliate'));
        }

        $application = $this->get_application($id_validation['data']['id']);
        $this->audit_service->application_note_updated($application);

        return NXTAF_Response::success(
            __('Admin note saved.', 'nxt-affiliate'),
            array(
            'application' => $application,
            )
        );
    }

    /**
     * Delete an application.
     *
     * @param  int $application_id Application ID.
     * @return array<string, mixed>
     */
    public function delete_application( $application_id )
    {
        $id_validation = $this->validator->validate_application_id($application_id);

        if (! NXTAF_Response::is_success($id_validation) ) {
            return $id_validation;
        }

        $application = $this->application_dao->get_application($id_validation['data']['id']);

        if (empty($application) ) {
            return NXTAF_Response::error(__('Application not found.', 'nxt-affiliate'));
        }

        if (! $this->application_dao->delete_application($id_validation['data']['id']) ) {
            return NXTAF_Response::error(__('The application could not be deleted.', 'nxt-affiliate'));
        }

        return NXTAF_Response::success(__('Application deleted.', 'nxt-affiliate'));
    }

    /**
     * Perform a bulk action.
     *
     * @param  string $action          Action key.
     * @param  array  $application_ids Application IDs.
     * @return array<string, mixed>
     */
    public function perform_bulk_action( $action, $application_ids )
    {
        $validation = $this->validator->validate_bulk_action($action, $application_ids);

        if (! NXTAF_Response::is_success($validation) ) {
            return $validation;
        }

        $processed = 0;
        $errors    = array();

        foreach ( $validation['data']['ids'] as $application_id ) {
            switch ( $validation['data']['action'] ) {
            case 'approve':
                $result = $this->approve_application($application_id);
                break;
            case 'reject':
                $result = $this->reject_application($application_id);
                break;
            case 'request_info':
                $result = $this->request_info($application_id);
                break;
            case 'block':
                $result = $this->block_application($application_id);
                break;
            case 'delete':
                $result = $this->delete_application($application_id);
                break;
            default:
                $result = NXTAF_Response::error(__('Invalid action.', 'nxt-affiliate'));
                break;
            }

            if (NXTAF_Response::is_success($result) ) {
                ++$processed;
                continue;
            }

            $errors[ $application_id ] = $result['message'];
        }

        if (0 === $processed ) {
            return NXTAF_Response::error(__('No applications were updated.', 'nxt-affiliate'), $errors);
        }

        if ('delete' === $validation['data']['action'] ) {
            /* translators: %d: number of applications deleted. */
            $message = _n('%d application deleted.', '%d applications deleted.', $processed, 'nxt-affiliate');
        } else {
            /* translators: %d: number of applications updated. */
            $message = _n('%d application updated.', '%d applications updated.', $processed, 'nxt-affiliate');
        }

        return NXTAF_Response::success(
            sprintf($message, $processed),
            array(
            'processed' => $processed,
            'errors'    => $errors,
            )
        );
    }

    /**
     * Prepare list query arguments.
     *
     * @param  array $raw_input Raw input.
     * @return array<string, mixed>
     */
    public function prepare_list_query_args( $raw_input )
    {
        $args = $this->validator->validate_list_args($raw_input);

        $args['date_from_utc'] = ! empty($args['date_from'])
        ? NXTAF_Datetime_Helper::local_date_to_utc_boundary($args['date_from'], 'start')
        : '';
        $args['date_to_utc']   = ! empty($args['date_to'])
        ? NXTAF_Datetime_Helper::local_date_to_utc_boundary($args['date_to'], 'end')
        : '';

        return $args;
    }

    /**
     * Get paginated applications.
     *
     * @param  array $args Query args.
     * @return array<string, mixed>
     */
    public function get_applications( $args )
    {
        $list = $this->application_dao->get_applications($args);

        foreach ( $list['items'] as $index => $application ) {
            $list['items'][ $index ] = $this->hydrate_application($application);
        }

        return $list;
    }

    /**
     * Get one hydrated application.
     *
     * @param  int $application_id Application ID.
     * @return array<string, mixed>|null
     */
    public function get_application( $application_id )
    {
        $validation = $this->validator->validate_application_id($application_id);

        if (! NXTAF_Response::is_success($validation) ) {
            return null;
        }

        $application = $this->application_dao->get_application($validation['data']['id']);

        if (empty($application) ) {
            return null;
        }

        return $this->hydrate_application($application);
    }

    /**
     * Count applications by status.
     *
     * @return array<string, int>
     */
    public function count_applications_by_status()
    {
        return $this->application_dao->count_applications_by_status();
    }

    /**
     * Get saved column preferences.
     *
     * @param  int $user_id User ID.
     * @return string[]
     */
    public function get_column_preferences( $user_id )
    {
        $user_id = absint($user_id);

        if ($user_id < 1 ) {
            return NXTAF_Config::get_default_visible_columns();
        }

        $columns = get_user_meta($user_id, NXTAF_Config::get_user_meta_key('applications_visible_columns'), true);

        if (! is_array($columns) ) {
            return NXTAF_Config::get_default_visible_columns();
        }

        return $this->validator->sanitize_columns($columns);
    }

    /**
     * Save column preferences.
     *
     * @param  int   $user_id User ID.
     * @param  array $columns Columns.
     * @return array<string, mixed>
     */
    public function save_column_preferences( $user_id, $columns )
    {
        $user_id = absint($user_id);

        if ($user_id < 1 ) {
            return NXTAF_Response::error(__('User not found.', 'nxt-affiliate'));
        }

        $columns = $this->validator->sanitize_columns($columns);

        update_user_meta($user_id, NXTAF_Config::get_user_meta_key('applications_visible_columns'), $columns);

        return NXTAF_Response::success(
            __('Column preferences saved.', 'nxt-affiliate'),
            array(
            'columns' => $columns,
            )
        );
    }

    /**
     * Hydrate an application for display.
     *
     * @param  array $application Raw record.
     * @return array<string, mixed>
     */
    protected function hydrate_application( $application )
    {
        $promotion_data = NXTAF_Json_Helper::decode(
            isset($application['promotion_data_json']) ? $application['promotion_data_json'] : '',
            array(
            'methods'        => array(),
            'other_selected' => false,
            'other_details'  => '',
            )
        );
        $custom_data    = NXTAF_Json_Helper::decode(
            isset($application['custom_data_json']) ? $application['custom_data_json'] : '',
            array()
        );
        $allowed        = array_keys(NXTAF_Config::get_promotion_methods());

        $promotion_data['methods']        = isset($promotion_data['methods']) && is_array($promotion_data['methods'])
        ? array_values(array_intersect($promotion_data['methods'], $allowed))
        : array();
        $promotion_data['other_selected'] = ! empty($promotion_data['other_selected']);
        $promotion_data['other_details']  = isset($promotion_data['other_details']) ? sanitize_textarea_field($promotion_data['other_details']) : '';

        $application['status_label']        = NXTAF_Config::get_status_label(isset($application['status']) ? $application['status'] : '');
        $application['gender_label']        = NXTAF_Config::get_gender_label(isset($application['gender']) ? $application['gender'] : '');
        $application['promotion_data']      = $promotion_data;
        $application['custom_data']         = $custom_data;
        $application['promotion_summary']   = $this->build_promotion_summary($promotion_data);
        $application['custom_data_preview'] = NXTAF_Json_Helper::preview(isset($application['custom_data_json']) ? $application['custom_data_json'] : '{}');

        return $application;
    }

    /**
     * Build a short promotion summary.
     *
     * @param  array $promotion_data Promotion data.
     * @return string
     */
    protected function build_promotion_summary( $promotion_data )
    {
        $labels    = NXTAF_Config::get_promotion_methods();
        $summaries = array();

        if (! empty($promotion_data['methods']) && is_array($promotion_data['methods']) ) {
            foreach ( $promotion_data['methods'] as $method ) {
                if (isset($labels[ $method ]) ) {
                    $summaries[] = $labels[ $method ];
                }
            }
        }

        if (empty($summaries) ) {
            return __('No promotion methods selected.', 'nxt-affiliate');
        }

        return implode(', ', $summaries);
    }

    /**
     * Transition an application to a new status.
     *
     * @param  int    $application_id Application ID.
     * @param  string $new_status     New status.
     * @param  string $audit_method   Audit method.
     * @return array<string, mixed>
     */
    protected function transition_application_status( $application_id, $new_status, $audit_method )
    {
        $id_validation = $this->validator->validate_application_id($application_id);

        if (! NXTAF_Response::is_success($id_validation) ) {
            return $id_validation;
        }

        $application = $this->application_dao->get_application($id_validation['data']['id']);

        if (empty($application) ) {
            return NXTAF_Response::error(__('Application not found.', 'nxt-affiliate'));
        }

        $status_validation = $this->validator->validate_status_transition($application['status'], $new_status);

        if (! NXTAF_Response::is_success($status_validation) ) {
            return $status_validation;
        }

        if (! empty($status_validation['data']['noop']) ) {
            return NXTAF_Response::success(
                $status_validation['message'],
                array(
                'application' => $this->hydrate_application($application),
                )
            );
        }

        $updated = $this->application_dao->update_application(
            $id_validation['data']['id'],
            array(
            'status'     => $new_status,
            'updated_at' => NXTAF_Datetime_Helper::get_current_utc_mysql(),
            )
        );

        if (! $updated ) {
            return NXTAF_Response::error(__('The application status could not be updated.', 'nxt-affiliate'));
        }

        $application = $this->get_application($id_validation['data']['id']);

        if ($application && method_exists($this->audit_service, $audit_method) ) {
            $this->audit_service->{$audit_method}($application);
        }

        return NXTAF_Response::success(
            sprintf(
            /* translators: %s: status label */
                __('Application updated to %s.', 'nxt-affiliate'),
                NXTAF_Config::get_status_label($new_status)
            ),
            array(
            'application' => $application,
            )
        );
    }

    /**
     * Format the final application number.
     *
     * @param  int $application_id Application ID.
     * @return string
     */
    protected function format_application_number( $application_id )
    {
        $padding = max(1, NXTAF_Config::get_application_number_padding());
        return NXTAF_Config::get_application_number_prefix() . str_pad((string) absint($application_id), $padding, '0', STR_PAD_LEFT);
    }

    /**
     * Generate a temporary unique application number.
     *
     * @return string
     */
    protected function generate_temporary_application_number()
    {
        return 'TEMP-' . gmdate('YmdHis') . '-' . wp_generate_password(6, false, false);
    }
}
