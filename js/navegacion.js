
    const toggle = document.getElementById('menu');

    const links = document.getElementById('links');

    const menuLines = document.getElementById('menu-lines');

    const mobileNavigation = window.matchMedia(
        '(max-width: 1100px)'
    );

    function openNav(value){

        links.classList.toggle('opened', value);

        toggle.setAttribute(
            'aria-expanded',
            String(value)
        );

        toggle.setAttribute(
            'aria-label',
            value ? 'Cerrar menú' : 'Abrir menú'
        );

        menuLines.setAttribute(
            'd',
            value
                ? 'M6 6l12 12M18 6L6 18'
                : 'M4 6h16M4 12h16M4 18h16'
        );

    }

    toggle.onclick = () => {

        openNav(
            !links.classList.contains('opened')
        );

    };

    links.onclick = event => {

        if(event.target.closest('a')){
            openNav(false);
        }

    };

    document.addEventListener('click', event => {

        if(!links.classList.contains('opened')){
            return;
        }

        if(
            !links.contains(event.target) &&
            !toggle.contains(event.target)
        ){
            openNav(false);
        }

    });

    document.addEventListener('keydown', event => {

        if(
            event.key === 'Escape' &&
            links.classList.contains('opened')
        ){
            openNav(false);
            toggle.focus();
        }

    });

    mobileNavigation.addEventListener('change', () => {

        openNav(false);

    });

    window.lucide?.createIcons();

function setupGallery(){
    const photos = [
        ...document.querySelectorAll('.gallery img')
    ];

    photos.forEach((img, index) => {

        img.parentElement.onclick = async () => {

            try {

                const {
                    default: PhotoSwipe
                } = await import('./photoswipe.esm.min.js');

                new PhotoSwipe({

                    index,

                    dataSource: photos.map(p => ({

                        src: p.src,

                        width: p.naturalWidth || 960,

                        height: p.naturalHeight || 1280,

                        alt: p.alt

                    })),

                    closeTitle: 'Cerrar',

                    zoomTitle: 'Ampliar',

                    arrowPrevTitle: 'Anterior',

                    arrowNextTitle: 'Siguiente'

                }).init();

            } catch {

                location.assign(img.src);

            }

        };

    });

}
;
    (function(){

        'use strict';

        function configureAccountButtons(){

            const nav = document.getElementById('nav');

            if(!nav){
                return;
            }

            const buttons = nav.querySelectorAll(
                'button, a, input[type="submit"], input[type="button"]'
            );

            const registerLabels = new Set([
                'crear cuenta',
                'crear una cuenta',
                'registrarse',
                'sign up',
                'create account'
            ]);

            const loginLabels = new Set([
                'iniciar sesión',
                'iniciar sesion',
                'acceder',
                'login',
                'log in',
                'sign in'
            ]);

            for(const button of buttons){

                const label = (
                    button.textContent ||
                    button.value ||
                    ''
                )
                .trim()
                .toLowerCase()
                .replace(/\s+/g, ' ');

                if(registerLabels.has(label)){

                    button.classList.add(
                        'brand-green-button'
                    );

                }else if(loginLabels.has(label)){

                    button.classList.add(
                        'brand-login'
                    );

                }

            }

        }

        if(document.readyState === 'loading'){

            document.addEventListener(
                'DOMContentLoaded',
                configureAccountButtons,
                {once: true}
            );

        }else{

            configureAccountButtons();

        }

        window.addEventListener(
            'load',
            configureAccountButtons,
            {once: true}
        );

    })();
