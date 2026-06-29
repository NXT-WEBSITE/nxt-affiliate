<?php
/**
 * Plugin installation tasks.
 *
 * @package NXT_Affiliate
 */

if (! defined('ABSPATH') ) {
    exit;
}

/**
 * Class NXTAF_Installer
 */
class NXTAF_Installer
{


    /**
     * Run activation routines.
     *
     * @return void
     */
    public static function activate()
    {
        self::install_database();
        self::install_defaults();
    }

    /**
     * Run database upgrades when the plugin version changes.
     *
     * @return void
     */
    public static function maybe_upgrade()
    {
        if (! self::needs_database_upgrade() ) {
            return;
        }

        self::install_database();
        self::install_defaults();
    }

    /**
     * Determine whether the schema or defaults need to be refreshed.
     *
     * @return bool
     */
    protected static function needs_database_upgrade()
    {
        global $wpdb;

        $installed_version = get_option('nxtaf_db_version', '');

        if (NXTAF_VERSION !== $installed_version ) {
            return true;
        }

        $table_name = $wpdb->prefix . 'nxtaf_applications';

     // phpcs:disable WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching
        $email_index_count = (int) $wpdb->get_var(
            $wpdb->prepare(
                'SELECT COUNT(1) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = %s AND index_name = %s AND non_unique = %d',
                $table_name,
                'email',
                0
            )
        );
     // phpcs:enable WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching

        return $email_index_count < 1;
    }

    /**
     * Install or update tables.
     *
     * @return void
     */
    protected static function install_database()
    {
        include_once ABSPATH . 'wp-admin/includes/upgrade.php';

        foreach ( NXTAF_DB_Schema::get_schema_sql() as $schema_sql ) {
            dbDelta($schema_sql);
        }

        update_option('nxtaf_db_version', NXTAF_VERSION, false);
    }

    /**
     * Install default option values.
     *
     * @return void
     */
    protected static function install_defaults()
    {
        $option_name = NXTAF_Config::get_settings_option_name();
        $defaults    = NXTAF_Config::get_settings_defaults();
        $settings    = get_option($option_name, null);

        if (is_array($settings) ) {
            update_option($option_name, wp_parse_args($settings, $defaults), false);
            return;
        }

        add_option($option_name, $defaults, '', 'no');
    }
}
