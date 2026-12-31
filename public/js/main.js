/* YML Digital Solutions — Shared interactions.
   - Keeps the copyright year current (with a static fallback in HTML).
   - Progressively enhances the mobile navigation; without JS the button
     stays hidden and the navigation remains visible and usable.
   - Reveals sections on scroll when motion is allowed (progressive). */

(() => {
  'use strict';

  const currentYear = String(new Date().getFullYear());
  document.querySelectorAll('[data-current-year]').forEach((element) => {
    element.textContent = currentYear;
  });

  const initMobileNav = () => {
    const header = document.querySelector('.site-header');
    const toggle = header ? header.querySelector('.nav-toggle') : null;
    const navId = toggle ? toggle.getAttribute('aria-controls') : null;
    const nav = navId ? document.getElementById(navId) : null;

    if (!header || !toggle || !nav) {
      return;
    }

    /* Keep in sync with the navigation breakpoint in public/css/responsive.css. */
    const desktopQuery = window.matchMedia('(min-width: 900px)');

    const isMenuOpen = () => toggle.getAttribute('aria-expanded') === 'true';

    const setMenuState = (isOpen) => {
      toggle.setAttribute('aria-expanded', String(isOpen));
      header.classList.toggle('nav-open', isOpen);
    };

    header.classList.add('nav-enhanced');
    toggle.hidden = false;
    setMenuState(false);

    toggle.addEventListener('click', () => {
      setMenuState(!isMenuOpen());
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && isMenuOpen()) {
        setMenuState(false);
        toggle.focus();
      }
    });

    nav.addEventListener('click', (event) => {
      if (desktopQuery.matches || !isMenuOpen()) {
        return;
      }

      if (event.target instanceof Element && event.target.closest('a')) {
        setMenuState(false);
      }
    });

    const handleBreakpointChange = (event) => {
      if (event.matches) {
        setMenuState(false);
      }
    };

    if (typeof desktopQuery.addEventListener === 'function') {
      desktopQuery.addEventListener('change', handleBreakpointChange);
    } else if (typeof desktopQuery.addListener === 'function') {
      desktopQuery.addListener(handleBreakpointChange);
    }
  };

  /* Subtle entrance on scroll. Progressive: without IntersectionObserver or
     with reduced motion, nothing is hidden and no classes are added. */
  const initReveal = () => {
    if (!('IntersectionObserver' in window)) {
      return;
    }

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) {
      return;
    }

    const groups = [
      { selector: '.section__header', stagger: 0 },
      { selector: '.commitment-item', stagger: 70 },
      { selector: '.value-item', stagger: 70 },
      { selector: '.service-item', stagger: 80 },
      { selector: '.project--featured', stagger: 0 },
      { selector: '.project-list .project', stagger: 90 },
      { selector: '.process-step', stagger: 70 },
      { selector: '.about__portrait', stagger: 0 },
      { selector: '.about__content', stagger: 0 },
      { selector: '.contact-cta__content', stagger: 0 },
      { selector: '.contact-page__intro-inner', stagger: 0 },
      { selector: '.contact-form', stagger: 0 },
      { selector: '.contact-page__alt-inner', stagger: 0 },
    ];

    const targets = [];
    groups.forEach(({ selector, stagger }) => {
      document.querySelectorAll(selector).forEach((element, index) => {
        if (stagger) {
          const delay = Math.min(index * stagger, stagger * 3);
          element.style.setProperty('--reveal-delay', `${delay}ms`);
        }
        element.setAttribute('data-reveal', '');
        targets.push(element);
      });
    });

    if (!targets.length) {
      return;
    }

    const root = document.documentElement;
    root.classList.add('reveal-ready');

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) {
            return;
          }
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.1 }
    );

    targets.forEach((target) => observer.observe(target));
  };

  initMobileNav();
  initReveal();
})();
