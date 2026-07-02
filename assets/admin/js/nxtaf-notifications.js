/**
 * Notifications admin interactions.
 *
 * @package NXT_Affiliate
 */

( function ( $, window, document ) {
    'use strict';

    /**
     * Parse one JSON payload script.
     *
     * @param  {string} elementId Element ID.
     * @return {Object}
     */
    function parseJsonScript( elementId )
    {
        var node = document.getElementById(elementId);

        if (! node ) {
            return {};
        }

        try {
            return JSON.parse(node.textContent || '{}');
        } catch ( error ) {
            return {};
        }
    }

    /**
     * Escape a string for HTML output.
     *
     * @param  {string} value String value.
     * @return {string}
     */
    function escapeHtml( value )
    {
        return String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }

    /**
     * Replace notification tokens in a template string.
     *
     * @param  {string} template Template text.
     * @param  {Object} tokens Placeholder map.
     * @return {string}
     */
    function replaceTokens( template, tokens )
    {
        var output = String(template || '');

        $.each(
            tokens || {},
            function ( tokenKey, tokenValue ) {
                var safeValue = tokenValue === null || typeof tokenValue === 'undefined' ? '' : String(tokenValue);

                output = output.replace(new RegExp('\\{' + tokenKey + '\\}', 'g'), safeValue);
            }
        );

        return output;
    }

    /**
     * Convert raw text to simple HTML paragraphs when needed.
     *
     * @param  {string} value Raw content.
     * @return {string}
     */
    function normalizeContentHtml( value )
    {
        var normalized = String(value || '').trim();

        if (! normalized ) {
            return '';
        }

        if (/<[a-z][\s\S]*>/i.test(normalized) ) {
            return normalized;
        }

        return normalized
        .split(/\n{2,}/)
        .map(
            function ( block ) {
                return '<p>' + escapeHtml(block).replace(/\n/g, '<br />') + '</p>';
            }
        )
        .join('');
    }

    /**
     * Strip HTML from a string.
     *
     * @param  {string} value HTML string.
     * @return {string}
     */
    function stripHtml( value )
    {
        var wrapper = document.createElement('div');

        wrapper.innerHTML = String(value || '');

        return wrapper.textContent || wrapper.innerText || '';
    }

    /**
     * Build the HTML email preview.
     *
     * @param  {Object} state Preview state.
     * @return {string}
     */
    function buildEmailHtml( state )
    {
        var accentColor    = state.global.accent_color || '#2271b1';
        var bgColor        = state.global.background_color || '#f6f7f7';
        var bodyBgColor    = state.global.body_background_color || '#ffffff';
        var textColor      = state.global.text_color || '#1d2327';
        var footerHtml     = normalizeContentHtml(state.footer);
        var bodyHtml       = normalizeContentHtml(state.body);
        var additionalHtml = normalizeContentHtml(state.additional);
        var fontFamily     = state.fontFamily || 'Helvetica, Arial, sans-serif';
        var headerAlign    = state.headerAlignment || 'center';
        var logoHtml       = '';

        if (state.global.logo_url ) {
            logoHtml =
            '<p style="margin:0 0 16px 0;">' +
            '<img src="' + escapeHtml(state.global.logo_url) + '" alt="" style="width:' + escapeHtml(state.logoWidth) + 'px;max-width:100%;height:auto;" />' +
            '</p>';
        }

        footerHtml = footerHtml.replace(/<p>/g, '<p style="margin:0 0 8px 0;text-align:center;">');

        return '<!doctype html>' +
        '<html><head><meta charset="utf-8" /><title>' + escapeHtml(state.heading) + '</title></head>' +
        '<body style="margin:0;padding:24px;background:' + escapeHtml(bgColor) + ';color:' + escapeHtml(textColor) + ';font-family:' + escapeHtml(fontFamily) + ';">' +
        '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">' +
                    '<tr><td align="center">' +
                        '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;border-collapse:collapse;background:' + escapeHtml(bodyBgColor) + ';border-radius:12px;overflow:hidden;">' +
                            '<tr><td style="padding:24px 24px 12px 24px;border-top:4px solid ' + escapeHtml(accentColor) + ';text-align:' + escapeHtml(headerAlign) + ';">' +
                                logoHtml +
                                '<h1 style="margin:0;font-size:24px;line-height:1.3;color:' + escapeHtml(textColor) + ';">' + escapeHtml(state.heading) + '</h1>' +
                            '</td></tr>' +
                            '<tr><td style="padding:12px 24px 8px 24px;font-size:15px;line-height:1.6;color:' + escapeHtml(textColor) + ';">' +
                                bodyHtml +
                                ( additionalHtml ? '<hr style="border:none;border-top:1px solid #dcdcde;margin:24px 0;" />' + additionalHtml : '' ) +
                            '</td></tr>' +
                            ( footerHtml ? '<tr><td style="padding:16px 24px 24px 24px;font-size:13px;line-height:1.6;color:#646970;text-align:center;">' + footerHtml + '</td></tr>' : '' ) +
                        '</table>' +
                    '</td></tr>' +
        '</table>' +
        '</body></html>';
    }

    /**
     * Build the plain-text email preview.
     *
     * @param  {Object} state Preview state.
     * @return {string}
     */
    function buildEmailText( state )
    {
        var parts = [
        $.trim(stripHtml(state.heading)),
        $.trim(stripHtml(state.body)),
        $.trim(stripHtml(state.additional)),
        $.trim(stripHtml(state.footer))
        ];

        return $.grep(
            parts,
            function ( part ) {
                return ! ! part;
            }
        ).join('\n\n');
    }

    /**
     * Get the selected editor content.
     *
     * @param  {string} editorId Editor ID.
     * @return {string}
     */
    function getEditorContent( editorId )
    {
        var textarea = $('#' + editorId);
        var editor   = window.tinymce ? window.tinymce.get(editorId) : null;

        if (editor && ! editor.isHidden() ) {
            return editor.getContent();
        }

        return textarea.length ? textarea.val() : '';
    }

    /**
     * Set the selected editor content.
     *
     * @param  {string} editorId Editor ID.
     * @param  {string} value New content.
     * @return {void}
     */
    function setEditorContent( editorId, value )
    {
        var textarea = $('#' + editorId);
        var editor   = window.tinymce ? window.tinymce.get(editorId) : null;

        if (textarea.length ) {
            textarea.val(value);
        }

        if (editor ) {
            editor.setContent(value || '');
        }
    }

    /**
     * Map a stored font key to a CSS stack.
     *
     * @param  {string} fontKey Stored key.
     * @return {string}
     */
    function getFontFamilyStack( fontKey )
    {
        switch ( String(fontKey || '') ) {
        case 'arial':
          return 'Arial, Helvetica, sans-serif';
        case 'georgia':
          return 'Georgia, "Times New Roman", serif';
        case 'verdana':
          return 'Verdana, Geneva, sans-serif';
        case 'tahoma':
          return 'Tahoma, Geneva, sans-serif';
        case 'helvetica':
        default:
          return 'Helvetica, Arial, sans-serif';
        }
    }

    /**
     * Refresh the stored logo preview block.
     *
     * @param  {string} inputId Input ID.
     * @param  {string} previewId Preview ID.
     * @param  {string} imageUrl Image URL.
     * @return {void}
     */
    function updateLogoPreview( inputId, previewId, imageUrl )
    {
        var input        = $('#' + inputId);
        var preview      = $('#' + previewId);
        var image        = preview.find('img');
        var removeButton = $('[data-logo-remove][data-target-input="' + inputId + '"]');
        var hasImage     = ! ! imageUrl;

        if (input.length ) {
            input.val(imageUrl);
        }

        if (! preview.length ) {
            return;
        }

        image.attr('src', imageUrl || '').prop('hidden', ! hasImage);
        preview.toggleClass('has-image', hasImage);
        preview.find('.nxtaf-settings-email-logo-placeholder').prop('hidden', hasImage);
        removeButton.prop('disabled', ! hasImage);
    }

    /**
     * Apply one color picker value.
     *
     * @param  {string} selector Field selector.
     * @param  {string} value Color value.
     * @return {void}
     */
    function setColorValue( selector, value )
    {
        var field = $(selector);

        if (! field.length ) {
            return;
        }

        if (typeof field.wpColorPicker === 'function' ) {
            field.wpColorPicker('color', value || '');
            return;
        }

        field.val(value || '');
    }

    /**
     * Enable or disable custom recipient fields.
     *
     * @param  {jQuery} selectField Recipient mode select.
     * @return {void}
     */
    function syncCustomRecipientField( selectField )
    {
        var targetId  = selectField.attr('data-custom-recipient-toggle');
        var field     = $('#' + targetId);
        var mode      = String(selectField.val() || '');
        var isEnabled = -1 !== mode.indexOf('custom');

        if (! field.length ) {
            return;
        }

        field.prop('disabled', ! isEnabled);
        field.closest('td').toggleClass('is-disabled', ! isEnabled);
    }

    /**
     * Build the current preview state for the manage view.
     *
     * @param  {jQuery} manageRoot Manage container.
     * @return {Object|null}
     */
    function getManagePreviewState( manageRoot )
    {
        var previewSource  = manageRoot.attr('data-preview-source');
        var previewData    = parseJsonScript(previewSource);
        var editorId       = manageRoot.attr('data-body-editor-id');
        var globalSettings = $.extend({}, previewData.global || {});
        var tokens         = previewData.tokens || {};
        var heading        = replaceTokens($('#nxtaf-email-event-heading').val(), tokens);
        var subject        = replaceTokens($('#nxtaf-email-event-subject').val(), tokens);
        var body           = replaceTokens(getEditorContent(editorId), tokens);
        var additional     = replaceTokens($('#nxtaf-email-event-additional').val(), tokens);
        var footer         = replaceTokens(globalSettings.footer_text || '', tokens);

        if (! previewSource ) {
            return null;
        }

        return {
            global: globalSettings,
            tokens: tokens,
            subject: subject,
            heading: heading,
            body: body,
            additional: additional,
            footer: footer,
            contentType: globalSettings.content_type || 'text/html',
            headerAlignment: globalSettings.header_alignment || 'center',
            fontFamily: getFontFamilyStack(globalSettings.font_family || 'helvetica'),
            logoWidth: parseInt(globalSettings.logo_width, 10) || 50
        };
    }

    /**
     * Refresh the manage preview.
     *
     * @return {void}
     */
    function renderManagePreview()
    {
        var manageRoot  = $('.nxtaf-settings-email-manage[data-preview-source]').first();
        var state       = manageRoot.length ? getManagePreviewState(manageRoot) : null;
        var subjectNode = $('#nxtaf-email-preview-subject');
        var textPreview = $('#nxtaf-email-preview-text');
        var htmlPreview = $('#nxtaf-email-preview-html');

        if (! state ) {
            return;
        }

        subjectNode.text(state.subject || '');

        if (textPreview.length ) {
            textPreview.text(buildEmailText(state));
        }

        if (htmlPreview.length ) {
            htmlPreview.attr('srcdoc', buildEmailHtml(state));
        }
    }

    /**
     * Reset the global email settings fields to defaults.
     *
     * @param  {Object} defaults Default values.
     * @return {void}
     */
    function resetGlobalEmailDefaults( defaults )
    {
        $('#nxtaf-email-global-enabled').prop('checked', ! ! defaults.enabled);
        $('#nxtaf-email-from-name').val(defaults.from_name || '');
        $('#nxtaf-email-from-address').val(defaults.from_address || '');
        $('#nxtaf-email-reply-to').val(defaults.reply_to_address || '');
        $('#nxtaf-email-content-type').val(defaults.content_type || 'text/html');
        $('#nxtaf-email-logo-width').val(defaults.logo_width || 50);
        $('#nxtaf-email-header-alignment').val(defaults.header_alignment || 'center');
        $('#nxtaf-email-font-family').val(defaults.font_family || 'helvetica');
        $('#nxtaf-email-footer-text').val(defaults.footer_text || '');
        updateLogoPreview('nxtaf-email-logo-url', 'nxtaf-email-logo-preview', defaults.logo_url || '');
        setColorValue('#nxtaf-email-accent-color', defaults.accent_color || '#2271b1');
        setColorValue('#nxtaf-email-background-color', defaults.background_color || '#f6f7f7');
        setColorValue('#nxtaf-email-body-background-color', defaults.body_background_color || '#ffffff');
        setColorValue('#nxtaf-email-text-color', defaults.text_color || '#1d2327');
    }

    /**
     * Reset the current event settings fields to defaults.
     *
     * @param  {Object} defaults Default values.
     * @return {void}
     */
    function resetEventEmailDefaults( defaults )
    {
        var manageRoot    = $('.nxtaf-settings-email-manage[data-body-editor-id]').first();
        var editorId      = manageRoot.attr('data-body-editor-id');
        var recipientMode = defaults.recipient_mode || 'custom';

        $('#nxtaf-email-event-enabled').prop('checked', ! ! defaults.enabled);
        $('#nxtaf-email-event-recipient-mode').val(recipientMode);
        $('#nxtaf-email-event-custom-recipients').val(defaults.custom_recipients || '');
        $('#nxtaf-email-event-subject').val(defaults.subject_template || '');
        $('#nxtaf-email-event-heading').val(defaults.heading_template || '');
        $('#nxtaf-email-event-additional').val(defaults.additional_content || '');
        setEditorContent(editorId, defaults.body_template || '');
        syncCustomRecipientField($('#nxtaf-email-event-recipient-mode'));
        renderManagePreview();
    }

    /**
     * Attach TinyMCE listeners for preview refresh.
     *
     * @param  {string} editorId Editor ID.
     * @return {void}
     */
    function bindEditorPreviewRefresh( editorId )
    {
        var attachEditorEvents;

        if (! window.tinymce || ! editorId ) {
            return;
        }

        attachEditorEvents = function () {
            var editor = window.tinymce.get(editorId);

            if (! editor ) {
                window.setTimeout(attachEditorEvents, 250);
                return;
            }

            editor.on(
                'keyup change input SetContent Undo Redo',
                function () {
                    renderManagePreview();
                }
            );
        };

        attachEditorEvents();
    }

    document.addEventListener(
        'click',
        function ( event ) {
            var target = event.target;

            if (! target || ! target.closest ) {
                return;
            }

            target = target.closest('[data-confirm]');

            if (! target ) {
                return;
            }

            if (target.getAttribute('data-confirm') && ! window.confirm(target.getAttribute('data-confirm')) ) {
                event.preventDefault();
            }
        }
    );

    $(
        function () {
            var strings    = window.nxtafNotifications && window.nxtafNotifications.strings ? window.nxtafNotifications.strings : {};
            var manageRoot = $('.nxtaf-settings-email-manage[data-body-editor-id]').first();
            var editorId   = manageRoot.attr('data-body-editor-id');

            if ($.fn.wpColorPicker ) {
                $('.nxtaf-color-picker').wpColorPicker();
            }

            $('[data-custom-recipient-toggle]').each(
                function () {
                    syncCustomRecipientField($(this));
                }
            );

            $(document).on(
                'change',
                '[data-custom-recipient-toggle]',
                function () {
                    syncCustomRecipientField($(this));
                }
            );

            $(document).on(
                'click',
                '[data-logo-upload]',
                function ( event ) {
                    var button    = $(this);
                    var inputId   = button.attr('data-target-input');
                    var previewId = button.attr('data-target-preview');
                    var frame;

                    event.preventDefault();

                    if (! window.wp || ! window.wp.media ) {
                        return;
                    }

                    frame = window.wp.media(
                        {
                            title: strings.selectLogo || 'Select Logo',
                            button: {
                                text: strings.useLogo || 'Use Logo'
                            },
                            library: {
                                type: 'image'
                            },
                            multiple: false
                        }
                    );

                    frame.on(
                        'select',
                        function () {
                            var attachment = frame.state().get('selection').first().toJSON();

                            updateLogoPreview(inputId, previewId, attachment.url);
                        }
                    );

                    frame.open();
                }
            );

            $(document).on(
                'click',
                '[data-logo-remove]',
                function ( event ) {
                    var button = $(this);

                    event.preventDefault();
                    updateLogoPreview(button.attr('data-target-input'), button.attr('data-target-preview'), '');
                }
            );

            $(document).on(
                'click',
                '[data-preview-mode]',
                function ( event ) {
                    var button  = $(this);
                    var preview = button.closest('.nxtaf-settings-email-preview');
                    var frame   = preview.find('[data-preview-frame]');
                    var mode    = button.attr('data-preview-mode');

                    event.preventDefault();

                    if (! frame.length ) {
                        return;
                    }

                    preview.find('[data-preview-mode]').removeClass('is-active');
                    button.addClass('is-active');
                    frame.removeClass('is-desktop is-mobile').addClass('is-' + mode);
                }
            );

            $(document).on(
                'click',
                '[data-nxtaf-reset-defaults]',
                function ( event ) {
                    var defaults = parseJsonScript($(this).attr('data-nxtaf-reset-defaults'));

                    event.preventDefault();

                    if ('nxtaf-email-event-defaults' === $(this).attr('data-nxtaf-reset-defaults') ) {
                        resetEventEmailDefaults(defaults);
                        return;
                    }

                    resetGlobalEmailDefaults(defaults);
                }
            );

            $(document).on(
                'input change keyup',
                '#nxtaf-email-event-subject, #nxtaf-email-event-heading, #nxtaf-email-event-additional, #nxtaf-email-event-body',
                function () {
                    renderManagePreview();
                }
            );

            if (manageRoot.length ) {
                renderManagePreview();
                bindEditorPreviewRefresh(editorId);
                $('#' + editorId).on(
                    'input change keyup',
                    function () {
                        renderManagePreview();
                    }
                );
            }
        }
    );
}( jQuery, window, document ) );
