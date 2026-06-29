<?php
/**
 * Shared sanitization helpers.
 *
 * @package NXT_Affiliate
 */

if (! defined('ABSPATH') ) {
    exit;
}

/**
 * Class NXTAF_Sanitizer
 */
class NXTAF_Sanitizer
{


    /**
     * Sanitize a text value.
     *
     * @param  mixed $value Raw value.
     * @return string
     */
    public static function clean_text( $value )
    {
        if (is_array($value) || is_object($value) ) {
            return '';
        }

        return sanitize_text_field(wp_unslash((string) $value));
    }

    /**
     * Sanitize a textarea value.
     *
     * @param  mixed $value Raw value.
     * @return string
     */
    public static function clean_textarea( $value )
    {
        if (is_array($value) || is_object($value) ) {
            return '';
        }

        return sanitize_textarea_field(wp_unslash((string) $value));
    }

    /**
     * Sanitize an email address.
     *
     * @param  mixed $value Raw value.
     * @return string
     */
    public static function clean_email( $value )
    {
        if (is_array($value) || is_object($value) ) {
            return '';
        }

        return sanitize_email(wp_unslash((string) $value));
    }

    /**
     * Sanitize a URL value.
     *
     * @param  mixed $value Raw value.
     * @return string
     */
    public static function clean_url( $value )
    {
        if (is_array($value) || is_object($value) ) {
            return '';
        }

        return esc_url_raw(wp_unslash((string) $value));
    }

    /**
     * Normalize a website or profile URL.
     *
     * Accepts valid domains with or without an http/https scheme and stores
     * them as a full public URL for consistent validation and rendering.
     *
     * @param  mixed $value Raw value.
     * @return string
     */
    public static function clean_website_url( $value )
    {
        if (is_array($value) || is_object($value) ) {
            return '';
        }

        $value = trim(wp_unslash((string) $value));

        if ('' === $value ) {
            return '';
        }

        if (0 === strpos($value, '//') ) {
            $value = 'https:' . $value;
        } elseif (! preg_match('#^[a-z][a-z0-9+\-.]*://#i', $value) ) {
            $value = 'https://' . $value;
        }

        $value = esc_url_raw($value, array( 'http', 'https' ));

        if ('' === $value || ! wp_http_validate_url($value) ) {
            return '';
        }

        $parsed_url = wp_parse_url($value);
        $host       = isset($parsed_url['host']) ? strtolower((string) $parsed_url['host']) : '';

        if ('' === $host || false === strpos($host, '.') ) {
            return '';
        }

        return $value;
    }

    /**
     * Sanitize a Y-m-d date value.
     *
     * @param  mixed $value Raw value.
     * @return string
     */
    public static function clean_date( $value )
    {
        $date = self::clean_text($value);

        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) ) {
            return $date;
        }

        return '';
    }

    /**
     * Sanitize an array of keys.
     *
     * @param  mixed $values Raw values.
     * @return string[]
     */
    public static function clean_key_array( $values )
    {
        if (! is_array($values) ) {
            return array();
        }

        $sanitized = array();

        foreach ( $values as $value ) {
            $key = sanitize_key(wp_unslash((string) $value));

            if ('' !== $key ) {
                $sanitized[] = $key;
            }
        }

        return array_values(array_unique($sanitized));
    }

    /**
     * Normalize a checkbox value to boolean.
     *
     * @param  mixed $value Raw value.
     * @return bool
     */
    public static function clean_bool( $value )
    {
        return ! empty($value);
    }
}
