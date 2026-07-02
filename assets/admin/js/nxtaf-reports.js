/**
 * Reports admin interactions.
 *
 * @package NXT_Affiliate
 */

( function () {
    'use strict';

    const config = window.nxtafReports || {};

    function initDatePreset()
    {
        const presetField = document.getElementById('nxtaf-report-date-range');
        const customWrap  = document.querySelector('[data-custom-dates-wrap]');

        if (! presetField || ! customWrap ) {
            return;
        }

        function syncVisibility()
        {
            const isCustom = 'custom' === presetField.value;

            customWrap.hidden = ! isCustom;
            customWrap.classList.toggle('is-visible', isCustom);
        }

        presetField.addEventListener('change', syncVisibility);
        syncVisibility();
    }

    function buildPolylinePoints( values, maxValue, width, height, padding )
    {
        if (! Array.isArray(values) || ! values.length || maxValue <= 0 ) {
            return '';
        }

        const innerWidth  = width - ( padding * 2 );
        const innerHeight = height - ( padding * 2 );
        const step        = values.length > 1 ? innerWidth / ( values.length - 1 ) : 0;

        return values.map(
            function ( value, index ) {
                const x = padding + ( step * index );
                const y = padding + innerHeight - ( innerHeight * ( value / maxValue ) );

                return x.toFixed(2) + ',' + y.toFixed(2);
            }
        ).join(' ');
    }

    function escapeHtml( value )
    {
        return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }

    function formatChartValue( value )
    {
        return new Intl.NumberFormat().format(Number(value) || 0);
    }

    function bindChartTooltip( container )
    {
        const tooltip = container.querySelector('.nxtaf-report-chart__tooltip');
        const points  = container.querySelectorAll('.nxtaf-report-chart__point');

        if (! tooltip || ! points.length ) {
            return;
        }

        function hideTooltip()
        {
            tooltip.classList.remove('is-visible');

            points.forEach(
                function ( point ) {
                    point.classList.remove('is-active');
                }
            );
        }

        function showTooltip( event )
        {
            const point  = event.currentTarget;
            const rect   = container.getBoundingClientRect();
            const label  = point.getAttribute('data-label') || '';
            const series = point.getAttribute('data-series') || '';
            const value  = point.getAttribute('data-value') || '0';
            const left   = event.clientX - rect.left;
            const top    = event.clientY - rect.top;

            points.forEach(
                function ( item ) {
                    item.classList.toggle('is-active', item === point);
                }
            );

            tooltip.innerHTML  =
            '<span class="nxtaf-report-chart__tooltip-label">' + escapeHtml(label) + '</span>' +
            '<span class="nxtaf-report-chart__tooltip-series">' + escapeHtml(series) + '</span>' +
            '<span class="nxtaf-report-chart__tooltip-value">' + escapeHtml(formatChartValue(value)) + '</span>';
            tooltip.style.left = left.toFixed(0) + 'px';
            tooltip.style.top  = top.toFixed(0) + 'px';
            tooltip.classList.add('is-visible');
        }

        points.forEach(
            function ( point ) {
                point.addEventListener('mouseenter', showTooltip);
                point.addEventListener('mousemove', showTooltip);
                point.addEventListener('mouseleave', hideTooltip);
            }
        );
    }

    function renderChart( container )
    {
        let chartData = null;

        try {
            chartData = JSON.parse(container.getAttribute('data-chart') || '{}');
        } catch ( error ) {
            chartData = null;
        }

        if (! chartData || ! Array.isArray(chartData.series) || ! chartData.series.length ) {
            container.innerHTML = '<div class="nxtaf-report-chart__empty">' + ( config.strings && config.strings.noChartData ? config.strings.noChartData : 'No chart data available.' ) + '</div>';
            return;
        }

        const labels    = Array.isArray(chartData.labels) ? chartData.labels : [];
        const series    = chartData.series;
        const allValues = [];
        const width     = 640;
        const height    = 220;
        const padding   = 26;

        series.forEach(
            function ( item ) {
                if (Array.isArray(item.values) ) {
                    item.values.forEach(
                        function ( value ) {
                            allValues.push(Number(value) || 0);
                        }
                    );
                }
            }
        );

        const maxValue = Math.max.apply(null, allValues.concat([ 0 ]));

        if (maxValue <= 0 ) {
            container.innerHTML = '<div class="nxtaf-report-chart__empty">' + ( config.strings && config.strings.noChartData ? config.strings.noChartData : 'No chart data available.' ) + '</div>';
            return;
        }

        const gridLines = [ 0, 1, 2, 3, 4 ].map(
            function ( index ) {
                const innerHeight = height - ( padding * 2 );
                const y           = padding + ( innerHeight / 4 ) * index;

                return '<line class="nxtaf-report-chart__grid" x1="' + padding + '" y1="' + y.toFixed(2) + '" x2="' + ( width - padding ) + '" y2="' + y.toFixed(2) + '"></line>';
            }
        ).join('');

        const xAxisLabels  = [];
        const labelIndexes = [];

        if (labels.length ) {
            labelIndexes.push(0);

            if (labels.length > 2 ) {
                labelIndexes.push(Math.floor(labels.length / 2));
            }

            if (labels.length > 1 ) {
                labelIndexes.push(labels.length - 1);
            }
        }

        labelIndexes.filter(
            function ( value, index, array ) {
                return array.indexOf(value) === index;
            }
        ).forEach(
            function ( labelIndex ) {
                const innerWidth = width - ( padding * 2 );
                const step       = labels.length > 1 ? innerWidth / ( labels.length - 1 ) : 0;
                const x          = padding + ( step * labelIndex );

                xAxisLabels.push(
                    '<text class="nxtaf-report-chart__axis-label" x="' + x.toFixed(2) + '" y="' + ( height - 6 ) + '" text-anchor="middle">' + labels[ labelIndex ] + '</text>'
                );
            }
        );

        const lineMarkup = series.map(
            function ( item ) {
                const values      = Array.isArray(item.values) ? item.values.map(
                    function ( value ) {
                        return Number(value) || 0; }
                ) : [];
                const points      = buildPolylinePoints(values, maxValue, width, height, padding);
                const swatch      = item.color || '#1d4ed8';
                const step        = values.length > 1 ? ( width - ( padding * 2 ) ) / ( values.length - 1 ) : 0;
                const innerHeight = height - ( padding * 2 );
                const circles     = values.map(
                    function ( value, index ) {
                        const x     = padding + ( step * index );
                        const y     = padding + innerHeight - ( innerHeight * ( value / maxValue ) );
                        const label = labels[ index ] || '';

                        return '<circle class="nxtaf-report-chart__point" cx="' + x.toFixed(2) + '" cy="' + y.toFixed(2) + '" r="4" fill="' + swatch + '" data-label="' + escapeHtml(label) + '" data-series="' + escapeHtml(item.label || '') + '" data-value="' + escapeHtml(value) + '"></circle>';
                    }
                ).join('');

                return '<polyline class="nxtaf-report-chart__line" points="' + points + '" stroke="' + swatch + '"></polyline>' + circles;
            }
        ).join('');

        const legendMarkup = series.map(
            function ( item ) {
                return '<span class="nxtaf-report-chart__legend-item"><span class="nxtaf-report-chart__legend-swatch" style="background:' + ( item.color || '#1d4ed8' ) + '"></span>' + ( item.label || '' ) + '</span>';
            }
        ).join('');

        container.innerHTML =
        '<svg viewBox="0 0 ' + width + ' ' + height + '" aria-hidden="true" focusable="false">' +
        gridLines +
        lineMarkup +
        xAxisLabels.join('') +
        '</svg>' +
        '<div class="nxtaf-report-chart__legend">' + legendMarkup + '</div>' +
        '<div class="nxtaf-report-chart__tooltip" aria-hidden="true"></div>';

        bindChartTooltip(container);
    }

    function initCharts()
    {
        document.querySelectorAll('.nxtaf-report-chart').forEach(renderChart);
    }

    document.addEventListener(
        'DOMContentLoaded',
        function () {
            initDatePreset();
            initCharts();
        }
    );
}() );
