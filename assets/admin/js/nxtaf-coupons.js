/**
 * Coupons admin interactions.
 *
 * @package NXT_Affiliate
 */

( function ( $ ) {
    'use strict';

    const config        = window.nxtafCoupons || {};
    const strings       = config.strings || {};
    const confirmations = config.confirmations || {};

    function showNotice( type, message )
    {
        const $notice = $('#nxtaf-coupons-notice');

        if (! $notice.length ) {
            return;
        }

        $notice.removeClass('notice-success notice-error notice-warning');
        $notice.addClass('notice-' + type);
        $notice.find('.nxtaf-admin-notice__message').text(message || '');
        $notice.prop('hidden', false);
    }

    function setButtonBusy( $button, isBusy, busyLabel )
    {
        if (! $button.length ) {
            return;
        }

        if (isBusy ) {
            $button.data('original-text', $button.text());
            $button.prop('disabled', true).addClass('is-busy').text(busyLabel || strings.loading || 'Loading...');
            return;
        }

        $button.prop('disabled', false).removeClass('is-busy').text($button.data('original-text') || $button.text());
    }

    function request( data )
    {
        return $.ajax(
            {
                url: config.ajaxUrl,
                type: 'POST',
                dataType: 'json',
                data: data
            }
        );
    }

    function reloadSoon()
    {
        window.setTimeout(
            function () {
                window.location.reload();
            },
            220
        );
    }

    function getSelectedIds()
    {
        return $('.nxtaf-coupon-row-check:checked').map(
            function () {
                return $(this).val();
            }
        ).get();
    }

    function setColumnChooserSelection( columns )
    {
        const selected = Array.isArray(columns) ? columns : [];

        $('.nxtaf-coupon-column-toggle').each(
            function () {
                const $checkbox = $(this);
                const columnKey = $checkbox.val();

                if ($checkbox.is(':disabled') ) {
                    $checkbox.prop('checked', true);
                    return;
                }

                $checkbox.prop('checked', -1 !== selected.indexOf(columnKey));
            }
        );
    }

    function applyVisibleColumns( columns )
    {
        $('.nxtaf-column').addClass('nxtaf-is-hidden');

        columns.forEach(
            function ( columnKey ) {
                $('.nxtaf-column--' + columnKey).removeClass('nxtaf-is-hidden');
            }
        );

        relocateRowActions(columns);
    }

    function getPrimaryVisibleColumn( columns )
    {
        const orderedColumns = Array.isArray(columns) ? columns : [];
        const totalColumns   = orderedColumns.length;

        for ( let index = 0; index < totalColumns; index += 1 ) {
            if ('actions' !== orderedColumns[ index ] ) {
                return orderedColumns[ index ];
            }
        }

        return '';
    }

    function relocateRowActions( columns )
    {
        const primaryColumn = getPrimaryVisibleColumn(columns);

        if (! primaryColumn ) {
            return;
        }

        $('.nxtaf-table tbody tr').each(
            function () {
                const $row        = $(this);
                const $rowActions = $row.find('.row-actions').first();
                const $targetCell = $row.find('.nxtaf-column--' + primaryColumn).first();

                if (! $rowActions.length || ! $targetCell.length ) {
                    return;
                }

                $targetCell.append($rowActions);
            }
        );
    }

    function saveColumns( $button )
    {
        const columns = $('.nxtaf-coupon-column-toggle:checked').map(
            function () {
                return $(this).val();
            }
        ).get();

        setButtonBusy($button, true, strings.saving || 'Saving...');

        request(
            {
                action: 'nxtaf_save_coupon_columns',
                nonce: config.nonce,
                columns: columns
            }
        ).done(
            function ( response ) {
                if (! response.success ) {
                    showNotice('error', response.data && response.data.message ? response.data.message : strings.actionFailed);
                    return;
                }

                if (response.data && response.data.data && Array.isArray(response.data.data.columns) ) {
                    applyVisibleColumns(response.data.data.columns);
                }

                    showNotice('success', response.data.message || strings.columnsSaved || 'Column preferences saved.');
                    $('#nxtaf-coupon-column-chooser').prop('hidden', true);
            }
        ).fail(
            function () {
                showNotice('error', strings.actionFailed || 'The requested coupon action could not be completed.');
            }
        ).always(
            function () {
                setButtonBusy($button, false);
            }
        );
    }

    function handleBulkAction( $button )
    {
        const actionType = $('#nxtaf-coupon-bulk-action').val();
        const ids        = getSelectedIds();

        if (! actionType ) {
            showNotice('warning', strings.selectAction || 'Select an action first.');
            return;
        }

        if (! ids.length ) {
            showNotice('warning', strings.selectRows || 'Select at least one coupon mapping.');
            return;
        }

        if (confirmations[ actionType ] && ! window.confirm(confirmations[ actionType ]) ) {
            return;
        }

        setButtonBusy($button, true, strings.saving || 'Saving...');

        request(
            {
                action: 'nxtaf_bulk_coupon_action',
                nonce: config.nonce,
                action_type: actionType,
                ids: ids
            }
        ).done(
            function ( response ) {
                if (! response.success ) {
                    showNotice('error', response.data && response.data.message ? response.data.message : strings.actionFailed);
                    return;
                }

                showNotice('success', response.data.message || '');
                reloadSoon();
            }
        ).fail(
            function () {
                showNotice('error', strings.actionFailed || 'The requested coupon action could not be completed.');
            }
        ).always(
            function () {
                setButtonBusy($button, false);
            }
        );
    }

    function syncCoupons( $button )
    {
        setButtonBusy($button, true, strings.loading || 'Loading...');

        request(
            {
                action: 'nxtaf_sync_coupon_mappings',
                nonce: config.nonce
            }
        ).done(
            function ( response ) {
                if (! response.success ) {
                    showNotice('error', response.data && response.data.message ? response.data.message : strings.syncFailed);
                    return;
                }

                showNotice('success', response.data.message || '');
                reloadSoon();
            }
        ).fail(
            function () {
                showNotice('error', strings.syncFailed || 'WooCommerce coupon sync could not be completed.');
            }
        ).always(
            function () {
                setButtonBusy($button, false);
            }
        );
    }

    function handleUnassign( $button )
    {
        const $form   = $button.closest('form');
        const message = $button.data('confirm') || confirmations.unassign_affiliate || '';

        if (! $form.length ) {
            return;
        }

        if (message && ! window.confirm(message) ) {
            return;
        }

        $form.find('input[name="nxtaf_coupon_form_action"]').val('unassign');
        $form.trigger('submit');
    }

    $(
        function () {
            $(document).on(
                'change',
                '#nxtaf-coupon-select-all',
                function () {
                    $('.nxtaf-coupon-row-check').prop('checked', $(this).is(':checked'));
                }
            );

            $(document).on(
                'change',
                '.nxtaf-coupon-row-check',
                function () {
                    const total   = $('.nxtaf-coupon-row-check').length;
                    const checked = $('.nxtaf-coupon-row-check:checked').length;

                    $('#nxtaf-coupon-select-all').prop('checked', total > 0 && total === checked);
                }
            );

            $(document).on(
                'click',
                '#nxtaf-coupon-column-toggle',
                function ( event ) {
                    event.preventDefault();
                    $('#nxtaf-coupon-column-chooser').prop('hidden', ! $('#nxtaf-coupon-column-chooser').prop('hidden'));
                }
            );

            $(document).on(
                'click',
                function ( event ) {
                    if (! $(event.target).closest('.nxtaf-column-chooser-wrap').length ) {
                        $('#nxtaf-coupon-column-chooser').prop('hidden', true);
                    }
                }
            );

            $(document).on(
                'click',
                '#nxtaf-save-coupon-columns',
                function ( event ) {
                    event.preventDefault();
                    saveColumns($(this));
                }
            );

            $(document).on(
                'click',
                '#nxtaf-reset-coupon-columns',
                function ( event ) {
                    event.preventDefault();
                    setColumnChooserSelection(config.defaultColumns || []);
                }
            );

            $(document).on(
                'click',
                '#nxtaf-apply-coupon-bulk-action',
                function ( event ) {
                    event.preventDefault();
                    handleBulkAction($(this));
                }
            );

            $(document).on(
                'click',
                '#nxtaf-sync-coupons',
                function ( event ) {
                    event.preventDefault();
                    syncCoupons($(this));
                }
            );

            $(document).on(
                'click',
                '#nxtaf-coupon-unassign',
                function ( event ) {
                    event.preventDefault();
                    handleUnassign($(this));
                }
            );
        }
    );
}( jQuery ) );
