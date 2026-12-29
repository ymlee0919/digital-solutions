/* YML Digital Solutions — Shared interactions.
   - Keeps the copyright year current (with a static fallback in HTML).
   - Progressively enhances the mobile navigation; without JS the button
     stays hidden and the navigation remains visible and usable.
   - Preselects the inquiry type from service links (native anchors still work).
   - Enhances the contact form only when `action` contains a real endpoint.
     With no endpoint, the form stays disabled and never fakes a success state.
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

  const initContactForm = () => {
    const form = document.getElementById('contact-form');
    if (!form) {
      return;
    }

    const serviceSelect = document.getElementById('service');
    const serviceLinks = document.querySelectorAll('[data-interest]');

    /* Preselect a matching service while preserving native anchor navigation. */
    serviceLinks.forEach((link) => {
      link.addEventListener('click', () => {
        if (!serviceSelect) {
          return;
        }

        const interest = link.getAttribute('data-interest');
        if (!interest) {
          return;
        }

        const hasOption = Array.from(serviceSelect.options).some(
          (option) => option.value === interest
        );
        if (hasOption) {
          serviceSelect.value = interest;
        }
      });
    });

    const fieldsContainer = form.querySelector('fieldset');
    const submitButton = form.querySelector('button[type="submit"]');
    const pendingNotice = document.getElementById('form-pending');
    const statusRegion = document.getElementById('form-status');
    const errorRegion = document.getElementById('form-error');
    const endpoint = (form.getAttribute('action') || '').trim();

    /* Guard the pending state: no endpoint means no submission and no fake success. */
    if (!endpoint) {
      if (fieldsContainer) {
        fieldsContainer.disabled = true;
      }
      if (submitButton) {
        submitButton.disabled = true;
      }
      form.addEventListener('submit', (event) => {
        event.preventDefault();
      });
      return;
    }

    if (!submitButton) {
      return;
    }

    /* A configured endpoint enables the form even if the pending markup was not removed. */
    form.noValidate = true;
    if (fieldsContainer && fieldsContainer.disabled) {
      fieldsContainer.disabled = false;
    }
    if (submitButton.disabled) {
      submitButton.disabled = false;
    }
    if (pendingNotice) {
      pendingNotice.hidden = true;
    }
    if (form.getAttribute('aria-describedby') === 'form-pending') {
      form.removeAttribute('aria-describedby');
    }

    const entries = ['name', 'email', 'service', 'message']
      .map((id) => {
        const field = document.getElementById(id);
        const error = document.getElementById(`${id}-error`);
        return field && error ? { field, error } : null;
      })
      .filter(Boolean);

    const sendingMessage = statusRegion ? statusRegion.dataset.sending || '' : '';
    const successMessage = statusRegion ? statusRegion.dataset.success || '' : '';
    const validationMessage = errorRegion ? errorRegion.dataset.validation || '' : '';
    const submitErrorMessage = errorRegion ? errorRegion.dataset.submit || '' : '';
    const timeoutErrorMessage = errorRegion
      ? errorRegion.dataset.timeout || submitErrorMessage
      : '';

    const setStatus = (message) => {
      if (statusRegion) {
        statusRegion.textContent = message;
      }
    };

    const setError = (message) => {
      if (errorRegion) {
        errorRegion.textContent = message;
      }
    };

    const validateEntry = ({ field, error }) => {
      const value = field.value.trim();
      let message = '';

      if (field.required && !value) {
        message = error.dataset.errorRequired || '';
      } else if (field.type === 'email' && field.validity.typeMismatch) {
        message = error.dataset.errorInvalid || '';
      }

      error.textContent = message;
      if (message) {
        field.setAttribute('aria-invalid', 'true');
      } else {
        field.removeAttribute('aria-invalid');
      }

      return !message;
    };

    const clearFieldError = ({ field, error }) => {
      error.textContent = '';
      field.removeAttribute('aria-invalid');
    };

    entries.forEach((entry) => {
      const handleChange = () => {
        if (entry.field.getAttribute('aria-invalid') !== 'true') {
          return;
        }

        validateEntry(entry);
        if (
          errorRegion &&
          errorRegion.textContent === validationMessage &&
          !form.querySelector('[aria-invalid="true"]')
        ) {
          setError('');
        }
      };

      entry.field.addEventListener('input', handleChange);
      entry.field.addEventListener('change', handleChange);
    });

    const idleLabel = submitButton.dataset.idleLabel || submitButton.textContent;
    const loadingLabel = submitButton.dataset.loadingLabel || idleLabel;
    let isSubmitting = false;

    const setSubmitting = (submitting) => {
      isSubmitting = submitting;
      submitButton.disabled = submitting;
      submitButton.textContent = submitting ? loadingLabel : idleLabel;

      if (submitting) {
        form.setAttribute('aria-busy', 'true');
      } else {
        form.removeAttribute('aria-busy');
      }
    };

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      if (isSubmitting) {
        return;
      }

      setStatus('');
      setError('');

      let firstInvalid = null;
      entries.forEach((entry) => {
        const isValid = validateEntry(entry);
        if (!isValid && !firstInvalid) {
          firstInvalid = entry.field;
        }
      });

      if (firstInvalid) {
        setError(validationMessage);
        firstInvalid.focus();
        return;
      }

      setSubmitting(true);
      setStatus(sendingMessage);

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 15000);

      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          body: new FormData(form),
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });

        let data = null;
        const contentType = response.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          try {
            data = await response.json();
          } catch (error) {
            data = null;
          }
        }

        const providerFailed = Boolean(
          data && (data.ok === false || data.errors || data.error)
        );

        if (!response.ok || providerFailed) {
          throw new Error('Submission failed');
        }

        entries.forEach(clearFieldError);
        form.reset();
        setStatus(successMessage);
      } catch (error) {
        setStatus('');
        const isTimeout = error && error.name === 'AbortError';
        setError(isTimeout ? timeoutErrorMessage : submitErrorMessage);
      } finally {
        window.clearTimeout(timeoutId);
        setSubmitting(false);
      }
    });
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
      { selector: '.contact__intro', stagger: 0 },
      { selector: '.contact-form', stagger: 0 },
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
  initContactForm();
  initReveal();
})();
