import {PATIENTS,CASES} from '../scripts.js';console.log(JSON.stringify([...Object.entries(PATIENTS).map(([id,p])=>({id,...p})),...CASES]))
