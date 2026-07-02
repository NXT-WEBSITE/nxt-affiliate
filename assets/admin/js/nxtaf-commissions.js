/**
 * Commissions admin interactions.
 *
 * @package NXT_Affiliate
 */

( function ( $ ) {
    'use strict';

    const config         = window.nxtafCommissions || {};
    const paymentMethods = config.paymentMethods || {};
    const strings        = config.strings || {};
    const confirmations  = config.confirmations || {};
    let modalState       = null;

    function showNotice( type, message )
    {
        const $notice = $('#nxtaf-commissions-notice');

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

    function populatePaymentMethodOptions( $select, selectedValue )
    {
        const currentValue = selectedValue || '';

        if (! $select.length ) {
            return;
        }

        $select.empty();
        $select.append(
            $('<option></option>')
            .val('')
            .text(strings.paymentMethodPlaceholder || 'Select a payment method')
        );

        Object.keys(paymentMethods).forEach(
            function ( methodKey ) {
                const $option = $('<option></option>')
                .val(methodKey)
                .text(paymentMethods[ methodKey ]);

                if (currentValue === methodKey ) {
                    $option.prop('selected', true);
                }

                $select.append($option);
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

    function ensureActionReasonModal()
    {
        let $modal = $('#nxtaf-commission-action-reason-modal');

        if ($modal.length ) {
            return $modal;
        }

        $modal = $(
            '<div id="nxtaf-commission-action-reason-modal" class="nxtaf-admin-modal" hidden>' +
            '<div class="nxtaf-admin-modal__backdrop"></div>' +
            '<div class="nxtaf-admin-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="nxtaf-commission-action-reason-title">' +
                    '<div class="nxtaf-admin-modal__header">' +
                        '<h2 id="nxtaf-commission-action-reason-title" class="nxtaf-admin-modal__title"></h2>' +
                    '</div>' +
                    '<div class="nxtaf-admin-modal__body">' +
                        '<label class="nxtaf-admin-modal__field" for="nxtaf-commission-action-reason-input">' +
                            '<span class="nxtaf-admin-modal__label"></span>' +
                            '<textarea id="nxtaf-commission-action-reason-input" rows="5"></textarea>' +
                        '</label>' +
                        '<p class="nxtaf-admin-modal__error" hidden></p>' +
                    '</div>' +
                    '<div class="nxtaf-admin-modal__footer">' +
                        '<button type="button" class="button" data-modal-action="cancel"></button>' +
                        '<button type="button" class="button button-primary" data-modal-action="confirm"></button>' +
                    '</div>' +
            '</div>' +
            '</div>'
        );

        $modal.find('.nxtaf-admin-modal__label').text(strings.actionReasonLabel || 'Action Reason');
        $modal.find('[data-modal-action="cancel"]').text(strings.cancel || 'Cancel');
        $('body').append($modal);

        return $modal;
    }

    function closeActionReasonModal()
    {
        const $modal = $('#nxtaf-commission-action-reason-modal');

        if (! $modal.length ) {
            return;
        }

        $modal.prop('hidden', true);
        $modal.find('.nxtaf-admin-modal__error').prop('hidden', true).text('');
        $modal.find('#nxtaf-commission-action-reason-input').val('');
        modalState = null;
    }

    function ensureMarkPaidModal()
    {
        let $modal = $('#nxtaf-commission-mark-paid-modal');

        if ($modal.length ) {
            return $modal;
        }

        $modal = $(
            '<div id="nxtaf-commission-mark-paid-modal" class="nxtaf-admin-modal" hidden>' +
            '<div class="nxtaf-admin-modal__backdrop"></div>' +
            '<div class="nxtaf-admin-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="nxtaf-commission-mark-paid-title">' +
                    '<div class="nxtaf-admin-modal__header">' +
                        '<h2 id="nxtaf-commission-mark-paid-title" class="nxtaf-admin-modal__title"></h2>' +
                    '</div>' +
                    '<div class="nxtaf-admin-modal__body">' +
                        '<label class="nxtaf-admin-modal__field" for="nxtaf-commission-payment-method">' +
                            '<span class="nxtaf-admin-modal__label nxtaf-admin-modal__payment-method-label"></span>' +
                            '<select id="nxtaf-commission-payment-method"></select>' +
                        '</label>' +
                        '<label class="nxtaf-admin-modal__field" for="nxtaf-commission-reference-number">' +
                            '<span class="nxtaf-admin-modal__label nxtaf-admin-modal__reference-label"></span>' +
                            '<input id="nxtaf-commission-reference-number" type="text" />' +
                        '</label>' +
                        '<label class="nxtaf-admin-modal__field" for="nxtaf-commission-payment-note">' +
                            '<span class="nxtaf-admin-modal__label nxtaf-admin-modal__note-label"></span>' +
                            '<textarea id="nxtaf-commission-payment-note" rows="4"></textarea>' +
                        '</label>' +
                        '<p class="nxtaf-admin-modal__error" hidden></p>' +
                    '</div>' +
                    '<div class="nxtaf-admin-modal__footer">' +
                        '<button type="button" class="button" data-modal-action="cancel"></button>' +
                        '<button type="button" class="button button-primary" data-modal-action="confirm"></button>' +
                    '</div>' +
            '</div>' +
            '</div>'
        );

        $modal.find('.nxtaf-admin-modal__payment-method-label').text(strings.paymentMethodLabel || 'Payment Method');
        $modal.find('.nxtaf-admin-modal__reference-label').text(strings.referenceLabel || 'Reference Number');
        $modal.find('.nxtaf-admin-modal__note-label').text(strings.noteLabel || 'Payment Note');
        $modal.find('[data-modal-action="cancel"]').text(strings.cancel || 'Cancel');
        $modal.find('[data-modal-action="confirm"]').text(strings.markPaidButton || 'Mark as Paid');
        $('body').append($modal);

        return $modal;
    }

    function closeMarkPaidModal()
    {
        const $modal = $('#nxtaf-commission-mark-paid-modal');

        if (! $modal.length ) {
            return;
        }

        $modal.prop('hidden', true);
        $modal.find('.nxtaf-admin-modal__error').prop('hidden', true).text('');
        $modal.find('#nxtaf-commission-payment-method').empty();
        $modal.find('#nxtaf-commission-reference-number, #nxtaf-commission-payment-note').val('');
        modalState = null;
    }

    function showMarkPaidModalError( message )
    {
        const $modal = $('#nxtaf-commission-mark-paid-modal');
        const $error = $modal.find('.nxtaf-admin-modal__error');

        $error.text(message || strings.actionFailed || 'The requested commission action could not be completed.');
        $error.prop('hidden', false);
    }

    function openMarkPaidModal( $button )
    {
        const $modal        = ensureMarkPaidModal();
        const $methodSelect = $modal.find('#nxtaf-commission-payment-method');
        const $reference    = $modal.find('#nxtaf-commission-reference-number');
        const $note         = $modal.find('#nxtaf-commission-payment-note');

        modalState = {
            actionType: 'mark_paid',
            commissionId: $button.data('commission-id') || 0
        };

        $modal.find('.nxtaf-admin-modal__title').text(strings.markPaidTitle || 'Mark Commission as Paid');
        $modal.find('.nxtaf-admin-modal__error').prop('hidden', true).text('');
        populatePaymentMethodOptions($methodSelect, '');
        $reference.attr('placeholder', strings.referencePlaceholder || 'Enter the payout reference number.').val('');
        $note.attr('placeholder', strings.notePlaceholder || 'Add an optional internal note for this settlement.').val('');
        $modal.prop('hidden', false);
        $methodSelect.trigger('focus');
    }

    function showModalError( message )
    {
        const $modal = $('#nxtaf-commission-action-reason-modal');
        const $error = $modal.find('.nxtaf-admin-modal__error');

        $error.text(message || strings.actionReasonRequired || 'An action reason is required for this commission action.');
        $error.prop('hidden', false);
    }

    function getModalTitle( actionType )
    {
        if ('reject' === actionType ) {
            return strings.rejectTitle || 'Reject Commission';
        }

        if ('invalidate' === actionType ) {
            return strings.invalidateTitle || 'Invalidate Commission';
        }

        return strings.actionReasonLabel || 'Action Reason';
    }

    function getModalConfirmLabel( actionType )
    {
        if ('reject' === actionType ) {
            return strings.rejectButton || 'Reject Commission';
        }

        if ('invalidate' === actionType ) {
            return strings.invalidateButton || 'Invalidate Commission';
        }

        return strings.saving || 'Saving...';
    }

    function openActionReasonModal( $button )
    {
        const actionType   = $button.data('action-type') || '';
        const commissionId = $button.data('commission-id') || 0;
        const $modal       = ensureActionReasonModal();
        const $input       = $modal.find('#nxtaf-commission-action-reason-input');
        const $confirm     = $modal.find('[data-modal-action="confirm"]');

        modalState = {
            actionType: actionType,
            commissionId: commissionId
        };

        $modal.find('.nxtaf-admin-modal__title').text(getModalTitle(actionType));
        $confirm.text(getModalConfirmLabel(actionType));
        $input.attr('placeholder', strings.actionReasonPlaceholder || 'Enter the internal reason for this action.');
        $modal.find('.nxtaf-admin-modal__error').prop('hidden', true).text('');
        $modal.prop('hidden', false);
        $input.trigger('focus');
    }

    function setColumnChooserSelection( columns )
    {
        const selected = Array.isArray(columns) ? columns : [];

        $('.nxtaf-commission-column-toggle').each(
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
        const columns = $('.nxtaf-commission-column-toggle:checked').map(
            function () {
                return $(this).val();
            }
        ).get();

        setButtonBusy($button, true, strings.saving || 'Saving...');

        request(
            {
                action: 'nxtaf_save_commission_columns',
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
                    $('#nxtaf-commission-column-chooser').prop('hidden', true);
            }
        ).fail(
            function () {
                showNotice('error', strings.actionFailed || 'The requested commission action could not be completed.');
            }
        ).always(
            function () {
                setButtonBusy($button, false);
            }
        );
    }

    function updateCommissionStatus( $button, actionData )
    {
        const actionType   = $button.data('action-type') || '';
        const commissionId = $button.data('commission-id') || 0;
        const message      = confirmations[ actionType ] || '';
        const payloadData  = actionData && 'object' === typeof actionData ? actionData : {};

        if (! actionType || ! commissionId ) {
            showNotice('error', strings.actionFailed || 'The requested commission action could not be completed.');
            return;
        }

        if (message && ! window.confirm(message) ) {
            return;
        }

        setButtonBusy($button, true, strings.loading || 'Loading...');

        request(
            {
                action: 'nxtaf_update_commission_status',
                nonce: config.nonce,
                commission_id: commissionId,
                action_type: actionType,
                action_reason: payloadData.actionReason || '',
                payment_method: payloadData.paymentMethod || '',
                reference_number: payloadData.referenceNumber || '',
                notes: payloadData.notes || ''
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
                showNotice('error', strings.actionFailed || 'The requested commission action could not be completed.');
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
                '#nxtaf-commission-column-toggle',
                function ( event ) {
                    event.preventDefault();
                    $('#nxtaf-commission-column-chooser').prop('hidden', ! $('#nxtaf-commission-column-chooser').prop('hidden'));
                }
            );

            $(document).on(
                'click',
                function ( event ) {
                    if (! $(event.target).closest('.nxtaf-column-chooser-wrap').length ) {
                        $('#nxtaf-commission-column-chooser').prop('hidden', true);
                    }
                }
            );

            $(document).on(
                'click',
                '#nxtaf-save-commission-columns',
                function ( event ) {
                    event.preventDefault();
                    saveColumns($(this));
                }
            );

            $(document).on(
                'click',
                '#nxtaf-reset-commission-columns',
                function ( event ) {
                    event.preventDefault();
                    setColumnChooserSelection(config.defaultColumns || []);
                }
            );

            $(document).on(
                'click',
                '.nxtaf-commission-action-link',
                function ( event ) {
                    event.preventDefault();
                    const $button    = $(this);
                    const actionType = $button.data('action-type') || '';

                    if ('reject' === actionType || 'invalidate' === actionType ) {
                        openActionReasonModal($button);
                        return;
                    }

                    if ('mark_paid' === actionType ) {
                        openMarkPaidModal($button);
                        return;
                    }

                            updateCommissionStatus($button);
                }
            );

            $(document).on(
                'click',
                '#nxtaf-commission-action-reason-modal [data-modal-action="cancel"], #nxtaf-commission-action-reason-modal .nxtaf-admin-modal__backdrop',
                function ( event ) {
                    event.preventDefault();
                    closeActionReasonModal();
                }
            );

            $(document).on(
                'click',
                '#nxtaf-commission-mark-paid-modal [data-modal-action="cancel"], #nxtaf-commission-mark-paid-modal .nxtaf-admin-modal__backdrop',
                function ( event ) {
                    event.preventDefault();
                    closeMarkPaidModal();
                }
            );

            $(document).on(
                'click',
                '#nxtaf-commission-action-reason-modal [data-modal-action="confirm"]',
                function ( event ) {
                    const $modal   = $('#nxtaf-commission-action-reason-modal');
                    const $input   = $modal.find('#nxtaf-commission-action-reason-input');
                    const rawValue = $input.val();
                    const reason   = 'string' === typeof rawValue ? rawValue.trim() : '';

                    event.preventDefault();

                    if (! modalState || ! modalState.actionType || ! modalState.commissionId ) {
                        closeActionReasonModal();
                        showNotice('error', strings.actionFailed || 'The requested commission action could not be completed.');
                        return;
                    }

                    if (! reason ) {
                        showModalError(strings.actionReasonRequired || 'An action reason is required for this commission action.');
                        $input.trigger('focus');
                        return;
                    }

                            $modal.find('.nxtaf-admin-modal__error').prop('hidden', true).text('');
                            updateCommissionStatus(
                                $(
                                    '<button type="button"></button>'
                                )
                                    .attr('data-action-type', modalState.actionType)
                                    .attr('data-commission-id', modalState.commissionId),
                                { actionReason: reason }
                            );
                    closeActionReasonModal();
                }
            );

            $(document).on(
                'click',
                '#nxtaf-commission-mark-paid-modal [data-modal-action="confirm"]',
                function ( event ) {
                    const $modal          = $('#nxtaf-commission-mark-paid-modal');
                    const paymentMethod   = $modal.find('#nxtaf-commission-payment-method').val() || '';
                    const referenceInput  = $modal.find('#nxtaf-commission-reference-number').val();
                    const noteInput       = $modal.find('#nxtaf-commission-payment-note').val();
                    const referenceNumber = 'string' === typeof referenceInput ? referenceInput.trim() : '';
                    const noteValue       = 'string' === typeof noteInput ? noteInput.trim() : '';

                    event.preventDefault();

                    if (! modalState || ! modalState.actionType || ! modalState.commissionId ) {
                        closeMarkPaidModal();
                        showNotice('error', strings.actionFailed || 'The requested commission action could not be completed.');
                        return;
                    }

                    if (! paymentMethod ) {
                        showMarkPaidModalError(strings.paymentMethodRequired || 'Please select a payment method before marking this commission as paid.');
                        $modal.find('#nxtaf-commission-payment-method').trigger('focus');
                        return;
                    }

                    if (! referenceNumber ) {
                        showMarkPaidModalError(strings.referenceRequired || 'A reference number is required before marking this commission as paid.');
                        $modal.find('#nxtaf-commission-reference-number').trigger('focus');
                        return;
                    }

                            $modal.find('.nxtaf-admin-modal__error').prop('hidden', true).text('');
                            updateCommissionStatus(
                                $(
                                    '<button type="button"></button>'
                                )
                                    .attr('data-action-type', modalState.actionType)
                                    .attr('data-commission-id', modalState.commissionId),
                                {
                                    paymentMethod: paymentMethod,
                                    referenceNumber: referenceNumber,
                                    notes: noteValue
                                }
                            );
                    closeMarkPaidModal();
                }
            );

            $(document).on(
                'keydown',
                function ( event ) {
                    if ('Escape' === event.key && $('#nxtaf-commission-action-reason-modal').length && ! $('#nxtaf-commission-action-reason-modal').prop('hidden') ) {
                        closeActionReasonModal();
                        return;
                    }

                    if ('Escape' === event.key && $('#nxtaf-commission-mark-paid-modal').length && ! $('#nxtaf-commission-mark-paid-modal').prop('hidden') ) {
                        closeMarkPaidModal();
                    }
                }
            );
        }
    );
}( jQuery ) );
