jQuery(
    function ( $ ) {
        $( '.nxtaf-addon-card' ).on(
            'click',
            function ( e ) {
                if ( $( e.target ).closest( 'a, button, span[aria-disabled="true"]' ).length ) {
                    return;
                }

                const $primary = $( this ).find( '.nxtaf-addon-cta-primary[href]' ).first();

                if ( ! $primary.length ) {
                    return;
                }

                const href = $primary.attr( 'href' );
                const target = $primary.attr( 'target' ) || '';

                if ( ! href || '#' === href ) {
                    return;
                }

                if ( '_blank' === target ) {
                    window.open( href, '_blank' );
                    return;
                }

                window.location.href = href;
            }
        );
    }
);
