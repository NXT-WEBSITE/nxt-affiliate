/**
 * Tracking admin interactions.
 *
 * @package NXT_Affiliate
 */

( function ( $ ) {
    'use strict';

    const config  = window.nxtafTracking || {};
    const strings = config.strings || {};

    function showNotice( type, message )
    {
        const $notice = $('#nxtaf-tracking-notice');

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

    function setColumnChooserSelection( columns )
    {
        const selected = Array.isArray(columns) ? columns : [];

        $('.nxtaf-tracking-column-toggle').each(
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

    function saveColumns( $button )
    {
        const columns = $('.nxtaf-tracking-column-toggle:checked').map(
            function () {
                return $(this).val();
            }
        ).get();

        setButtonBusy($button, true, strings.saving || 'Saving...');

        request(
            {
                action: 'nxtaf_save_tracking_columns',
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
                    $('#nxtaf-tracking-column-chooser').prop('hidden', true);
            }
        ).fail(
            function () {
                showNotice('error', strings.actionFailed || 'The requested tracking action could not be completed.');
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
                'click',
                '#nxtaf-tracking-column-toggle',
                function ( event ) {
                    event.preventDefault();
                    $('#nxtaf-tracking-column-chooser').prop('hidden', ! $('#nxtaf-tracking-column-chooser').prop('hidden'));
                }
            );

            $(document).on(
                'click',
                function ( event ) {
                    if (! $(event.target).closest('.nxtaf-column-chooser-wrap').length ) {
                        $('#nxtaf-tracking-column-chooser').prop('hidden', true);
                    }
                }
            );

            $(document).on(
                'click',
                '#nxtaf-save-tracking-columns',
                function ( event ) {
                    event.preventDefault();
                    saveColumns($(this));
                }
            );

            $(document).on(
                'click',
                '#nxtaf-reset-tracking-columns',
                function ( event ) {
                    event.preventDefault();
                    setColumnChooserSelection(config.defaultColumns || []);
                }
            );
        }
    );
}( jQuery ) );
