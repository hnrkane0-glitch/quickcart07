/* QuickCart — dashboard app shell (admin.html).
 * App bar + bottom tab bar + "More" screen. The More screen is generated from the live sidebar,
 * so every feature (including Hotel / Hospital / Lounge / Services and anything added later) is
 * reachable on a phone, and plan / role restrictions are honoured automatically.
 * Nothing here runs on desktop: the elements are display:none unless html.qc-app is set.
 */
(function () {
  'use strict';
  var Q = window.QCApp; if (!Q) return;
  var LOGO = '<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#000"/><path d="M22.6 11.2A8.4 8.4 0 1 0 22.6 20.8" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><path d="M17.4 17.4 24.6 24.6" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/></svg>';
  var aside, main, bar, tabs, more, titleEl, backEl, moreOpen = false, last = '', popping = false, tabDefs;

  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function clean(t) { return String(t || '').replace(/[↗▼▾›»]/g, '').replace(/\s+/g, ' ').trim(); }
  function sbItems() { return [].filter.call(aside.querySelectorAll('.sb'), function (x) { return !x.closest('.sbsub'); }); }
  function panelOf(el) { var m = (el.getAttribute('onclick') || '').match(/go\('(\w+)'/); return m && m[1]; }
  function sbFor(name) { return sbItems().filter(function (x) { return panelOf(x) === name; })[0] || null; }
  function hidden(el) { return !el || el.style.display === 'none' || el.hasAttribute('hidden'); }
  function current() { var p = main && main.querySelector('.panel.on'); return p ? p.id.replace(/^p-/, '') : 'dashboard'; }
  function isStaff() { try { return !!(window.QCDB && QCDB.isStaff && QCDB.isStaff()); } catch (e) { return false; } }
  function allowed(name) { try { return typeof window.canGo !== 'function' || window.canGo(name); } catch (e) { return true; } }

  function titleFor(name) {
    if (name === 'dashboard') return 'Dashboard';
    var sb = sbFor(name); if (sb) { var t = clean(sb.textContent); if (t) return t; }
    var pt = $('#p-' + name + ' .ptitle'); if (pt) return clean(pt.textContent);
    return name.charAt(0).toUpperCase() + name.slice(1);
  }
  function openPanel(name) { var sb = sbFor(name); if (typeof window.go === 'function') window.go(name, sb); }

  /* ───────── build ───────── */
  function build() {
    aside = $('aside.sidebar'); main = $('main'); if (!aside || !main || $('#qa-bar')) return;
    document.body.classList.add('qa-admin');

    bar = Q.el(
      '<div id="qa-bar" class="qa-bar" role="banner" data-qa-no>' +
      '<button class="qa-bb" id="qa-back" type="button" aria-label="Back" hidden>' + Q.ICON.back + '</button>' +
      '<span class="qa-logo" id="qa-logo">' + LOGO + '</span>' +
      '<div class="qa-title" id="qa-title">Dashboard</div>' +
      '<div class="qa-acts" id="qa-acts"><button class="qa-bb" id="qa-search" type="button" aria-label="Find a feature">' + Q.ICON.search + '</button></div>' +
      '</div>');
    tabDefs = [
      { id: 'dashboard', label: 'Home', icon: 'home', tab: 'home' },
      { id: 'orders', label: 'Orders', icon: 'orders', tab: 'orders' },
      { id: 'pos', label: 'POS', icon: 'pos', tab: 'pos', center: true },
      { id: 'deals', label: 'Products', icon: 'products', tab: 'products' },
      { id: 'more', label: 'More', icon: 'more', tab: 'more' }
    ];
    tabs = Q.el('<div id="qa-tabs" class="qa-tabs" role="navigation" data-qa-no aria-label="Main">' + tabDefs.map(function (t) {
      return '<button type="button" class="qa-tab' + (t.center ? ' qa-tab-c' : '') + '" data-t="' + t.id + '"><i>' + Q.ICON[t.icon] + '</i><span>' + t.label + '</span></button>';
    }).join('') + '</div>');
    more = Q.el('<section id="qa-more" class="qa-more" data-qa-no aria-label="All features"></section>');
    document.body.appendChild(bar); document.body.appendChild(more); document.body.appendChild(tabs);
    titleEl = $('#qa-title'); backEl = $('#qa-back');

    /* install icon (phones) — sits left of the search icon */
    var ib = Q.installBtn('qa-ibtn-bar'); $('#qa-acts').insertBefore(ib, $('#qa-search'));
    /* tablets in landscape keep the original top bar, so give it an install icon too */
    var navRight = $('nav .nav-in > div:last-of-type'); if (navRight) navRight.insertBefore(Q.installBtn('qa-ibtn-nav'), navRight.firstChild);

    tabs.addEventListener('click', function (e) {
      var b = e.target.closest('.qa-tab'); if (!b) return; Q.haptic(8);
      var id = b.getAttribute('data-t');
      if (id === 'more') { moreOpen ? closeMore() : openMore(); return; }
      if (id === 'pos') { closeMore(true); if (typeof window.openPOS === 'function') window.openPOS(); return; }
      if (!allowed(id)) { if (typeof window.toast === 'function') window.toast('🔒 Your role doesn\'t include this feature'); return; }
      closeMore(true); openPanel(id);
    });
    $('#qa-search').addEventListener('click', function () { Q.haptic(6); openMore(true); });
    backEl.addEventListener('click', function () {
      if (moreOpen) { closeMore(); return; }
      if (history.state && history.state.qa) history.back(); else openPanel('dashboard');
    });
    more.addEventListener('click', onMoreClick);
    more.addEventListener('input', function (e) { if (e.target.id === 'qa-q') filter(e.target.value); });

    /* keep titles / tabs / panel history in step with whatever panel is showing */
    var mo = new MutationObserver(function () { schedule(); });
    mo.observe(main, { subtree: true, attributes: true, attributeFilter: ['class'] });
    var mo2 = new MutationObserver(function () { syncTabs(); });
    mo2.observe(aside, { subtree: true, childList: true, attributes: true, attributeFilter: ['style'] });
    window.addEventListener('popstate', onPop);
    Q.onMode(function () { sync(); });
    window.addEventListener('storage', function (e) { if (/qc_logged_user|qc_sub_plan|qc_biz_name/.test(e.key || '')) { syncTabs(); if (moreOpen) renderMore(); } });
    [400, 1500, 3500].forEach(function (ms) { setTimeout(function () { syncTabs(); sync(); }, ms); });
    sync();

    /* pull down to refresh the screen you're on */
    Q.ptr(function () {
      if (moreOpen) return;
      var n = current(); try { window.go(n, sbFor(n)); } catch (e) {}
      return new Promise(function (r) { setTimeout(r, 800); });
    });
  }

  var pending = 0;
  function schedule() { if (pending) return; pending = setTimeout(function () { pending = 0; sync(); }, 20); }

  /* ───────── state sync ───────── */
  function tabHidden(t) {
    if (t.id === 'dashboard' || t.id === 'more') return false;
    if (t.id === 'pos') { var p = sbItems().filter(function (x) { return x.getAttribute('data-mod') === 'POS'; })[0]; return hidden(p); }
    var sb = sbFor(t.id); return (sb && hidden(sb)) || !allowed(t.id);
  }
  function syncTabs() {
    if (!tabs) return;
    [].forEach.call(tabs.querySelectorAll('.qa-tab'), function (b) {
      var d = tabDefs.filter(function (x) { return x.id === b.getAttribute('data-t'); })[0];
      b.style.display = tabHidden(d) ? 'none' : '';
    });
  }
  function activeTab() {
    if (moreOpen) return 'more';
    var c = current();
    return c === 'dashboard' ? 'dashboard' : c === 'orders' ? 'orders' : c === 'deals' ? 'deals' : 'more';
  }
  function sync() {
    if (!bar) return;
    var c = current();
    var home = c === 'dashboard' && !moreOpen;
    titleEl.textContent = moreOpen ? 'All features' : titleFor(c);
    backEl.hidden = home; $('#qa-logo').hidden = !home;
    var a = activeTab();
    [].forEach.call(tabs.querySelectorAll('.qa-tab'), function (b) { b.classList.toggle('on', b.getAttribute('data-t') === a); });
    document.documentElement.classList.toggle('qa-more-open', moreOpen);
    document.documentElement.setAttribute('data-qa-panel', c);
    try { Q.theme(Q.isApp() ? '#ffffff' : '#000000'); } catch (e) {}
    if (c !== last) { var from = last; last = c; if (from) panelChanged(c); }
  }

  /* ───────── history (so the phone's Back button walks through screens instead of leaving) ───────── */
  function panelChanged(name) {
    if (!Q.isApp()) return;
    if (popping) { popping = false; return; }
    try {
      var st = history.state;
      if (st && st.qa === 'more') history.replaceState({ qa: 'p:' + name }, '');
      else if (!(st && st.qa === 'p:' + name)) history.pushState({ qa: 'p:' + name }, '');
    } catch (e) {}
  }
  function onPop(e) {
    if (!Q.isApp()) return;
    var st = e.state && e.state.qa;
    if (st === 'more') { openMore(false, true); return; }
    if (moreOpen) closeMore(true, true);
    var target = st && /^p:/.test(st) ? st.slice(2) : 'dashboard';
    if (target !== current()) { popping = true; openPanel(target); setTimeout(function () { popping = false; }, 400); }
  }

  /* ───────── More screen ───────── */
  function iconOf(sb) {
    var s = sb.querySelector('svg'); if (s) return '<svg viewBox="' + (s.getAttribute('viewBox') || '0 0 24 24') + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + s.innerHTML + '</svg>';
    var m = (sb.textContent || '').trim().match(/^[\u{1F000}-\u{1FFFF}\u2600-\u27BF\u2B00-\u2BFF][\uFE0F]?/u);
    return m ? '<span class="qa-emo">' + m[0] + '</span>' : '<span class="qa-emo">' + esc(clean(sb.textContent).charAt(0)) + '</span>';
  }
  function labelOf(sb) { return clean((sb.textContent || '').replace(/^[\u{1F000}-\u{1FFFF}\u2600-\u27BF\u2B00-\u2BFF][\uFE0F]?/u, '')); }

  function renderMore() {
    var biz = localStorage.getItem('qc_biz_name') || '', user = localStorage.getItem('qc_logged_user') || '', plan = localStorage.getItem('qc_sub_plan') || '', email = localStorage.getItem('qc_sub_email') || '';
    var staff = isStaff(), name = biz || user || 'My business';
    var h = '<div class="qa-more-in">';
    h += '<div class="qa-acct"><div class="qa-av">' + esc(name.charAt(0).toUpperCase()) + '</div><div class="qa-acct-t"><b>' + esc(name) + '</b><small>' + esc(staff ? 'Staff account' : (plan ? plan.charAt(0).toUpperCase() + plan.slice(1) + ' plan' : 'Owner')) + (email && !staff ? ' · ' + esc(email) : '') + '</small></div></div>';

    /* store link (owners) */
    if (!staff && typeof window.getStoreLinks === 'function') {
      var L = {}; try { L = window.getStoreLinks() || {}; } catch (e) {}
      if (L.primary) h += '<div class="qa-link"><div class="qa-link-t">' + Q.ICON.store + '<span>Your store link</span></div><div class="qa-link-u">' + esc(String(L.primary).replace(/^https?:\/\//, '')) + '</div>' +
        '<div class="qa-link-b"><button type="button" data-act="copy">' + Q.ICON.copy + 'Copy</button><button type="button" data-act="open">' + Q.ICON.ext + 'Open</button><button type="button" data-act="wa">' + Q.ICON.share + 'Share</button></div></div>';
    }
    h += '<label class="qa-search">' + Q.ICON.search + '<input id="qa-q" type="search" placeholder="Find a feature…" autocomplete="off" autocapitalize="off" enterkeyhint="search"></label>';
    h += '<div id="qa-secs">';

    /* sections from the live sidebar */
    var secs = [], curS = { title: 'Main', items: [], hdr: null };
    secs.push(curS);
    [].forEach.call(aside.children, function (k) {
      if (k.classList.contains('sb-sheet-hd') || k.classList.contains('sbsub')) return;
      if (k.classList.contains('sb')) { if (!hidden(k)) curS.items.push(k); }
      else { curS = { title: clean(k.textContent), items: [], hdr: k }; if (!hidden(k)) secs.push(curS); }
    });
    var seenStore = false;
    secs.forEach(function (s) {
      var items = s.items.filter(function (x) { return !hidden(x); }); if (!items.length) return;
      h += '<section class="qa-sec" data-sec><h3>' + esc(s.title) + '</h3><div class="qa-grid">';
      items.forEach(function (sb) {
        var oc = sb.getAttribute('onclick') || '', ext = /↗/.test(sb.textContent) || /openPOS|openPageEditor/.test(oc);
        if (/store-builder|Store Builder/i.test(sb.textContent)) seenStore = true;
        h += '<button type="button" class="qa-tile' + (sb.classList.contains('on') ? ' on' : '') + '" data-i="' + sbItems().indexOf(sb) + '" data-l="' + esc(labelOf(sb).toLowerCase()) + '"><i>' + iconOf(sb) + '</i><span>' + esc(labelOf(sb)) + '</span>' + (ext ? '<em>' + Q.ICON.ext + '</em>' : '') + '</button>';
      });
      h += '</div></section>';
    });
    h += '</div><div class="qa-empty" id="qa-none" hidden>No feature matches that. Try another word.</div>';

    /* account actions */
    h += '<section class="qa-sec"><h3>Account &amp; app</h3><div class="qa-list">';
    if (!staff && !seenStore) h += '<button type="button" class="qa-row" data-act="builder"><i>' + Q.ICON.store + '</i><span>Store Builder</span>' + Q.ICON.chevron + '</button>';
    if (!staff) h += '<button type="button" class="qa-row" data-act="viewstore"><i>' + Q.ICON.ext + '</i><span>View my store</span>' + Q.ICON.chevron + '</button>';
    var canInstall = false; try { canInstall = qcInstall.available(); } catch (e) {}
    if (canInstall) h += '<button type="button" class="qa-row qa-row-hi" data-act="install"><i>' + Q.ICON.install + '</i><span>Install QuickCart app<small>Add to your home screen</small></span>' + Q.ICON.chevron + '</button>';
    h += '<button type="button" class="qa-row" data-act="home"><i>' + Q.ICON.home + '</i><span>QuickCart home page</span>' + Q.ICON.chevron + '</button>';
    h += '<button type="button" class="qa-row qa-row-out" data-act="logout"><i>' + Q.ICON.logout + '</i><span>Log out</span></button>';
    h += '</div></section></div>';
    more.innerHTML = h;
  }

  function filter(q) {
    q = String(q || '').trim().toLowerCase(); var any = false;
    [].forEach.call(more.querySelectorAll('#qa-secs [data-sec]'), function (sec) {
      var vis = 0;
      [].forEach.call(sec.querySelectorAll('.qa-tile'), function (t) { var ok = !q || (t.getAttribute('data-l') || '').indexOf(q) > -1; t.style.display = ok ? '' : 'none'; if (ok) vis++; });
      sec.style.display = vis ? '' : 'none'; if (vis) any = true;
    });
    $('#qa-none').hidden = any || !q;
  }

  function onMoreClick(e) {
    var tile = e.target.closest('.qa-tile');
    if (tile) { Q.haptic(8); var sb = sbItems()[+tile.getAttribute('data-i')]; closeMore(true); if (sb) sb.click(); return; }
    var b = e.target.closest('[data-act]'); if (!b) return; Q.haptic(8);
    var act = b.getAttribute('data-act'), L = {};
    try { L = (typeof window.getStoreLinks === 'function' && window.getStoreLinks()) || {}; } catch (er) {}
    if (act === 'copy' && L.primary) {
      var done = function () { if (typeof window.toast === 'function') window.toast('📋 Store link copied'); };
      if (navigator.clipboard) navigator.clipboard.writeText(L.primary).then(done, done); else done();
    } else if (act === 'open' || act === 'viewstore') { if (L.primary) window.open(L.primary, '_blank'); }
    else if (act === 'wa' && L.primary) window.open('https://wa.me/?text=' + encodeURIComponent('Shop with us: ' + L.primary), '_blank');
    else if (act === 'install') { try { qcInstall.prompt(); } catch (er) {} }
    else if (act === 'builder') { closeMore(true); if (typeof window.qcGo === 'function') window.qcGo('/store-builder'); }
    else if (act === 'home') { if (typeof window.qcGo === 'function') window.qcGo('/'); }
    else if (act === 'logout') { closeMore(true); if (typeof window.logoutAdmin === 'function') window.logoutAdmin(); }
  }

  function openMore(focus, fromPop) {
    if (moreOpen && !focus) return;
    if (!moreOpen) {
      renderMore(); moreOpen = true; more.classList.add('on');
      if (!fromPop) { try { history.pushState({ qa: 'more' }, ''); } catch (e) {} }
      more.scrollTop = 0; sync();
    }
    if (focus) setTimeout(function () { var i = $('#qa-q'); if (i) i.focus(); }, 260);
  }
  function closeMore(silent, fromPop) {
    if (!moreOpen) return; moreOpen = false; more.classList.remove('on');
    var i = $('#qa-q'); if (i) i.blur();
    if (!silent && !fromPop && history.state && history.state.qa === 'more') { try { history.back(); } catch (e) {} }
    sync();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
  /* tables → cards for every data screen in the dashboard */
  function watch() { Q.watchTables('main'); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
})();
