/* ==========================================================================
   Nes Endurskoðun – shared behaviour
   Every block is guarded so the same file can be loaded on every page.
   ========================================================================== */
(function () {
  'use strict';

  /* ----------------------------------------------------------------------
     Slide transitions for the About and Info pages
     ---------------------------------------------------------------------- */
  var prefersReducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!prefersReducedMotion) {
    document.body.classList.add('page-transition-enabled');
    window.requestAnimationFrame(function () {
      document.body.classList.add('page-ready');
    });

    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey ||
          e.shiftKey || e.altKey) return;

      var link = e.target.closest('a');
      if (!link || link.target && link.target !== '_self' || link.hasAttribute('download')) return;

      var destination = new URL(link.href, window.location.href);
      if (destination.origin !== window.location.origin ||
          !/\/(?:about|hagnytur-frodleikur)\.html$/i.test(destination.pathname) ||
          destination.pathname === window.location.pathname) return;

      e.preventDefault();
      document.body.classList.add('page-leaving');
      window.setTimeout(function () {
        window.location.href = destination.href;
      }, 280);
    });
  }

  /* ----------------------------------------------------------------------
     Keep --header-height in sync with the real height of the fixed header,
     so main content and anchor targets are never hidden behind it.
     ---------------------------------------------------------------------- */
  var header = document.querySelector('.site-header');

  if (header) {
    var setHeaderHeight = function () {
      document.documentElement.style.setProperty(
        '--header-height',
        header.getBoundingClientRect().height + 'px'
      );
    };

    setHeaderHeight();

    Array.prototype.forEach.call(header.querySelectorAll('img'), function (img) {
      if (!img.complete) img.addEventListener('load', setHeaderHeight);
    });

    if ('ResizeObserver' in window) {
      new ResizeObserver(setHeaderHeight).observe(header);
    } else {
      window.addEventListener('resize', setHeaderHeight);
    }

    /* Soft shadow under the header once the page is scrolled */
    window.addEventListener('scroll', function () {
      header.classList.toggle('scrolled', window.scrollY > 4);
    }, { passive: true });
  }

  /* ----------------------------------------------------------------------
     Mobile navigation
     ---------------------------------------------------------------------- */
  var burger = document.querySelector('.burger');
  var menu = document.querySelector('.menu');

  if (burger && menu) {
    var setMenu = function (open) {
      menu.classList.toggle('open', open);
      burger.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Loka valmynd' : 'Opna valmynd');
      document.body.classList.toggle('menu-open', open);
    };

    burger.addEventListener('click', function () {
      setMenu(!menu.classList.contains('open'));
    });

    Array.prototype.forEach.call(menu.querySelectorAll('a'), function (link) {
      link.addEventListener('click', function () { setMenu(false); });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMenu(false);
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 700) setMenu(false);
    });
  }

  /* ----------------------------------------------------------------------
     Contact form – send submissions to Formspree
     ---------------------------------------------------------------------- */
  var form = document.getElementById('contact-form');
  var note = document.getElementById('form-note');

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;

      var submitButton = form.querySelector('[type="submit"]');
      var originalButtonText = submitButton.textContent;
      submitButton.disabled = true;
      submitButton.textContent = 'Sendi...';
      if (note) {
        note.textContent = 'Sendi skilaboðin...';
        note.hidden = false;
      }

      fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' }
      }).then(function (response) {
        if (!response.ok) {
          throw new Error('Formspree rejected the submission with status ' + response.status);
        }

        form.reset();
        if (note) note.textContent = 'Takk fyrir! Skilaboðin hafa verið send.';
        if (typeof window.fbq === 'function') window.fbq('track', 'Lead');
      }).catch(function (error) {
        console.error('Unable to submit the contact form to Formspree.', error);
        if (note) note.textContent =
          'Ekki tókst að senda skilaboðin. Vinsamlegast reyndu aftur eða sendu tölvupóst á bokhald@nesendurskodun.is.';
      }).then(function () {
        submitButton.disabled = false;
        submitButton.textContent = originalButtonText;
      });
    });
  }

  /* ----------------------------------------------------------------------
     Footer year
     ---------------------------------------------------------------------- */
  var year = document.querySelector('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());

  /* ----------------------------------------------------------------------
     Cookie consent + Meta Pixel
     The pixel is only loaded after the visitor accepts. The due-diligence
     page is excluded from tracking entirely.
     ---------------------------------------------------------------------- */
  var META_PIXEL_ID = '2514067822729518';
  var CONSENT_KEY = 'nes-cookie-consent';

  if (/\/areidanleikakonnun\.html$/i.test(window.location.pathname)) return;

  var getConsent = function () {
    try { return window.localStorage.getItem(CONSENT_KEY); } catch (err) { return null; }
  };

  var setConsent = function (value) {
    try { window.localStorage.setItem(CONSENT_KEY, value); } catch (err) { /* storage unavailable */ }
  };

  var loadMetaPixel = function () {
    if (window.fbq) {
      window.fbq('consent', 'grant');
      return;
    }
    /* Meta Pixel Code */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0';
      n.queue = []; t = b.createElement(e); t.async = !0;
      t.src = v; s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', META_PIXEL_ID);
    window.fbq('track', 'PageView');
    /* End Meta Pixel Code */
  };

  var banner = null;

  var closeBanner = function () {
    if (banner) {
      banner.remove();
      banner = null;
    }
  };

  var showBanner = function () {
    if (banner) return;
    banner = document.createElement('div');
    banner.className = 'cookie-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Vafrakökur');
    banner.innerHTML =
      '<p>Við notum vafrakökur til að bæta upplifun þína og mæla árangur markaðssetningar.</p>' +
      '<div class="cookie-actions">' +
        '<button type="button" class="btn cookie-decline">Hafna</button>' +
        '<button type="button" class="btn cookie-accept">Samþykkja</button>' +
      '</div>';

    banner.querySelector('.cookie-accept').addEventListener('click', function () {
      setConsent('granted');
      closeBanner();
      loadMetaPixel();
    });

    banner.querySelector('.cookie-decline').addEventListener('click', function () {
      setConsent('denied');
      closeBanner();
      if (typeof window.fbq === 'function') window.fbq('consent', 'revoke');
    });

    document.body.appendChild(banner);
  };

  /* Footer link so visitors can change their choice at any time */
  var copy = document.querySelector('.site-footer .copy');
  if (copy) {
    var settingsLink = document.createElement('button');
    settingsLink.type = 'button';
    settingsLink.className = 'cookie-settings';
    settingsLink.textContent = 'Stillingar vafrakaka';
    settingsLink.addEventListener('click', showBanner);
    copy.appendChild(document.createTextNode(' · '));
    copy.appendChild(settingsLink);
  }

  var consent = getConsent();
  if (consent === 'granted') {
    loadMetaPixel();
  } else if (consent !== 'denied') {
    showBanner();
  }
})();
