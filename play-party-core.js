/*
  다 같이 하는 게임(라이어, 그림 맞히기)의 차례 맞추기. 화면과 떼어 놓아 node 시험에서도 같이 씁니다.
  줄에서 맨 앞에 있는 사람(lead)의 기기가 차례를 넘긴다. 차례를 알리는 글에는 그때까지의 모든 것(점수까지)이 다 들어 있어서, 소식 하나를 놓쳐도 다음 소식으로 맞춰진다.
  두 사람이 따로 차례를 넘겼다가 다시 만나도(인터넷이 끊겼다 붙었을 때) 이미 딴 점수는 줄지 않는다.
  내 인터넷이 끊긴 동안(off)에는 차례를 넘기지 않는다. 이어지면 지금 어디인지 먼저 묻고(hi) 잠깐 듣기만 한다. 그래야 돌아온 사람이 남들 문제를 바꾸지 않는다.
  lead 가 나가거나 말이 없으면 다음 사람이 이어받는다. 낸 것(한마디, 표, 답)이 lead 에게 안 닿았으면 다시 보낸다.
*/
(root => {
  const make = s => { let a = s >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const mix = (L, r) => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [L[i], L[k]] = [L[k], L[i]]; } return L; }, int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  const BEAT = 2500, SLOW = 2600; /* BEAT: 지금 차례를 이만큼마다 다시 알린다. SLOW: lead 가 이만큼 늦으면 다음 사람이 넘긴다 */
  class Party {
    constructor({ P, lv = "normal", seed = 1, send = () => {}, say = () => {}, off = () => false, now = 0 }) { Object.assign(this, { lv, seed, send, say, off, cut: false, t: now, t0: now, n: 0, k: "", d: {}, by: 99, IN: new Map(), late: [], over: false, end: now + 2400, from: now, len: 2400, beat: now, full: 0, nap: 0 }); this.P = [...P].sort((a, b) => a.id < b.id ? -1 : 1).map((p, i) => ({ ...p, i, gone: false, pt: 0 })); this.N = this.P.length; this.me = this.P.find(p => p.me); }
    get here() { return this.P.filter(p => !p.gone); }
    get lead() { return this.here[0]; }
    get score() { return this.me.pt; }
    left(t = this.t) { return Math.max(0, this.end - t); }
    /* 다음 차례로. d 에는 이 차례를 그리는 데 드는 것이 모두 들어간다 */
    move(k, ms, d = {}) { const o = { k: "ph", n: this.n + 1, p: k, left: ms, len: ms, d, pt: this.P.map(p => p.pt) }; this.send(o); this.turn(o, this.me.i); }
    turn(o, by, keep = false) {
      this.n = o.n; this.k = o.p; this.d = o.d; this.len = o.len; this.end = this.t + o.left; this.from = this.end - o.len; this.by = by; this.full = 0; this.beat = this.t; if (!keep) this.IN = new Map(); this.P.forEach((p, i) => { p.pt = Math.max(p.pt, o.pt[i]); }); if (o.p === "over") this.over = true;
      if (this.enter) this.enter(keep); this.say("phase", { k: this.k, keep }); const L = this.late; this.late = []; L.forEach(([id, q]) => { if (q.n >= this.n) this.hear(id, q); });
    }
    /* 지금 차례를 알린다 */
    tell() { this.beat = this.t; this.send({ k: "ph", n: this.n, p: this.k, left: Math.round(this.end - this.t), len: this.len, d: this.d, pt: this.P.map(p => p.pt), got: this.got() }); }
    /* 내가 낸 것 */
    put(v) { if (this.over || !this.ok(this.me.i, v)) return false; this.send({ k: "in", n: this.n, v, pt: this.me.pt }); this.take(this.me.i, v); return true; }
    /* 같은 차례를 다시 들었을 때 내용도 같은지. 다르면 낸 것을 비우고 새로 받는다 */
    same() { return true; }
    take(i, v) { this.IN.set(i, v); this.say("in", { p: this.P[i], v }); }
    got() { return [...this.IN.keys()]; }
    all(L = this.here) { return L.every(p => this.IN.has(p.i)); }
    tick(t) {
      if (this.off()) { this.t = t; this.cut = true; return; } if (this.cut || t - this.t > 1500) { this.nap = t + (this.cut ? 2000 : 800); this.cut = false; if (this.k && !this.over) this.send({ k: "hi", n: this.n }); } this.t = t; if (this.over || t < this.nap) return; /* 끊겼거나 굳었다가 깨어나면 그동안의 소식부터 듣는다 */ const at = this.here.indexOf(this.me), act = at === 0 || t > this.end + SLOW + at * 1300; if (!act) return; if (!this.k) { this.step(); return; } if (this.done()) this.full = this.full || t; else this.full = 0;
      if (t >= this.end || this.full && t - this.full > 800) this.step(); else if (t - this.beat > BEAT) this.tell();
    }
    hear(id, o) {
      const s = this.P.find(p => p.id === id); if (!s || s.me || this.over || !o) return; if (s.gone) this.leave(id, false);
      if (o.k === "in") { if (o.n <= this.n && int(o.pt, 0, 99999)) s.pt = Math.max(s.pt, o.pt); if (o.n === this.n) { if (this.ok(s.i, o.v)) this.take(s.i, o.v); } else if (o.n > this.n && this.late.length < 60) this.late.push([id, o]); return; }
      if (o.k === "hi") { if (this.k && int(o.n, 0, this.n) && this.here.find(p => p !== s) === this.me) this.tell(); return; } /* 돌아온 사람에게는 맨 앞 한 사람이 대답한다 */
      if (o.k !== "ph") { this.other(s, o); return; }
      if (!int(o.n, 1, 999) || !int(o.left, -20000, 120000) || !int(o.len, 1, 120000) || !Array.isArray(o.pt) || o.pt.length !== this.N || !o.pt.every(v => int(v, 0, 99999)) || !o.d || !this.KINDS.includes(o.p) || !this.fit(o.p, o.d) || o.n > (this.t - this.t0) / 700 + 6) return; /* 한 차례는 아무리 빨라도 0.8초. 그보다 앞선 소식은 엉터리다 */
      if (o.n > this.n || o.n === this.n && s.i < this.by) this.turn(o, s.i, o.n === this.n && o.p === this.k && this.same(o.d)); else if (o.n === this.n && s.i === this.by && Math.abs(this.t + o.left - this.end) > 350) { this.end = this.t + o.left; this.from = this.end - o.len; }
      if (o.n === this.n && o.p === this.k && Array.isArray(o.got) && !o.got.includes(this.me.i)) this.again();
    }
    again() { if (this.IN.has(this.me.i)) this.send({ k: "in", n: this.n, v: this.IN.get(this.me.i), pt: this.me.pt }); }
    other() { /* 게임마다 */ }
    leave(id, gone) { const p = this.P.find(q => q.id === id); if (!p || p.me || p.gone === gone || this.over) return; p.gone = gone; this.say(gone ? "leave" : "back", { who: p }); }
  }
  root.PARTY = { Party, make, mix, int };
})(typeof window !== "undefined" ? window : globalThis);
