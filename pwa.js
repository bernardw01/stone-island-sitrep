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

  /* Bottom tabs */
  var icons = {
    status: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
    gauge: '<path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 5-7"/>',
    feed: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/>'
  };
  var onHome = path === '/' || path === '/index.html';
  var tabs = [
    { id: 'status', label: 'Status', href: '/', hash: 'bluf', icon: icons.status },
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
    document.body.appendChild(nav); document.body.appendChild(toast);
    offlineNote();
    if (path.indexOf('resources') > -1) setActive('help');
    else if (onHome) {
      setActive('status');
      var map = { bluf: 'status', metrics: 'gauge', status: 'gauge', timeline: 'gauge', 'feed-sec': 'feed' };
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
