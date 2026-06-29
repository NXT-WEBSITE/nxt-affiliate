<?php
/**
 * Privacy tools integration.
 *
 * @package NXT_Affiliate
 */

if (! defined('ABSPATH') ) {
    exit;
}

/**
 * Class NXTAF_Privacy_Service
 */
class NXTAF_Privacy_Service
{


    /**
     * Export/erase batch size.
     *
     * @var int
     */
    const BATCH_SIZE = 50;

    /**
     * Applications DAO.
     *
     * @var NXTAF_Application_DAO
     */
    protected $application_dao;

    /**
     * Constructor.
     *
     * @param NXTAF_Application_DAO $application_dao Applications DAO.
     */
    public function __construct( $application_dao )
    {
        $this->application_dao = $application_dao;
    }

    /**
     * Register privacy hooks.
     *
     * @param  NXTAF_Loader $loader Loader instance.
     * @return void
     */
    public function register( $loader )
    {
        $loader->add_action('admin_init', $this, 'add_privacy_policy_content');
        $loader->add_filter('wp_privacy_personal_data_exporters', $this, 'register_exporter');
        $loader->add_filter('wp_privacy_personal_data_erasers', $this, 'register_eraser');
    }

    /**
     * Add plugin text to the site's privacy policy guide.
     *
     * @return void
     */
    public function add_privacy_policy_content()
    {
        if (! function_exists('wp_add_privacy_policy_content') ) {
            return;
        }

        $content  = '<p>' . esc_html__('NXT Affiliate stores affiliate application details submitted through the registration form, including contact information, application responses, IP address, and browser user agent. This data is used to review and manage affiliate applications.', 'nxt-affiliate') . '</p>';
        $content .= '<p>' . esc_html__('Site owners can export or erase this application data through WordPress privacy tools when needed.', 'nxt-affiliate') . '</p>';

        wp_add_privacy_policy_content(
            __('NXT Affiliate', 'nxt-affiliate'),
            wp_kses_post($content)
        );
    }

    /**
     * Register the personal data exporter.
     *
     * @param  array $exporters Registered exporters.
     * @return array
     */
    public function register_exporter( $exporters )
    {
        $exporters['nxtaf-applications'] = array(
        'exporter_friendly_name' => __('NXT Affiliate Applications', 'nxt-affiliate'),
        'callback'               => array( $this, 'export_personal_data' ),
        );

        return $exporters;
    }

    /**
     * Register the personal data eraser.
     *
     * @param  array $erasers Registered erasers.
     * @return array
     */
    public function register_eraser( $erasers )
    {
        $erasers['nxtaf-applications'] = array(
        'eraser_friendly_name' => __('NXT Affiliate Applications', 'nxt-affiliate'),
        'callback'             => array( $this, 'erase_personal_data' ),
        );

        return $erasers;
    }

    /**
     * Export personal data for an email address.
     *
     * @param  string $email_address Email address.
     * @param  int    $page          Result page.
     * @return array<string, mixed>
     */
    public function export_personal_data( $email_address, $page = 1 )
    {
        $email_address = sanitize_email($email_address);
        $page          = max(1, absint($page));

        if ('' === $email_address ) {
            return array(
            'data' => array(),
            'done' => true,
            );
        }

        $applications = $this->application_dao->get_applications_by_email($email_address, $page, self::BATCH_SIZE);
        $data         = array();

        foreach ( $applications as $application ) {
            $application_id = isset($application['id']) ? absint($application['id']) : 0;
            $data[]         = array(
            'group_id'    => 'nxtaf-applications',
            'group_label' => __('Affiliate Applications', 'nxt-affiliate'),
            'item_id'     => 'nxtaf-application-' . $application_id,
            'data'        => $this->build_export_data($application),
            );
        }

        return array(
        'data' => $data,
        'done' => count($applications) < self::BATCH_SIZE,
        );
    }

    /**
     * Erase personal data for an email address.
     *
     * @param  string $email_address Email address.
     * @param  int    $page          Result page.
     * @return array<string, mixed>
     */
    public function erase_personal_data( $email_address, $page = 1 )
    {
        $email_address = sanitize_email($email_address);
        $page          = max(1, absint($page));

        if ('' === $email_address ) {
            return array(
            'items_removed'  => false,
            'items_retained' => false,
            'messages'       => array(),
            'done'           => true,
            );
        }

        $applications   = $this->application_dao->get_applications_by_email($email_address, $page, self::BATCH_SIZE);
        $items_removed  = false;
        $items_retained = false;
        $messages       = array();

        foreach ( $applications as $application ) {
            $application_id = isset($application['id']) ? absint($application['id']) : 0;
            $updated        = $this->application_dao->update_application(
                $application_id,
                array(
                'full_name'           => __('Removed', 'nxt-affiliate'),
                'username'            => '',
                'email'               => sprintf('deleted-application-%d@example.com', $application_id),
                'gender'              => '',
                'website_profile_url' => '',
                'phone_number'        => '',
                'whatsapp_number'     => '',
                'address_line_1'      => '',
                'address_line_2'      => '',
                'town_city'           => '',
                'state_county'        => '',
                'country_region'      => '',
                'postcode_zip'        => '',
                'promotion_data_json' => NXTAF_Json_Helper::encode(
                    array(
                    'methods'        => array(),
                    'other_selected' => false,
                    'other_details'  => '',
                        )
                ),
                'custom_data_json'    => NXTAF_Json_Helper::encode(array()),
                'admin_notes'         => '',
                'ip_address'          => '',
                'user_agent'          => '',
                'updated_at'          => NXTAF_Datetime_Helper::get_current_utc_mysql(),
                )
            );

            if ($updated ) {
                $items_removed  = true;
                $items_retained = true;
                continue;
            }

            $messages[] = sprintf(
            /* translators: %d: application ID */
                __('Application #%d could not be anonymized automatically.', 'nxt-affiliate'),
                $application_id
            );
        }

        if ($items_retained ) {
            $messages[] = __('Application records were anonymized and retained for operational records.', 'nxt-affiliate');
        }

        return array(
        'items_removed'  => $items_removed,
        'items_retained' => $items_retained,
        'messages'       => $messages,
        'done'           => count($applications) < self::BATCH_SIZE,
        );
    }

    /**
     * Build exporter fields for one application.
     *
     * @param  array $application Application record.
     * @return array<int, array<string, string>>
     */
    protected function build_export_data( $application )
    {
        $promotion_data   = NXTAF_Json_Helper::decode(
            isset($application['promotion_data_json']) ? $application['promotion_data_json'] : '',
            array(
            'methods'        => array(),
            'other_selected' => false,
            'other_details'  => '',
            )
        );
        $promotion_labels = NXTAF_Config::get_promotion_methods();
        $promotion_values = array();

        if (! empty($promotion_data['methods']) && is_array($promotion_data['methods']) ) {
            foreach ( $promotion_data['methods'] as $method_key ) {
                $promotion_values[] = isset($promotion_labels[ $method_key ]) ? $promotion_labels[ $method_key ] : $method_key;
            }
        }

        return array(
        array(
        'name'  => __('Application Number', 'nxt-affiliate'),
        'value' => isset($application['application_number']) ? (string) $application['application_number'] : '',
        ),
        array(
        'name'  => __('Applied Date', 'nxt-affiliate'),
        'value' => isset($application['applied_date']) ? (string) $application['applied_date'] : '',
        ),
        array(
        'name'  => __('Full Name', 'nxt-affiliate'),
        'value' => isset($application['full_name']) ? (string) $application['full_name'] : '',
        ),
        array(
        'name'  => __('Username', 'nxt-affiliate'),
        'value' => isset($application['username']) ? (string) $application['username'] : '',
        ),
        array(
        'name'  => __('Email', 'nxt-affiliate'),
        'value' => isset($application['email']) ? (string) $application['email'] : '',
        ),
        array(
        'name'  => __('Gender', 'nxt-affiliate'),
        'value' => NXTAF_Config::get_gender_label(isset($application['gender']) ? $application['gender'] : ''),
        ),
        array(
        'name'  => __('Phone Number', 'nxt-affiliate'),
        'value' => isset($application['phone_number']) ? (string) $application['phone_number'] : '',
        ),
        array(
        'name'  => __('WhatsApp Number', 'nxt-affiliate'),
        'value' => isset($application['whatsapp_number']) ? (string) $application['whatsapp_number'] : '',
        ),
        array(
        'name'  => __('Website / Profile URL', 'nxt-affiliate'),
        'value' => isset($application['website_profile_url']) ? (string) $application['website_profile_url'] : '',
        ),
        array(
        'name'  => __('Address Line 1', 'nxt-affiliate'),
        'value' => isset($application['address_line_1']) ? (string) $application['address_line_1'] : '',
        ),
        array(
        'name'  => __('Address Line 2', 'nxt-affiliate'),
        'value' => isset($application['address_line_2']) ? (string) $application['address_line_2'] : '',
        ),
        array(
        'name'  => __('Town / City', 'nxt-affiliate'),
        'value' => isset($application['town_city']) ? (string) $application['town_city'] : '',
        ),
        array(
        'name'  => __('State / County', 'nxt-affiliate'),
        'value' => isset($application['state_county']) ? (string) $application['state_county'] : '',
        ),
        array(
        'name'  => __('Country / Region', 'nxt-affiliate'),
        'value' => isset($application['country_region']) ? (string) $application['country_region'] : '',
        ),
        array(
        'name'  => __('Postcode / ZIP', 'nxt-affiliate'),
        'value' => isset($application['postcode_zip']) ? (string) $application['postcode_zip'] : '',
        ),
        array(
        'name'  => __('Promotion Methods', 'nxt-affiliate'),
        'value' => implode(', ', $promotion_values),
        ),
        array(
        'name'  => __('Other Promotion Details', 'nxt-affiliate'),
        'value' => isset($promotion_data['other_details']) ? sanitize_textarea_field($promotion_data['other_details']) : '',
        ),
        array(
        'name'  => __('Status', 'nxt-affiliate'),
        'value' => NXTAF_Config::get_status_label(isset($application['status']) ? $application['status'] : ''),
        ),
        array(
        'name'  => __('Admin Notes', 'nxt-affiliate'),
        'value' => isset($application['admin_notes']) ? (string) $application['admin_notes'] : '',
        ),
        array(
        'name'  => __('Custom Data', 'nxt-affiliate'),
        'value' => NXTAF_Json_Helper::preview(isset($application['custom_data_json']) ? $application['custom_data_json'] : '{}'),
        ),
        array(
        'name'  => __('IP Address', 'nxt-affiliate'),
        'value' => isset($application['ip_address']) ? (string) $application['ip_address'] : '',
        ),
        array(
        'name'  => __('User Agent', 'nxt-affiliate'),
        'value' => isset($application['user_agent']) ? (string) $application['user_agent'] : '',
        ),
        );
    }
}
