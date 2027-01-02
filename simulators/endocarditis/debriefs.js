// The debrief of each case. most: the finding that mattered most. other: what else it could have been. s: the skill that each question tests, in order. null: none.
import { CASES } from './cases.js?v=20261227refs3';
export const DEBRIEFS = Object.fromEntries(CASES.map(c => [c.id, { ...c.d, s: [{ 'fast-track': 'artery', camper: 'find', twice: 'find', 'stroke-code': 'find' }[c.id] || 'pattern', null, 'workup', 'cause', null] }]));
