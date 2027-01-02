/* Brain Board: a quiz game for teams. A board of categories, five questions in each, worth more the harder they are.
   All the rules and the scores are here, with no Cloudflare code, so the same file runs on the server and in the tests.
   The server knows no questions and no answers. It keeps which square is open, which of its questions was drawn, who was first on the buzzer and what each team chose, as numbers. The instructor's page knows the right answer and says so.
   A team can type a name for itself, and the instructor can change it. Nobody types a name of a person. store: { load(), save(state), clear() }. conns(): the open connections, each with id, who, send(object) and close() */
export const LIMIT = { idle: 60 * 60e3, most: 5 * 3600e3, people: 300, screens: 6, message: 400, host: 2500, person: 900, screen: 30, name: 16 };
export const TEAMS = [2, 8], CATS = [2, 6], ROWS = 5, MODES = ['buzz', 'all'], FLOOR = 500; // FLOOR: a team with less than this can still bet this much
const clean = v => [...String(v ?? '').normalize('NFC').replace(/[\p{C}\p{Z}\s]+/gu, ' ').trim()].slice(0, LIMIT.name).join('').trim();
const ID = /^[a-z0-9-]{1,20}$/, int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const GAME = ['step', 'board', 'done', 'tile', 'n', 'out', 'no', 'by', 'pick', 'picks', 'bets', 'turn', 'log', 'right', 'twice', 'at', 'sum'];

export class Board {
  constructor(store, conns, dice = Math.random) { this.store = store; this.conns = conns; this.dice = dice; this.s = store.load() || null; if (this.s) this.s.names ||= []; }
  /* false when this code is taken */
  create(keyHash, now = Date.now()) { if (this.s) return this.s.keyHash === keyHash; this.s = { keyHash, born: now, last: now, mode: 'buzz', cost: true, double: true, teams: 4, names: [], people: [], next: 1, ...this.fresh() }; this.save(); return true; }
  /* step: wait, board, read (the question is up, the buzzers are closed), buzz (they are open), pick (one team answers), all (every team answers), answer, bet and final (the last question), over
     draw: which question of each square this game has. The instructor's page draws them. final: the same for the last question
     done: { square: the team that got it, or -1 nobody knew it, -2 it was skipped, -3 several teams knew it }. out: the teams that were wrong on this question, no: what they said. log: [question number, team, points] */
  fresh() { return { step: 'wait', board: [], draw: [], final: 0, done: {}, tile: null, n: 0, out: [], no: [], by: null, pick: null, picks: {}, bets: {}, turn: 0, log: [], right: null, twice: null, at: 0, sum: false, back: null }; }
  get ends() { return this.s ? Math.min(this.s.last + LIMIT.idle, this.s.born + LIMIT.most) : 0; }
  save() { this.store.save(this.s); }
  /* one step back, for a slip of the instructor */
  keep() { const b = {}; for (const k of GAME) b[k] = this.s[k]; this.s.back = JSON.stringify(b); }
  get scores() { const n = Array(this.s.teams).fill(0); for (const [, t, d] of this.s.log) if (t < n.length) n[t] += d; return n; }
  get worth() { const s = this.s; return s.tile == null ? 0 : (s.tile % ROWS + 1) * 100 * (s.tile === s.twice ? 2 : 1); }
  most(t) { return Math.max(FLOOR, this.scores[t]); }
  here() { return new Set(this.conns().filter(c => c.who?.role === 'person').map(c => c.who.i)); }
  sizes(on = this.here()) { const n = Array(this.s.teams).fill(0); for (const p of this.s.people) if (on.has(p.i)) n[p.team]++; return n; }
  /* What the others chose or bet stays hidden until the answer is shown. The big screen gets only who is ready, and a phone only its own team */
  state(c, now = Date.now(), on = this.here()) {
    const s = this.s, last = s.step === 'bet' || s.step === 'final' || s.step === 'answer' && s.tile == null, o = { t: 'state', step: s.step, mode: s.mode, cost: s.cost, double: s.double, teams: s.teams, names: Array.from({ length: s.teams }, (_, t) => s.names[t] || ''), sizes: this.sizes(on), people: on.size, board: s.board, draw: s.draw || [], final: s.final || 0, done: s.done, tile: s.tile, n: s.n, worth: this.worth, twice: s.tile != null && s.tile === s.twice, last, out: s.out, no: s.no, by: s.by, pick: s.pick, turn: s.turn, scores: this.scores, right: s.right, sum: s.sum, gone: now - s.at, back: !!s.back, got: s.log.filter(l => l[0] === s.n).map(l => l.slice(1)) };
    o.ready = Object.keys(s.step === 'bet' ? s.bets : s.picks).map(Number); if (s.step === 'answer') { o.picks = s.picks; if (last) o.bets = s.bets; }
    const p = c.who.role === 'person' && s.people.find(p => p.i === c.who.i); if (p) { o.team = p.team; o.mine = s.picks[p.team] ?? null; if (last) { o.bet = s.bets[p.team] ?? null; o.most = this.most(p.team); } }
    return o;
  }
  tell(which, now) { const on = this.here(); for (const c of this.conns()) if (c.who && which(c.who)) c.send(this.state(c, now, on)); }
  all(now) { this.tell(() => true, now); }
  news(now) { this.tell(w => w.role !== 'person' || this.s.step === 'wait', now); }

  /* The first message of a connection: { who } or { error } */
  hello(m, keyHash) {
    const s = this.s; if (!s) return { error: 'gone' };
    if (m.t === 'host') return s.keyHash === keyHash ? { who: { role: 'host' } } : { error: 'key' };
    if (m.t === 'screen') return this.conns().filter(c => c.who?.role === 'screen').length >= LIMIT.screens ? { error: 'full' } : { who: { role: 'screen' } };
    if (m.t !== 'join' || typeof m.token !== 'string' || !/^[\w-]{16,64}$/.test(m.token)) return { error: 'bad' };
    let p = s.people.find(p => p.token === m.token);
    if (!p) { if (s.people.length >= LIMIT.people) return { error: 'full' }; p = { i: s.next++, token: m.token, team: this.seat() }; s.people.push(p); this.save(); }
    return { who: { role: 'person', i: p.i } };
  }
  /* the smallest team */
  seat() { const n = Array(this.s.teams).fill(0), on = this.here(); for (const p of this.s.people) n[p.team] += on.has(p.i) ? 1 : .001; return n.indexOf(Math.min(...n)); }
  enter(c, now = Date.now()) {
    for (const x of this.conns()) if (x.id !== c.id && (c.who.role === 'host' && x.who?.role === 'host' || c.who.role === 'person' && x.who?.i === c.who.i)) { x.send({ t: 'error', error: 'moved' }); x.close(); } // the page that was opened last goes on
    c.send(this.state(c, now)); this.news(now);
  }
  left(now = Date.now()) { if (this.s) this.news(now); }

  act(c, m, now = Date.now()) {
    const s = this.s; if (!s || !c.who || c.who.role === 'screen') return;
    if (c.who.role === 'host') { if (m.t === 'end') return this.end(); if (!this.lead(m, now)) return; s.last = now; this.save(); return this.all(now); }
    const p = s.people.find(p => p.i === c.who.i), t = p?.team; if (!p) return;
    if (m.t === 'team' && s.step === 'wait' && int(m.team, 0, s.teams - 1)) { p.team = m.team; s.last = now; this.save(); return this.news(now); }
    if (m.t === 'name' && s.step === 'wait' && m.team === t) { this.name(t, m.name); s.last = now; this.save(); return this.all(now); }
    if (m.n !== s.n) return; // a late tap for the question before is dropped
    if (m.t === 'buzz' && s.step === 'buzz' && !s.out.includes(t)) { s.by = t; s.pick = null; s.step = 'pick'; s.at = now; }
    else if (m.t === 'pick' && int(m.o, 0, 9)) {
      if (s.step === 'pick' && s.by === t && s.pick == null && !s.no.includes(m.o)) s.pick = m.o; // the first tap of the team counts
      else if (s.step === 'all' || s.step === 'final' && s.bets[t] != null) s.picks[t] = m.o; else return;
    } else if (m.t === 'bet' && s.step === 'bet' && int(m.v, 0, this.most(t))) s.bets[t] = m.v;
    else return;
    s.last = now; this.save(); if (s.step === 'pick') return this.all(now);
    const mate = new Set(s.people.filter(x => x.team === t).map(x => x.i)); this.tell(w => w.role !== 'person' || mate.has(w.i), now);
  }
  /* '' brings back the name that the page gives. A name that another team has gets a number */
  name(t, v) { const n = clean(v), used = x => this.s.names.some((y, i) => i !== t && i < this.s.teams && y && y.toLowerCase() === x.toLowerCase()); let x = n; for (let k = 2; n && used(x); k++) x = `${[...n].slice(0, LIMIT.name - 2).join('')} ${k}`; this.s.names = Array.from({ length: TEAMS[1] }, (_, i) => i === t ? x : this.s.names[i] || ''); }
  /* what the instructor does. True when something changed */
  lead(m, now) {
    const s = this.s, shown = ['read', 'buzz', 'pick', 'all'].includes(s.step), team = int(m.team, 0, s.teams - 1);
    switch (m.t) {
      case 'set': if (s.step !== 'wait') return false;
        if (MODES.includes(m.mode)) s.mode = m.mode; if (typeof m.cost === 'boolean') s.cost = m.cost; if (typeof m.double === 'boolean') s.double = m.double;
        if (int(m.teams, ...TEAMS) && m.teams !== s.teams) { s.teams = m.teams; const on = this.here(); [...s.people].sort((a, b) => on.has(b.i) - on.has(a.i)).forEach((p, k) => { p.team = k % s.teams; }); } // everyone is dealt out again
        return true;
      case 'name': if (!team) return false; this.name(m.team, m.name); return true;
      case 'start': if (s.step !== 'wait' || !Array.isArray(m.board) || !int(m.board.length, ...CATS) || new Set(m.board).size !== m.board.length || !m.board.every(b => typeof b === 'string' && ID.test(b))) return false;
        s.draw = Array.isArray(m.draw) && m.draw.length === m.board.length * ROWS && m.draw.every(v => int(v, 0, 9)) ? m.draw : []; s.final = int(m.final, 0, 9) ? m.final : 0; s.board = m.board; s.step = 'board'; s.turn = Math.floor(this.dice() * s.teams); s.twice = s.double ? Math.floor(this.dice() * m.board.length) * ROWS + 2 + Math.floor(this.dice() * 3) : null; return true; // one hidden square of 300 or more counts double
      case 'open': if (s.step !== 'board' || !int(m.tile, 0, s.board.length * ROWS - 1) || s.done[m.tile] != null) return false;
        this.keep(); Object.assign(s, { tile: m.tile, n: s.n + 1, step: s.mode === 'all' ? 'all' : 'read', out: [], no: [], by: null, pick: null, picks: {}, right: null, at: now, sum: false }); return true;
      case 'buzzers': if (s.step !== 'read') return false; s.step = 'buzz'; s.at = now; return true;
      case 'give': if (!['read', 'buzz', 'pick'].includes(s.step) || !team || s.out.includes(m.team)) return false; this.keep(); Object.assign(s, { by: m.team, pick: null, step: 'pick', at: now }); return true; // for a raised hand, or a wrong buzz
      case 'judge': { // o: the answer of the team, or null when it gave none. ok: whether that is right
        if (s.step !== 'pick' || m.n !== s.n || typeof m.ok !== 'boolean') return false; s.pick = null; this.keep(); const t = s.by; // after an undo the team can answer again
        if (m.ok) { s.log.push([s.n, t, this.worth]); s.right = int(m.o, 0, 9) ? m.o : null; s.pick = s.right; s.done = { ...s.done, [s.tile]: t }; s.turn = t; s.step = 'answer'; return true; }
        if (s.cost) s.log.push([s.n, t, -this.worth]); s.out = [...s.out, t]; if (int(m.o, 0, 9)) s.no = [...s.no, m.o]; Object.assign(s, { by: null, pick: null, step: 'buzz', at: now }); return true;
      }
      case 'answer': { // the right answer is shown. right: which one it is
        if (!int(m.right, 0, 9) || !(shown || s.step === 'final')) return false; this.keep(); s.right = m.right;
        const won = Object.keys(s.picks).map(Number).filter(t => s.picks[t] === m.right).sort((a, b) => a - b);
        if (s.step === 'final') for (const [t, v] of Object.entries(s.bets)) s.log.push([s.n, +t, won.includes(+t) ? v : -v]);
        else { if (s.step === 'all') { for (const t of won) s.log.push([s.n, t, this.worth]); s.turn = (s.turn + 1) % s.teams; } s.done = { ...s.done, [s.tile]: !won.length ? -1 : won.length > 1 ? -3 : won[0] }; }
        s.by = null; s.step = 'answer'; return true;
      }
      case 'back': if (s.step !== 'answer' || s.tile == null) return false; s.back = null; s.step = 'board'; s.tile = null; return true;
      case 'skip': if (!shown) return false; this.keep(); s.log = s.log.filter(l => l[0] !== s.n); s.step = 'board'; s.done = { ...s.done, [s.tile]: -2 }; s.tile = null; return true; // nobody gains or loses
      case 'turn': if (s.step !== 'board' || !team) return false; s.turn = m.team; return true;
      case 'fix': if (s.step === 'wait' || !team || !int(m.by, -1000, 1000) || !m.by) return false; this.keep(); s.log.push([0, m.team, m.by]); return true;
      case 'undo': if (!s.back) return false; Object.assign(s, JSON.parse(s.back), { back: null, at: now }); return true;
      case 'sum': if (typeof m.on !== 'boolean' || s.step !== 'board') return false; s.sum = m.on; return true;
      case 'bet': if (s.step !== 'board') return false; this.keep(); Object.assign(s, { step: 'bet', n: s.n + 1, tile: null, out: [], no: [], by: null, pick: null, picks: {}, bets: {}, right: null, sum: false, at: now }); return true;
      case 'final': if (s.step !== 'bet') return false; s.step = 'final'; s.at = now; return true;
      case 'over': if (!['board', 'answer', 'bet'].includes(s.step)) return false; this.keep(); s.step = 'over'; return true;
      case 'again': if (s.step !== 'over') return false; Object.assign(s, this.fresh()); return true;
    }
    return false;
  }
  end() { for (const c of this.conns()) { c.send({ t: 'ended' }); c.close(); } this.s = null; this.store.clear(); return 'end'; }
  /* When the alarm rings: the time of the next one, or 0 when it is over */
  ring(now = Date.now()) { if (this.s && this.ends > now + 1000) return this.ends; this.end(); return 0; }
}
