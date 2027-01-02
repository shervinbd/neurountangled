/* Which questions a game gets. Each square of a category has one or more, and one is drawn.
   cats: the chosen categories in order. last: the choices for the last question. seen: { question id: how often this device has shown it }.
   It prefers questions that were shown least, and does not take two about the same patient (w) where it can. Returns { draw: [number for each square], last } */
export function draw(cats, last, seen = {}, dice = Math.random) {
  const slots = [...cats.flatMap(c => c.q), last]; let best = null;
  for (let k = 0; k < 40; k++) {
    const pick = [], got = new Set(), order = slots.map((_, i) => [dice(), slots[i].length > 1 ? 1 : 0, i]).sort((a, b) => a[1] - b[1] || a[0] - b[0]); let cost = 0; // squares with no choice come first
    for (const [, , i] of order) { const L = slots[i].map((q, v) => [(got.has(q.w) ? 100 : 0) + (seen[q.id] || 0), dice(), v]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0]; cost += L[0]; pick[i] = L[2]; const w = slots[i][L[2]].w; if (w) got.add(w); }
    if (!best || cost < best.cost) best = { cost, pick };
  }
  return { draw: best.pick.slice(0, -1), last: best.pick.at(-1) };
}
