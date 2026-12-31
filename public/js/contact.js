/* YML Digital Solutions — Contact page interactions.
   Loaded only on /contact/ and /es/contacto/.
   - Preselects the inquiry type from a whitelisted ?service= query parameter
     and keeps a valid selection when switching language.
   - Enhances the contact form only when `action` contains a real endpoint.
     With no endpoint, the form stays disabled and never fakes a success state. */

(() => {
  'use strict';

  const initContactForm = () => {
    const form = document.getElementById('contact-form');
    if (!form) {
      return;
    }

    const serviceSelect = document.getElementById('service');
    const serviceMap = {
      website: 'business-website',
      automation: 'business-automation',
      application: 'custom-web-application',
      ecommerce: 'e-commerce',
    };
    const requestedService = new URLSearchParams(window.location.search).get('service');
    const mappedService =
      requestedService && Object.prototype.hasOwnProperty.call(serviceMap, requestedService)
        ? serviceMap[requestedService]
        : null;

    /* Preselect only whitelisted service values; never inject raw URL data. */
    if (serviceSelect && mappedService) {
      const hasOption = Array.from(serviceSelect.options).some(
        (option) => option.value === mappedService
      );
      if (hasOption) {
        serviceSelect.value = mappedService;
      }
    }

    /* Keep a valid service selection when switching between EN and ES. */
    if (mappedService) {
      document.querySelectorAll('.lang-switch a[href]').forEach((link) => {
        const href = link.getAttribute('href');
        if (!href || href.startsWith('#') || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href)) {
          return;
        }

        try {
          const target = new URL(href, window.location.href);
          target.searchParams.set('service', requestedService);
          link.setAttribute('href', `${target.pathname}${target.search}${target.hash}`);
        } catch (error) {
          /* Leave the link untouched if it cannot be parsed. */
        }
      });
    }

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

  initContactForm();
})();
