<?php
/**
 * Applications DAO.
 *
 * @package NXT_Affiliate
 */

if (! defined('ABSPATH') ) {
    exit;
}

/**
 * Class NXTAF_Application_DAO
 */
class NXTAF_Application_DAO
{


    /**
     * Database handle.
     *
     * @var wpdb
     */
    protected $wpdb;

    /**
     * Applications table name.
     *
     * @var string
     */
    protected $table_name;

    /**
     * Allowed data columns and formats.
     *
     * @var array<string, string>
     */
    protected $allowed_columns = array(
    'application_number'  => '%s',
    'applied_date'        => '%s',
    'full_name'           => '%s',
    'username'            => '%s',
    'email'               => '%s',
    'gender'              => '%s',
    'website_profile_url' => '%s',
    'phone_number'        => '%s',
    'whatsapp_number'     => '%s',
    'address_line_1'      => '%s',
    'address_line_2'      => '%s',
    'town_city'           => '%s',
    'state_county'        => '%s',
    'country_region'      => '%s',
    'postcode_zip'        => '%s',
    'promotion_data_json' => '%s',
    'custom_data_json'    => '%s',
    'status'              => '%s',
    'admin_notes'         => '%s',
    'ip_address'          => '%s',
    'user_agent'          => '%s',
    'created_at'          => '%s',
    'updated_at'          => '%s',
    );

    /**
     * Constructor.
     */
    public function __construct()
    {
        global $wpdb;

        $this->wpdb       = $wpdb;
        $this->table_name = $wpdb->prefix . 'nxtaf_applications';
    }

    /**
     * Insert an application record.
     *
     * @param  array $data Row data.
     * @return int|false
     */
    public function insert_application( $data )
    {
        $data = $this->filter_data($data);

        if (empty($data) ) {
            return false;
        }

        $result = $this->wpdb->insert($this->table_name, $data, $this->get_formats($data));

        if (false === $result ) {
            return false;
        }

        return (int) $this->wpdb->insert_id;
    }

    /**
     * Update an application record.
     *
     * @param  int   $application_id Application ID.
     * @param  array $data           Updated fields.
     * @return bool
     */
    public function update_application( $application_id, $data )
    {
        $application_id = absint($application_id);
        $data           = $this->filter_data($data);

        if ($application_id < 1 || empty($data) ) {
            return false;
        }

        $result = $this->wpdb->update(
            $this->table_name,
            $data,
            array( 'id' => $application_id ),
            $this->get_formats($data),
            array( '%d' )
        );

        return false !== $result;
    }

    /**
     * Get an application by ID.
     *
     * @param  int $application_id Application ID.
     * @return array<string, mixed>|null
     */
    public function get_application( $application_id )
    {
        $application_id = absint($application_id);

        if ($application_id < 1 ) {
            return null;
        }

     // phpcs:disable WordPress.DB.PreparedSQL.NotPrepared
        $row = $this->wpdb->get_row(
            $this->wpdb->prepare(
       // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- Table name is derived from the WordPress prefix and a fixed plugin suffix.
                "SELECT * FROM {$this->table_name} WHERE id = %d",
                $application_id
            ),
            ARRAY_A
        );
     // phpcs:enable WordPress.DB.PreparedSQL.NotPrepared
        return is_array($row) ? $row : null;
    }

    /**
     * Get an application by application number.
     *
     * @param  string $application_number Application number.
     * @return array<string, mixed>|null
     */
    public function get_application_by_number( $application_number )
    {
        $application_number = sanitize_text_field($application_number);

        if ('' === $application_number ) {
            return null;
        }

     // phpcs:disable WordPress.DB.PreparedSQL.NotPrepared
        $row = $this->wpdb->get_row(
            $this->wpdb->prepare(
       // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- Table name is derived from the WordPress prefix and a fixed plugin suffix.
                "SELECT * FROM {$this->table_name} WHERE application_number = %s",
                $application_number
            ),
            ARRAY_A
        );
     // phpcs:enable WordPress.DB.PreparedSQL.NotPrepared
        return is_array($row) ? $row : null;
    }

    /**
     * Get an application by email.
     *
     * @param  string $email Email address.
     * @return array<string, mixed>|null
     */
    public function get_application_by_email( $email )
    {
        $email = sanitize_email($email);

        if ('' === $email ) {
            return null;
        }

     // phpcs:disable WordPress.DB.PreparedSQL.NotPrepared
        $row = $this->wpdb->get_row(
            $this->wpdb->prepare(
       // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- Table name is derived from the WordPress prefix and a fixed plugin suffix.
                "SELECT * FROM {$this->table_name} WHERE email = %s ORDER BY id DESC LIMIT 1",
                $email
            ),
            ARRAY_A
        );
     // phpcs:enable WordPress.DB.PreparedSQL.NotPrepared
        return is_array($row) ? $row : null;
    }

    /**
     * Get paginated applications for an email address.
     *
     * @param  string $email    Email address.
     * @param  int    $page     Result page.
     * @param  int    $per_page Batch size.
     * @return array<int, array<string, mixed>>
     */
    public function get_applications_by_email( $email, $page = 1, $per_page = 50 )
    {
        $email    = sanitize_email($email);
        $page     = max(1, absint($page));
        $per_page = max(1, absint($per_page));
        $offset   = ( $page - 1 ) * $per_page;

        if ('' === $email ) {
            return array();
        }

     // phpcs:disable WordPress.DB.PreparedSQL.NotPrepared
        $results = $this->wpdb->get_results(
            $this->wpdb->prepare(
       // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- Table name is derived from the WordPress prefix and a fixed plugin suffix.
                "SELECT * FROM {$this->table_name} WHERE email = %s ORDER BY id ASC LIMIT %d OFFSET %d",
                $email,
                $per_page,
                $offset
            ),
            ARRAY_A
        );
     // phpcs:enable WordPress.DB.PreparedSQL.NotPrepared

        return is_array($results) ? $results : array();
    }

    /**
     * Get paginated applications.
     *
     * @param  array $args Query args.
     * @return array<string, mixed>
     */
    public function get_applications( $args )
    {
        $args = wp_parse_args(
            $args,
            array(
            'status'         => '',
            'search'         => '',
            'country_region' => '',
            'gender'         => '',
            'date_from'      => '',
            'date_to'        => '',
            'date_from_utc'  => '',
            'date_to_utc'    => '',
            'paged'          => 1,
            'per_page'       => NXTAF_Config::get_applications_per_page(),
            'orderby'        => 'applied_date',
            'order'          => 'DESC',
            )
        );

        $status_filter  = ( ! empty($args['status']) && 'all' !== $args['status'] ) ? (string) $args['status'] : '';
        $country_filter = ! empty($args['country_region']) ? (string) $args['country_region'] : '';
        $gender_filter  = ! empty($args['gender']) ? (string) $args['gender'] : '';
        $date_from      = ! empty($args['date_from_utc']) ? (string) $args['date_from_utc'] : '';
        $date_to        = ! empty($args['date_to_utc']) ? (string) $args['date_to_utc'] : '';
        $search_filter  = ! empty($args['search']) ? (string) $args['search'] : '';
        $search_like    = '' !== $search_filter ? '%' . $this->wpdb->esc_like($search_filter) . '%' : '';
        $query_params   = array(
        $status_filter,
        $status_filter,
        $country_filter,
        $country_filter,
        $gender_filter,
        $gender_filter,
        $date_from,
        $date_from,
        $date_to,
        $date_to,
        $search_filter,
        $search_like,
        $search_like,
        $search_like,
        $search_like,
        $search_like,
        $search_like,
        );

     // phpcs:disable WordPress.DB.PreparedSQL.NotPrepared, WordPress.DB.PreparedSQL.InterpolatedNotPrepared, WordPress.DB.PreparedSQLPlaceholders.ReplacementsWrongNumber
        $total = (int) $this->wpdb->get_var(
            $this->wpdb->prepare(
                "SELECT COUNT(*)
				FROM {$this->table_name}
				WHERE ( %s = '' OR status = %s )
					AND ( %s = '' OR country_region = %s )
					AND ( %s = '' OR gender = %s )
					AND ( %s = '' OR applied_date >= %s )
					AND ( %s = '' OR applied_date <= %s )
					AND ( %s = '' OR application_number LIKE %s OR full_name LIKE %s OR email LIKE %s OR phone_number LIKE %s OR whatsapp_number LIKE %s OR website_profile_url LIKE %s )",
                ...$query_params
            )
        );
     // phpcs:enable WordPress.DB.PreparedSQL.NotPrepared, WordPress.DB.PreparedSQL.InterpolatedNotPrepared, WordPress.DB.PreparedSQLPlaceholders.ReplacementsWrongNumber

        $allowed_orderby = array(
        'application_number',
        'applied_date',
        'full_name',
        'email',
        'country_region',
        'status',
        'created_at',
        );
        $orderby         = in_array($args['orderby'], $allowed_orderby, true) ? $args['orderby'] : 'applied_date';
        $order           = 'ASC' === strtoupper((string) $args['order']) ? 'ASC' : 'DESC';
        $paged           = max(1, absint($args['paged']));
        $per_page        = max(1, absint($args['per_page']));
        $offset          = ( $paged - 1 ) * $per_page;
        $list_params     = array_merge(
            $query_params,
            array(
            $orderby,
            $order,
            $orderby,
            $order,
            $orderby,
            $order,
            $orderby,
            $order,
            $orderby,
            $order,
            $orderby,
            $order,
            $orderby,
            $order,
            $orderby,
            $order,
            $orderby,
            $order,
            $orderby,
            $order,
            $orderby,
            $order,
            $orderby,
            $order,
            $orderby,
            $order,
            $orderby,
            $order,
            $per_page,
            $offset,
            )
        );

     // phpcs:disable WordPress.DB.PreparedSQL.NotPrepared, WordPress.DB.PreparedSQL.InterpolatedNotPrepared, WordPress.DB.PreparedSQLPlaceholders.ReplacementsWrongNumber
        $items = $this->wpdb->get_results(
            $this->wpdb->prepare(
                "SELECT *
				FROM {$this->table_name}
				WHERE ( %s = '' OR status = %s )
					AND ( %s = '' OR country_region = %s )
					AND ( %s = '' OR gender = %s )
					AND ( %s = '' OR applied_date >= %s )
					AND ( %s = '' OR applied_date <= %s )
					AND ( %s = '' OR application_number LIKE %s OR full_name LIKE %s OR email LIKE %s OR phone_number LIKE %s OR whatsapp_number LIKE %s OR website_profile_url LIKE %s )
				ORDER BY
					CASE WHEN %s = 'application_number' AND %s = 'ASC' THEN application_number END ASC,
					CASE WHEN %s = 'application_number' AND %s = 'DESC' THEN application_number END DESC,
					CASE WHEN %s = 'applied_date' AND %s = 'ASC' THEN applied_date END ASC,
					CASE WHEN %s = 'applied_date' AND %s = 'DESC' THEN applied_date END DESC,
					CASE WHEN %s = 'full_name' AND %s = 'ASC' THEN full_name END ASC,
					CASE WHEN %s = 'full_name' AND %s = 'DESC' THEN full_name END DESC,
					CASE WHEN %s = 'email' AND %s = 'ASC' THEN email END ASC,
					CASE WHEN %s = 'email' AND %s = 'DESC' THEN email END DESC,
					CASE WHEN %s = 'country_region' AND %s = 'ASC' THEN country_region END ASC,
					CASE WHEN %s = 'country_region' AND %s = 'DESC' THEN country_region END DESC,
					CASE WHEN %s = 'status' AND %s = 'ASC' THEN status END ASC,
					CASE WHEN %s = 'status' AND %s = 'DESC' THEN status END DESC,
					CASE WHEN %s = 'created_at' AND %s = 'ASC' THEN created_at END ASC,
					CASE WHEN %s = 'created_at' AND %s = 'DESC' THEN created_at END DESC
				LIMIT %d OFFSET %d",
                ...$list_params
            ),
            ARRAY_A
        );
     // phpcs:enable WordPress.DB.PreparedSQL.NotPrepared, WordPress.DB.PreparedSQL.InterpolatedNotPrepared, WordPress.DB.PreparedSQLPlaceholders.ReplacementsWrongNumber

        return array(
        'items'    => is_array($items) ? $items : array(),
        'total'    => $total,
        'paged'    => $paged,
        'per_page' => $per_page,
        'pages'    => (int) ceil($total / $per_page),
        );
    }

    /**
     * Count applications by status.
     *
     * @return array<string, int>
     */
    public function count_applications_by_status()
    {
        $results = $this->wpdb->get_results(
      // phpcs:ignore WordPress.DB.PreparedSQL.NotPrepared,WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- Table name is derived from the WordPress prefix and a fixed plugin suffix.
            "SELECT status, COUNT(*) AS total FROM {$this->table_name} GROUP BY status",
            ARRAY_A
        );
        $counts = array_fill_keys(array_keys(NXTAF_Config::get_application_statuses()), 0);

        if (is_array($results) ) {
            foreach ( $results as $row ) {
                $status = isset($row['status']) ? $row['status'] : '';
                $total  = isset($row['total']) ? (int) $row['total'] : 0;

                if (isset($counts[ $status ]) ) {
                    $counts[ $status ] = $total;
                }
            }
        }

        $counts['all'] = array_sum($counts);

        return $counts;
    }

    /**
     * Delete an application record.
     *
     * @param  int $application_id Application ID.
     * @return bool
     */
    public function delete_application( $application_id )
    {
        $application_id = absint($application_id);

        if ($application_id < 1 ) {
            return false;
        }

        $result = $this->wpdb->delete($this->table_name, array( 'id' => $application_id ), array( '%d' ));
        return false !== $result;
    }

    /**
     * Filter data to allowed columns.
     *
     * @param  array $data Raw data.
     * @return array<string, mixed>
     */
    protected function filter_data( $data )
    {
        $filtered = array();

        foreach ( $this->allowed_columns as $column => $format ) {
            unset($format);

            if (array_key_exists($column, $data) ) {
                $filtered[ $column ] = $data[ $column ];
            }
        }

        return $filtered;
    }

    /**
     * Get column formats for a filtered data row.
     *
     * @param  array $data Filtered row data.
     * @return string[]
     */
    protected function get_formats( $data )
    {
        $formats = array();

        foreach ( array_keys($data) as $column ) {
            $formats[] = isset($this->allowed_columns[ $column ]) ? $this->allowed_columns[ $column ] : '%s';
        }

        return $formats;
    }
}
