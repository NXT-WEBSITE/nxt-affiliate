/**
 * Affiliates admin interactions.
 *
 * @package NXT_Affiliate
 */

( function ( $ ) {
    'use strict';

    const config        = window.nxtafAffiliates || {};
    const strings       = config.strings || {};
    const confirmations = config.confirmations || {};

    function showNotice( type, message )
    {
        const $notice = $('#nxtaf-affiliates-notice');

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

    function reloadSoon( redirectUrl )
    {
        window.setTimeout(
            function () {
                if (redirectUrl ) {
                    window.location.href = redirectUrl;
                    return;
                }

                window.location.reload();
            },
            220
        );
    }

    function getSelectedIds()
    {
        return $('.nxtaf-affiliate-row-check:checked').map(
            function () {
                return $(this).val();
            }
        ).get();
    }

    function setColumnChooserSelection( columns )
    {
        const selected = Array.isArray(columns) ? columns : [];

        $('.nxtaf-affiliate-column-toggle').each(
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

        $('.nxtaf-table tbody tr[data-affiliate-id]').each(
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

    function closeQuickEditRows()
    {
        $('.nxtaf-affiliate-quick-edit-row').prop('hidden', true);
        $('.nxtaf-open-quick-edit').removeClass('is-open');
    }

    function toggleQuickEditRow( affiliateId, $trigger )
    {
        const $row = $('.nxtaf-affiliate-quick-edit-row[data-affiliate-id="' + affiliateId + '"]');

        if (! $row.length ) {
            return;
        }

        if ($row.prop('hidden') ) {
            closeQuickEditRows();
            $row.prop('hidden', false);
            $trigger.addClass('is-open');
            return;
        }

        closeQuickEditRows();
    }

    function saveQuickEdit( $button )
    {
        const affiliateId     = $button.data('id');
        const $row            = $('.nxtaf-affiliate-quick-edit-row[data-affiliate-id="' + affiliateId + '"]');
        const affiliateStatus = $row.find('.nxtaf-affiliate-quick-status').val();
        const portalStatus    = $row.find('.nxtaf-affiliate-quick-portal').val();

        setButtonBusy($button, true, strings.saving || 'Saving...');

        request(
            {
                action: 'nxtaf_quick_edit_affiliate',
                nonce: config.nonce,
                id: affiliateId,
                affiliate_status: affiliateStatus,
                portal_status: portalStatus
            }
        ).done(
            function ( response ) {
                if (! response.success ) {
                    showNotice('error', response.data && response.data.message ? response.data.message : strings.actionFailed);
                    return;
                }

                showNotice('success', response.data.message || strings.quickEditSaved || 'Quick edit saved.');
                reloadSoon();
            }
        ).fail(
            function () {
                showNotice('error', strings.actionFailed || 'The requested action could not be completed.');
            }
        ).always(
            function () {
                setButtonBusy($button, false);
            }
        );
    }

    function saveColumns( $button )
    {
        const columns = $('.nxtaf-affiliate-column-toggle:checked').map(
            function () {
                return $(this).val();
            }
        ).get();

        setButtonBusy($button, true, strings.saving || 'Saving...');

        request(
            {
                action: 'nxtaf_save_affiliate_columns',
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
                    $('#nxtaf-affiliate-column-chooser').prop('hidden', true);
            }
        ).fail(
            function () {
                showNotice('error', strings.actionFailed || 'The requested action could not be completed.');
            }
        ).always(
            function () {
                setButtonBusy($button, false);
            }
        );
    }

    function handleBulkAction( $button )
    {
        const actionType = $('#nxtaf-affiliate-bulk-action').val();
        const ids        = getSelectedIds();

        if (! actionType ) {
            showNotice('warning', strings.selectAction || 'Select an action first.');
            return;
        }

        if (! ids.length ) {
            showNotice('warning', strings.selectRows || 'Select at least one affiliate.');
            return;
        }

        if (confirmations[ actionType ] && ! window.confirm(confirmations[ actionType ]) ) {
            return;
        }

        setButtonBusy($button, true, strings.saving || 'Saving...');

        request(
            {
                action: 'nxtaf_bulk_affiliate_action',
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

                showNotice('success', response.data.message);
                reloadSoon();
            }
        ).fail(
            function () {
                showNotice('error', strings.actionFailed || 'The requested action could not be completed.');
            }
        ).always(
            function () {
                setButtonBusy($button, false);
            }
        );
    }

    function runSingleAction( $button )
    {
        const actionType  = $button.data('action');
        const affiliateId = $button.data('id');
        const redirectUrl = $button.data('redirectUrl') || '';

        if (! actionType || ! affiliateId ) {
            showNotice('error', strings.actionFailed || 'The requested action could not be completed.');
            return;
        }

        if (confirmations[ actionType ] && ! window.confirm(confirmations[ actionType ]) ) {
            return;
        }

        setButtonBusy($button, true, strings.working || strings.loading || 'Working...');

        request(
            {
                action: 'nxtaf_run_affiliate_action',
                nonce: config.nonce,
                action_type: actionType,
                id: affiliateId
            }
        ).done(
            function ( response ) {
                if (! response.success ) {
                    showNotice('error', response.data && response.data.message ? response.data.message : strings.actionFailed);
                    return;
                }

                showNotice('success', response.data.message || '');
                reloadSoon(redirectUrl);
            }
        ).fail(
            function () {
                showNotice('error', strings.actionFailed || 'The requested action could not be completed.');
            }
        ).always(
            function () {
                setButtonBusy($button, false);
            }
        );
    }

    $(
        function () {
            $(document).on(
                'change',
                '#nxtaf-affiliate-select-all',
                function () {
                    $('.nxtaf-affiliate-row-check').prop('checked', $(this).is(':checked'));
                }
            );

            $(document).on(
                'change',
                '.nxtaf-affiliate-row-check',
                function () {
                    const total   = $('.nxtaf-affiliate-row-check').length;
                    const checked = $('.nxtaf-affiliate-row-check:checked').length;

                    $('#nxtaf-affiliate-select-all').prop('checked', total > 0 && total === checked);
                }
            );

            $(document).on(
                'click',
                '#nxtaf-affiliate-column-toggle',
                function ( event ) {
                    event.preventDefault();
                    $('#nxtaf-affiliate-column-chooser').prop('hidden', ! $('#nxtaf-affiliate-column-chooser').prop('hidden'));
                }
            );

            $(document).on(
                'click',
                function ( event ) {
                    if (! $(event.target).closest('.nxtaf-column-chooser-wrap').length ) {
                        $('#nxtaf-affiliate-column-chooser').prop('hidden', true);
                    }
                }
            );

            $(document).on(
                'click',
                '#nxtaf-save-affiliate-columns',
                function ( event ) {
                    event.preventDefault();
                    saveColumns($(this));
                }
            );

            $(document).on(
                'click',
                '#nxtaf-reset-affiliate-columns',
                function ( event ) {
                    event.preventDefault();
                    setColumnChooserSelection(config.defaultColumns || []);
                }
            );

            $(document).on(
                'click',
                '.nxtaf-open-quick-edit',
                function ( event ) {
                    event.preventDefault();
                    toggleQuickEditRow($(this).data('id'), $(this));
                }
            );

            $(document).on(
                'click',
                '.nxtaf-cancel-quick-affiliate',
                function ( event ) {
                    event.preventDefault();
                    closeQuickEditRows();
                }
            );

            $(document).on(
                'click',
                '.nxtaf-save-quick-affiliate',
                function ( event ) {
                    event.preventDefault();
                    saveQuickEdit($(this));
                }
            );

            $(document).on(
                'click',
                '#nxtaf-apply-affiliate-bulk-action',
                function ( event ) {
                    event.preventDefault();
                    handleBulkAction($(this));
                }
            );

            $(document).on(
                'click',
                '.nxtaf-run-affiliate-action',
                function ( event ) {
                    event.preventDefault();
                    runSingleAction($(this));
                }
            );
        }
    );
}( jQuery ) );
