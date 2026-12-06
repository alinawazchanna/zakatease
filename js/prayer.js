/* ZakatEase v1 — Prayer times via the free Aladhan API (no key).
   Endpoints:
   - By city:  https://api.aladhan.com/v1/timingsByCity?city=X&country=Y&method=N
   - By coords: https://api.aladhan.com/v1/timings?latitude=..&longitude=..&method=N
   If the API is unreachable we show a clear offline message — never fake times.
   Last good same-day timings are cached and labelled as cached.
   Methods: 1 Karachi, 2 ISNA, 3 MWL, 4 Umm al-Qura, 5 Egyptian, 7 Kuwait, 8 Qatar,
   9 Singapore, 12 Diyanet (Turkey), 13 Russia, 14 Moonsighting Committee.
*/
(function () {
  'use strict';
  var ZE = window.ZE;

  var PRAYERS = [
    ['Fajr', 'Fajr'], ['Sunrise', 'Sunrise'], ['Dhuhr', 'Dhuhr'],
    ['Asr', 'Asr'], ['Maghrib', 'Maghrib'], ['Isha', 'Isha']
  ];
  var timer = null;

  function todayKey() { return new Date().toISOString().slice(0, 10); }

  function parseTime(str) {
    // Aladhan returns "05:42" (24h). Build a Date for today at that time.
    var parts = String(str || '').split(':');
    var d = new Date();
    d.setHours(parseInt(parts[0], 10) || 0, parseInt(parts[1], 10) || 0, 0, 0);
    return d;
  }

  function nextPrayer(timings) {
    var now = new Date();
    var order = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
    for (var i = 0; i < order.length; i++) {
      var t = parseTime(timings[order[i]]);
      if (t > now) return { name: order[i], at: t };
    }
    // After Isha: next is tomorrow's Fajr.
    var t = parseTime(timings.Fajr); t.setDate(t.getDate() + 1);
    return { name: 'Fajr (tomorrow)', at: t };
  }

  function render(data, cached) {
    var timings = data.timings, date = data.date;
    var box = ZE.$('prayer-times');
    var html = '';
    var next = nextPrayer(timings);
    PRAYERS.forEach(function (p) {
      var isNext = (p[0] === next.name);
      html += '<div class="prayer-row' + (isNext ? ' next' : '') + '"><span>' + p[1] +
        (isNext ? ' · next' : '') + '</span><span class="t">' + timings[p[0]] + '</span></div>';
    });
    box.innerHTML = html;
    var meta = ZE.$('prayer-meta');
    if (meta) {
      meta.textContent = date.readable + ' · Hijri ' + date.hijri.date + ' (' + date.hijri.month.en +
        ' ' + date.hijri.year + ' AH)' + (cached ? ' · cached from an earlier fetch today' : ' · live from Aladhan API');
    }
    var cd = ZE.$('prayer-countdown');
    if (cd) {
      if (timer) clearInterval(timer);
      var tick = function () {
        var diff = next.at - new Date();
        if (diff <= 0) { fetchTimes(true); return; }
        var h = Math.floor(diff / 3600000), m = Math.floor(diff % 3600000 / 60000), s = Math.floor(diff % 60000 / 1000);
        cd.innerHTML = 'Next prayer: <b>' + next.name + '</b> in <b>' +
          (h > 0 ? h + 'h ' : '') + String(m).padStart(2, '0') + 'm ' + String(s).padStart(2, '0') + 's</b>';
      };
      tick(); timer = setInterval(tick, 1000);
    }
    var err = ZE.$('prayer-error');
    if (err) err.style.display = 'none';
  }

  function showError(msg) {
    var err = ZE.$('prayer-error');
    if (err) { err.style.display = ''; err.textContent = msg; }
  }

  function fetchTimes(silent) {
    var city = (ZE.$('pt-city') || {}).value || 'Karachi';
    var country = (ZE.$('pt-country') || {}).value || 'Pakistan';
    var method = (ZE.$('pt-method') || {}).value || '1';
    var url = 'https://api.aladhan.com/v1/timingsByCity?city=' + encodeURIComponent(city) +
      '&country=' + encodeURIComponent(country) + '&method=' + encodeURIComponent(method);

    fetch(url).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (j) {
      if (j.code !== 200 || !j.data || !j.data.timings) throw new Error('Unexpected API response');
      render(j.data, false);
      try {
        localStorage.setItem('ze_prayer_cache', JSON.stringify({
          key: todayKey(), city: city, country: country, method: method, data: j.data
        }));
      } catch (e) {}
    }).catch(function () {
      // Offline: try today's cache, else a clear message. Never fake times.
      try {
        var c = JSON.parse(localStorage.getItem('ze_prayer_cache') || 'null');
        if (c && c.key === todayKey() && c.city === city && c.country === country && c.method === method) {
          render(c.data, true);
          showError('You appear to be offline — showing today\u2019s cached times for ' + city + '. Check your connection and refresh for live times.');
          return;
        }
      } catch (e) {}
      showError('Prayer times could not be loaded — the Aladhan service is unreachable. Please check your connection and try again. No times are shown rather than showing wrong ones.');
    });
  }

  function useLocation() {
    if (!navigator.geolocation) { showError('Geolocation is not available in this browser. Enter your city instead.'); return; }
    navigator.geolocation.getCurrentPosition(function (pos) {
      var lat = pos.coords.latitude.toFixed(4), lon = pos.coords.longitude.toFixed(4);
      var method = (ZE.$('pt-method') || {}).value || '1';
      fetch('https://api.aladhan.com/v1/timings?latitude=' + lat + '&longitude=' + lon + '&method=' + method)
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (j) {
          if (j.code !== 200 || !j.data || !j.data.timings) throw new Error('Unexpected API response');
          render(j.data, false);
          var meta = ZE.$('prayer-meta');
          if (meta) meta.textContent += ' · for your location (' + lat + ', ' + lon + ')';
        })
        .catch(function () { showError('Could not load times for your location. Try entering your city.'); });
    }, function () { showError('Location permission was not given. Enter your city instead.'); });
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!ZE.$('prayer-times')) return;
    var f = ZE.$('pt-form');
    if (f) f.addEventListener('submit', function (ev) { ev.preventDefault(); fetchTimes(); });
    var loc = ZE.$('pt-locate');
    if (loc) loc.addEventListener('click', useLocation);
    fetchTimes();
  });
})();
