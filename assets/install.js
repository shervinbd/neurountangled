/* install/: adding the site to a home screen, and choosing what to save for offline use. offline.html uses the last part. */
const { app, able, start, save, drop, saved, wanted, refresh, item } = await import('./offline.js' + new URL(import.meta.url).search);
const $ = s => document.querySelector(s), el = (t, p = {}) => Object.assign(document.createElement(t), p);
const day = t => new Date(t).toLocaleDateString('en-US', { month: 'long', day: 'numeric' });

if ($('#add')) {
  const ua = navigator.userAgent, on = /iPhone|iPad|iPod/.test(ua) || /Mac/.test(ua) && navigator.maxTouchPoints > 1 ? 'ios' : /Android/.test(ua) ? 'android' : 'computer';
  const own = $(`[data-on=${on}]`); own.open = true; own.parentNode.prepend(own);
  if (app) { $('.how').hidden = true; $('#apart').hidden = true; $('#add h1').textContent = 'Phone and offline'; $('#add .lead').textContent = 'Neurountangled is installed on this device.'; }
  let ask; const go = $('#go'); // Chrome, Edge and Android browsers offer their own install window
  const take = e => { e.preventDefault(); ask = e; go.hidden = false; }; if (window.nuInstall) take(window.nuInstall); addEventListener('beforeinstallprompt', take);
  go.addEventListener('click', async () => { if (!ask) return; ask.prompt(); await ask.userChoice; ask = null; go.hidden = true; });
  addEventListener('appinstalled', () => { go.hidden = true; $('#add .lead').textContent = 'Installed. Look for the orange brain on your home screen or in your apps.'; });

  const rows = [...document.querySelectorAll('#list li')], busy = new Map();
  async function draw() {
    const have = await saved(); let mb = 0, n = 0;
    for (const li of rows) {
      const id = li.dataset.id, at = have[id], b = li.querySelector('button'), s = li.querySelector('small'), name = li.querySelector('a').textContent, p = busy.get(id);
      li.classList.toggle('has', !!at && p == null); if (at) { mb += +li.dataset.mb; n++; }
      li.querySelector('progress')?.remove(); if (p != null) li.append(el('progress', { max: 1, value: p }));
      b.textContent = p != null ? 'Stop' : at ? 'Remove' : wanted().includes(id) ? 'Continue' : `Save, ${li.dataset.mb} MB`; b.setAttribute('aria-label', `${b.textContent}: ${name}`);
      s.textContent = p != null ? 'Saving. Keep this page open.' : at ? `Saved. Last checked ${day(at)}` : li.dataset.err || '';
    }
    $('#sum').textContent = n ? `${n} saved, about ${Math.round(mb)} MB` : '';
  }
  for (const li of rows) li.querySelector('button').addEventListener('click', async () => {
    const id = li.dataset.id; delete li.dataset.err;
    if (busy.has(id)) { busy.delete(id); await drop(id); return draw(); }
    if ((await saved())[id]) { await drop(id); return draw(); }
    busy.set(id, 0); draw();
    try { await start(); await save(id, v => { if (busy.has(id)) { busy.set(id, v); const p = li.querySelector('progress'); if (p) p.value = v; } }); }
    catch (e) { if (busy.has(id)) li.dataset.err = e.name === 'QuotaExceededError' ? 'There isn’t enough free space on this device.' : 'It stopped before the end. Check your connection and press Continue.'; }
    busy.delete(id); draw();
  });
  if (!able) { $('#list').hidden = true; $('#no').hidden = false; $('#no').textContent = 'This browser can’t save simulators. A private window can’t either. Try Safari, Chrome or Edge in a normal window.'; }
  else { draw(); start().then(() => refresh()).then(draw).catch(() => {}); }
}

if ($('#again')) {
  $('#again').addEventListener('click', () => location.reload()); addEventListener('online', () => location.reload());
  const ids = Object.keys(await saved());
  if (ids.length) {
    const h = new DOMParser().parseFromString(await (await fetch('/install/')).text(), 'text/html');
    for (const id of ids) { const a = h.querySelector(`[data-id="${id}"] a`); if (!a) continue; const li = el('li'); li.append(el('a', { href: '/' + item(id).base, textContent: a.textContent })); $('#have ul').append(li); }
    $('#have').hidden = false;
  }
}
