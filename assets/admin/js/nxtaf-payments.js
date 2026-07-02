/**
 * Payments admin interactions.
 *
 * @package NXT_Affiliate
 */

( function ( $ ) {
    'use strict';

    const config         = window.nxtafPayments || {};
    const paymentMethods = config.paymentMethods || {};
    const strings        = config.strings || {};
    let modalState       = null;

    function showNotice( type, message )
    {
        const $notice = $('#nxtaf-payments-notice');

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

    function normalizeAmountValue( value )
    {
        const parsed = parseFloat(value || '0');

        if (Number.isNaN(parsed) ) {
            return 0;
        }

        return Number(parsed.toFixed(6));
    }

    function setColumnChooserSelection( columns )
    {
        const selected = Array.isArray(columns) ? columns : [];

        $('.nxtaf-payment-column-toggle').each(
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
        const columns = $('.nxtaf-payment-column-toggle:checked').map(
            function () {
                return $(this).val();
            }
        ).get();

        setButtonBusy($button, true, strings.saving || 'Saving...');

        request(
            {
                action: 'nxtaf_save_payment_columns',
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
                    $('#nxtaf-payment-column-chooser').prop('hidden', true);
            }
        ).fail(
            function () {
                showNotice('error', strings.actionFailed || 'The requested payment action could not be completed.');
            }
        ).always(
            function () {
                setButtonBusy($button, false);
            }
        );
    }

    function ensurePaymentActionModal()
    {
        let $modal = $('#nxtaf-payment-action-modal');

        if ($modal.length ) {
            return $modal;
        }

        $modal = $(
            '<div id="nxtaf-payment-action-modal" class="nxtaf-admin-modal" hidden>' +
            '<div class="nxtaf-admin-modal__backdrop"></div>' +
            '<div class="nxtaf-admin-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="nxtaf-payment-action-title">' +
                    '<div class="nxtaf-admin-modal__header">' +
                        '<h2 id="nxtaf-payment-action-title" class="nxtaf-admin-modal__title"></h2>' +
                    '</div>' +
                    '<div class="nxtaf-admin-modal__body">' +
                        '<p class="nxtaf-admin-modal__message" hidden></p>' +
                        '<label class="nxtaf-admin-modal__field nxtaf-payment-modal__method" hidden for="nxtaf-payment-method">' +
                            '<span class="nxtaf-admin-modal__method-label"></span>' +
                            '<select id="nxtaf-payment-method"></select>' +
                        '</label>' +
                        '<label class="nxtaf-admin-modal__field nxtaf-payment-modal__reference" hidden for="nxtaf-payment-reference-number">' +
                            '<span class="nxtaf-admin-modal__label"></span>' +
                            '<input id="nxtaf-payment-reference-number" type="text" />' +
                        '</label>' +
                        '<label class="nxtaf-admin-modal__field nxtaf-payment-modal__textarea" hidden for="nxtaf-payment-action-textarea">' +
                            '<span class="nxtaf-admin-modal__textarea-label"></span>' +
                            '<textarea id="nxtaf-payment-action-textarea" rows="4"></textarea>' +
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

        $modal.find('[data-modal-action="cancel"]').text(strings.cancel || 'Close');
        $('body').append($modal);

        return $modal;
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

    function closePaymentActionModal()
    {
        const $modal = $('#nxtaf-payment-action-modal');

        if (! $modal.length ) {
            return;
        }

        $modal.prop('hidden', true);
        $modal.find('.nxtaf-admin-modal__message').prop('hidden', true).text('');
        $modal.find('.nxtaf-payment-modal__method, .nxtaf-payment-modal__reference, .nxtaf-payment-modal__textarea').prop('hidden', true);
        $modal.find('.nxtaf-admin-modal__error').prop('hidden', true).text('');
        $modal.find('#nxtaf-payment-method').empty();
        $modal.find('#nxtaf-payment-reference-number, #nxtaf-payment-action-textarea').val('');
        modalState = null;
    }

    function showModalError( message )
    {
        const $modal = $('#nxtaf-payment-action-modal');
        const $error = $modal.find('.nxtaf-admin-modal__error');

        $error.text(message || strings.actionFailed || 'The requested payment action could not be completed.');
        $error.prop('hidden', false);
    }

    function openPaymentActionModal( state )
    {
        const $modal        = ensurePaymentActionModal();
        const $message      = $modal.find('.nxtaf-admin-modal__message');
        const $methodWrap   = $modal.find('.nxtaf-payment-modal__method');
        const $methodSelect = $modal.find('#nxtaf-payment-method');
        const $reference    = $modal.find('.nxtaf-payment-modal__reference');
        const $textareaWrap = $modal.find('.nxtaf-payment-modal__textarea');
        const $confirm      = $modal.find('[data-modal-action="confirm"]');
        const $referenceInp = $modal.find('#nxtaf-payment-reference-number');
        const $textarea     = $modal.find('#nxtaf-payment-action-textarea');
        const actionType    = state && state.actionType ? state.actionType : '';

        modalState = state;
        $modal.find('.nxtaf-admin-modal__error').prop('hidden', true).text('');
        $message.prop('hidden', true).text('');
        $methodWrap.prop('hidden', true);
        $reference.prop('hidden', true);
        $textareaWrap.prop('hidden', true);
        $methodSelect.empty();
        $referenceInp.val('');
        $textarea.val('');

        if ('mark_paid' === actionType ) {
            $modal.find('.nxtaf-admin-modal__title').text(strings.markPaidTitle || 'Mark Payment as Paid');
            $modal.find('.nxtaf-admin-modal__method-label').text(strings.paymentMethodLabel || 'Payment Method');
            $modal.find('.nxtaf-admin-modal__label').text(strings.referenceLabel || 'Reference Number');
            $modal.find('.nxtaf-admin-modal__textarea-label').text(strings.noteLabel || 'Payment Note');
            $confirm.text(strings.markPaidButton || 'Mark as Paid');
            $methodWrap.prop('hidden', false);
            $reference.prop('hidden', false);
            $textareaWrap.prop('hidden', false);
            populatePaymentMethodOptions($methodSelect, state && state.paymentMethod ? state.paymentMethod : '');
            $referenceInp.attr('placeholder', strings.referencePlaceholder || 'Enter the payout reference number.');
            $textarea.attr('placeholder', strings.notePlaceholder || 'Add an optional internal note for this settlement.');
            $modal.prop('hidden', false);
            $methodSelect.trigger('focus');
            return;
        }

        if ('move_to_hold' === actionType ) {
            $modal.find('.nxtaf-admin-modal__title').text(strings.holdTitle || 'Move Payment to Hold');
            $modal.find('.nxtaf-admin-modal__textarea-label').text(strings.holdLabel || 'Hold Reason');
            $confirm.text(strings.holdButton || 'Move to Hold');
            $textareaWrap.prop('hidden', false);
            $textarea.attr('placeholder', strings.holdPlaceholder || 'Enter the internal reason for putting this payout on hold.');
            $message.text(strings.holdMessage || '').prop('hidden', ! strings.holdMessage);
            $modal.prop('hidden', false);
            $textarea.trigger('focus');
            return;
        }

        if ('cancel' === actionType ) {
            $modal.find('.nxtaf-admin-modal__title').text(strings.cancelTitle || 'Cancel Payment');
            $modal.find('.nxtaf-admin-modal__textarea-label').text(strings.noteLabel || 'Payment Note');
            $confirm.text(strings.cancelButton || 'Cancel Payment');
            $textareaWrap.prop('hidden', false);
            $textarea.attr('placeholder', strings.notePlaceholder || 'Add an optional internal note for this settlement.');
            $message.text(strings.cancelWarning || '').prop('hidden', ! strings.cancelWarning);
            $modal.prop('hidden', false);
            $textarea.trigger('focus');
            return;
        }

        if ('save_draft' === actionType ) {
            $modal.find('.nxtaf-admin-modal__title').text(strings.adjustmentReasonTitle || 'Update Draft Adjustment');
            $modal.find('.nxtaf-admin-modal__textarea-label').text(strings.adjustmentReasonLabel || 'Adjustment Reason');
            $confirm.text(strings.adjustmentReasonButton || 'Save Draft Changes');
            $textareaWrap.prop('hidden', false);
            $textarea.attr('placeholder', strings.adjustmentReasonPlaceholder || 'Enter the internal reason for changing this adjustment amount.');
            $message.text(strings.adjustmentReasonMessage || '').prop('hidden', ! strings.adjustmentReasonMessage);
            $modal.prop('hidden', false);
            $textarea.trigger('focus');
        }
    }

    function getWorkspaceFilters()
    {
        return {
            search: $('input[name="filter_search"]').val() || '',
            affiliate_id: $('input[name="filter_affiliate_id"]').val() || 0,
            currency: $('input[name="filter_currency"]').val() || '',
            date_from: $('input[name="filter_date_from"]').val() || '',
            date_to: $('input[name="filter_date_to"]').val() || ''
        };
    }

    function getSelectedCommissionIds()
    {
        return $('.nxtaf-payment-commission-checkbox:checked').map(
            function () {
                return $(this).val();
            }
        ).get();
    }

    function updateWorkspaceSelectionState()
    {
        const selectAllMatching = $('#nxtaf-payment-select-all-matching').is(':checked');
        const $pageToggle       = $('#nxtaf-payment-select-page');
        const $rowCheckboxes    = $('.nxtaf-payment-commission-checkbox');

        if (selectAllMatching ) {
            $pageToggle.prop('checked', false).prop('disabled', true);
            $rowCheckboxes.prop('checked', false).prop('disabled', true);
            return;
        }

        $pageToggle.prop('disabled', false);
        $rowCheckboxes.prop('disabled', false);
    }

    function updateSummaryFields( data )
    {
        const summary = data || {};

        $('[data-summary-field]').each(
            function () {
                const $field = $(this);
                const key    = $field.data('summary-field');

                if ('undefined' !== typeof summary[ key ] ) {
                    $field.text(summary[ key ]);
                }
            }
        );
    }

    function refreshSelectionSummary()
    {
        const filters = getWorkspaceFilters();

        if (! $('[data-summary-field]').length ) {
            return;
        }

        request(
            {
                action: 'nxtaf_get_payment_selection_summary',
                nonce: config.nonce,
                search: filters.search,
                affiliate_id: filters.affiliate_id,
                currency: filters.currency,
                date_from: filters.date_from,
                date_to: filters.date_to,
                commission_ids: getSelectedCommissionIds(),
                select_all_matching: $('#nxtaf-payment-select-all-matching').is(':checked') ? 1 : 0
            }
        ).done(
            function ( response ) {
                if (! response.success || ! response.data || ! response.data.data ) {
                    showNotice('error', strings.summaryFailed || 'The payout summary could not be refreshed.');
                    return;
                }

                updateSummaryFields(response.data.data);
            }
        ).fail(
            function () {
                showNotice('error', strings.summaryFailed || 'The payout summary could not be refreshed.');
            }
        );
    }

    function validateCreateForm()
    {
        const adjustmentAmount      = normalizeAmountValue($('#nxtaf-adjustment-amount').val());
        const adjustmentReasonInput = $('#nxtaf-adjustment-reason').val();
        const adjustmentReason      = 'string' === typeof adjustmentReasonInput ? adjustmentReasonInput.trim() : '';
        const hasSelection          = $('#nxtaf-payment-select-all-matching').is(':checked') || getSelectedCommissionIds().length > 0;

        if (! hasSelection ) {
            showNotice('error', strings.selectRows || 'Select at least one commission or use Select all matching filters.');
            return false;
        }

        if (0 !== adjustmentAmount && ! adjustmentReason ) {
            showNotice('error', strings.adjustmentReasonRequired || 'An adjustment reason is required when the adjustment amount changes.');
            $('#nxtaf-adjustment-reason').trigger('focus');
            return false;
        }

        return true;
    }

    function buildDraftPayload( $form )
    {
        const paymentId          = $form.data('payment-id') || 0;
        const originalAdjustment = normalizeAmountValue($form.data('original-adjustment') || '0');
        const newAdjustment      = normalizeAmountValue($form.find('[name="adjustment_amount"]').val());
        const notesInput         = $form.find('[name="notes"]').val();

        return {
            paymentId: paymentId,
            paymentMethod: $form.find('[name="payment_method"]').val() || '',
            adjustmentAmount: newAdjustment,
            adjustmentAmountRaw: $form.find('[name="adjustment_amount"]').val() || '0',
            originalAdjustmentAmount: originalAdjustment,
            notes: 'string' === typeof notesInput ? notesInput : '',
            adjustmentChanged: originalAdjustment !== newAdjustment
        };
    }

    function submitDraftUpdate( payload, adjustmentReason )
    {
        let $submitButton = $('.nxtaf-payment-draft-form button[type="submit"]').first();

        if (! $submitButton.length ) {
            $submitButton = $('.nxtaf-payments-page__footer-actions button[form="nxtaf-payment-draft-form"]').first();
        }

        setButtonBusy($submitButton, true, strings.saving || 'Saving...');

        request(
            {
                action: 'nxtaf_update_draft_payment',
                nonce: config.nonce,
                payment_id: payload.paymentId,
                payment_method: payload.paymentMethod,
                adjustment_amount: payload.adjustmentAmountRaw,
                adjustment_reason: adjustmentReason || '',
                notes: payload.notes
            }
        ).done(
            function ( response ) {
                if (! response.success ) {
                    showNotice('error', response.data && response.data.message ? response.data.message : strings.actionFailed);
                    return;
                }

                showNotice('success', response.data.message || strings.draftUpdateButton || 'Save Draft Changes');
                reloadSoon();
            }
        ).fail(
            function () {
                showNotice('error', strings.actionFailed || 'The requested payment action could not be completed.');
            }
        ).always(
            function () {
                setButtonBusy($submitButton, false);
            }
        );
    }

    function submitModalAction()
    {
        const $modal          = $('#nxtaf-payment-action-modal');
        const $confirm        = $modal.find('[data-modal-action="confirm"]');
        const actionType      = modalState && modalState.actionType ? modalState.actionType : '';
        const paymentId       = modalState && modalState.paymentId ? modalState.paymentId : 0;
        const draftPayload    = modalState && modalState.payload ? modalState.payload : null;
        const paymentMethod   = $modal.find('#nxtaf-payment-method').val() || '';
        const referenceInput  = $modal.find('#nxtaf-payment-reference-number').val();
        const textareaInput   = $modal.find('#nxtaf-payment-action-textarea').val();
        const referenceNumber = 'string' === typeof referenceInput ? referenceInput.trim() : '';
        const textareaValue   = 'string' === typeof textareaInput ? textareaInput.trim() : '';
        let payload           = {};

        if (! actionType || ! paymentId ) {
            closePaymentActionModal();
            showNotice('error', strings.actionFailed || 'The requested payment action could not be completed.');
            return;
        }

        if ('mark_paid' === actionType ) {
            if (! paymentMethod ) {
                showModalError(strings.paymentMethodRequired || 'Please select a payment method before marking this payment as paid.');
                $modal.find('#nxtaf-payment-method').trigger('focus');
                return;
            }

            if (! referenceNumber ) {
                showModalError(strings.referenceRequired || 'A reference number is required before marking this payment as paid.');
                $modal.find('#nxtaf-payment-reference-number').trigger('focus');
                return;
            }

            payload = {
                action: 'nxtaf_mark_payment_paid',
                nonce: config.nonce,
                payment_id: paymentId,
                payment_method: paymentMethod,
                reference_number: referenceNumber,
                notes: textareaValue
            };
        } else if ('move_to_hold' === actionType ) {
            if (! textareaValue ) {
                showModalError(strings.holdRequired || 'A hold reason is required before moving this payment to Hold.');
                $modal.find('#nxtaf-payment-action-textarea').trigger('focus');
                return;
            }

            payload = {
                action: 'nxtaf_hold_payment',
                nonce: config.nonce,
                payment_id: paymentId,
                hold_reason: textareaValue
            };
        } else if ('cancel' === actionType ) {
            payload = {
                action: 'nxtaf_cancel_payment',
                nonce: config.nonce,
                payment_id: paymentId,
                cancel_reason: textareaValue
            };
        } else if ('save_draft' === actionType ) {
            if (! textareaValue ) {
                showModalError(strings.adjustmentReasonRequired || 'An adjustment reason is required when the adjustment amount changes.');
                $modal.find('#nxtaf-payment-action-textarea').trigger('focus');
                return;
            }

            if (! draftPayload ) {
                closePaymentActionModal();
                showNotice('error', strings.actionFailed || 'The requested payment action could not be completed.');
                return;
            }

            closePaymentActionModal();
            submitDraftUpdate(draftPayload, textareaValue);
            return;
        }

        setButtonBusy($confirm, true, strings.saving || 'Saving...');

        request(payload).done(
            function ( response ) {
                if (! response.success ) {
                    showModalError(response.data && response.data.message ? response.data.message : strings.actionFailed);
                    return;
                }

                closePaymentActionModal();
                showNotice('success', response.data.message || '');
                reloadSoon();
            }
        ).fail(
            function () {
                showModalError(strings.actionFailed || 'The requested payment action could not be completed.');
            }
        ).always(
            function () {
                setButtonBusy($confirm, false);
            }
        );
    }

    $(
        function () {
            $(document).on(
                'click',
                '#nxtaf-payment-column-toggle',
                function ( event ) {
                    event.preventDefault();
                    $('#nxtaf-payment-column-chooser').prop('hidden', ! $('#nxtaf-payment-column-chooser').prop('hidden'));
                }
            );

            $(document).on(
                'click',
                function ( event ) {
                    if (! $(event.target).closest('.nxtaf-column-chooser-wrap').length ) {
                        $('#nxtaf-payment-column-chooser').prop('hidden', true);
                    }
                }
            );

            $(document).on(
                'click',
                '#nxtaf-save-payment-columns',
                function ( event ) {
                    event.preventDefault();
                    saveColumns($(this));
                }
            );

            $(document).on(
                'click',
                '#nxtaf-reset-payment-columns',
                function ( event ) {
                    event.preventDefault();
                    setColumnChooserSelection(config.defaultColumns || []);
                }
            );

            $(document).on(
                'click',
                '.nxtaf-payment-action-link',
                function ( event ) {
                    const $button    = $(this);
                    const actionType = $button.data('action-type') || '';
                    const paymentId  = $button.data('payment-id') || 0;

                    event.preventDefault();

                    if ('resume' === actionType ) {
                        setButtonBusy($button, true, strings.saving || 'Saving...');

                        request(
                            {
                                action: 'nxtaf_resume_payment',
                                nonce: config.nonce,
                                payment_id: paymentId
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
                                   showNotice('error', strings.actionFailed || 'The requested payment action could not be completed.');
                            }
                        ).always(
                            function () {
                                   setButtonBusy($button, false);
                            }
                        );
                        return;
                    }

                    openPaymentActionModal(
                        {
                            actionType: actionType,
                            paymentId: paymentId,
                            paymentMethod: $button.data('payment-method') || ''
                        }
                    );
                }
            );

            $(document).on(
                'submit',
                '.nxtaf-payment-draft-form',
                function ( event ) {
                    const payload = buildDraftPayload($(this));

                    event.preventDefault();

                    if (! payload.paymentId ) {
                        showNotice('error', strings.actionFailed || 'The requested payment action could not be completed.');
                        return;
                    }

                    if (payload.adjustmentChanged ) {
                        openPaymentActionModal(
                            {
                                actionType: 'save_draft',
                                paymentId: payload.paymentId,
                                payload: payload
                            }
                        );
                        return;
                    }

                            submitDraftUpdate(payload, '');
                }
            );

            $(document).on(
                'click',
                '#nxtaf-payment-action-modal [data-modal-action="cancel"], #nxtaf-payment-action-modal .nxtaf-admin-modal__backdrop',
                function ( event ) {
                    event.preventDefault();
                    closePaymentActionModal();
                }
            );

            $(document).on(
                'click',
                '#nxtaf-payment-action-modal [data-modal-action="confirm"]',
                function ( event ) {
                    event.preventDefault();
                    submitModalAction();
                }
            );

            $(document).on(
                'keydown',
                function ( event ) {
                    if ('Escape' === event.key && $('#nxtaf-payment-action-modal').length && ! $('#nxtaf-payment-action-modal').prop('hidden') ) {
                        closePaymentActionModal();
                    }
                }
            );

            $(document).on(
                'change',
                '#nxtaf-payment-select-all-matching',
                function () {
                    updateWorkspaceSelectionState();
                    refreshSelectionSummary();
                }
            );

            $(document).on(
                'change',
                '#nxtaf-payment-select-page',
                function () {
                    const checked = $(this).is(':checked');

                    $('.nxtaf-payment-commission-checkbox:not(:disabled)').prop('checked', checked);
                    refreshSelectionSummary();
                }
            );

            $(document).on(
                'change',
                '.nxtaf-payment-commission-checkbox',
                function () {
                    const totalEnabled = $('.nxtaf-payment-commission-checkbox:not(:disabled)').length;
                    const totalChecked = $('.nxtaf-payment-commission-checkbox:checked:not(:disabled)').length;

                    $('#nxtaf-payment-select-page').prop('checked', totalEnabled > 0 && totalEnabled === totalChecked);
                    refreshSelectionSummary();
                }
            );

            $(document).on(
                'submit',
                '.nxtaf-payments-create-form',
                function ( event ) {
                    if (! validateCreateForm() ) {
                        event.preventDefault();
                    }
                }
            );

            updateWorkspaceSelectionState();
        }
    );
}( jQuery ) );
