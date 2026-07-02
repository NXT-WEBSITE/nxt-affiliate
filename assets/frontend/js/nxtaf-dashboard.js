/**
 * Affiliate portal frontend interactions.
 *
 * @package NXT_Affiliate
 */

( function ( $ ) {
    'use strict';

    var config = window.nxtafDashboard || {};

    function togglePaymentFields( $form )
    {
        const selectedMethod = $.trim($form.find('.nxtaf-portal-payment-method').val() || '');

        $form.find('.nxtaf-portal-payment-fields').each(
            function () {
                const $section = $(this);
                $section.toggleClass('is-visible', $section.data('method') === selectedMethod);
            }
        );
    }

    function isFreePortalFilterForm( $form )
    {
        return !! $form.length && $form.hasClass('nxtaf-portal-filter') && ! $form.closest('.nxtaf-pro-portal-wrap').length;
    }

    function buildPortalFilterUrl( $form )
    {
        var url;
        var fields;
        var removeKeys = arrayFromValues(
            [
            'nxtaf_tab',
            'nxtaf_page',
            'nxtaf_currency',
            'nxtaf_commission_status',
            'nxtaf_payment_status',
            'nxtaf_coupon_status'
            ] 
        );

        try {
            url = new URL($form.attr('action') || window.location.href, window.location.href);
        } catch ( error ) {
            return '';
        }

        Object.keys(removeKeys).forEach(
            function ( key ) {
                url.searchParams.delete(key);
            }
        );

        fields = $form.serializeArray();

        $.each(
            fields,
            function ( index, field ) {
                var name = field && field.name ? String(field.name) : '';
                var value = field && undefined !== field.value ? String(field.value) : '';

                if (! name ) {
                    return;
                }

                url.searchParams.delete(name);

                if ('' !== value ) {
                    url.searchParams.set(name, value);
                }
            }
        );

        return url.toString();
    }

    function arrayFromValues( values )
    {
        var map = {};

        $.each(
            values || [],
            function ( index, value ) {
                map[ value ] = true;
            }
        );

        return map;
    }

    function requestPortalFilter( data, ajaxUrl )
    {
        return $.ajax(
            {
                url: ajaxUrl || config.ajaxUrl || window.ajaxurl || '',
                method: 'POST',
                dataType: 'json',
                data: data
            }
        );
    }

    function getFreePortalAjaxConfig( $form )
    {
        var $wrap = $form.closest('.nxtaf-portal-wrap');

        return {
            ajaxUrl: $wrap.attr('data-nxtaf-filter-ajax-url') || config.ajaxUrl || '',
            filterAction: $wrap.attr('data-nxtaf-filter-action') || config.filterAction || '',
            nonce: $wrap.attr('data-nxtaf-filter-nonce') || config.nonce || ''
        };
    }

    function handleFreePortalFilterSubmit( $filterForm, ajaxConfig )
    {
        var $submitButton;
        var originalLabel;
        var payload;
        var nextUrl;

        if (! $filterForm.length || ! ajaxConfig || ! ajaxConfig.ajaxUrl || ! ajaxConfig.filterAction || ! ajaxConfig.nonce ) {
            return;
        }

        $submitButton = $filterForm.find('button[type="submit"]').first();
        originalLabel = $submitButton.text();
        payload = $filterForm.serializeArray();
        payload.push(
            { name: 'action', value: ajaxConfig.filterAction },
            { name: 'nonce', value: ajaxConfig.nonce }
        );

        if ($submitButton.length ) {
            $submitButton.prop('disabled', true).text(config.loadingLabel || 'Loading...');
        }

        requestPortalFilter(payload, ajaxConfig.ajaxUrl)
        .done(
            function ( response ) {
                var $wrap;
                var $content;

                if (! response || ! response.success ) {
                      throw new Error(response && response.data && response.data.message ? response.data.message : ( config.unknownError || 'The request could not be completed right now.' ));
                }

                $wrap = $filterForm.closest('.nxtaf-portal-wrap');
                $content = $wrap.find('.nxtaf-portal-content').first();

                if (! $content.length ) {
                    return;
                }

                $content.html(response.data && response.data.html ? response.data.html : '');
                nextUrl = buildPortalFilterUrl($filterForm);

                if (nextUrl && window.history && 'function' === typeof window.history.replaceState ) {
                    window.history.replaceState({}, document.title, nextUrl);
                }
            }
        )
        .fail(
            function ( jqXHR ) {
                var message = config.unknownError || 'The request could not be completed right now.';

                if (jqXHR && jqXHR.responseJSON && jqXHR.responseJSON.data && jqXHR.responseJSON.data.message ) {
                    message = jqXHR.responseJSON.data.message;
                }

                if ('function' === typeof window.alert ) {
                    window.alert(message);
                }
            }
        )
        .always(
            function () {
                $filterForm.data('nxtafSubmitting', false);

                if ($submitButton.length ) {
                    $submitButton.prop('disabled', false).text(originalLabel || config.applyLabel || 'Apply');
                }
            }
        );
    }

    function interceptFreePortalFilter( form, nativeEvent )
    {
        var $filterForm;
        var ajaxConfig;

        if (! form ) {
            return false;
        }

        $filterForm = $(form);

        if (! isFreePortalFilterForm($filterForm) ) {
            return false;
        }

        ajaxConfig = getFreePortalAjaxConfig($filterForm);

        if (! ajaxConfig.ajaxUrl || ! ajaxConfig.filterAction || ! ajaxConfig.nonce ) {
            return false;
        }

        if (nativeEvent ) {
            nativeEvent.preventDefault();
            nativeEvent.stopPropagation();
        }

        if ($filterForm.data('nxtafSubmitting') ) {
            return true;
        }

        $filterForm.data('nxtafSubmitting', true);
        handleFreePortalFilterSubmit($filterForm, ajaxConfig);

        return true;
    }

    $(
        function () {
            const $form = $('.nxtaf-portal-form');

            if (! $form.length ) {
                return;
            }

            $form.on(
                'change',
                '.nxtaf-portal-payment-method',
                function () {
                    togglePaymentFields($form);
                }
            );

            togglePaymentFields($form);
        }
    );

    if (! window.NXTAFFreePortalInlineControl ) {
        document.addEventListener(
            'submit',
            function ( event ) {
                var form = event.target && 'function' === typeof event.target.closest ? event.target.closest('.nxtaf-portal-filter') : null;
                interceptFreePortalFilter(form, event);
            }
            ,
            true
        );

        document.addEventListener(
            'click',
            function ( event ) {
                var applyButton = event.target && 'function' === typeof event.target.closest ? event.target.closest('[data-nxtaf-free-portal-apply="1"]') : null;
                var submitButton = event.target && 'function' === typeof event.target.closest ? event.target.closest('button[type="submit"], input[type="submit"]') : null;
                var control = applyButton || submitButton;
                var form = control && control.form ? control.form : ( control && 'function' === typeof control.closest ? control.closest('form') : null );

                if (! control || ! form ) {
                    return;
                }

                interceptFreePortalFilter(form, event);
            }
            ,
            true
        );
    }
}( jQuery ) );
