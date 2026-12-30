/*
  폭탄 받아라!의 규칙과 문제. 화면(play-bomb.html)과 떼어 놓아 node 시험에서도 같이 씁니다.
  폭탄을 든 사람의 기기가 그 폭탄의 시계를 맡는다. 넘기면 남은 시간까지 함께 넘어간다(심판이 따로 없다).
  든 사람이 나가거나 끊기면 줄에서 가장 앞에 있는 사람(lead)이 대신 터뜨리거나 넘긴다. 로봇의 폭탄도 lead 가 맡는다.
*/
(root => {
  const make = s => { let a = s >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const mix = (L, r) => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [L[i], L[k]] = [L[k], L[i]]; } return L; }, one = (L, r) => L[Math.floor(r() * L.length)];

  /* fuse: 심지 길이(초), bot: 로봇이 푸는 데 걸리는 시간(초), miss: 로봇이 틀리는 비율, turn: 도는 방향이 바뀔 확률, dud: 불발탄, ice: 틀리면 굳는 시간(ms) */
  const LV = {
    easy: { fuse: [12, 22], bot: 3.1, miss: .2, turn: .05, dud: .16, ice: 800 },
    normal: { fuse: [10, 19], bot: 2.3, miss: .13, turn: .1, dud: .12, ice: 1100 },
    hard: { fuse: [8, 15], bot: 1.75, miss: .09, turn: .16, dud: .1, ice: 1400 }
  };
  const HP = 2, TOP = 3, CHAIN = 3, PICK = 3200, REST = 2300, GO = 1500, LATE = 2600; /* CHAIN: 이만큼 연달아 맞히면 골라 던지기. PICK: 고를 시간. REST: 터진 뒤 쉬는 시간. LATE: 이만큼 소식이 없으면 대신 터뜨린다 */

  /* 앉는 차례. 기기마다 똑같아야 해서 번호로 줄 세운 뒤 섞는다. 팀전은 옆에 되도록 다른 팀이 앉는다 */
  const seat = (L, seed) => { const r = make(seed ^ 0x5bd1), A = mix([...L].sort((a, b) => a.id < b.id ? -1 : 1), r); if (A[0].team === undefined) return A; const G = new Map(); A.forEach(p => { if (!G.has(p.team)) G.set(p.team, []); G.get(p.team).push(p); }); const Q = [...G.values()].sort((a, b) => b.length - a.length), out = []; while (out.length < A.length) Q.forEach(q => { if (q.length) out.push(q.shift()); }); return out; };

  class Ring {
    /* P: 앉은 차례대로 {id, nick, kid, team, me, bot}. send(o): 남에게 알리기. say(무엇, 내용): 화면에 알리기 */
    constructor({ P, lv = "normal", seed = 1, solo = false, send = () => {}, say = () => {}, rnd = Math.random, now = 0 }) {
      Object.assign(this, { lv, L: LV[lv], solo, send, say, rnd, round: 1, booms: 0, over: false, score: 0, chain: 0, best: 0, passes: 0, seed: make(seed ^ 0x9e37), t: now, won: false, pick: null, first: seed });
      this.P = P.map((p, i) => ({ ...p, i, hp: p.bot ? 1 : solo ? TOP : HP, gone: false, ice: 0, at: 0 })); this.me = this.P.find(p => p.me); this.N = this.P.length; this.B = [];
      const n = this.N, r = this.seed, a = Math.floor(r() * n); this.lay(0, a, 1, now + GO, this.fuse(r)); if (n > 5) this.lay(1, (a + (n >> 1)) % n, 1, now + GO + 900, this.fuse(r) * 1.15);
    }
    /* 터질수록 심지가 짧아진다 */
    fuse(r = this.rnd) { const [a, b] = this.L.fuse, k = this.solo ? Math.max(.3, .74 - .08 * (this.round - 1)) : Math.max(.55, .96 ** this.booms); return (a + (b - a) * r()) * k * 1000; }
    lay(b, at, dir, go, left, n = 1) { this.B[b] = { b, n, at, dir, go, end: go + left, from: go, len: left, hot: true, got: go, ask: 0, think: 0, seen: go }; }
    on(p) { return p.hp > 0 && !p.gone; }
    get live() { return this.P.filter(p => this.on(p)); }
    get sides() { return new Set(this.live.map(p => p.team === undefined ? p.id : p.team)).size; }
    get lead() { return this.P.find(p => !p.bot && !p.gone); }
    /* 이 폭탄을 내 기기가 맡고 있나 */
    mine(B) { const h = this.P[B.at]; return this.on(h) && !h.bot ? !!h.me : this.lead === this.me; }
    get held() { return this.on(this.me) ? this.B.filter(B => B.hot && B.at === this.me.i && this.t >= B.go).sort((a, b) => a.end - b.end)[0] || null : null; }
    /* at 에서 dir 쪽으로 다음 사람. 이미 폭탄을 든 사람은 건너뛴다 */
    next(at, dir, skip = null) { const free = p => this.on(p) && p.i !== at, busy = p => this.B.some(o => o !== skip && o.hot && o.at === p.i); for (const ok of [p => free(p) && !busy(p), free]) for (let k = 1; k < this.N; k++) { const p = this.P[((at + dir * k) % this.N + this.N) % this.N]; if (ok(p)) return p.i; } return at; }
    /* 나한테 오려면 몇 명 남았나(0: 지금 나) */
    gap(B = this.B[0]) { if (!B || !this.on(this.me)) return -1; let k = 0, at = B.at; while (at !== this.me.i && k < 9) { at = this.next(at, B.dir, B); k++; } return k; }
    heat(B, t = this.t) { return Math.max(0, Math.min(1, (t - B.from) / Math.max(1, B.end - B.from))); } /* 0~1. 화면은 이것으로 째깍 소리의 빠르기만 바꾼다. 남은 시간은 안 보여 준다 */

    /* ── 하는 일 ── */
    give(B, to, how, quick = false) {
      const t = this.t, h = this.P[B.at]; let dir = B.dir, turn = false; if (how === "side") { if (this.live.length > 2 && this.rnd() < this.L.turn) { dir = -dir; turn = true; } to = this.next(B.at, dir, B); }
      if (to === B.at || !this.on(this.P[to])) to = this.next(B.at, dir, B); const o = { k: "p", b: B.b, n: B.n + 1, f: B.at, to, left: Math.round(B.end - t), len: Math.round(B.end - B.from), dir, how, turn: turn ? 1 : 0, q: quick ? 1 : 0 }; this.send(o); this.pass(B, o, h);
    }
    pass(B, o, h) { if (o.f !== o.to) { const p = this.P[o.f]; p.gave = (p.gave || 0) + 1; if (o.how === "throw") p.threw = (p.threw || 0) + 1; } B.n = o.n; B.dir = o.dir; B.at = o.to; B.end = this.t + o.left; B.from = B.end - o.len; B.got = this.t; B.think = 0; B.seen = this.t; if (h) h.at = this.t; this.say("pass", { B, from: this.P[o.f], to: this.P[o.to], how: o.how, turn: !!o.turn, quick: !!o.q }); }
    blow(B) {
      const t = this.t, h = this.P[B.at], dud = !B.dudded && this.rnd() < this.L.dud, hp = this.P.map(p => p.hp); if (!dud) hp[h.i] = Math.max(0, hp[h.i] - 1); const ok = p => hp[p.i] > 0 && !p.gone, n = this.P.filter(ok).length, stay = this.on(h) && hp[h.i] > 0;
      /* 폭탄이 두 개였어도 넷만 남으면 하나로. 둘이 한꺼번에 터져도 하나는 남게 늘 둘째 것을 거둔다 */ const hot = B.b === 0 || n > 4; let to = h.i; if (!stay) { h.hp = 0; to = this.next(h.i, B.dir, B); }
      const o = { k: "b", b: B.b, n: B.n + 1, f: h.i, dud: dud ? 1 : 0, hp, to, left: Math.round(this.fuse()), dir: B.dir, hot: hot ? 1 : 0, c: this.booms + 1 }; h.hp = this.P[h.i].hp; this.send(o); this.boom(B, o);
    }
    boom(B, o) {
      const h = this.P[o.f]; if (!o.dud && !this.P.some(p => p.pop1)) h.pop1 = 1; this.booms = Math.max(this.booms, o.c); this.P.forEach((p, i) => { p.hp = Math.min(p.hp, o.hp[i]); }); B.n = o.n; B.dir = o.dir; B.at = o.to; B.hot = !!o.hot; B.go = this.t + REST; B.from = B.go; B.end = B.go + o.left; B.got = B.go; B.think = 0; B.seen = B.go; B.dudded = !!o.dud; if (h.me) this.chain = 0; this.pick = null;
      if (this.on(this.me)) { if (o.dud) { if (h.me) this.add(30, "candy"); } else if (!h.me) this.add(this.solo ? 50 : 100, "live"); } this.say("boom", { B, who: h, dud: !!o.dud, out: h.hp < 1 }); this.check();
    }
    add(n, why) { this.score += n; this.say("score", { n, why }); }
    check() {
      if (this.over) return; const L = this.live; if (this.solo) { if (!this.on(this.me)) this.end(); else if (L.length < 2) this.fresh(); return; }
      if (this.sides < 2 || !L.some(p => !p.bot)) { if (this.on(this.me)) this.add(300, "win"); this.end(); }
    }
    end() { this.over = true; this.last = 3; this.ring = this.t + 350; /* 마지막 펑을 놓친 사람이 혼자 남지 않게 끝난 모습을 몇 번 더 알린다 */ this.pick = null; this.won = this.on(this.me); this.B.forEach(B => { B.hot = false; }); this.say("over", { L: this.live }); }
    /* 혼자 할 때: 로봇이 다 떨어지면 더 빠른 로봇이 들어온다 */
    fresh() { this.add(150 + 50 * this.round, "round"); this.round++; const up = this.me.hp < TOP && this.round < 4; if (up) this.me.hp++; this.P.forEach(p => { if (p.bot) p.hp = 1; }); const a = this.next(this.me.i, 1); this.lay(0, a, 1, this.t + REST + 1300, this.fuse(), this.B[0].n + 1); this.say("round", { n: this.round, up }); }

    /* 내가 문제를 풀었다. sec: 걸린 시간 */
    answer(ok, sec) {
      const B = this.held; if (!B || this.over || this.t < this.me.ice || this.pick) return ""; if (!ok) { this.chain = 0; this.me.ice = this.t + this.L.ice; this.say("ice", { B }); return "ice"; }
      this.chain++; this.passes++; this.best = Math.max(this.best, this.chain); const quick = sec < 1.6, close = B.end - this.t < 1100; this.add(10 + (quick ? 5 : 0) + (close ? 15 : 0), close ? "close" : quick ? "quick" : "ok");
      if (this.chain % CHAIN === 0 && this.live.length > 2) { this.pick = { B, till: this.t + PICK }; this.say("pick", { B }); return "pick"; } if (!this.solo && this.chain % CHAIN === 0) { B.end = Math.max(this.t + 1500, B.end - 2500); this.give(B, B.at, "cut", quick); return "go"; } /* 둘만 남으면 골라 던질 사람이 없으니 심지를 자른다 */ this.give(B, 0, "side", quick); return "go";
    }
    throw(i) { const k = this.pick; if (!k || k.B.at !== this.me.i || i === this.me.i || !this.on(this.P[i])) return false; this.pick = null; this.give(k.B, i, "throw"); return true; }
    smoke(i) { const p = this.P[i]; if (this.on(this.me) || !p || !this.on(p) || this.t - (p.fogAt || -1e9) < 5000) return false; this.send({ k: "s", to: i }); this.fog(p, this.me); return true; }
    fog(p, by) { if (this.t - (p.fogAt || -1e9) < 5000) return; p.fogAt = this.t; /* 연막은 한 사람에게 겹치지 않는다 */ this.B.forEach(B => { if (B.at === p.i && p.bot) B.think += 1500; }); this.say("smoke", { to: p, by }); }

    /* 시계. t: ms */
    tick(t) {
      this.t = t; if (this.over) { if (!this.solo && this.last > 0 && t > this.ring && (this.won || this.lead === this.me)) { this.last--; this.ring = t + 650; const B = this.B[0]; this.send({ k: "h", b: 0, n: B.n, at: B.at, left: 1000, len: 1000, dir: B.dir, hp: this.P.map(p => p.hp), c: this.booms }); } return; } for (const B of this.B) {
        if (!B.hot || t < B.go) continue; const h = this.P[B.at], mine = this.mine(B);
        if (!this.on(h)) { if (mine) { if (this.live.length) this.give(B, 0, "side"); } continue; } /* 든 사람이 나갔다 */
        if (!mine) { if (t > B.end + LATE && this.lead === this.me) this.blow(B); continue; }
        if (t >= B.end) { this.blow(B); if (this.over) return; continue; }
        if (h.bot) { if (!B.think) B.think = t + this.wit(); else if (t >= B.think) { h.run = (h.run || 0) + 1; const L = this.live.filter(p => p !== h); if (h.run % 4 === 0 && L.length > 1) this.give(B, (this.solo && this.rnd() < .4 ? this.me : one(L, this.rnd)).i, "throw"); else this.give(B, 0, "side"); if (this.over) return; } }
        else if (this.pick && this.pick.B === B && t > this.pick.till) { this.pick = null; this.give(B, 0, "side"); }
        if (t - B.seen > 2500) { B.seen = t; this.send({ k: "h", b: B.b, n: B.n, at: B.at, left: Math.round(B.end - t), len: Math.round(B.end - B.from), dir: B.dir, hp: this.P.map(p => p.hp), c: this.booms }); }
      }
    }
    wit() { const k = this.solo ? .93 ** (this.round - 1) : 1, w = this.L.bot * k * (.65 + this.rnd() * .75); return (w + (this.rnd() < this.L.miss ? this.L.ice / 1000 + w * .7 : 0)) * 1000; }

    /* 남이 알려 온 것. 규칙에 안 맞는 것은 버린다 */
    hear(id, o) {
      const s = this.P.find(p => p.id === id), int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, I = v => int(v, 0, this.N - 1); if (!s || s.me || this.over || !o) return; if (s.gone && o.k !== "s") s.gone = false; if (o.k === "s") { if (I(o.to) && !this.on(s) && !(this.t - (s.fogged || -1e9) < 3000)) { s.fogged = this.t; this.fog(this.P[o.to], s); } return; }
      const B = int(o.b, 0, 1) && this.B[o.b]; if (!B || !int(o.n, 1, 1e6) || !int(o.left, -9000, 60000) || ![1, -1].includes(o.dir)) return; const HPs = L => Array.isArray(L) && L.length === this.N && L.every(v => int(v, 0, TOP));
      if (o.k === "p") { if (o.n <= B.n && !(o.n === B.n && o.f < B.at && !this.mine(B)) || !I(o.f) || !I(o.to) || !int(o.len, 1, 90000)) return; if (this.pick && this.pick.B === B) this.pick = null; B.hot = true; this.pass(B, o, this.P[o.f]); }
      else if (o.k === "b") { if (o.n <= B.n || !I(o.f) || !I(o.to) || !HPs(o.hp) || !int(o.c, 0, 99)) return; B.at = o.f; this.boom(B, o); }
      else if (o.k === "h") { if (!I(o.at) || !HPs(o.hp) || !int(o.len, 1, 90000) || !int(o.c, 0, 99)) return; if (o.n > B.n || o.n === B.n && o.at !== B.at && o.at < B.at) { B.n = o.n; B.at = o.at; B.dir = o.dir; B.hot = true; B.go = Math.min(B.go, this.t); B.got = this.t; this.say("sync", { B }); } if (o.n === B.n && o.at === B.at) { B.end = this.t + o.left; B.from = B.end - o.len; } let cut = false; this.P.forEach((p, i) => { if (o.hp[i] < p.hp) { p.hp = o.hp[i]; cut = true; } }); this.booms = Math.max(this.booms, o.c); if (cut) { this.say("sync", { B }); this.check(); } }
    }
    /* 사람이 나갔다(또는 돌아왔다) */
    leave(id, gone) { const p = this.P.find(q => q.id === id); if (!p || p.me || p.gone === gone || this.over) return; p.gone = gone; this.say(gone ? "leave" : "back", { who: p }); if (gone) this.check(); }
  }

  /* ── 문제 ── 1초면 풀 수 있는 것들. {k, ask(설명, <b>는 강조), show(보여 줄 것), opts(고를 것), ans(몇 번째)} */
  const COLOR = [["빨강", "#e3301b"], ["파랑", "#2f6fd6"], ["초록", "#1f9d4d"], ["노랑", "#d99a00"], ["보라", "#8a3fc4"]], HAND = ["가위", "바위", "보"], ARROW = ["↑", "←", "→", "↓"], CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
  const cho = s => [...s].map(c => { const n = c.charCodeAt(0) - 44032; return n < 0 || n > 11171 ? c : CHO[Math.floor(n / 588)]; }).join("");
  const WORD = ["커피믹스", "점심시간", "월급봉투", "퇴근시간", "회의자료", "엘리베이터", "칼국수", "막국수", "닭갈비", "붕어빵", "감자전", "떡볶이", "김치찌개", "된장찌개", "삼겹살", "비빔밥", "복사기", "프린터", "계산기", "마우스", "키보드", "모니터", "포스트잇", "형광펜", "스테이플러", "휴게실", "주차장", "소양강", "공지천", "의암호", "남이섬", "텀블러", "슬리퍼", "손난로", "선풍기", "가습기", "주말여행", "오전반차", "연차휴가", "출근도장", "송영차", "도시락", "경로식당", "자원봉사", "월요일", "금요일"];
  const RUN = [["월", "화", "수", "목", "금", "토", "일"], ["가", "나", "다", "라", "마", "바", "사", "아"], ["도", "레", "미", "파", "솔", "라", "시"], ["1", "2", "3", "4", "5", "6", "7", "8"], ["2", "4", "6", "8", "10", "12", "14"], ["10", "20", "30", "40", "50", "60"], ["봄", "여름", "가을", "겨울"], ["하나", "둘", "셋", "넷", "다섯", "여섯", "일곱"], ["사원", "대리", "과장", "부장", "관장"]];
  const FACE = ["웃음", "별눈", "메롱", "버럭", "썩소", "배꼽웃음", "눈물폭포", "턱빠짐"];
  const MENU = { easy: ["sum", "more", "odd", "big", "next", "rps"], normal: ["color", "rps", "sum", "more", "cho", "arrow", "odd", "big", "next"], hard: ["color", "color", "rps", "sum", "more", "cho", "arrow", "arrow", "odd", "big", "next"] };
  const near = (v, r, wide = 3) => { const S = new Set([v]); while (S.size < 3) { const d = 1 + Math.floor(r() * wide), w = v + (r() < .5 ? d : -d); if (w >= 0) S.add(w); } return mix([...S], r); };
  const ASK = {
    color(lv, r) { const n = lv === "hard" ? 4 : 3, C = mix(COLOR, r).slice(0, n), ink = C[0], word = C[1], O = mix(C, r); /* 글자는 word, 칠한 색은 ink */ return { ask: lv === "hard" ? "칠한 색의 <b>이름</b>은?" : "글자 말고 <b>색깔</b>!", show: { t: "word", s: word[0], c: ink[1] }, opts: O.map((c, i) => ({ s: c[0] })), ans: O.indexOf(ink) }; },
    rps(lv, r) { const h = Math.floor(r() * 3), lose = lv === "easy" ? false : lv === "normal" ? true : r() < .5; return { ask: lose ? "가위바위보 <b>져라!</b>" : "가위바위보 <b>이겨라!</b>", show: { t: "hand", i: h }, opts: HAND.map((s, i) => ({ s, hand: i })), ans: (h + (lose ? 2 : 1)) % 3 }; },
    sum(lv, r) { const [a, b, m] = lv === "easy" ? [1 + r() * 5 | 0, 1 + r() * 5 | 0, 0] : lv === "normal" ? [3 + r() * 7 | 0, 2 + r() * 8 | 0, 0] : [11 + r() * 14 | 0, 3 + r() * 7 | 0, r() < .5], v = m ? a - b : a + b, O = near(v, r, lv === "easy" ? 2 : 3); return { ask: "얼른 <b>계산!</b>", show: { t: "word", s: `${a} ${m ? "-" : "+"} ${b}` }, opts: O.map(s => ({ s: String(s) })), ans: O.indexOf(v) }; },
    more(lv, r) { const few = lv === "hard" && r() < .5, a = 3 + Math.floor(r() * (lv === "easy" ? 4 : 6)), d = lv === "easy" ? 3 : lv === "normal" || a > 5 ? 2 : 1, b = a + d + Math.floor(r() * 2), s = r() < .5; return { ask: few ? "더 <b>적은</b> 쪽!" : "더 <b>많은</b> 쪽!", show: null, opts: [s ? a : b, s ? b : a].map(n => ({ dots: n })), ans: +(s !== few) }; },
    cho(lv, r) { const w = one(WORD, r), c = cho(w), S = WORD.filter(x => x !== w && cho(x) !== c), same = S.filter(x => x.length === w.length), close = same.filter(x => cho(x)[0] === c[0] || cho(x).slice(-1) === c.slice(-1)), O = [w]; for (const x of [...(lv === "hard" ? mix(close, r) : []), ...mix(same, r), ...mix(S, r)]) if (O.length < 3 && !O.includes(x)) O.push(x); const M = mix(O, r); return { ask: "이 <b>초성</b>은?", show: { t: "word", s: c }, opts: M.map(s => ({ s })), ans: M.indexOf(w) }; },
    arrow(lv, r) { const i = Math.floor(r() * 4), back = lv === "normal" || r() < .6; return { ask: back ? "화살표 <b>반대로!</b>" : "화살표 <b>그대로!</b>", show: { t: "arrow", i }, opts: ARROW.map((s, k) => ({ arrow: k })), ans: back ? 3 - i : i }; },
    odd(lv, r) { const K = ["dia", "koni", "ru"], n = 4, at = Math.floor(r() * n), [f, g] = mix(FACE, r), [k, q] = mix(K, r); return { ask: "혼자 <b>다른</b> 얼굴!", show: null, opts: Array.from({ length: n }, (_, i) => ({ face: lv === "easy" ? [i === at ? q : k, f] : [k, i === at ? g : f] })), ans: at }; },
    big(lv, r) { const low = lv === "hard" && r() < .5, top = lv === "easy" ? 20 : 99, S = new Set(); while (S.size < 3) S.add(1 + Math.floor(r() * top)); const O = [...S], v = low ? Math.min(...O) : Math.max(...O); return { ask: low ? "제일 <b>작은</b> 수!" : "제일 <b>큰</b> 수!", show: null, opts: O.map(s => ({ s: String(s) })), ans: O.indexOf(v) }; },
    next(lv, r) { const L = one(RUN, r), back = lv === "hard" && r() < .5, A = back ? [...L].reverse() : L, i = Math.floor(r() * (A.length - 3)), v = A[i + 3], O = [v]; for (const x of mix(A, r)) if (O.length < 3 && !A.slice(i, i + 4).includes(x)) O.push(x); for (const x of mix(A.slice(i, i + 3), r)) if (O.length < 3) O.push(x); const M = mix(O, r); return { ask: "<b>다음</b>은?", show: { t: "run", L: A.slice(i, i + 3) }, opts: M.map(s => ({ s })), ans: M.indexOf(v) }; }
  };
  /* 방금 나온 종류는 바로 또 나오지 않는다 */
  const quiz = (lv, r = Math.random, was = []) => { const k = one(MENU[lv].filter(a => !was.slice(-2).includes(a)), r); return { k, ...ASK[k](lv, r) }; };
  root.BOMB = { Ring, seat, quiz, make, mix, LV, HP, TOP, CHAIN, REST, GO, PICK, MENU, cho };
})(typeof window !== "undefined" ? window : globalThis);
