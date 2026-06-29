<?php
/**
 * Settings page markup.
 *
 * @package NXT_Affiliate
 */

if (! defined('ABSPATH') ) {
    exit;
}

/**
 * Class NXTAF_Settings_Page
 */
class NXTAF_Settings_Page
{


    /**
     * Render the settings page.
     *
     * @param  array $view_data Settings view data.
     * @return void
     */
    public static function render( $view_data )
    {
        $page_title       = isset($view_data['page_title']) ? $view_data['page_title'] : __('Settings', 'nxt-affiliate');
        $page_slug        = isset($view_data['page_slug']) ? $view_data['page_slug'] : NXTAF_Config::get_settings_page_slug();
        $tabs             = isset($view_data['tabs']) && is_array($view_data['tabs']) ? $view_data['tabs'] : array();
        $active_tab       = isset($view_data['active_tab']) ? $view_data['active_tab'] : 'registration';
        $settings         = isset($view_data['settings']) && is_array($view_data['settings']) ? $view_data['settings'] : NXTAF_Config::get_settings_defaults();
        $settings_updated = ! empty($view_data['settings_updated']);
        $number_prefix    = isset($settings['application_number_prefix']) ? (string) $settings['application_number_prefix'] : NXTAF_Config::get_settings_defaults()['application_number_prefix'];
        $terms_page_id    = isset($settings['terms_conditions_page_id']) ? absint($settings['terms_conditions_page_id']) : 0;
        ?>
        <div class="wrap">
            <h1><?php echo esc_html($page_title); ?></h1>

        <?php if ($settings_updated ) : ?>
                <div class="notice notice-success is-dismissible">
                    <p><?php esc_html_e('Settings saved.', 'nxt-affiliate'); ?></p>
                </div>
        <?php endif; ?>

            <h2 class="nav-tab-wrapper">
        <?php foreach ( $tabs as $tab_key => $tab_label ) : ?>
            <?php
            $tab_url = add_query_arg(
                array(
                'page' => $page_slug,
                'tab'  => $tab_key,
                ),
                admin_url('admin.php')
            );
            ?>
                    <a class="nav-tab <?php echo esc_attr($active_tab === $tab_key ? 'nav-tab-active' : ''); ?>" href="<?php echo esc_url($tab_url); ?>">
            <?php echo esc_html($tab_label); ?>
                    </a>
        <?php endforeach; ?>
            </h2>

            <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>">
                <input type="hidden" name="action" value="nxtaf_save_settings" />
                <input type="hidden" name="nxtaf_settings_tab" value="<?php echo esc_attr($active_tab); ?>" />
        <?php wp_nonce_field('nxtaf_save_settings', 'nxtaf_settings_nonce'); ?>

                <table class="form-table" role="presentation">
                    <tbody>
                        <tr>
                            <th scope="row">
                                <label for="nxtaf-application-number-prefix"><?php esc_html_e('Application Number Prefix', 'nxt-affiliate'); ?></label>
                            </th>
                            <td>
                                <input
                                    type="text"
                                    name="nxtaf_settings[application_number_prefix]"
                                    id="nxtaf-application-number-prefix"
                                    class="regular-text"
                                    value="<?php echo esc_attr($number_prefix); ?>"
                                />
                                <p class="description"><?php esc_html_e('Prefix added before generated application numbers, for example APP-.', 'nxt-affiliate'); ?></p>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row">
                                <label for="nxtaf-terms-conditions-page-id"><?php esc_html_e('Terms and Conditions Page', 'nxt-affiliate'); ?></label>
                            </th>
                            <td>
                                <?php
                                echo wp_kses(
                                    wp_dropdown_pages(
                                        array(
                                            'name'              => 'nxtaf_settings[terms_conditions_page_id]',
                                            'id'                => 'nxtaf-terms-conditions-page-id',
                                            'selected'          => $terms_page_id,
                                            'echo'              => 0,
                                            'show_option_none'  => __('Select a page', 'nxt-affiliate'),
                                            'option_none_value' => '0',
                                        )
                                    ),
                                    array(
                                        'select' => array(
                                            'id'       => true,
                                            'name'     => true,
                                            'class'    => true,
                                        ),
                                        'option' => array(
                                            'class'    => true,
                                            'value'    => true,
                                            'selected' => true,
                                        ),
                                    )
                                );
                                ?>
                                <p class="description"><?php esc_html_e('This page is used for the consent link in the affiliate registration form.', 'nxt-affiliate'); ?></p>
                            </td>
                        </tr>
                    </tbody>
                </table>

        <?php submit_button(__('Save Settings', 'nxt-affiliate')); ?>
            </form>
        </div>
        <?php
    }
}
