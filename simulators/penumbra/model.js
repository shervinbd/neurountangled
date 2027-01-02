/* The physiology. One axial slice through the basal ganglia stands for the whole
   territory. The anatomy is real (slice.js); the flow, the delay and the damage are
   computed, not measured: see "What is simplified".

   Units: flow as a fraction of each tissue's own normal flow (r), pressure in mmHg,
   time in hours, volume in mL. */

const MODEL = (() => {
  // ---- grid: a real slice, see slice.js ----------------------------------
  const SL = typeof SLICE !== 'undefined' ? SLICE : require('./slice.js');
  const PX = SL.px;               // mm per pixel
  const W = SL.w, H = SL.h, MID = SL.mid;
  const xm = i => (i % W - MID) * PX;              // mm from the midline, + is the patient's left

  // tissue codes
  const OUT = 0, CSF = 1, COR = 2, WM = 3, DGR = 4, IC = 5, THA = 6, INS = 7;
  const GRAY = t => t === COR || t === DGR || t === THA || t === INS;
  const TISSUE = t => t >= COR;
  // normal flow, mL/100 g/min
  const CBF0 = [0, 0, 60, 25, 58, 24, 58, 60];
  // white matter and the internal capsule hold out a little longer
  const TOL = [1, 1, 1, 1.3, 1, 1.3, 1, 1];

  const bytes = b64 => typeof atob === 'function' ? Uint8Array.from(atob(b64), c => c.charCodeAt(0)) : Uint8Array.from(Buffer.from(b64, 'base64'));
  const unrun = b64 => { const p = bytes(b64), o = new Uint8Array(W * H); for (let i = 0, k = 0; i < p.length; i += 2) { o.fill(p[i], k, k + p[i + 1]); k += p[i + 1]; } return o; };

  /* The anatomy is one axial T1 slice of a healthy adult at the level of the basal
     ganglia. Gray and white matter are told apart by brightness; the deep nuclei,
     the capsule, the thalamus and the insula by where they lie. */
  function anatomy() { return { t: unrun(SL.t), gray: bytes(SL.g) }; }

  /* Arterial territories, from an atlas of arterial territories warped to this brain.
     1 ACA, 2 MCA superior division, 3 MCA inferior division, 4 perforators
     (lenticulostriate and anterior choroidal), 5 PCA. The stroke is always on the
     patient's left, drawn on the right; the other hemisphere's codes are 10 higher. */
  const ACA = 1, SUP = 2, INF = 3, LSA = 4, PCA = 5;
  function territories(t) {
    const z = unrun(SL.z);
    for (let i = 0; i < z.length; i++) { if (!TISSUE(t[i])) z[i] = 0; else if (xm(i) <= 0) z[i] += 10; }
    return z;
  }

  /* How far collateral blood has to travel to reach each pixel. Pial collaterals join
     the territories on the surface, so the path starts in cortex that still fills,
     runs along the cortical ribbon and the sulci, and only then turns inward, where
     penetrating arteries make every millimeter cost more. Ventricles block it, and
     it never crosses the midline. */
  const DEEP_COST = 2.2;
  function sulci(t) {            // CSF that connects to the outside of the brain, not the ventricles
    const s = new Uint8Array(W * H), q = [];
    for (let i = 0; i < s.length; i++) if (t[i] === CSF) {
      const x = i % W, y = i / W | 0;
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1 || !t[i - 1] || !t[i + 1] || !t[i - W] || !t[i + W]) { s[i] = 1; q.push(i); }
    }
    while (q.length) { const i = q.pop(); for (const j of [i - 1, i + 1, i - W, i + W]) if (t[j] === CSF && !s[j]) { s[j] = 1; q.push(j); } }
    return s;
  }
  function reach(t, z, cut, st) {
    const d = new Float32Array(W * H).fill(1e6), sul = st.sul ||= sulci(t);
    const cost = new Float32Array(W * H);       // 0 = no way through
    for (let i = 0; i < d.length; i++) {
      if (xm(i) <= 1.2) continue;               // the struck hemisphere only
      cost[i] = t[i] === CSF ? (sul[i] ? 1 : 0) : t[i] === COR || t[i] === INS ? 1 : TISSUE(t[i]) ? DEEP_COST : 0;
    }
    /* The supply starts where pial arteries are: cortex on the surface or along a sulcus
       that still fills, not gray matter beside a ventricle. */
    for (let i = W; i < d.length - W; i++) {
      if (!cost[i] || t[i] !== COR || cut.has(z[i])) continue;
      for (const j of [i - 1, i + 1, i - W, i + W, i - 2, i + 2, i - 2 * W, i + 2 * W]) if (t[j] === OUT || sul[j]) { d[i] = 0; break; }
    }
    const pass = (from, to, step) => {
      for (let k = from; k !== to; k += step) {
        if (!cost[k] || d[k] === 0) continue;
        const x = k % W, y = k / W | 0, c = cost[k] * PX; let m = d[k];
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy; if (dx === 0 && dy === 0) continue;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const n = ny * W + nx; if (!cost[n]) continue;
          m = Math.min(m, d[n] + (dx && dy ? c * Math.SQRT2 : c));
        }
        d[k] = m;
      }
    };
    for (let s = 0; s < 8; s++) { pass(0, d.length, 1); pass(d.length - 1, -1, -1); }
    return d;
  }

  /* Plain distance, in mm, from each pixel of one territory to its nearest edge. */
  function depthIn(z, code) {
    const d = new Float32Array(W * H);
    for (let i = 0; i < d.length; i++) d[i] = z[i] === code ? 1e6 : 0;
    const pass = (from, to, step) => {
      for (let k = from; k !== to; k += step) {
        if (!d[k]) continue;
        const x = k % W, y = k / W | 0; let m = d[k];
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy; if ((dx === 0 && dy === 0) || nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          m = Math.min(m, d[ny * W + nx] + (dx && dy ? PX * Math.SQRT2 : PX));
        }
        d[k] = m;
      }
    };
    for (let s = 0; s < 2; s++) { pass(0, d.length, 1); pass(d.length - 1, -1, -1); }
    return d;
  }

  // ---- what each occlusion cuts off -------------------------------------
  const SITES = {
    none: { name: 'No occlusion', cut: [], k: 1, note: 'The baseline. Every artery is open, so nothing falls below threshold and nothing dies, whatever the pressure and the collateral grade are set to.' },
    ica: { name: 'Carotid terminus (ICA-T)', cut: [SUP, INF, LSA, ACA], k: .9, reach: 1.8, note: 'Both the MCA and the ACA are cut off, so pial collaterals can come only from the PCA.' },
    m1: { name: 'M1 middle cerebral artery', cut: [SUP, INF, LSA], k: 1, note: 'The whole MCA territory, including the perforators to the deep gray.' },
    m2s: { name: 'M2, superior division', cut: [SUP], k: .6, reach: .8, note: 'The perforators are spared, so the deep gray keeps its supply.' },
    m2i: { name: 'M2, inferior division', cut: [INF], k: .6, reach: .8, note: 'The perforators are spared, so the deep gray keeps its supply.' },
  };
  // collateral grade: strength at the border and how far it reaches, in mm;
  // perf is extra flow left in the perforators, for a clot that leaves some of them open
  const COLL = [
    { name: 'Absent', k: .18, L: 10, rlmc: 'about 0–4', hint: 'Almost nothing fills beyond the clot. An illustrative extreme, faster than a typical patient.' },
    { name: 'Poor', k: .38, L: 30, rlmc: 'about 5–10', hint: 'A rim of cortex holds on; everything deeper dies. An illustrative fast progressor, not a typical patient.' },
    { name: 'Moderate', k: .66, L: 58, rlmc: 'about 11–16', hint: 'Cortex holds for hours, the deep gray does not.' },
    { name: 'Good', k: .86, L: 66, rlmc: 'about 17–20', hint: 'Most of the cortex can wait for reperfusion.' },
    { name: 'Exceptional', k: .95, L: 130, perf: .42, rlmc: '17–20, the same as good', hint: 'A slow progressor: the cortex holds for a day. This setting also assumes that the clot leaves some perforators open.' },
  ];

  /* Flow in the collateral bed is pressure-passive: autoregulation is already
     spent, so flow follows (MAP - critical closing pressure). */
  const PCC = 25, PREF = 100;
  const pressureFactor = map => Math.max(.1, Math.min(1.45, (map - PCC) / (PREF - PCC)));
  // the healthy hemisphere autoregulates down to its lower limit, then follows pressure
  const healthyFlow = (map, htn) => { const LL = htn ? 85 : 60; return map >= LL ? 1 : Math.max(.1, (map - PCC) / (LL - PCC)); };

  /* Time to infarction at a given residual flow. Anchored on flow thresholds
     measured in awake monkeys: reversible paralysis below about 23 mL/100 g/min,
     infarction below 10–12 for 2–3 hours or below 17–18 when flow never returns
     (Jones 1981), and on CT perfusion thresholds that soften the longer
     reperfusion takes (d'Esterre 2015). */
  const RSAFE = .35;
  const tInfarct = (r, tol) => r >= RSAFE ? Infinity : Math.max(.9, .14 / (RSAFE - r) ** 2 - .65) * tol;

  const tmaxOf = r => r >= .95 ? 1 : 1.2 + 14 * (1 - r) ** 2.2;

  // ---- state ------------------------------------------------------------
  function create() {
    const { t, gray } = anatomy(), z = territories(t);
    const n = W * H;
    const st = {
      W, H, PX, MID, t, z, gray, OUT, CSF, COR, WM, DGR, IC, THA, INS, ACA, SUP, INF, LSA, PCA,
      SITES, COLL, RSAFE, tmaxOf, tInfarct, pressureFactor, healthyFlow,
      site: 'm1', coll: 2, map: 95, htn: false, t0: 0, open: false,
      r: new Float32Array(n), tmax: new Float32Array(n), dmg: new Float32Array(n), tol: new Float32Array(n),
      hist: [], vox: 1, lastVol: 0, lastT: 0, igr: 0, terr: 240,
    };
    // one pixel's share of volume, set so that a whole MCA territory is st.terr mL (240 unless changed)
    let mca = 0; for (let i = 0; i < n; i++) if (z[i] === SUP || z[i] === INF || z[i] === LSA) mca++;   // left side only
    st.mca = mca; st.vox = st.terr / mca;
    st.reachCache = {};
    // tissue tolerance is not uniform: a smooth +-25% field, so the infarct has a ragged edge
    let seed = 11; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff - .5;
    for (let i = 0; i < n; i++) st.tol[i] = 1 + rnd();
    smooth(st.tol, t); smooth(st.tol, t);
    for (let i = 0; i < n; i++) st.tol[i] = 1 + Math.max(-.3, Math.min(.3, (st.tol[i] - 1) * 7));
    flow(st); record(st);
    return st;
  }

  /* Residual flow and delay in every pixel, for the present settings. */
  function flow(st) {
    const S = SITES[st.site], cut = new Set(S.cut), c = COLL[st.coll];
    const d = st.reachCache[st.site] ||= reach(st.t, st.z, cut, st);
    const dp = st.reachCache.lsa ||= depthIn(st.z, LSA);   // depth into the perforator territory
    const p = st.open ? 1 : pressureFactor(st.map), hp = healthyFlow(st.map, st.htn);
    const kk = c.k * S.k;
    for (let i = 0; i < st.r.length; i++) {
      if (!TISSUE(st.t[i])) { st.r[i] = 0; st.tmax[i] = 0; continue; }
      if (!cut.has(st.z[i]) || st.open) { st.r[i] = hp; st.tmax[i] = st.open && cut.has(st.z[i]) ? 1.6 : 1; continue; }
      /* The perforators are end arteries: no pial collateral reaches them, whatever
         the grade on the surface, so only a trickle from the territory borders. */
      st.r[i] = st.z[i] === LSA ? (.02 + (.075 + (c.perf || 0)) * Math.exp(-dp[i] / 6)) * p * hp
        : Math.min(1, kk * Math.exp(-d[i] / (c.L * (S.reach || 1))) * p * hp);
    }
    smooth(st.r, st.t);
    for (let i = 0; i < st.r.length; i++) st.tmax[i] = TISSUE(st.t[i]) ? (cut.has(st.z[i]) && !st.open ? tmaxOf(st.r[i]) : st.open && cut.has(st.z[i]) ? 1.6 : 1) : 0;
  }

  /* a two-pass box blur over tissue only: real borders are not straight lines */
  function smooth(a, t) {
    const b = Float32Array.from(a);
    for (let p = 0; p < 2; p++) {
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        const i = y * W + x; if (!TISSUE(t[i])) continue;
        let s = 0, k = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const j = i + dy * W + dx; if (TISSUE(t[j])) { s += b[j]; k++; }
        }
        a[i] = s / k;
      }
      b.set(a);
    }
  }

  /* Let time pass. dt in hours. Damage accumulates at 1/tInfarct per hour and
     never heals; a pixel is infarcted once it reaches 1. */
  function step(st, dt) {
    st.t0 += dt;
    for (let i = 0; i < st.dmg.length; i++) {
      if (!TISSUE(st.t[i]) || st.dmg[i] >= 1) continue;
      const T = tInfarct(st.r[i], TOL[st.t[i]] * st.tol[i]);
      if (T !== Infinity) st.dmg[i] = Math.min(1.0001, st.dmg[i] + dt / T);
    }
    record(st);
  }

  /* Volumes, the mismatch and the hypoperfusion intensity ratio. */
  function measure(st) {
    let core = 0, risk = 0, t6 = 0, t10 = 0, low = 0;
    const reg = { DGR: [0, 0], IC: [0, 0], INS: [0, 0], COR: [0, 0], WM: [0, 0] }, key = { 4: 'DGR', 5: 'IC', 7: 'INS', 2: 'COR', 3: 'WM' };
    for (let i = 0; i < st.r.length; i++) {
      if (!TISSUE(st.t[i])) continue;
      const k = xm(i) > 1 ? key[st.t[i]] : null; if (k) reg[k][1]++;
      if (st.dmg[i] >= 1) { core++; if (k) reg[k][0]++; }
      else if (st.r[i] < RSAFE) risk++;
      if (st.tmax[i] > 6) t6++;
      if (st.tmax[i] > 10) t10++;
      if (st.r[i] < .3 * 1) low++;
    }
    const v = x => x * st.vox;
    return {
      core: v(core), risk: v(risk), t6: v(t6), t10: v(t10), rcbf30: v(low),
      hir: t6 > 6 ? t10 / t6 : 0,
      ratio: core ? (core + risk) / core : Infinity,
      regions: Object.fromEntries(Object.entries(reg).map(([k, [a, b]]) => [k, b ? a / b : 0])),
    };
  }

  function record(st) {
    const m = measure(st);
    st.hist.push({ t: st.t0, core: m.core, risk: m.risk, map: st.map });
    if (st.hist.length > 4000) st.hist.splice(0, 2000);
    const back = st.hist.filter(h => h.t >= st.t0 - .5);
    st.igr = back.length > 1 ? (m.core - back[0].core) / Math.max(1e-6, st.t0 - back[0].t) : 0;
    st.m = m; return m;
  }

  function reset(st, keep = {}) {
    Object.assign(st, keep); st.t0 = 0; st.open = false; st.dmg.fill(0); st.hist.length = 0;
    flow(st); record(st);
  }

  /* A bigger or smaller MCA territory: the same picture, with every volume scaled. */
  function setTerritory(st, ml) {
    const f = ml / st.terr; st.terr = ml; st.vox = ml / st.mca; st.igr *= f;
    for (const h of st.hist) { h.core *= f; h.risk *= f; }
    if (st.savedAt) st.savedAt *= f;
    st.m = measure(st);
  }

  /* What the final infarct would cost, told by the structures inside it. */
  function deficit(st) {
    const g = st.m.regions, out = [];
    if (g.DGR > .3 || g.IC > .25) out.push('dense weakness of the face, arm and leg');
    else if (g.COR > .06) out.push('weakness of the face and arm');
    else if (g.DGR > .08 || g.IC > .08) out.push('some weakness of the face, arm or leg');
    if (g.INS > .3 || g.COR > .22) out.push('language or neglect, depending on the side');
    if (st.m.core > 150) out.push('swelling over the next two days that can threaten life');
    else if (g.COR > .5) out.push('a gaze deviation and a visual field loss');
    return out.slice(0, 3);
  }

  const neurons = ml => ml * 21e6;   // from Saver 2006: 1.9 million a minute over a 54 mL, 10-hour stroke

  return { create, flow, step, measure, reset, setTerritory, deficit, neurons, SITES, COLL, W, H, PX, MID, tInfarct, tmaxOf, RSAFE, pressureFactor, healthyFlow, anatomy, territories, CBF0, GRAY, TISSUE };
})();

if (typeof module !== 'undefined') module.exports = MODEL;
