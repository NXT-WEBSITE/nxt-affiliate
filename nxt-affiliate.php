<?php
/**
 * Plugin Name:       NXT Affiliate
 * Plugin URI:        https://nxtwebsite.com/wordpress/nxt-affiliate
 * Description:       Modular affiliate application management for WordPress.
 * Version:           1.0.0
 * Requires at least: 6.4
 * Requires PHP:      7.4
 * Author:            NXTWEBSITE
 * Author URI:        https://nxtwebsite.com/
 * Text Domain:       nxt-affiliate
 * Domain Path:       /languages
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 *
 * @package NXT_Affiliate
 */

if (! defined('ABSPATH') ) {
    exit;
}

define('NXTAF_VERSION', '1.0.0');
define('NXTAF_FILE', __FILE__);
define('NXTAF_BASENAME', plugin_basename(__FILE__));
define('NXTAF_PATH', plugin_dir_path(__FILE__));
define('NXTAF_URL', plugin_dir_url(__FILE__));

require_once NXTAF_PATH . 'includes/bootstrap/class-nxtaf-autoloader.php';

NXTAF_Autoloader::register();

register_activation_hook(NXTAF_FILE, array( 'NXTAF_Installer', 'activate' ));
add_action('plugins_loaded', array( 'NXTAF_Installer', 'maybe_upgrade' ), 5);

/**
 * Boot the plugin once WordPress is ready.
 *
 * @return void
 */
function nxtaf_bootstrap_plugin()
{
    NXTAF_Plugin::get_instance()->run();
}

add_action('plugins_loaded', 'nxtaf_bootstrap_plugin');
