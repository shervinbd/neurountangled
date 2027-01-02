/* Collects the vote questions of the ready-made lecture parts for the printed handout: assets/lecture/polls.json.
   The questions live inside the running parts, so this plays every part once and writes down what it asks.
   Run it again when tools/build.py says that the handout questions are old:
     python3 -m http.server 8123 &   then   NODE_PATH=$(npm root -g) node tools/lecture-questions.cjs http://localhost:8123 */
const { chromium } = require('playwright'), fs = require('fs'), crypto = require('crypto'), path = require('path'), R = path.join(__dirname, '..'), HOME = process.argv[2] || 'http://localhost:8123';
const NAMES = ['sudden-weakness', 'lead-a-code-stroke', 'unclear-reperfusion', 'brain-hemorrhage', 'when-the-patient-changes'];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const one = async name => {
    const p = await b.newPage({ viewport: { width: 1000, height: 640 } }); p.on('pageerror', e => { console.error(name, e.message); process.exitCode = 1; });
    await p.goto(HOME + '/lecture/build/'); const list = await p.evaluate(async name => { const K = await import('course'), { PIECES } = await import('pieces'), C = { ...K.blank(), id: 'collect' }; C.parts = Object.keys(PIECES).filter(r => r.startsWith(name + '/')).map((r, i) => ({ id: 'p' + i, step: PIECES[r][2][0] - 1, kind: 'part', r, min: 1 })).sort((x, y) => x.step - y.step); await K.put(C); return C.parts.map(p => p.r); }, name);
    await p.goto(HOME + '/lecture/build/?teach=collect'); await p.waitForFunction(() => window.lecture, null, { timeout: 40000 }); await p.addStyleTag({ content: '#stage iframe{display:none!important}' });
    await p.evaluate(() => { window.asked = []; const c = lecture.ctx, poll = c.poll, text = x => x == null ? '' : typeof x === 'string' ? x : x.textContent || ''; c.poll = P => { asked.push({ i: lecture.i, q: P.q, o: P.o, a: P.a ?? null, whyb: text(P.whyb), why: text(P.why) }); return poll(P); }; });
    for (let i = 1; i <= list.length; i++) { await p.evaluate(i => lecture.go(i), i); for (let n = 0; n < 60; n++) { await p.waitForTimeout(60); const [at, go] = await p.evaluate(() => [lecture.i, document.querySelector('.go')?.textContent || '']); if (at !== i || /^(Next:|Back to the start)/.test(go)) break; await p.keyboard.press('ArrowRight'); } }
    const out = {}; for (const { i, ...q } of await p.evaluate(() => asked)) { const L = out[list[i - 1]] ||= []; if (!L.some(x => x.q === q.q && x.o.join() === q.o.join())) L.push(q); } await p.close(); return out;
  };
  const all = {}; for (const n of NAMES) Object.assign(all, await one(n)); await b.close();
  const of = crypto.createHash('md5'); for (const n of NAMES) of.update(fs.readFileSync(`${R}/assets/lecture/${n}.js`)); fs.writeFileSync(`${R}/assets/lecture/polls.json`, JSON.stringify({ of: of.digest('hex').slice(0, 8), parts: all }, null, 1) + '\n'); console.log(Object.keys(all).length, 'parts ask', Object.values(all).flat().length, 'questions');
})();
