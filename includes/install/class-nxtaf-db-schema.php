<?php
/**
 * Database schema definitions.
 *
 * @package NXT_Affiliate
 */

if (! defined('ABSPATH') ) {
    exit;
}

/**
 * Class NXTAF_DB_Schema
 */
class NXTAF_DB_Schema
{


    /**
     * Get dbDelta-compatible schema SQL.
     *
     * @return string[]
     */
    public static function get_schema_sql()
    {
        global $wpdb;

        $table_name      = $wpdb->prefix . 'nxtaf_applications';
        $charset_collate = $wpdb->get_charset_collate();

        return array(
        "CREATE TABLE {$table_name} (
				id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
				application_number varchar(50) NOT NULL,
				applied_date datetime NOT NULL,
				full_name varchar(190) NOT NULL,
				username varchar(190) NOT NULL DEFAULT '',
				email varchar(190) NOT NULL,
				gender varchar(50) NOT NULL,
				website_profile_url text NULL,
				phone_number varchar(50) NOT NULL DEFAULT '',
				whatsapp_number varchar(50) NOT NULL DEFAULT '',
				address_line_1 varchar(190) NOT NULL DEFAULT '',
				address_line_2 varchar(190) NOT NULL DEFAULT '',
				town_city varchar(190) NOT NULL DEFAULT '',
				state_county varchar(190) NOT NULL,
				country_region varchar(190) NOT NULL,
				postcode_zip varchar(50) NOT NULL DEFAULT '',
				promotion_data_json longtext NOT NULL,
				custom_data_json longtext NOT NULL,
				status varchar(50) NOT NULL DEFAULT 'pending',
				admin_notes longtext NULL,
				ip_address varchar(100) NOT NULL DEFAULT '',
				user_agent text NULL,
				created_at datetime NOT NULL,
				updated_at datetime NOT NULL,
				PRIMARY KEY  (id),
				UNIQUE KEY application_number (application_number),
				UNIQUE KEY email (email),
				KEY status (status),
				KEY applied_date (applied_date),
				KEY created_at (created_at)
			) {$charset_collate};",
        );
    }
}
