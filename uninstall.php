<?php
/**
 * Uninstall NXT Affiliate.
 *
 * Removes plugin tables, options, and user meta when the plugin is deleted.
 *
 * @package NXT_Affiliate
 */

if (! defined('WP_UNINSTALL_PLUGIN') ) {
    exit;
}

/**
 * Remove plugin data for a single site.
 *
 * @return void
 */
function nxtaf_uninstall_site_data()
{
    global $wpdb;

    $nxtaf_table_name = esc_sql($wpdb->prefix . 'nxtaf_applications');

    delete_option('nxtaf_settings');
    delete_option('nxtaf_db_version');

    delete_site_option('nxtaf_settings');
    delete_site_option('nxtaf_db_version');

    if (! empty($nxtaf_table_name) ) {
     // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching,WordPress.DB.DirectDatabaseQuery.SchemaChange,WordPress.DB.PreparedSQL.NotPrepared,WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- Uninstall must remove the plugin table, and the table name is reduced to alphanumeric and underscore characters only.
        $wpdb->query("DROP TABLE IF EXISTS `{$nxtaf_table_name}`");
    }
}

/**
 * Remove plugin user meta for all users.
 *
 * @return void
 */
function nxtaf_uninstall_user_meta()
{
    delete_metadata('user', 0, 'nxtaf_applications_visible_columns', '', true);
}

if (is_multisite() ) {
    $nxtaf_site_ids = get_sites(
        array(
        'fields' => 'ids',
        'number' => 0,
        )
    );

    foreach ( $nxtaf_site_ids as $nxtaf_site_id ) {
        switch_to_blog((int) $nxtaf_site_id);
        nxtaf_uninstall_site_data();
        restore_current_blog();
    }
} else {
    nxtaf_uninstall_site_data();
}

nxtaf_uninstall_user_meta();
