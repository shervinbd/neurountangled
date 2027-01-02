/** Score for one case. One point for the signs (shared among them, minus wrong choices), one for the artery, one for the cause. */
export function grade(c, a) {
  const hit = a.signs.filter(s => c.right.includes(s)).length, bad = a.signs.length - hit, signs = Math.max(0, (hit - bad) / c.right.length), art = +(a.art === c.art[0]), cause = +(a.cause === c.cause[0]);
  return { signs, art, cause, points: Math.round((signs + art + cause) * 10) / 10 };
}
