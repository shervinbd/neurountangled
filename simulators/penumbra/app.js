/* The page: drawing, controls, charts. The physiology is in model.js. */
{
  const $ = i => document.getElementById(i);
  const el = (t, p = {}, ...k) => { const e = document.createElement(t); Object.assign(e, p); e.append(...k.flat().filter(x => x != null)); return e; };
  const S = MODEL.create(), { W, H } = MODEL;
  const n1 = v => v < .05 ? '0' : v.toFixed(v < 10 ? 1 : 0);
  const hhmm = h => { const m = Math.round(h * 60); return `${m / 60 | 0}:${String(m % 60).padStart(2, '0')}`; };

  /* ---------------- the slice ---------------- */
  const cv = $('slice'), ctx = cv.getContext('2d', { alpha: false });
  cv.width = W * 3; cv.height = H * 3;
  const RAMP = [[8, 12, 70], [20, 60, 160], [0, 150, 180], [40, 190, 110], [220, 210, 50], [240, 140, 30], [220, 40, 30], [255, 240, 235]];
  const ramp = f => { const x = Math.max(0, Math.min(.999, f)) * 7, i = x | 0, u = x - i, a = RAMP[i], b = RAMP[i + 1]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };

  /* The base picture is the MRI itself, a little brighter so the overlays read on it. */
  const base = new Uint8ClampedArray(W * H);
  for (let i = 0; i < base.length; i++) base[i] = Math.min(255, 255 * (S.gray[i] / 255) ** .9);
  const im = ctx.createImageData(W, H);
  const off = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(W, H)
    : Object.assign(document.createElement('canvas'), { width: W, height: H });
  const octx = off.getContext('2d');

  function paint() {
    const d = im.data, view = state.view;
    for (let i = 0, j = 0; i < base.length; i++, j += 4) {
      let r, g, b; const tis = S.t[i] >= 2, v = base[i];
      if (view === 'cbf' || view === 'tmax') {
        if (!tis) r = g = b = v * .3;            // skull, scalp and CSF stay as a dim outline
        else [r, g, b] = ramp(view === 'cbf' ? Math.min(1, S.r[i] * MODEL.CBF0[S.t[i]] / 60) : Math.min(1, S.tmax[i] / 20));
      } else if (view === 'mask') {
        const dim = v * .5;
        if (tis && S.dmg[i] >= 1) { r = 235; g = 60; b = 150; }
        else if (tis && S.r[i] < MODEL.RSAFE) { r = 55; g = 190; b = 110; }
        else r = g = b = dim;
      } else {
        r = g = b = v;
        if (tis && S.dmg[i] >= 1) { r = v * .45 + 140; g = v * .28 + 20; b = v * .26 + 14; }
        else if (tis && S.r[i] < MODEL.RSAFE) { const u = Math.min(1, (MODEL.RSAFE - S.r[i]) / MODEL.RSAFE * 1.1) * .62; r = v * (1 - u) + 235 * u; g = v * (1 - u) + 160 * u; b = v * (1 - u) + 20 * u; }
      }
      d[j] = r; d[j + 1] = g; d[j + 2] = b; d[j + 3] = 255;
    }
    octx.putImageData(im, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.drawImage(off, 0, 0, cv.width, cv.height);
    ctx.font = '600 34px Figtree, sans-serif'; ctx.fillStyle = '#dfe9ec';
    ctx.fillText('R', 14, 48); ctx.textAlign = 'right'; ctx.fillText('L', cv.width - 14, 48); ctx.textAlign = 'left';
    if (view === 'cbf' || view === 'tmax') scale(view);
    $('vcap').textContent = view === 'cbf' ? 'Modeled flow, scaled to normal cortical flow, so normal white matter reads about 40% on both sides. Blue is low.'
      : view === 'tmax' ? 'Modeled arrival delay, 0 to 20 seconds, derived from flow rather than from a contrast bolus. Blue is early.'
        : view === 'mask' ? 'Pink: counted dead by the model. Green: alive and under the flow threshold. Not a CT perfusion core and mismatch.'
          : 'A T1 MRI slice of a healthy brain, with the model drawn on it. Red: counted dead by the model. Amber: alive, under the flow threshold, and on the clock.';
  }
  function scale(view) {
    const x0 = cv.width * .22, w = cv.width * .56, y = cv.height - 54;
    for (let i = 0; i < 100; i++) { const c = ramp(i / 99); ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; ctx.fillRect(x0 + w * i / 100, y, w / 100 + 1, 14); }
    ctx.font = '500 26px Figtree, sans-serif'; ctx.fillStyle = '#cfdce0';
    ctx.fillText('0', x0, y + 42); ctx.textAlign = 'right';
    ctx.fillText(view === 'cbf' ? 'normal' : '20 s', x0 + w, y + 42); ctx.textAlign = 'left';
  }

  /* ---------------- readouts ---------------- */
  const state = { view: 'tissue', playing: false, last: 0, exp: null, speed: 6 };
  function readout() {
    const m = S.m;
    $('r-core').textContent = n1(m.core); $('r-risk').textContent = n1(m.risk);
    $('r-igr').textContent = S.open ? '0' : n1(Math.max(0, S.igr));
    $('r-rcbf').textContent = n1(m.rcbf30);
    $('r-mm').textContent = m.core < 1 ? '—' : m.ratio > 20 ? '>20' : m.ratio.toFixed(1);
    $('r-hir').textContent = m.t6 < 8 ? '—' : m.hir.toFixed(2);
    $('tclock').textContent = hhmm(S.t0);
    const lost = MODEL.neurons(m.core);
    $('say').textContent = S.open
      ? `Reperfused at ${hhmm(S.openAt)}, instantly and completely, which real reperfusion is not. Final infarct ${n1(m.core)} mL, with ${n1(S.savedAt)} mL of threatened tissue carried through.`
      : S.site === 'none' ? `No artery is blocked. Nothing is below threshold and nothing dies, however long the clock runs: the baseline the other settings are read against.`
        : m.core < 1 ? `No tissue has died yet, though ${n1(m.rcbf30)} mL is already under the flow that perfusion software calls core.`
        : `${n1(m.core)} mL dead so far. At Saver's population estimate that is about ${(lost / 1e9).toFixed(1)} billion neurons, a way of sizing the number rather than a count. ${n1(m.risk)} mL is still alive under the threshold.`;
    const d = MODEL.deficit(S);
    $('saved').textContent = S.open ? `${n1(m.core)} mL infarct, ${n1(S.savedAt)} mL saved in this model.`
      : `${n1(m.risk)} mL would be saved, leaving a ${n1(m.core)} mL infarct.`;
    $('deficit').textContent = (m.core < 3 || !d.length ? 'Little dead tissue so far, though a small infarct in the internal capsule can still disable.'
      : 'Usually ' + d.join('; ') + '.')
      + ' Named from the structures inside the infarct, not a prediction, and opening the artery is not the same as reperfusing the tissue.';
    paint(); growth();
  }

  /* ---------------- controls ---------------- */
  const press = (box, val) => [...box.children].forEach(b => b.setAttribute('aria-pressed', b.value === String(val)));
  const siteBox = $('site'), collBox = $('coll');
  for (const [k, v] of Object.entries(MODEL.SITES)) siteBox.append(el('button', { type: 'button', value: k, textContent: v.name, onclick: () => { MODEL.reset(S, { site: k }); after(); } }));
  MODEL.COLL.forEach((c, i) => collBox.append(el('button', { type: 'button', value: String(i), textContent: c.name, onclick: () => { S.coll = i; MODEL.flow(S); after(); } })));
  $('map').oninput = e => { S.map = +e.target.value; MODEL.flow(S); after(); };
  $('terr').oninput = e => { MODEL.setTerritory(S, +e.target.value); after(); };
  $('htn').onchange = e => { S.htn = e.target.checked; MODEL.flow(S); after(); };
  $('view').onclick = e => { const b = e.target.closest('button'); if (!b) return; state.view = b.value; press($('view'), b.value); paint(); };
  $('play').onclick = () => { state.playing ? stop() : start(); };
  $('speed').onclick = () => { state.speed = { 6: 24, 24: 72, 72: 6 }[state.speed]; after(); };
  $('skip').onclick = () => { stop(); if (S.open || S.t0 > 23.99) return after(); for (let i = 0; i < 15 && S.t0 < 23.99; i++) MODEL.step(S, 1 / 60); after(); };
  $('open').onclick = () => { if (S.open) return; S.savedAt = S.m.risk; S.openAt = S.t0; S.open = true; MODEL.flow(S); stop(); after(); };
  $('reset').onclick = () => { stop(); state.exp = null; MODEL.reset(S); after(); };
  for (const b of [...siteBox.children, ...collBox.children]) b.addEventListener('click', () => { state.exp = null; }, true);

  function after() {
    press(siteBox, S.site); press(collBox, S.coll);
    $('mapout').textContent = S.map + ' mmHg';
    $('sbp').textContent = Math.round(S.map + 40 * 2 / 3); $('sbp2').textContent = Math.round(S.map + 70 * 2 / 3);
    $('map').value = S.map; $('terr').value = S.terr; $('terrout').textContent = S.terr + ' mL'; $('htn').checked = S.htn;
    $('sitenote').textContent = MODEL.SITES[S.site].note;
    $('collnote').textContent = MODEL.COLL[S.coll].hint + ' Regional leptomeningeal score ' + MODEL.COLL[S.coll].rlmc + '.';
    $('play').textContent = state.playing ? 'Pause' : S.t0 ? 'Run the clock on' : 'Start the clock';
    $('speed').textContent = 'Speed ×' + state.speed / 6;
    $('speed').title = state.speed + ' model minutes a second';
    $('open').disabled = S.open;
    readout(); autoChart();
  }

  let raf = 0, carry = 0;
  const start = () => { if (S.open) return; state.playing = true; state.last = performance.now(); carry = 0; $('play').textContent = 'Pause'; raf = requestAnimationFrame(tick); };
  const stop = () => { state.playing = false; cancelAnimationFrame(raf); $('play').textContent = S.t0 ? 'Run the clock on' : 'Start the clock'; };
  /* Model minutes a real second, integrated in fixed one-minute steps, with the
     remainder carried to the next frame. A long gap (a hidden tab) is capped. */
  function tick(now) {
    carry += Math.min(2000, now - state.last) / 1000 * state.speed;
    state.last = now;
    const steps = Math.min(20, Math.floor(carry)); carry -= steps;
    for (let i = 0; i < steps; i++) {
      MODEL.step(S, 1 / 60);
      if (state.exp && runScript()) break;
      if (S.t0 > 23.99) break;
    }
    readout();
    if (S.t0 > 23.99 || (state.exp && state.exp.ended)) { stop(); after(); return; }
    if (state.playing) raf = requestAnimationFrame(tick);
  }
  addEventListener('visibilitychange', () => { if (document.hidden && state.playing) { stop(); after(); } });

  /* ---------------- charts ---------------- */
  const svg = (box, w, h, body) => { box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img">${body}</svg>`; };
  const pathOf = pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');

  /* mean collateral strength in the occluded territory, before pressure */
  function baseStrength() {
    const cut = new Set(MODEL.SITES[S.site].cut), c = MODEL.COLL[S.coll], d = S.reachCache[S.site];
    let s = 0, k = 0;
    for (let i = 0; i < S.r.length; i++) if (S.t[i] >= 2 && cut.has(S.z[i])) { s += Math.min(1, c.k * MODEL.SITES[S.site].k * Math.exp(-d[i] / c.L)); k++; }
    return k ? s / k : 0;
  }
  function autoChart() {
    const w = 520, h = 300, L = 48, B = 42, X = p => L + (p - 40) / 120 * (w - L - 12), Y = f => h - B - f / 1.25 * (h - B - 18);
    const LL = S.htn ? 85 : 60, bs = baseStrength();
    const healthy = [], isch = [];
    for (let p = 40; p <= 160; p += 2) {
      healthy.push([X(p), Y(p >= LL ? Math.min(1.18, 1 + Math.max(0, p - 150) * .012) : Math.max(.08, (p - 25) / (LL - 25)))]);
      isch.push([X(p), Y(Math.min(1, bs * MODEL.pressureFactor(p)))]);
    }
    const g = [];
    for (let f = 0; f <= 1.25; f += .25) g.push(`<path class="gl" d="M${L} ${Y(f)}H${w - 12}"/><text x="${L - 8}" y="${Y(f) + 5}" text-anchor="end">${Math.round(f * 100)}%</text>`);
    for (let p = 40; p <= 160; p += 20) g.push(`<text x="${X(p)}" y="${h - B + 22}" text-anchor="middle">${p}</text>`);
    svg($('auto'), w, h, `${g.join('')}
      <path class="ax" d="M${L} 18V${h - B}H${w - 12}"/>
      <path class="cv" style="stroke:var(--save)" d="${pathOf(healthy)}"/>
      <path class="cv" style="stroke:var(--core)" d="${pathOf(isch)}"/>
      <circle class="dot" cx="${X(S.map)}" cy="${Y(Math.min(1, bs * MODEL.pressureFactor(S.map)))}" r="7" fill="var(--core)"/>
      <circle class="dot" cx="${X(S.map)}" cy="${Y(S.map >= LL ? 1 : Math.max(.08, (S.map - 25) / (LL - 25)))}" r="7" fill="var(--save)"/>
      <text class="lb" x="${X(142)}" y="${Y(1.05) - 10}" text-anchor="end" style="fill:var(--save)">Healthy hemisphere</text>
      <text class="lb" x="${X(150)}" y="${Y(Math.min(1, bs * MODEL.pressureFactor(150))) + 22}" text-anchor="end" style="fill:var(--core)">Beyond the clot</text>
      <text class="lb" x="${L}" y="12">Flow, % of normal</text>
      <text x="${X(100)}" y="${h - 8}" text-anchor="middle">Mean arterial pressure, mmHg</text>`);
  }
  function doseChart() {
    const w = 520, h = 300, L = 52, B = 42, X = r => L + r / .36 * (w - L - 14), Y = t => h - B - Math.min(1, t / 12) * (h - B - 18);
    const pts = []; for (let r = 0; r <= .345; r += .005) pts.push([X(r), Y(MODEL.tInfarct(r, 1))]);
    const g = []; for (let t = 0; t <= 12; t += 3) g.push(`<path class="gl" d="M${L} ${Y(t)}H${w - 14}"/><text x="${L - 8}" y="${Y(t) + 5}" text-anchor="end">${t} h</text>`);
    for (let r = 0; r <= .35; r += .1) g.push(`<text x="${X(r)}" y="${h - B + 22}" text-anchor="middle">${Math.round(r * 100)}%</text>`);
    const marks = [[.05, 'near zero flow', 1], [.2, '20%', 1], [.3, '30%', -1]].map(([r, lb, dir]) =>
      `<circle class="dot" cx="${X(r)}" cy="${Y(MODEL.tInfarct(r, 1))}" r="6" fill="var(--pen)"/><text x="${X(r) + 11 * dir}" y="${Y(MODEL.tInfarct(r, 1)) + (dir > 0 ? -9 : 20)}" text-anchor="${dir > 0 ? 'start' : 'end'}">${lb}: ${MODEL.tInfarct(r, 1) < 12 ? hhmm(MODEL.tInfarct(r, 1)) : 'over 12 h'}</text>`).join('');
    svg($('dose'), w, h, `${g.join('')}<path class="ax" d="M${L} 18V${h - B}H${w - 14}"/>
      <path class="cv" style="stroke:var(--pen)" d="${pathOf(pts)}"/>${marks}
      <text class="lb" x="${L}" y="12">Hours until that tissue infarcts</text>
      <text x="${X(.18)}" y="${h - 8}" text-anchor="middle">Residual flow, % of that tissue's normal</text>`);
  }
  /* Reference runs, kept per occlusion and carried further only when the chart needs it. */
  const refCache = {};
  function refRuns(hours) {
    const runs = refCache[S.site] ||= MODEL.COLL.map((c, i) => {
      const s = MODEL.create(); s.reachCache = S.reachCache; s.sul = S.sul; MODEL.reset(s, { site: S.site, coll: i, map: 95 });
      return { s, pts: [[0, 0]] };
    });
    for (const { s, pts } of runs) while (s.t0 < hours - 1e-6) { MODEL.step(s, 1 / 12); pts.push([s.t0, s.m.core]); }
    return runs.map(r => r.pts.filter(p => p[0] <= hours + 1e-6).map(([t, v]) => [t, v * S.terr / 240]));
  }
  /* the occlusion chips name the artery; the collateral chips name the grade */
  function growth() {
    const hrs = S.t0 > 12 ? 24 : S.t0 > 8 ? 12 : 8, runs = refRuns(hrs);
    const peak = Math.max(240, ...runs.map(p => p[p.length - 1][1]), S.m.core);
    const top = Math.ceil(peak / 60) * 60;
    const w = 760, h = 320, L = 54, B = 44, X = t => L + t / hrs * (w - L - 16), Y = v => h - B - Math.min(1, v / top) * (h - B - 20);
    const g = []; for (let v = 0; v <= top; v += 60) g.push(`<path class="gl" d="M${L} ${Y(v)}H${w - 16}"/><text x="${L - 8}" y="${Y(v) + 5}" text-anchor="end">${v}</text>`);
    for (let t = 0; t <= hrs; t += hrs > 12 ? 4 : 2) g.push(`<text x="${X(t)}" y="${h - B + 22}" text-anchor="middle">${t} h</text>`);
    const cols = ['#ff7a5c', '#ffa23d', '#7fd0ff', '#63ddc6', '#d9b8ff'];
    // labels sit above their lines; where two would touch, one moves: down near the top, up near the bottom
    const ends = runs.map(p => p[p.length - 1][1]), ly = ends.map(v => Y(v) - 7);
    for (let i = 1; i < ly.length; i++) if (ends[i] > top / 2 && ly[i] - ly[i - 1] < 16) ly[i] = Y(ends[i]) + 17;
    for (let i = ly.length - 2; i >= 0; i--) if (ends[i] <= top / 2 && ly[i + 1] - ly[i] < 16) ly[i] = ly[i + 1] - 16;
    const refs = runs.map((pts, i) => `<path class="cv" style="stroke:${cols[i]};opacity:.5" d="${pathOf(pts.map(([t, v]) => [X(t), Y(v)]))}"/>
      <text x="${X(hrs) - 4}" y="${ly[i]}" text-anchor="end" style="fill:${cols[i]}">${MODEL.COLL[i].name}</text>`).join('');
    const mine = S.hist.filter((p, i) => i % 3 === 0 || i === S.hist.length - 1).map(p => [X(Math.min(hrs, p.t)), Y(p.core)]);
    svg($('growth'), w, h, `${g.join('')}<path class="ax" d="M${L} 20V${h - B}H${w - 16}"/>${refs}
      ${mine.length > 1 ? `<path class="cv" style="stroke:#fff;stroke-width:4" d="${pathOf(mine)}"/>` : ''}
      ${S.t0 ? `<circle class="dot" style="stroke:#0a434a" cx="${X(Math.min(hrs, S.t0))}" cy="${Y(S.m.core)}" r="7" fill="#fff"/>` : ''}
      <text class="lb" x="${L}" y="14">Infarct volume, mL</text>`);
  }

  /* ---------------- experiments ---------------- */
  const headless = (site, coll, map, hours, change) => {
    const s = MODEL.create(); MODEL.reset(s, { site, coll, map });
    for (let k = 0; k < hours * 12; k++) { if (change) change(s, s.t0); MODEL.step(s, 1 / 12); }
    return s.m;
  };
  const EXP = [
    {
      t: 'What the pressure is worth',
      p: 'M1 occlusion, moderate collaterals, three hours before the artery opens. Once at a mean pressure of 110 mmHg, once at 75, which is what a pump of labetalol can do.',
      set: { site: 'm1', coll: 2, map: 110 },
      until: 3,
      script: [[1, s => { s.map = 75; MODEL.flow(s); }]],
      note: () => {
        const hi = headless('m1', 2, 110, 3).core, lo = headless('m1', 2, 75, 3).core;
        return `Held at 110 mmHg the infarct reaches ${n1(hi)} mL by three hours, held at 75 mmHg ${n1(lo)} mL. The run itself is neither: it starts at 110 and drops to 75 after an hour, so it lands between them. Model output, not a reason to raise a patient's pressure.`;
      },
    },
    {
      t: 'Why the deep gray never waits',
      p: 'The same M1 occlusion with good collaterals. Run it for two hours and look at the lentiform nucleus and the internal capsule.',
      set: { site: 'm1', coll: 3, map: 95 },
      until: 2,
      script: [],
      note: () => {
        const m = headless('m1', 3, 95, 2);
        return `Even with good collaterals, ${Math.round(m.regions.DGR * 100)}% of the deep gray and ${Math.round(m.regions.IC * 100)}% of the internal capsule are gone by two hours, against ${Math.round(m.regions.COR * 100)}% of the cortex. Pial collaterals reach the surface, not the perforators.`;
      },
    },
    {
      t: 'Slow against fast',
      p: 'The same artery and the same pressure, poor collaterals against good. Only the collaterals differ. Poor is an illustrative extreme here, not a typical patient.',
      set: { site: 'm1', coll: 1, map: 95 },
      until: 6,
      script: [],
      note: () => {
        const bad = headless('m1', 1, 95, 6).core, good = headless('m1', 3, 95, 6).core;
        return `At six hours: ${n1(bad)} mL with poor collaterals, ${n1(good)} mL with good ones. Illustrative volumes from the model: they do not say who should have a thrombectomy.`;
      },
    },
    {
      t: 'The slow progressor',
      p: 'The same M1 occlusion with exceptional collaterals and some perforators left open, untreated for a whole day.',
      set: { site: 'm1', coll: 4, map: 95 },
      until: 24, speed: 72,
      script: [],
      note: () => {
        const a = headless('m1', 4, 95, 6).core, b = headless('m1', 4, 95, 24).core;
        return `${n1(a)} mL at six hours and ${n1(b)} mL at 24, with the artery still shut. Lower the pressure and run it again: the reserve is not endless.`;
      },
    },
  ];
  $('exp').append(...EXP.map((x, i) => {
    const out = el('p', { className: 'out' });
    return el('article', {}, el('h3', { textContent: x.t }), el('p', { textContent: x.p }),
      el('button', { type: 'button', textContent: 'Run it', onclick: () => { runExp(i); out.textContent = x.note(); } }),
      out);
  }));
  function runExp(i) {
    const x = EXP[i]; window.Neurountangled?.done(i); stop(); MODEL.setTerritory(S, 240); MODEL.reset(S, x.set); state.exp = { i, done: new Set() }; state.speed = x.speed || 24;
    after(); window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); start();
  }
  function runScript() {
    const x = EXP[state.exp.i];
    x.script.forEach(([at, fn], k) => { if (S.t0 >= at && !state.exp.done.has(k)) { state.exp.done.add(k); fn(S); after(); } });
    if (x.until && S.t0 >= x.until - 1e-9) { state.exp.ended = true; return true; }
    return false;
  }

  /* ---------------- go ---------------- */
  const ro = new ResizeObserver(() => { autoChart(); doseChart(); growth(); });
  ro.observe(document.body);
  after(); doseChart();
}
