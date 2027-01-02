// Scores. No page access, so these can be tested on their own.
/** RCVS2 score (Rocha 2019): range -2 to 10. */
export function rcvs2({thunderclap,carotid,trigger,female,sah}){const score=(thunderclap?5:0)+(carotid?-2:0)+(trigger?3:0)+(female?1:0)+(sah?1:0);return{score,band:score>=5?'high':score<=2?'low':'middle'}}
/** The group the score was built for. Returns what is still missing before a score can be read. */
export const RCVS2_SCOPE=['imaging','first','age','aneurysm'];
export function rcvs2Scope(q){return RCVS2_SCOPE.filter(k=>!q[k])}
/** Marks a practice case: the answer, the tests that would have settled it, and tests that added little. */
export function mark(c,ordered,pick){const has=k=>ordered.includes(k),keys=Object.keys(c.tests);return{right:pick===c.dx||(!!c.also&&pick===c.also),settled:keys.filter(k=>c.tests[k][1]===2&&has(k)),missed:keys.filter(k=>c.tests[k][1]===2&&!has(k)),little:keys.filter(k=>c.tests[k][1]===0&&has(k)),blind:!ordered.length}}
