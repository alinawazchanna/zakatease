/* ZakatEase v1 — Zakat calculator.
   Rules (see pi-docs-notes.md):
   - Zakat = (zakatable assets - debts due) x 2.5%, if net wealth >= nisab AND one lunar
     year (hawl) has passed since it reached nisab.
   - Nisab: 85 g pure gold OR 595 g pure silver. Default basis: gold.
   - Gold purity: 24k = x1.00, 22k = x0.916, 21k = x0.875, 18k = x0.75.
   - Prices are editable and shown with source + date; never hidden.
*/
(function () {
  'use strict';
  var ZE = window.ZE;

  var GOLD_G = 85, SILVER_G = 595, RATE = 0.025;
  var PURITY = { '24': 1.0, '22': 0.916, '21': 0.875, '18': 0.75 };

  function calc() {
    var cash = ZE.num('in-cash');
    var goldGrams = ZE.num('in-gold-grams');
    var purity = PURITY[(document.getElementById('in-gold-purity') || {}).value || '24'] || 1;
    var goldPrice = ZE.num('in-gold-price');
    var silverGrams = ZE.num('in-silver-grams');
    var silverPrice = ZE.num('in-silver-price');
    var business = ZE.num('in-business');
    var other = ZE.num('in-other');
    var owed = ZE.num('in-owed');
    var debts = ZE.num('in-debts');
    var basis = (document.querySelector('input[name="nisab-basis"]:checked') || {}).value || 'gold';
    var hawl = !!(document.getElementById('in-hawl') || {}).checked;

    var goldValue = goldGrams * purity * goldPrice;
    var silverValue = silverGrams * silverPrice;
    var gross = cash + goldValue + silverValue + business + other + owed;
    var total = gross - debts;
    if (total < 0) total = 0;

    var nisabGold = GOLD_G * goldPrice;
    var nisabSilver = SILVER_G * silverPrice;
    var nisab = basis === 'silver' ? nisabSilver : nisabGold;
    var above = total >= nisab;
    var due = (above && hawl) ? total * RATE : 0;

    var out = ZE.$('calc-result');
    if (!out) return;

    var rows = [
      ['Cash in hand & bank', cash],
      ['Gold (' + ZE.fmtNum(goldGrams, 1) + ' g, ' + ((document.getElementById('in-gold-purity') || {}).value || '24') + 'k @ ' + ZE.fmtUSD(goldPrice) + '/g)', goldValue],
      ['Silver (' + ZE.fmtNum(silverGrams, 1) + ' g @ ' + ZE.fmtUSD(silverPrice) + '/g)', silverValue],
      ['Business assets / trade stock', business],
      ['Other zakatable assets (shares, crypto)', other],
      ['Money owed to you (expected back)', owed],
      ['Minus debts due now', -debts]
    ];
    var html = '<table class="break">' + rows.map(function (r) {
      return '<tr><td>' + r[0] + '</td><td>' + (r[1] < 0 ? '−' : '') + ZE.fmtUSD(Math.abs(r[1])) + '</td></tr>';
    }).join('') + '<tr class="total"><td>Net zakatable wealth</td><td>' + ZE.fmtUSD(total) + '</td></tr></table>';

    html += '<p class="note">Nisab (gold): ' + ZE.fmtUSD(nisabGold) + ' &nbsp;·&nbsp; Nisab (silver): ' +
      ZE.fmtUSD(nisabSilver) + '<br>Your basis: <b>' + (basis === 'silver' ? 'silver' : 'gold') +
      ' nisab = ' + ZE.fmtUSD(nisab) + '</b></p>';

    var verdict = '';
    if (!above) {
      verdict = '<div class="result none"><div class="big">No zakat due</div>' +
        '<p>Your net wealth (' + ZE.fmtUSD(total) + ') is below the ' + basis +
        ' nisab (' + ZE.fmtUSD(nisab) + '). Zakat is only due once wealth reaches nisab.</p></div>';
    } else if (!hawl) {
      verdict = '<div class="result none"><div class="big">' + ZE.fmtUSD(total * RATE) +
        ' <small>would be due</small></div>' +
        '<p>Your wealth is above nisab, but you said a full lunar year (hawl) has not passed yet. ' +
        'Zakat becomes due once the hawl completes. Mark the date and check again then.</p></div>';
    } else {
      verdict = '<div class="result"><div class="big">' + ZE.fmtUSD(due) +
        ' <small>zakat due</small></div>' +
        '<p>2.5% of your net zakatable wealth (' + ZE.fmtUSD(total) + '). ' +
        'Give it to any of the eight categories in the Quran (9:60) — see the Giving page.</p></div>';
    }
    out.innerHTML = html + verdict;

    try {
      localStorage.setItem('ze_zakat_result', JSON.stringify({
        total: total, due: due, above: above, hawl: hawl, basis: basis,
        nisabGold: nisabGold, nisabSilver: nisabSilver, date: new Date().toISOString().slice(0, 10)
      }));
    } catch (e) {}
  }

  document.addEventListener('DOMContentLoaded', function () {
    var form = ZE.$('calc-form');
    if (!form) return;
    form.addEventListener('submit', function (ev) { ev.preventDefault(); calc(); });
    form.addEventListener('input', function () { /* live update on change */ });
    // Live recalculation as the user types (cheap, no server).
    form.querySelectorAll('input, select').forEach(function (el) {
      el.addEventListener('change', calc);
    });
  });
})();
