<?php
/**
 * Settings admin controller.
 *
 * @package NXT_Affiliate
 */

if (! defined('ABSPATH') ) {
    exit;
}

/**
 * Class NXTAF_Settings_Controller
 */
class NXTAF_Settings_Controller
{


    /**
     * Settings service.
     *
     * @var NXTAF_Settings_Service
     */
    protected $settings_service;

    /**
     * Constructor.
     *
     * @param NXTAF_Settings_Service $settings_service Settings service.
     */
    public function __construct( $settings_service )
    {
        $this->settings_service = $settings_service;
    }

    /**
     * Register settings hooks.
     *
     * @param  NXTAF_Loader $loader Loader instance.
     * @return void
     */
    public function register( $loader )
    {
        $loader->add_action('admin_post_nxtaf_save_settings', $this, 'handle_save');
    }

    /**
     * Render the Settings page.
     *
     * @return void
     */
    public function render_page()
    {
        if (! current_user_can(NXTAF_Config::get_capability()) ) {
            wp_die(esc_html__('You are not allowed to manage affiliate settings.', 'nxt-affiliate'));
        }

        $active_tab = $this->settings_service->get_active_tab($this->get_requested_tab());

        NXTAF_Settings_Page::render(
            array(
            'page_title'       => __('Settings', 'nxt-affiliate'),
            'page_slug'        => NXTAF_Config::get_settings_page_slug(),
            'tabs'             => NXTAF_Config::get_settings_tabs(),
            'active_tab'       => $active_tab,
            'settings'         => $this->settings_service->get_settings(),
            'settings_updated' => $this->is_settings_updated(),
            )
        );
    }

    /**
     * Handle settings submission.
     *
     * @return void
     */
    public function handle_save()
    {
        if (! current_user_can(NXTAF_Config::get_capability()) ) {
            wp_die(esc_html__('You are not allowed to manage affiliate settings.', 'nxt-affiliate'));
        }

        check_admin_referer('nxtaf_save_settings', 'nxtaf_settings_nonce');

        $tab          = $this->settings_service->get_active_tab($this->get_posted_tab());
        $raw_settings = $this->get_posted_settings();
        $this->settings_service->save_settings($tab, $raw_settings);

        $redirect_url = add_query_arg(
            array(
            'page'             => NXTAF_Config::get_settings_page_slug(),
            'tab'              => $tab,
            'settings-updated' => 1,
            ),
            admin_url('admin.php')
        );

        wp_safe_redirect($redirect_url);
        exit;
    }

    /**
     * Get the requested settings tab from the query string.
     *
     * @return string
     */
    protected function get_requested_tab()
    {
     // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Read-only tab parameter; no data is modified on GET.
        $tab = isset($_GET['tab']) ? sanitize_key(wp_unslash($_GET['tab'])) : '';

        return '' !== $tab ? $tab : 'registration';
    }

    /**
     * Determine whether settings were updated.
     *
     * @return bool
     */
    protected function is_settings_updated()
    {
     // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Read-only flag set by this plugin after a successful save redirect.
        $updated = isset($_GET['settings-updated']) ? absint($_GET['settings-updated']) : 0;

        return $updated > 0;
    }

    /**
     * Get the posted tab value.
     *
     * Nonce is verified by check_admin_referer() in handle_save() before this is called.
     *
     * @return string
     */
    protected function get_posted_tab()
    {
        // Nonce verified by check_admin_referer() in handle_save().
     // phpcs:ignore WordPress.Security.NonceVerification.Missing -- Nonce verified in handle_save() via check_admin_referer().
        $tab = isset($_POST['nxtaf_settings_tab']) ? sanitize_key(wp_unslash($_POST['nxtaf_settings_tab'])) : '';

        return '' !== $tab ? $tab : 'registration';
    }

    /**
     * Get the posted settings payload.
     *
     * Nonce is verified by check_admin_referer() in handle_save() before this is called.
     *
     * @return array<string, mixed>
     */
    protected function get_posted_settings()
    {
        // Nonce verified by check_admin_referer() in handle_save().
     // phpcs:disable WordPress.Security.NonceVerification.Missing, WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
        $settings = isset($_POST['nxtaf_settings']) && is_array($_POST['nxtaf_settings'])
        ? wp_unslash($_POST['nxtaf_settings'])
        : array();
     // phpcs:enable WordPress.Security.NonceVerification.Missing, WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
        return is_array($settings) ? $settings : array();
    }
}
