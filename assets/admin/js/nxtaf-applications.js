/**
 * Applications admin interactions.
 *
 * @package NXT_Affiliate
 */

( function ( $ ) {
    'use strict';

    const config        = window.nxtafApplications || {};
    const strings       = config.strings || {};
    const confirmations = config.confirmations || {};
    let filterTimer     = null;
    let filterRequest   = null;
    let lastSearchValue = '';
    let reasonModalState = null;

    function showNotice( type, message )
    {
        const $notice = $('#nxtaf-admin-notice');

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

    function closeDrawer()
    {
        $('#nxtaf-review-drawer').removeClass('is-open').attr('aria-hidden', 'true');
        $('#nxtaf-review-drawer-overlay').prop('hidden', true);
    }

    function openDrawer()
    {
        $('#nxtaf-review-drawer').addClass('is-open').attr('aria-hidden', 'false');
        $('#nxtaf-review-drawer-overlay').prop('hidden', false);
    }

    function actionRequiresReason( actionType )
    {
        return -1 !== [ 'reject', 'request_info', 'block' ].indexOf(actionType);
    }

    function ensureReasonModal()
    {
        let $modal = $('#nxtaf-application-reason-modal');

        if ($modal.length ) {
            return $modal;
        }

        $modal = $(
            '<div id="nxtaf-application-reason-modal" class="nxtaf-admin-modal" hidden>' +
                '<div class="nxtaf-admin-modal__backdrop"></div>' +
                '<div class="nxtaf-admin-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="nxtaf-application-reason-title">' +
                    '<div class="nxtaf-admin-modal__header">' +
                        '<h2 id="nxtaf-application-reason-title" class="nxtaf-admin-modal__title"></h2>' +
                    '</div>' +
                    '<div class="nxtaf-admin-modal__body">' +
                        '<label class="nxtaf-admin-modal__field" for="nxtaf-application-reason-input">' +
                            '<span class="nxtaf-admin-modal__label"></span>' +
                            '<textarea id="nxtaf-application-reason-input" rows="5" maxlength="1000"></textarea>' +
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

        $modal.find('.nxtaf-admin-modal__label').text(strings.reasonLabel || 'Reason');
        $modal.find('[data-modal-action="cancel"]').text(strings.cancel || 'Cancel');
        $modal.find('[data-modal-action="confirm"]').text(strings.confirm || 'Apply Status Change');
        $('body').append($modal);

        return $modal;
    }

    function closeReasonModal()
    {
        const $modal = $('#nxtaf-application-reason-modal');

        if (! $modal.length ) {
            return;
        }

        $modal.prop('hidden', true);
        $modal.find('.nxtaf-admin-modal__error').prop('hidden', true).text('');
        $modal.find('#nxtaf-application-reason-input').val('');
        reasonModalState = null;
    }

    function showReasonModalError( message )
    {
        const $modal = $('#nxtaf-application-reason-modal');
        const $error = $modal.find('.nxtaf-admin-modal__error');

        $error.text(message || strings.reasonRequired || 'A reason is required before continuing.');
        $error.prop('hidden', false);
    }

    function getReasonModalTitle( actionType )
    {
        switch ( actionType ) {
            case 'reject':
                return strings.reasonTitleReject || 'Reject Application';
            case 'request_info':
                return strings.reasonTitlePendingInfo || 'Request More Information';
            case 'block':
                return strings.reasonTitleBlock || 'Block Application';
            default:
                return strings.reasonLabel || 'Reason';
        }
    }

    function openReasonModal( state )
    {
        const $modal   = ensureReasonModal();
        const $input   = $modal.find('#nxtaf-application-reason-input');

        reasonModalState = state || null;
        $modal.find('.nxtaf-admin-modal__title').text(getReasonModalTitle(state && state.actionType ? state.actionType : ''));
        $modal.find('.nxtaf-admin-modal__error').prop('hidden', true).text('');
        $input.val('').attr('placeholder', strings.reasonPlaceholder || 'Enter the reason for this status change.');
        $modal.prop('hidden', false);
        window.setTimeout(
            function () {
                $input.trigger('focus');
            },
            20
        );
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

    function getSelectedIds()
    {
        return $('.nxtaf-row-check:checked').map(
            function () {
                return $(this).val();
            }
        ).get();
    }

    function applyVisibleColumns( columns )
    {
        $('.nxtaf-column').addClass('nxtaf-is-hidden');

        columns.forEach(
            function ( columnKey ) {
                $('.nxtaf-column--' + columnKey).removeClass('nxtaf-is-hidden');
            }
        );
    }

    function setColumnChooserSelection( columns )
    {
        const selected = Array.isArray(columns) ? columns : [];

        $('.nxtaf-column-toggle').each(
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

    function updateFilterResponse( responseHtml, requestUrl, $form )
    {
        const responseNodes      = $.parseHTML(responseHtml, document, true);
        const $response          = $('<div />').append(responseNodes);
        const $newTableWrap      = $response.find('.nxtaf-table-wrap').first();
        const $newPagination     = $response.find('.nxtaf-pagination').first();
        const $currentTableWrap  = $('.nxtaf-table-wrap').first();
        const $currentPagination = $('.nxtaf-pagination').first();

        if (! $newTableWrap.length || ! $currentTableWrap.length ) {
            window.location.href = requestUrl;
            return;
        }

        closeDrawer();
        $currentTableWrap.replaceWith($newTableWrap);

        if ($newPagination.length ) {
            if ($currentPagination.length ) {
                $currentPagination.replaceWith($newPagination);
            } else {
                $newTableWrap.after($newPagination);
            }
        } else if ($currentPagination.length ) {
            $currentPagination.remove();
        }

        lastSearchValue = $.trim($form.find('input[type="search"]').first().val() || '');
        window.history.replaceState({}, '', requestUrl);
    }

    function submitFilterForm( $form )
    {
        const requestUrl = window.location.pathname + '?' + $form.serialize();

        if (filterRequest && 4 !== filterRequest.readyState ) {
            filterRequest.abort();
        }

        filterRequest = $.ajax(
            {
                url: requestUrl,
                type: 'GET',
                dataType: 'html'
            }
        ).done(
            function ( responseHtml ) {
                updateFilterResponse(responseHtml, requestUrl, $form);
            }
        ).fail(
            function ( jqXHR, textStatus ) {
                if ('abort' === textStatus ) {
                    return;
                }

                window.location.href = requestUrl;
            }
        );
    }

    function loadReviewPanel( applicationId )
    {
        request(
            {
                action: 'nxtaf_get_application_detail',
                nonce: config.nonce,
                id: applicationId
            }
        ).done(
            function ( response ) {
                if (! response.success || ! response.data || ! response.data.html ) {
                    showNotice('error', strings.reviewFailed || 'We could not load the application details.');
                    return;
                }

                $('#nxtaf-review-drawer-content').html(response.data.html);
                openDrawer();
            }
        ).fail(
            function () {
                showNotice('error', strings.reviewFailed || 'We could not load the application details.');
            }
        );
    }

    function reloadSoon()
    {
        window.setTimeout(
            function () {
                window.location.reload();
            },
            250
        );
    }

    function submitStatusAction( $button, applicationId, actionType, reason )
    {
        setButtonBusy($button, true, strings.saving || 'Saving...');

        request(
            {
                action: 'nxtaf_update_application_status',
                nonce: config.nonce,
                id: applicationId,
                action_type: actionType,
                reason: reason || ''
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

    function performStatusAction( $button, applicationId, actionType )
    {
        if (! actionType ) {
            showNotice('warning', strings.selectStatus || 'Select a status action first.');
            return;
        }

        if (actionRequiresReason(actionType) ) {
            openReasonModal(
                {
                    mode: 'single',
                    actionType: actionType,
                    button: $button,
                    applicationId: applicationId
                }
            );
            return;
        }

        if (confirmations[ actionType ] && ! window.confirm(confirmations[ actionType ]) ) {
            return;
        }

        submitStatusAction($button, applicationId, actionType, '');
    }

    function saveColumns( $button )
    {
        const columns = $('.nxtaf-column-toggle:checked').map(
            function () {
                return $(this).val();
            }
        ).get();

        setButtonBusy($button, true, strings.saving || 'Saving...');

        request(
            {
                action: 'nxtaf_save_application_columns',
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

                    showNotice('success', strings.columnsSaved || response.data.message);
                    $('#nxtaf-column-chooser').prop('hidden', true);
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

    function saveNote( $button )
    {
        const note          = $('#nxtaf-admin-note').val();
        const applicationId = $button.data('application-id');

        setButtonBusy($button, true, strings.saving || 'Saving...');

        request(
            {
                action: 'nxtaf_save_application_note',
                nonce: config.nonce,
                id: applicationId,
                note: note
            }
        ).done(
            function ( response ) {
                if (! response.success ) {
                    showNotice('error', response.data && response.data.message ? response.data.message : strings.actionFailed);
                    return;
                }

                showNotice('success', strings.noteSaved || response.data.message);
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

    function submitBulkAction( $button, actionType, ids, reason )
    {
        setButtonBusy($button, true, strings.saving || 'Saving...');

        request(
            {
                action: 'nxtaf_bulk_application_action',
                nonce: config.nonce,
                action_type: actionType,
                ids: ids,
                reason: reason || ''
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

    function handleBulkAction( $button )
    {
        const actionType = $('#nxtaf-bulk-action').val();
        const ids        = getSelectedIds();

        if (! actionType ) {
            showNotice('warning', strings.selectAction || 'Select an action first.');
            return;
        }

        if (! ids.length ) {
            showNotice('warning', strings.selectRows || 'Select at least one application.');
            return;
        }

        if (actionRequiresReason(actionType) ) {
            openReasonModal(
                {
                    mode: 'bulk',
                    actionType: actionType,
                    button: $button,
                    ids: ids
                }
            );
            return;
        }

        if (confirmations[ actionType ] && ! window.confirm(confirmations[ actionType ]) ) {
            return;
        }

        submitBulkAction($button, actionType, ids, '');
    }

    $(
        function () {
            lastSearchValue = $.trim($('.nxtaf-toolbar__filters input[type="search"]').first().val() || '');

            $(document).on(
                'click',
                '.nxtaf-open-review',
                function ( event ) {
                    event.preventDefault();
                    loadReviewPanel($(this).data('id'));
                }
            );

            $(document).on(
                'click',
                '.nxtaf-drawer-close, #nxtaf-review-drawer-overlay',
                function ( event ) {
                    event.preventDefault();
                    closeDrawer();
                }
            );

            $(document).on(
                'keydown',
                function ( event ) {
                    if ('Escape' === event.key ) {
                        closeDrawer();
                    }

                    if ('Escape' === event.key && $('#nxtaf-application-reason-modal').length && ! $('#nxtaf-application-reason-modal').prop('hidden') ) {
                        closeReasonModal();
                    }
                }
            );

            $(document).on(
                'click',
                '.nxtaf-apply-status-action',
                function ( event ) {
                    const $button    = $(this);
                    const actionType = $button.closest('.nxtaf-status-control').find('.nxtaf-status-select').val();

                    event.preventDefault();
                    performStatusAction($button, $button.data('id'), actionType);
                }
            );

            $(document).on(
                'click',
                '#nxtaf-apply-bulk-action',
                function ( event ) {
                    event.preventDefault();
                    handleBulkAction($(this));
                }
            );

            $(document).on(
                'click',
                '#nxtaf-application-reason-modal [data-modal-action="cancel"], #nxtaf-application-reason-modal .nxtaf-admin-modal__backdrop',
                function ( event ) {
                    event.preventDefault();
                    closeReasonModal();
                }
            );

            $(document).on(
                'click',
                '#nxtaf-application-reason-modal [data-modal-action="confirm"]',
                function ( event ) {
                    const $modal = $('#nxtaf-application-reason-modal');
                    const $input = $modal.find('#nxtaf-application-reason-input');
                    const reason = $.trim($input.val() || '');

                    event.preventDefault();

                    if (! reasonModalState || ! reasonModalState.actionType ) {
                        closeReasonModal();
                        return;
                    }

                    if (! reason ) {
                        showReasonModalError(strings.reasonRequired || 'A reason is required before continuing.');
                        $input.trigger('focus');
                        return;
                    }

                    $modal.find('.nxtaf-admin-modal__error').prop('hidden', true).text('');

                    if ('bulk' === reasonModalState.mode ) {
                        submitBulkAction(reasonModalState.button, reasonModalState.actionType, reasonModalState.ids || [], reason);
                    } else {
                        submitStatusAction(reasonModalState.button, reasonModalState.applicationId || 0, reasonModalState.actionType, reason);
                    }

                    closeReasonModal();
                }
            );

            $(document).on(
                'click',
                '#nxtaf-save-columns',
                function ( event ) {
                    event.preventDefault();
                    saveColumns($(this));
                }
            );

            $(document).on(
                'click',
                '#nxtaf-reset-columns',
                function ( event ) {
                    event.preventDefault();
                    setColumnChooserSelection(config.defaultColumns || []);
                }
            );

            $(document).on(
                'click',
                '.nxtaf-save-note',
                function ( event ) {
                    event.preventDefault();
                    saveNote($(this));
                }
            );

            $(document).on(
                'change',
                '#nxtaf-select-all',
                function () {
                    $('.nxtaf-row-check').prop('checked', $(this).is(':checked'));
                }
            );

            $(document).on(
                'change',
                '.nxtaf-row-check',
                function () {
                    const total   = $('.nxtaf-row-check').length;
                    const checked = $('.nxtaf-row-check:checked').length;
                    $('#nxtaf-select-all').prop('checked', total > 0 && total === checked);
                }
            );

            $(document).on(
                'click',
                '#nxtaf-column-toggle-button',
                function ( event ) {
                    event.preventDefault();
                    $('#nxtaf-column-chooser').prop('hidden', ! $('#nxtaf-column-chooser').prop('hidden'));
                }
            );

            $(document).on(
                'click',
                function ( event ) {
                    if (! $(event.target).closest('.nxtaf-column-chooser-wrap').length ) {
                        $('#nxtaf-column-chooser').prop('hidden', true);
                    }
                }
            );

            $(document).on(
                'submit',
                '.nxtaf-toolbar__filters',
                function ( event ) {
                    event.preventDefault();
                    window.clearTimeout(filterTimer);
                    submitFilterForm($(this));
                }
            );

            $(document).on(
                'input',
                '.nxtaf-toolbar__filters input[type="search"]',
                function () {
                    const $field      = $(this);
                    const searchValue = $.trim($field.val() || '');
                    const $form       = $field.closest('form');

                    window.clearTimeout(filterTimer);
                    filterTimer = window.setTimeout(
                        function () {
                            if (searchValue === lastSearchValue ) {
                                  return;
                            }

                            submitFilterForm($form);
                        },
                        900
                    );
                }
            );

            $(document).on(
                'change',
                '.nxtaf-toolbar__filters input[type="date"]',
                function () {
                    window.clearTimeout(filterTimer);
                    submitFilterForm($(this).closest('form'));
                }
            );

            $(document).on(
                'click',
                '#nxtaf-reset-filters',
                function ( event ) {
                    const $form = $(this).closest('form');

                    event.preventDefault();
                    window.clearTimeout(filterTimer);
                    $form.find('input[type="search"], input[type="date"]').val('');
                    lastSearchValue = '';
                    submitFilterForm($form);
                }
            );
        }
    );
}( jQuery ) );
