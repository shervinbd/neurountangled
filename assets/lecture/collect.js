/* In the lecture builder the name "lecture" leads here. A lecture file then hands over its parts and does not start by itself. */
import { el } from 'board';
export { el };
export const $ = i => document.getElementById(i), wait = s => new Promise(r => setTimeout(r, s * 1000)), LECTURES = {};
export const start = L => { LECTURES[L.id] = L; };
