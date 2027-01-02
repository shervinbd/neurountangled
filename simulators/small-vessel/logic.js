/* Small pure functions, so that they can be tested without a page. */
export const hitAt = (c, x, y, z) => c.hit.findIndex(([a, b, u, v, r]) => z >= a && z <= b && Math.hypot(x - u, y - v) <= r);
const inside = (l, x, y, z) => (l || []).some(([a, b, u, v, r]) => z >= a && z <= b && Math.hypot(x - u, y - v) <= r);
export const decoyAt = (c, ...p) => inside(c.decoy, ...p);
export const doubtAt = (c, ...p) => inside(c.doubt, ...p);
export const gradeFind = (c, tap) => { const none = !c.hit.length; if (!tap) return none ? 2 : 0; return none ? 0 : hitAt(c, ...tap) >= 0 ? 2 : doubtAt(c, ...tap) ? 1 : 0; };
export const gradeName = (c, id) => id === c.name || (c.fair || []).includes(id) ? 2 : (c.also || []).includes(id) ? 1 : 0;
/* one point for each region: beside the ventricles, and deep */
export const gradeFaz = (c, g) => ['pv', 'deep'].filter(k => c.faz[k].includes(g[k])).length;
export const maxOf = c => 5 + (c.faz ? 2 : 0);
export const total = (c, res) => ['find', 'name', 'faz', 'q'].reduce((a, k) => a + (res[k]?.pts || 0), 0);
/* a hazard ratio applied to a starting risk, assuming that it stays the same over the whole period */
export const raise = (risk, hr) => 1 - (1 - risk) ** hr;
/* the total small vessel disease score, Staals 2014 */
export const svd = s => { const n = v => ['lac', 'wmh', 'cmb', 'pvs'].filter(k => s[k] === v).length, yes = n('yes'), na = n('na'); return { yes, na, left: 4 - yes - na - n('no'), full: yes + n('no') === 4 }; };
