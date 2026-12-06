/* ZakatEase v1 — shared logic: Pi SDK (sandbox/demo), auth, helpers.
   Pi integration notes (from Pi Docs, developers.minepi.com):
   - SDK script: https://sdk.minepi.com/pi-sdk.js
   - Pi.init({ version: "2.0", sandbox: true }) for development.
   - Pi.authenticate(['username','payments'], onIncompletePaymentFound)
     -> { accessToken, user: { uid, username } }
   - Pi.createPayment({amount, memo, metadata}, callbacks) needs a registered app
     (Developer Portal at develop.pinet.com, inside Pi Browser) + a backend that
     approves/completes via the Pi Platform API. v1 has no backend, so real
     payments fall back to a clearly-labelled demo receipt. No real Pi moves in v1.
*/
(function () {
  'use strict';

  var PI_SDK_URL = 'https://sdk.minepi.com/pi-sdk.js';
  var PI_VERSION = '2.0';
  // Sandbox = Testnet (Test-Pi). Set to false only after Mainnet registration + approval.
  var PI_SANDBOX = true;

  window.ZE = window.ZE || {};
  var ZE = window.ZE;

  ZE.piState = 'unknown'; // 'pi' | 'demo' | 'unknown'
  ZE.piUser = null;       // { username, demo: bool }
  ZE.demoUser = null;

  ZE.fmtUSD = function (n) {
    return '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };
  ZE.fmtNum = function (n, d) {
    return Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d });
  };
  ZE.$ = function (id) { return document.getElementById(id); };
  ZE.num = function (id) {
    var v = parseFloat((ZE.$(id) || {}).value);
    return isNaN(v) || v < 0 ? 0 : v;
  };

  function loadPiSdk() {
    return new Promise(function (resolve) {
      if (window.Pi) { resolve(true); return; }
      var s = document.createElement('script');
      s.src = PI_SDK_URL;
      s.async = true;
      s.onload = function () { resolve(true); };
      s.onerror = function () { resolve(false); };
      document.head.appendChild(s);
      // If the SDK does not load within 6s (offline / not in Pi Browser), give up gracefully.
      setTimeout(function () { resolve(!!window.Pi); }, 6000);
    });
  }

  ZE.initPi = function () {
    loadPiSdk().then(function (ok) {
      var banner = ZE.$('pi-mode-banner');
      if (ok && window.Pi) {
        try {
          window.Pi.init({ version: PI_VERSION, sandbox: PI_SANDBOX });
          ZE.piState = 'pi';
          if (banner) {
            banner.className = 'pi-banner';
            banner.innerHTML = '<b>Pi Browser detected.</b> Connected to the Pi SDK in ' +
              '<b>sandbox (Testnet)</b> mode — Test-Pi only, no real Pi moves. ' +
              'Sign in with Pi to enable giving.';
          }
        } catch (e) { setDemo(banner, 'SDK init failed (' + e.message + ').'); }
      } else {
        setDemo(banner, 'Pi SDK not detected — you are in a regular browser.');
      }
      ZE.renderAuth();
    });
  };

  function setDemo(banner, why) {
    ZE.piState = 'demo';
    if (banner) {
      banner.className = 'demo-banner';
      banner.innerHTML = '<b>Demo mode.</b> ' + why +
        ' All features work; sign-in and giving are simulated and move <b>no real Pi</b>. ' +
        'In Pi Browser, after the app is registered in the Developer Portal, this becomes real Pi sign-in.';
    }
  }

  ZE.renderAuth = function () {
    var who = ZE.$('pi-who'), btn = ZE.$('pi-signin-btn'), out = ZE.$('pi-signout-btn');
    if (!who || !btn) return;
    var u = ZE.piUser;
    if (u) {
      who.textContent = 'Signed in as ' + u.username + (u.demo ? ' (demo)' : ' (Pi)');
      btn.style.display = 'none';
      if (out) out.style.display = '';
    } else {
      who.textContent = ZE.piState === 'pi'
        ? 'Not signed in with Pi yet.'
        : 'Not signed in (demo mode).';
      btn.style.display = '';
      if (out) out.style.display = 'none';
    }
  };

  ZE.signIn = function () {
    if (ZE.piState === 'pi' && window.Pi) {
      window.Pi.authenticate(['username', 'payments'], function (incomplete) {
        alert('You have an incomplete payment. Please finish it in the Pi app before starting a new one. Payment ID: ' + (incomplete && incomplete.identifier));
      }).then(function (auth) {
        ZE.piUser = { username: auth.user.username, demo: false, uid: auth.user.uid };
        try { sessionStorage.setItem('ze_pi_user', JSON.stringify(ZE.piUser)); } catch (e) {}
        ZE.renderAuth();
      }).catch(function (err) {
        alert('Pi sign-in did not complete: ' + (err && err.message ? err.message : err));
      });
    } else {
      // Demo sign-in: local display name only, clearly labelled.
      var name = prompt('Demo sign-in — enter a display name (stored only on this device):', 'Guest Pioneer');
      if (name) {
        ZE.piUser = { username: name.trim(), demo: true };
        try { sessionStorage.setItem('ze_pi_user', JSON.stringify(ZE.piUser)); } catch (e) {}
        ZE.renderAuth();
      }
    }
  };

  ZE.signOut = function () {
    ZE.piUser = null;
    try { sessionStorage.removeItem('ze_pi_user'); } catch (e) {}
    ZE.renderAuth();
  };

  ZE.getZakatDue = function () {
    try {
      var raw = localStorage.getItem('ze_zakat_result');
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  };

  // Restore demo session (real Pi auth is re-requested per visit by design).
  try {
    var saved = JSON.parse(sessionStorage.getItem('ze_pi_user') || 'null');
    if (saved && saved.demo) ZE.piUser = saved;
  } catch (e) {}

  document.addEventListener('DOMContentLoaded', function () {
    ZE.initPi();
    var btn = ZE.$('pi-signin-btn');
    if (btn) btn.addEventListener('click', ZE.signIn);
    var out = ZE.$('pi-signout-btn');
    if (out) out.addEventListener('click', ZE.signOut);
    // Highlight the current page in the tab bar.
    var path = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('nav.tabs a').forEach(function (a) {
      if (a.getAttribute('href') === path) a.classList.add('active');
    });
  });
})();
