/**
 * Settings admin interactions.
 *
 * @package NXT_Affiliate
 */

( function () {
    'use strict';

    function syncTrackingSettingDependency()
    {
        var enableTrackingField = document.getElementById('nxtaf-enable-coupon-tracking');
        var storeRejectedField  = document.getElementById('nxtaf-store-rejected-tracking-records');

        if (! enableTrackingField || ! storeRejectedField ) {
            return;
        }

        if (enableTrackingField.checked ) {
            storeRejectedField.disabled = false;
            storeRejectedField.removeAttribute('aria-disabled');
            return;
        }

        storeRejectedField.checked  = false;
        storeRejectedField.disabled = true;
        storeRejectedField.setAttribute('aria-disabled', 'true');
    }

    function syncCommissionValueConstraint()
    {
        var commissionTypeField  = document.getElementById('nxtaf-commission-type');
        var commissionValueField = document.getElementById('nxtaf-commission-value');

        if (! commissionTypeField || ! commissionValueField ) {
            return;
        }

        commissionValueField.removeAttribute('max');
        commissionValueField.setCustomValidity('');

        if ('percentage' !== commissionTypeField.value ) {
            return;
        }

        commissionValueField.max = commissionValueField.getAttribute('data-percentage-max') || '100';

        if ('' !== commissionValueField.value && parseFloat(commissionValueField.value) > 100 ) {
            commissionValueField.setCustomValidity(
                window.nxtafSettings && window.nxtafSettings.strings && window.nxtafSettings.strings.percentageRange
                ? window.nxtafSettings.strings.percentageRange
                : 'Percentage commission value must be between 0 and 100.'
            );
            return;
        }

        commissionValueField.setCustomValidity('');
    }

    function init()
    {
        var enableTrackingField  = document.getElementById('nxtaf-enable-coupon-tracking');
        var commissionTypeField  = document.getElementById('nxtaf-commission-type');
        var commissionValueField = document.getElementById('nxtaf-commission-value');

        if (enableTrackingField ) {
            enableTrackingField.addEventListener('change', syncTrackingSettingDependency);
            syncTrackingSettingDependency();
        }

        if (commissionTypeField ) {
            commissionTypeField.addEventListener('change', syncCommissionValueConstraint);
        }

        if (commissionValueField ) {
            commissionValueField.addEventListener('input', syncCommissionValueConstraint);
        }

        syncCommissionValueConstraint();
    }

    if ('loading' === document.readyState ) {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
}() );
