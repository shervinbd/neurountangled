/* The pages find these files through an import map. Node needs to be told */
import { registerHooks } from 'node:module';
const at = p => new URL('../../simulators/code-stroke/' + p, import.meta.url).href;
registerHooks({ resolve: (s, c, next) => s === 'yours' ? { url: new URL('../../assets/mock/yours.js', import.meta.url).href, shortCircuit: true } : s === 'code-engine' ? { url: at('engine.js'), shortCircuit: true } : s === 'code-cases' ? { url: at('cases.js'), shortCircuit: true } : next(s, c) });
