/* Click tracking for the Stone Island SITREP site. Needs gtag() from the GA4 snippet in each page head. */
(function () {
  function clip(s, n) { return ((s || '') + '').replace(/\s+/g, ' ').trim().slice(0, n || 100); }
  function txt(el) { return clip(el.getAttribute('aria-label') || el.innerText || el.value || el.alt || ''); }
  function item(el) {
    var host = el.closest('.card[data-id], #mcontent[data-id]');
    if (!host) {
      /* Links outside a card (source lines, tile modal source list, Resources page): use the link text as the title. */
      var lk = el.closest('a');
      if (!lk) return { id: '', title: '', outlet: '' };
      var li = lk.closest('li'), bd = li && li.querySelector('.badge');
      return { id: '', title: txt(lk), outlet: clip(bd && bd.textContent) };
    }
    var h = host.querySelector('h3'), b = host.querySelector('.badge');
    return { id: host.getAttribute('data-id') || '', title: clip(h && h.textContent), outlet: clip(b && b.textContent) };
  }
  document.addEventListener('click', function (e) {
    try {
      if (typeof gtag !== 'function') return;
      var el = e.target.closest('a, button, input, select, summary, [role="button"], [data-act], .card, .tile, .chip');
      if (!el) return;
      var tile = el.closest('.tile'), sec = el.closest('section');
      var a = el.closest('a');
      var href = (a && a.href) || el.href || '';
      var host = ''; try { host = href ? new URL(href).hostname : ''; } catch (x) {}
      var out = !!host && host !== location.hostname;
      var it = item(el);
      var p = {
        click_text: txt(el),
        click_tag: el.tagName.toLowerCase(),
        click_id: el.id || '',
        click_action: el.getAttribute('data-act') || '',
        link_url: clip(href),
        link_domain: host,
        outbound: out ? 'yes' : 'no',
        card_id: it.id,
        item_title: it.title,
        item_outlet: it.outlet,
        tile_key: tile ? (tile.getAttribute('data-key') || '') : '',
        section: sec ? sec.id : '',
        page_path: location.pathname
      };
      gtag('event', 'ui_click', p);
      if (out) gtag('event', 'outbound_link_click', p);
    } catch (err) {}
  }, true);
})();
