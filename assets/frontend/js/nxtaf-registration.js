/**
 * Frontend registration interactions.
 *
 * @package NXT_Affiliate
 */

( function ( $ ) {
    'use strict';

    const config  = window.nxtafRegistration || {};
    const strings = config.strings || {};

    function isValidEmail( value )
    {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    }

    function isValidUrl( value )
    {
        let normalizedValue = $.trim(value || '');
        let parsedUrl;

        if (! normalizedValue || /\s/.test(normalizedValue) ) {
            return false;
        }

        if (0 === normalizedValue.indexOf('//') ) {
            normalizedValue = 'https:' + normalizedValue;
        } else if (! /^[a-z][a-z0-9+\-.]*:\/\//i.test(normalizedValue) ) {
            normalizedValue = 'https://' + normalizedValue;
        }

        try {
            parsedUrl = new URL(normalizedValue);
        } catch ( error ) {
            return false;
        }

        return [ 'http:', 'https:' ].includes(parsedUrl.protocol) && parsedUrl.hostname.indexOf('.') !== -1;
    }

    $(
        function () {
            const $form = $('.nxtaf-registration-form');

            if (! $form.length ) {
                return;
            }

            const $submitButton = $form.find('.nxtaf-submit-button');

            function clearErrors()
            {
                $form.find('.nxtaf-field').removeClass('nxtaf-field--error');
                $form.find('.nxtaf-inline-error').text('').prop('hidden', true);
            }

            function setError( $field, message )
            {
                const $group = $field.closest('.nxtaf-field');
                const $error = $group.find('.nxtaf-inline-error').first();

                $group.addClass('nxtaf-field--error');
                $error.text(message).prop('hidden', false);
            }

            function toggleOtherField()
            {
                const isOtherSelected = $form.find('input[name="promotion_methods[]"][value="other"]').is(':checked');
                $form.find('.nxtaf-other-details').toggleClass('nxtaf-is-hidden', ! isOtherSelected);
            }

                $form.on(
                    'change',
                    'input[name="promotion_methods[]"]',
                    function () {
                        toggleOtherField();
                    }
                );

            $form.on(
                'submit',
                function ( event ) {
                    let isValid          = true;
                    const requiredFields = [ 'full_name', 'email', 'gender', 'state_county', 'country_region' ];

                    clearErrors();

                    requiredFields.forEach(
                        function ( fieldName ) {
                            const $field = $form.find('[name="' + fieldName + '"]');

                            if (! $.trim($field.val()) ) {
                                  isValid = false;
                                  setError($field, strings.required || 'This field is required.');
                            }
                        }
                    );

                    const emailValue = $.trim($form.find('[name="email"]').val());
                    if (emailValue && ! isValidEmail(emailValue) ) {
                         isValid = false;
                         setError($form.find('[name="email"]'), strings.email || 'Enter a valid email address.');
                    }

                    const urlValue = $.trim($form.find('[name="website_profile_url"]').val());
                    if (urlValue && ! isValidUrl(urlValue) ) {
                        isValid = false;
                        setError($form.find('[name="website_profile_url"]'), strings.url || 'Enter a valid URL.');
                    }

                    if (! $form.find('input[name="promotion_methods[]"]:checked').length ) {
                        isValid = false;
                        setError($form.find('input[name="promotion_methods[]"]').first(), strings.promotionMethod || 'Select at least one promotion method.');
                    }

                    if ($form.find('input[name="promotion_methods[]"][value="other"]').is(':checked') && ! $.trim($form.find('[name="other_promotion_details"]').val()) ) {
                        isValid = false;
                        setError($form.find('[name="other_promotion_details"]'), strings.otherDetails || 'Please describe your other promotion methods.');
                    }

                    if (! $form.find('[name="terms_accepted"]').is(':checked') ) {
                        isValid = false;
                        setError($form.find('[name="terms_accepted"]'), strings.terms || 'You must accept the terms and conditions.');
                    }

                    if (! isValid ) {
                        event.preventDefault();
                        return;
                    }

                            $submitButton.prop('disabled', true).addClass('is-busy').text(strings.submitting || 'Submitting...');
                }
            );

            toggleOtherField();
        }
    );
}( jQuery ) );
