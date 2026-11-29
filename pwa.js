/* Stone Island SITREP app layer: service worker, bottom tabs, install prompt, offline notice. */
(function () {
  function ga(name, p) { try { if (typeof gtag === 'function') gtag('event', name, p || {}); } catch (e) {} }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }
  var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  var path = location.pathname;

  /* Service worker */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function () {});
    });
  }

  /* Offline notice */
  var toast = document.createElement('div');
  toast.className = 'pwa-toast'; toast.setAttribute('role', 'status');
  function note(msg) { toast.textContent = msg; toast.classList.add('show'); }
  function offlineNote() { if (!navigator.onLine) note('You are offline. Showing the last saved report.'); else toast.classList.remove('show'); }
  window.addEventListener('offline', offlineNote);
  window.addEventListener('online', function () { toast.classList.remove('show'); });

  /* App home: a phone-first summary built from the live report on the page, so it never goes stale. */
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function q1(sel) { return document.querySelector(sel); }
  function metricAt(i) { var m = document.querySelectorAll('#metrics .metric')[i]; if (!m) return null; var b = m.querySelector('.big'), d = m.querySelector('.d'), k = m.querySelector('.k'); return { k: k ? k.textContent : '', big: b ? b.textContent.replace(/(\d)(ft)$/, '$1 $2') : '', d: d ? d.textContent : '' }; }
  function buildHome() {
    var wrap = q1('.wrap'), cur = metricAt(0);
    if (!wrap || !cur || !q1('header.title')) return;
    var stage = parseFloat(cur.big);
    var home = el('section', 'apphome'); home.id = 'apphome';
    var cats = [[8, 'MAJOR FLOOD', '#ff8a6b'], [7, 'MODERATE FLOOD', '#ff8a6b'], [5.5, 'MINOR FLOOD', '#f4a340'], [4.2, 'ACTION STAGE', '#f4a340'], [-99, 'BELOW ACTION', '#7fd17f']];
    var cat = cats.filter(function (c) { return stage >= c[0]; })[0] || cats[4];
    var no = q1('#sitrepno'), dtg = q1('#dtg');
    var hero = el('div', 'ah-card');
    var top = el('div', 'ah-row'); top.appendChild(el('span', 'ah-eyebrow', 'NOAA GAUGE SNFF1, SANFORD')); top.appendChild(el('span', 'ah-small', (no ? no.textContent : '') + (dtg ? ' · ' + dtg.textContent : '')));
    hero.appendChild(top);
    var num = el('div', 'ah-num'); num.appendChild(el('span', 'ah-big', isNaN(stage) ? cur.big : stage.toFixed(2))); num.appendChild(el('span', 'ah-unit', 'ft'));
    var pill = el('span', 'ah-pill', cat[1]); pill.style.background = cat[2]; num.appendChild(pill); hero.appendChild(num);
    hero.appendChild(el('p', 'ah-desc', cur.d));
    if (!isNaN(stage)) {
      var pct = function (v) { return Math.max(0, Math.min(100, (v - 4) / 6 * 100)); };
      var bar = el('div', 'ah-scale'); var now = el('i', 'ah-now'); now.style.left = pct(stage) + '%'; bar.appendChild(now);
      var rec = el('i', 'ah-rec'); rec.style.left = pct(8.96) + '%'; bar.appendChild(rec); hero.appendChild(bar);
      var lab = el('div', 'ah-small ah-labs'); ['Minor 5.5', 'Moderate 7.0', 'Major 8.0', 'Record 8.96'].forEach(function (t) { lab.appendChild(el('span', '', t)); }); hero.appendChild(lab);
    }
    home.appendChild(hero);
    var bp = q1('#bluf .bluf p');
    if (bp) {
      var t = bp.textContent.replace(/\s+/g, ' ').trim(), out = '', parts = t.split(/(?<=[.!?])\s+/);
      for (var i = 0; i < parts.length && (out + ' ' + parts[i]).length < 300; i++) out = (out + ' ' + parts[i]).trim();
      var bl = el('div', 'ah-bluf'); bl.appendChild(el('div', 'ah-eyebrow gold', 'BOTTOM LINE')); bl.appendChild(el('p', '', out || parts[0])); home.appendChild(bl);
    }
    var grid = el('div', 'ah-grid');
    function tile(k, v, sub, color) { var d = el('div', 'ah-tile'); d.appendChild(el('div', 'ah-eyebrow', k.toUpperCase())); var vv = el('div', 'ah-val', v); if (color) vv.style.color = color; d.appendChild(vv); if (sub) d.appendChild(el('div', 'ah-small', sub)); grid.appendChild(d); }
    var cr = metricAt(1), cd = metricAt(2), du = metricAt(4);
    if (cr) tile('Forecast crest', cr.big, cd ? cd.big : '');
    if (du) tile('Expected duration', du.big, 'Per county and NOAA');
    var at = q1('#tiles .tile[data-key="access"]');
    if (at) {
      var pl = at.querySelector('.pill'), av = at.querySelector('.v'), ak = at.querySelector('.kl span:last-child');
      var lv = /lvl-crit/.test(at.className) ? '#ff8a6b' : /lvl-high/.test(at.className) ? '#f4a340' : '';
      tile(ak ? ak.textContent : 'Access', pl ? pl.textContent.charAt(0) + pl.textContent.slice(1).toLowerCase() : (av ? av.textContent : ''), av ? av.textContent : '', lv);
    }
    tile('Updates', 'Twice daily', 'About 7 AM and 5 PM ET');
    home.appendChild(grid);
    var cta = el('a', 'ah-cta', 'Report flood damage'); cta.href = '/resources.html'; home.appendChild(cta);
    var links = el('div', 'ah-links');
    [['Stone Island flood history', '/stone-island-flood-dashboard.html'], ['Resources and aid', '/resources.html']].forEach(function (l) { var a = el('a', '', l[0]); a.href = l[1]; links.appendChild(a); });
    home.appendChild(links);
    home.appendChild(el('div', 'ah-divider', 'FULL REPORT'));
    wrap.insertBefore(home, wrap.firstChild);
    document.body.classList.add('pwa-home');
  }

  /* Source feed: phone layout hooks (rows tagged for CSS, friendlier dates, collapsible extra filters). */
  var MON = { JAN: 'Jan', FEB: 'Feb', MAR: 'Mar', APR: 'Apr', MAY: 'May', JUN: 'Jun', JUL: 'Jul', AUG: 'Aug', SEP: 'Sep', OCT: 'Oct', NOV: 'Nov', DEC: 'Dec' };
  function niceDtg(t) {
    var m = /^(\d{2})(\d{2})(\d{2})R?\s+([A-Z]{3})\s+\d{2}$/.exec(t.trim());
    if (m) { var h = +m[2], ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return +m[1] + ' ' + (MON[m[4]] || m[4]) + ', ' + h + ':' + m[3] + ' ' + ap; }
    m = /^(\d{2})\s+([A-Z]{3})\s+\d{2}$/.exec(t.trim());
    return m ? +m[1] + ' ' + (MON[m[2]] || m[2]) : t;
  }
  function fixDates() {
    document.querySelectorAll('#feed .card .top span:nth-child(2)').forEach(function (n) {
      if (n.getAttribute('data-raw')) return;
      var raw = n.textContent; n.setAttribute('data-raw', raw); n.textContent = niceDtg(raw); n.title = raw;
    });
  }
  function tuneFeed() {
    var sec = q1('#feed-sec'), feed = q1('#feed'); if (!sec || !feed) return;
    var rows = { 'fs-search': '#q', 'fs-outlet': '#outlets', 'fs-topic': '#topics', 'fs-order': '#sort' };
    Object.keys(rows).forEach(function (c) { var n = q1(rows[c]); var r = n && (n.closest('.row') && n.closest('.row').parentElement.classList.contains('controls') ? n.closest('.row') : n.parentElement); if (r) r.classList.add(c); });
    var ctl = q1('#feed-sec .controls');
    if (ctl) {
      var more = el('button', 'fs-more', 'More filters'); more.type = 'button'; more.setAttribute('aria-expanded', 'false');
      more.addEventListener('click', function () { var o = ctl.classList.toggle('fs-open'); more.setAttribute('aria-expanded', o ? 'true' : 'false'); more.textContent = o ? 'Fewer filters' : 'More filters'; });
      var o = q1('.fs-outlet'); if (o) ctl.insertBefore(more, o); else ctl.appendChild(more);
      var qi = q1('#q'); if (qi) qi.placeholder = 'Search sources';
    }
    fixDates();
    new MutationObserver(fixDates).observe(feed, { childList: true });
  }

  /* Bottom tabs */
  var icons = {
    status: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
    gauge: '<path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 5-7"/>',
    feed: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/>'
  };
  var onHome = path === '/' || path === '/index.html';
  var tabs = [
    { id: 'status', label: 'Status', href: '/', hash: 'apphome', icon: icons.status },
    { id: 'gauge', label: 'Gauge', href: '/#metrics', hash: 'metrics', icon: icons.gauge },
    { id: 'feed', label: 'Feed', href: '/#feed-sec', hash: 'feed-sec', icon: icons.feed },
    { id: 'help', label: 'Help', href: '/resources.html', icon: icons.help }
  ];
  var nav = document.createElement('nav');
  nav.className = 'pwa-tabs'; nav.setAttribute('aria-label', 'App navigation');
  nav.innerHTML = tabs.map(function (t) {
    return '<a href="' + t.href + '" data-tab="' + t.id + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + t.icon + '</svg>' + t.label + '</a>';
  }).join('');
  function setActive(id) {
    nav.querySelectorAll('a').forEach(function (a) {
      if (a.getAttribute('data-tab') === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }
  function init() {
    if (onHome) { try { buildHome(); } catch (e) {} try { tuneFeed(); } catch (e) {} }
    document.body.appendChild(nav); document.body.appendChild(toast);
    offlineNote();
    if (path.indexOf('resources') > -1) setActive('help');
    else if (onHome) {
      setActive('status');
      var map = { apphome: 'status', bluf: 'status', metrics: 'gauge', status: 'gauge', timeline: 'gauge', 'feed-sec': 'feed' };
      var lock = 0, tick = false;
      function current() {
        var best = 'status', y = window.innerHeight * 0.4;
        Object.keys(map).forEach(function (id) { var el = document.getElementById(id); if (el && el.getBoundingClientRect().top <= y) best = map[id]; });
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) best = 'feed';
        return best;
      }
      window.addEventListener('scroll', function () {
        if (tick || Date.now() < lock) return; tick = true;
        requestAnimationFrame(function () { tick = false; setActive(current()); });
      }, { passive: true });
      nav.addEventListener('click', function (e) {
        var a = e.target.closest('a'); if (!a) return;
        var t = tabs.filter(function (x) { return x.id === a.getAttribute('data-tab'); })[0];
        if (t && t.hash) {
          var el = document.getElementById(t.hash);
          if (el) { e.preventDefault(); lock = Date.now() + 1200; el.scrollIntoView({ behavior: 'smooth', block: 'start' }); setActive(t.id); }
        }
      });
    }
    installUi();
  }

  /* Install prompt */
  var deferred = null;
  function banner(html, withInstall) {
    if (standalone || store('pwaDismissed') === '1') return;
    var b = document.createElement('div');
    b.className = 'pwa-banner'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Install the app');
    b.innerHTML = '<b>Add Stone Island SITREP to your Home Screen</b><span>' + html + '</span><div class="row">' +
      (withInstall ? '<button type="button" class="go">Install app</button>' : '') + '<button type="button" class="no">' + (withInstall ? 'Not now' : 'Got it') + '</button></div>';
    document.body.appendChild(b);
    ga('pwa_prompt_shown', { platform: withInstall ? 'android' : 'ios' });
    b.querySelector('.no').addEventListener('click', function () { store('pwaDismissed', '1'); b.hidden = true; ga('pwa_prompt_dismissed'); });
    var go = b.querySelector('.go');
    if (go) go.addEventListener('click', function () {
      if (!deferred) return;
      deferred.prompt();
      deferred.userChoice.then(function (r) { ga('pwa_prompt_result', { outcome: r.outcome }); b.hidden = true; deferred = null; });
    });
  }
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;
    if (document.body) setTimeout(function () { banner('One tap from your phone, and the last report still opens with no signal.', true); }, 6000);
  });
  window.addEventListener('appinstalled', function () { ga('pwa_installed'); store('pwaDismissed', '1'); });
  function installUi() {
    var ua = navigator.userAgent || '';
    var ios = /iPhone|iPad|iPod/.test(ua) && !window.MSStream;
    if (ios && !standalone) setTimeout(function () { banner('Tap the Share button, then Add to Home Screen. The last report will still open with no signal.', false); }, 8000);
    if (standalone) ga('pwa_launch', { source: new URLSearchParams(location.search).get('source') || '' });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
