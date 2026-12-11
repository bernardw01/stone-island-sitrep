/* Live river level for the SITREP main page.
   Pulls the latest NOAA NWPS reading for gauge SNFF1 (the same feed the flood dashboard uses)
   and updates the "Current stage" and "Above flood stage" cards and the "now" point on the stage chart.
   If NOAA cannot be reached, the published numbers stay as they are. Archived SITREPs are left alone. */
(function () {
  if (/\/archive\//.test(location.pathname)) return;
  var API = 'https://api.water.noaa.gov/nwps/v1/gauges/SNFF1/stageflow';
  var FLOOD = 5.5, MAJOR = 8.0, RECORD = 8.96, RECORD_YEAR = 2022;
  var REFRESH_MS = 15 * 60 * 1000;

  function card(label) {
    var ks = document.querySelectorAll('#metrics .metric .k');
    for (var i = 0; i < ks.length; i++) {
      if (ks[i].textContent.trim().toLowerCase().indexOf(label) === 0) return ks[i].closest('.metric');
    }
    return null;
  }
  function etParts(d) {
    var o = {};
    new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: false })
      .formatToParts(d).forEach(function (p) { o[p.type] = p.value; });
    return { y: +o.year, mo: +o.month, d: +o.day, h: (+o.hour) % 24, mi: +o.minute };
  }
  function stamp(d) {
    var t = d.toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' });
    var day = d.toLocaleDateString('en-US', { timeZone: 'America/New_York', day: 'numeric', month: 'short' }).toUpperCase().split(' ');
    return t + ' ET ' + day[1] + ' ' + day[0];
  }
  function setBig(el, v) { if (el) el.innerHTML = v.toFixed(2) + '<small>ft</small>'; }

  /* Chart geometry from the published SVG: x = 48 at 13 Nov 00:00 ET, 50.47 px per 3 days; y = 220 at 4 ft, 40 px per ft. */
  function chartX(d) {
    var p = etParts(d);
    var days = (Date.UTC(p.y, p.mo - 1, p.d) - Date.UTC(2026, 10, 13)) / 864e5 + (p.h + p.mi / 60) / 24;
    return 48 + days * (50.47 / 3);
  }
  function chartY(v) { return 220 - (v - 4) * 40; }
  function updateChart(v, d) {
    var svg = document.querySelector('#metrics svg.chart');
    if (!svg) return;
    var x = chartX(d), y = chartY(v);
    if (!(x > 48 && x <= 620 && y >= 0 && y <= 230)) return;
    var obs = svg.querySelector('polyline.obs'), fc = svg.querySelector('polyline.fc');
    var now = svg.querySelector('circle.pt-now');
    if (!obs || !now) return;
    var lastX = parseFloat(now.getAttribute('cx'));
    if (x <= lastX + 0.5) return; /* published point is as new as the live one */
    var pt = x.toFixed(1) + ',' + y.toFixed(1);
    obs.setAttribute('points', obs.getAttribute('points').trim() + ' ' + pt);
    if (fc) { var f = fc.getAttribute('points').trim().split(/\s+/); f[0] = pt; fc.setAttribute('points', f.join(' ')); }
    now.setAttribute('cx', x.toFixed(1)); now.setAttribute('cy', y.toFixed(1));
    var labels = svg.querySelectorAll('text.val');
    for (var i = 0; i < labels.length; i++) {
      if (/now\s*$/.test(labels[i].textContent)) {
        labels[i].textContent = v.toFixed(2) + ' now';
        labels[i].setAttribute('x', (x - 8).toFixed(1)); labels[i].setAttribute('y', (y + 22).toFixed(1));
      }
    }
  }

  function apply(sf) {
    var obs = (sf.observed && sf.observed.data || []).filter(function (r) { return r.primary > -100; });
    if (!obs.length) return;
    var last = obs[obs.length - 1], v = last.primary, t = new Date(last.validTime);
    if (isNaN(t)) return;
    var high = v;
    obs.forEach(function (r) { if (t - new Date(r.validTime) <= 864e5 && r.primary > high) high = r.primary; });

    var cur = card('current stage');
    if (cur) {
      setBig(cur.querySelector('.big'), v);
      cur.classList.toggle('crit', v >= MAJOR);
      var rec = v > RECORD ? 'Above' : v === RECORD ? 'Level with' : 'Under';
      var d = cur.querySelector('.d');
      if (d) d.textContent = 'Live NOAA, ' + stamp(t) + '; 24-hour high ' + high.toFixed(2) + ' ft. ' + rec + ' the ' + RECORD_YEAR + ' record of ' + RECORD.toFixed(2) + ' ft. Major flood starts at 8.0 ft.';
      var k = cur.querySelector('.k');
      if (k && !k.querySelector('.live-tag')) k.insertAdjacentHTML('beforeend', ' <span class="tag-now live-tag">LIVE</span>');
    }
    var above = card('above flood stage');
    if (above) {
      var diff = v - FLOOD;
      setBig(above.querySelector('.big'), Math.abs(diff));
      var ak = above.querySelector('.k');
      if (ak && diff < 0) ak.textContent = 'Below flood stage';
    }
    updateChart(v, t);
  }

  function load() {
    var c = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (c) c.abort(); }, 12000);
    fetch(API, { signal: c ? c.signal : undefined, headers: { Accept: 'application/json' }, cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(apply)
      .catch(function () { /* keep the published numbers */ })
      .then(function () { clearTimeout(timer); });
  }

  function start() {
    load();
    setInterval(function () { if (!document.hidden) load(); }, REFRESH_MS);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) load(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
