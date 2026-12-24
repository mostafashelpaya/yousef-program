/* Reports from a client's own program page to the coach's sheet. No login: the
   page carries a token for that client only. Nothing here changes the program. */
(function () {
  var EP = 'https://script.google.com/macros/s/AKfycbwGrE68OCtVH4y_fxwP_O2dC_PhKBIeTlWA1W6WgLYWWPOBCb6aixoKlKwhWRHygHCi/exec';
  var PAGES = {
    '/mahmoud-program/':      { c: 'cli-mahmoud',      k: '3980ad08a61562270439676a29724f7e',  ui: true,  tracker: 'ms_mahmoud_v2' },
    '/yousef-program/':       { c: 'cli-yousef-saad',  k: 'e0135294f08e6e43e0d9cad0e42b1dc6',  ui: false, tracker: 'ms_yousef_v1' },
    '/fathy-program/':        { c: 'cli-fathy',        k: '9af6b63842c131519203f5010284d965',  ui: true,  tracker: null },
    '/karim-program/':        { c: 'cli-karim',        k: '2c5f88c409bb867b40bb86279f879f65',  ui: true,  tracker: null },
    '/yousef-ahmad-program/': { c: 'cli-yousef-ahmad', k: '710f319c04bfc280388d38b02b4cf1a6',  ui: true,  tracker: null }
  };
  var path = location.pathname.replace(/index\.html$/, '');
  if (path.charAt(path.length - 1) !== '/') path += '/';
  var cfg = PAGES[path];
  if (!cfg) return;

  function dayKey(d) {
    var x = d || new Date();
    return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2);
  }
  function send(body) {
    body.app = 'session'; body.c = cfg.c; body.k = cfg.k;
    try {
      fetch(EP, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
    } catch (e) {}
  }
  function ls(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function lsSet(key, v) { try { localStorage.setItem(key, v); } catch (e) {} }

  /* Once a day: proves the page was opened, so a missed session is never confused
     with a client who never looked at his program. */
  var OPEN_KEY = 'ms_report_open_v1_' + cfg.c;
  function pingOpen() {
    var today = dayKey(), seen = ls(OPEN_KEY) || '';
    if (seen === today) return;
    send({ kind: 'open', date: today });
    lsSet(OPEN_KEY, today);
  }

  /* A finished session. On a page with a tracker, the tracker's own done-map is the
     source. On the others, the button below is. */
  var reported = '';
  function reportDone(week, day, summary) {
    var today = dayKey();
    var sig = today + '|' + week + '|' + day;
    if (sig === reported) return;
    reported = sig;
    send({ kind: 'done', date: today, week: week || 0, day: day || '', summary: summary || '' });
  }
  function scanTracker() {
    if (!cfg.tracker) return;
    var s = {};
    try { s = JSON.parse(ls(cfg.tracker) || '{}'); } catch (e) { return; }
    var done = s.done || {}, today = dayKey(), hit = '';
    for (var k in done) {
      if (!Object.prototype.hasOwnProperty.call(done, k)) continue;
      var when = new Date(Number(done[k]) || 0);
      if (dayKey(when) === today) hit = k;
    }
    if (!hit) return;
    var m = /^w(\d+)-(.+)$/.exec(hit);
    var sets = s.sets ? Object.keys(s.sets).filter(function (x) { return x.indexOf(hit) === 0; }).length : 0;
    reportDone(m ? Number(m[1]) : 0, m ? m[2] : hit, sets ? sets + ' sets logged' : '');
  }

  /* ---------- the small panel the client sees ----------
     English first, Arabic underneath: his rule for anything a client reads. */
  function ui() {
    if (!cfg.ui) return;
    var css = document.createElement('style');
    css.textContent =
      '.rp-bar{position:fixed;right:14px;bottom:14px;z-index:9999;display:flex;gap:8px;font-family:inherit}' +
      '.rp-btn{appearance:none;border:1px solid rgba(18,185,129,.55);background:#0f1a17;color:#8ef0c9;border-radius:14px;padding:8px 13px;font-size:12.5px;line-height:1.25;cursor:pointer;text-align:center}' +
      '.rp-btn:active{transform:translateY(1px)}' +
      '.rp-btn .rp-ar{display:block;font-size:11.5px;color:#5fd3a8;margin-top:2px}' +
      '.rp-panel{position:fixed;right:14px;bottom:70px;z-index:9999;width:min(320px,calc(100vw - 28px));background:#0f1418;border:1px solid rgba(18,185,129,.35);border-radius:14px;padding:14px;color:#e8efec;font-size:13px;box-shadow:0 18px 40px rgba(0,0,0,.45)}' +
      '.rp-panel[hidden]{display:none}' +
      '.rp-panel .rp-h{font-size:14px;font-weight:600}' +
      '.rp-panel .rp-h .rp-ar{display:block;font-size:12.5px;font-weight:400;color:#9fc4b6;margin-top:2px}' +
      '.rp-panel label{display:block;margin:10px 0 4px;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#8fa39b}' +
      '.rp-panel label .rp-ar{display:block;letter-spacing:0;text-transform:none;font-size:12px;margin-top:1px}' +
      '.rp-panel input,.rp-panel textarea{width:100%;box-sizing:border-box;background:#0b1013;border:1px solid rgba(255,255,255,.12);border-radius:8px;color:#e8efec;padding:8px;font-family:inherit;font-size:13px}' +
      '.rp-panel .rp-row{display:flex;gap:8px;margin-top:12px}' +
      '.rp-panel .rp-send{flex:1;background:#12b981;border:0;border-radius:8px;color:#04150f;font-weight:600;padding:9px;cursor:pointer;line-height:1.25}' +
      '.rp-panel .rp-send .rp-ar{display:block;font-weight:400;font-size:11.5px}' +
      '.rp-panel .rp-cancel{background:none;border:1px solid rgba(255,255,255,.16);border-radius:8px;color:#cfdad6;padding:9px 12px;cursor:pointer;line-height:1.25}' +
      '.rp-panel .rp-cancel .rp-ar{display:block;font-size:11.5px}' +
      '.rp-note{margin-top:8px;font-size:12px;color:#8fa39b;min-height:14px}';
    document.head.appendChild(css);

    var bar = document.createElement('div');
    bar.className = 'rp-bar';
    var bDone = document.createElement('button');
    bDone.className = 'rp-btn';
    bDone.type = 'button';
    bDone.innerHTML = 'Session done<span class="rp-ar" dir="rtl" lang="ar">خلصت السيشن</span>';
    var bChk = document.createElement('button');
    bChk.className = 'rp-btn';
    bChk.type = 'button';
    bChk.innerHTML = 'Check-in<span class="rp-ar" dir="rtl" lang="ar">متابعة</span>';
    bar.appendChild(bDone);
    bar.appendChild(bChk);

    var panel = document.createElement('div');
    panel.className = 'rp-panel';
    panel.hidden = true;
    panel.innerHTML =
      '<div class="rp-h">Check-in for your coach<span class="rp-ar" dir="rtl" lang="ar">متابعة للكوتش</span></div>' +
      '<label for="rp-w">Weight (kg)<span class="rp-ar" dir="rtl" lang="ar">الوزن (كجم)</span></label>' +
      '<input id="rp-w" inputmode="decimal" placeholder="98">' +
      '<label for="rp-n">Anything to tell him<span class="rp-ar" dir="rtl" lang="ar">أي حاجة تحب تقولها</span></label>' +
      '<textarea id="rp-n" rows="2" placeholder="Sleep, food, how you feel"></textarea>' +
      '<div class="rp-row"><button type="button" class="rp-send" id="rp-send">Send<span class="rp-ar" dir="rtl" lang="ar">ابعت</span></button>' +
      '<button type="button" class="rp-cancel" id="rp-cancel">Cancel<span class="rp-ar" dir="rtl" lang="ar">إلغاء</span></button></div>' +
      '<div class="rp-note" id="rp-note"></div>';

    document.body.appendChild(bar);
    document.body.appendChild(panel);

    bDone.addEventListener('click', function () {
      reportDone(0, '', '');
      bDone.innerHTML = 'Saved<span class="rp-ar" dir="rtl" lang="ar">اتسجلت</span>';
      setTimeout(function () { bDone.innerHTML = 'Session done<span class="rp-ar" dir="rtl" lang="ar">خلصت السيشن</span>'; }, 2200);
    });
    bChk.addEventListener('click', function () { panel.hidden = !panel.hidden; });
    panel.querySelector('#rp-cancel').addEventListener('click', function () { panel.hidden = true; });
    panel.querySelector('#rp-send').addEventListener('click', function () {
      var w = (panel.querySelector('#rp-w').value || '').trim();
      var n = (panel.querySelector('#rp-n').value || '').trim();
      var note = panel.querySelector('#rp-note');
      if (!w && !n) { note.textContent = 'Add a weight or a line first. اكتب الوزن أو سطر الأول.'; return; }
      send({ kind: 'checkin', date: dayKey(), weight: w, note: n });
      note.textContent = 'Sent to your coach. وصلت للكوتش.';
      panel.querySelector('#rp-w').value = '';
      panel.querySelector('#rp-n').value = '';
      setTimeout(function () { panel.hidden = true; note.textContent = ''; }, 1600);
    });
  }

  function boot() {
    pingOpen();
    scanTracker();
    if (cfg.tracker) setInterval(scanTracker, 4000);
    ui();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
