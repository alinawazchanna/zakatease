/* ZakatEase v1 — Giving (Pi payment, TESTNET/demo only).
   Real flow (Pi Docs): Pi.createPayment({amount, memo, metadata}, callbacks).
   The callbacks tell your BACKEND to approve (onReadyForServerApproval) and complete
   (onReadyForServerCompletion) via the Pi Platform API. v1 has no backend and no
   registered app, so a real SDK payment cannot complete here. Behaviour:
   - In Pi Browser with the SDK: we attempt the real flow; if the SDK call fails
     (e.g. app not registered), we show a demo receipt instead and say why.
   - Everywhere else: demo receipt directly.
   NOTHING in v1 moves real Pi. The demo receipt is clearly labelled DEMO.
*/
(function () {
  'use strict';
  var ZE = window.ZE;

  function demoReceipt(amount, category, memo) {
    var ref = 'ZE-DEMO-' + Date.now().toString(36).toUpperCase();
    return '<div class="receipt"><span class="badge">DEMO RECEIPT — NO REAL PI MOVED</span>' +
      '<h3>Thank you for giving</h3>' +
      '<table class="break">' +
      '<tr><td>Amount</td><td>' + ZE.fmtNum(amount, 4) + ' Pi (Test-Pi / demo)</td></tr>' +
      '<tr><td>Category</td><td>' + category + '</td></tr>' +
      '<tr><td>Memo</td><td>' + memo + '</td></tr>' +
      '<tr><td>Reference</td><td>' + ref + '</td></tr>' +
      '<tr><td>Date (UTC)</td><td>' + new Date().toISOString().slice(0, 19).replace('T', ' ') + '</td></tr>' +
      '</table>' +
      '<p class="note">This is a demonstration receipt. In the live app (after Developer Portal ' +
      'registration and a backend that approves/completes payments), this step will move ' +
      'real Pi on Testnet, and later on Mainnet after Core Team wallet approval.</p></div>';
  }

  function give(amount, category, memo) {
    var out = ZE.$('give-result');
    if (!out) return;
    if (!(amount > 0)) { out.innerHTML = '<div class="err">Enter an amount greater than 0 Pi.</div>'; return; }

    if (ZE.piState === 'pi' && window.Pi) {
      if (!ZE.piUser || ZE.piUser.demo) {
        out.innerHTML = '<div class="err">Please sign in with Pi first (top of the page).</div>';
        return;
      }
      out.innerHTML = '<p class="note">Opening the Pi payment sheet…</p>';
      try {
        window.Pi.createPayment(
          { amount: amount, memo: memo, metadata: { category: category, app: 'ZakatEase', mode: 'testnet-demo' } },
          {
            onReadyForServerApproval: function (paymentId) {
              // v1 has no backend: we cannot approve server-side. Explain + demo receipt.
              out.innerHTML = '<div class="warn">Payment ' + paymentId + ' reached the server-approval ' +
                'step, but ZakatEase v1 has no backend yet, so it cannot be approved on Testnet. ' +
                'No Pi moved.</div>' + demoReceipt(amount, category, memo);
            },
            onReadyForServerCompletion: function (paymentId, txid) {
              out.innerHTML = demoReceipt(amount, category, memo) +
                '<p class="note">Blockchain tx: ' + txid + ' (payment ' + paymentId + '). ' +
                'Server completion is not wired in v1 — see README.md.</p>';
            },
            onCancel: function () {
              out.innerHTML = '<div class="err">Payment cancelled. No Pi moved.</div>';
            },
            onError: function (err) {
              out.innerHTML = '<div class="err">Pi payment could not start: ' +
                (err && err.message ? err.message : err) +
                '. This is expected before the app is registered in the Developer Portal. ' +
                'Showing a demo receipt instead.</div>' + demoReceipt(amount, category, memo);
            }
          }
        );
      } catch (e) {
        out.innerHTML = '<div class="err">Pi payment error: ' + e.message +
          '. Showing a demo receipt instead.</div>' + demoReceipt(amount, category, memo);
      }
    } else {
      out.innerHTML = demoReceipt(amount, category, memo);
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    // Show the user's calculated zakat due (USD) as a reference, if any.
    var ref = ZE.$('zakat-due-ref');
    var saved = ZE.getZakatDue();
    if (ref) {
      if (saved && saved.due > 0) {
        ref.innerHTML = 'Your calculated zakat due: <b>' + ZE.fmtUSD(saved.due) + '</b> (calculated ' +
          (saved.date || 'recently') + ', ' + saved.basis + ' nisab). Enter the Pi amount you wish to give below — the Pi/USD rate changes, so convert at the rate you see in your Pi wallet.';
      } else if (saved) {
        ref.innerHTML = 'Your last calculation showed no zakat due. You can still give voluntary charity (sadaqah) below.';
      } else {
        ref.innerHTML = 'No calculation saved yet — use the <a href="index.html">calculator</a> first to find your zakat due, or give any amount below as sadaqah.';
      }
    }
    var f = ZE.$('give-form');
    if (f) f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var amount = parseFloat((ZE.$('give-amount') || {}).value);
      var category = (ZE.$('give-category') || {}).value || 'The poor (Fuqara)';
      var memo = 'ZakatEase giving — ' + category;
      give(amount, category, memo);
    });
  });
})();
