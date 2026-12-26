/* 도장 쾅, 반려 휙(오늘의 규칙대로 서류 가르기): 화면과 상관없는 규칙 */
(root => {
  const TIME = 60, KID = ["dia", "koni", "ru"], NAME = { dia: "디아", koni: "코니", ru: "루" }, GA = { dia: "디아가", koni: "코니가", ru: "루가" }, KIND = ["휴가", "출장", "구입", "교육"], DAY = ["월", "화", "수", "목", "금"], MONEY = [1, 2, 3, 4, 6, 7, 8, 9];
  /* start: 처음 규칙 수. add: 규칙이 느는 때(초). free: 이때부터 '누구는 무조건 통과'. loss: 틀리면 깎이는 점수, late: 틀리면 날아가는 시간(초) */
  const LEVELS = { easy: { start: 1, add: [15, 34], free: 0, loss: 10, late: 1 }, normal: { start: 2, add: [15, 33], free: 0, loss: 20, late: 2 }, hard: { start: 3, add: [16, 32], free: 24, loss: 30, late: 3 } };
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  /* 규칙 하나 = 무엇이 있으면 반려인가. bad: 걸리는지, set: 걸리게 만들기 */
  const make = (id, any) => ({
    sign: () => ({ id, text: "서명 없으면 반려", bad: d => !d.sign, set: d => { d.sign = false; } }),
    clip: () => ({ id, text: "영수증 없으면 반려", bad: d => !d.clip, set: d => { d.clip = false; } }),
    stain: () => ({ id, text: "커피 자국 있으면 반려", bad: d => d.stain, set: d => { d.stain = true; } }),
    red: () => ({ id, text: "빨간 글씨면 반려", bad: d => d.red, set: d => { d.red = true; } }),
    money: () => ({ id, text: "5만 원 넘으면 반려", bad: d => d.money > 5, set: d => { d.money = any([6, 7, 8, 9]); } }),
    day: () => { const v = any(DAY); return { id, text: `${v}요일이면 반려`, bad: d => d.day === v, set: d => { d.day = v; } }; },
    kind: () => { const v = any(KIND); return { id, text: `${v} 서류면 반려`, bad: d => d.kind === v, set: d => { d.kind = v; } }; },
    kid: () => { const v = any(KID); return { id, who: v, text: `${GA[v]} 내면 반려`, bad: d => d.kid === v, set: d => { d.kid = v; } }; }
  })[id]();
  const IDS = ["sign", "clip", "stain", "red", "money", "day", "kind", "kid"];
  class Game {
    constructor(seed, level = "normal") {
      this.level = LEVELS[level] ? level : "normal"; this.lv = LEVELS[this.level]; this.rnd = rng(seed); this.any = L => L[Math.floor(this.rnd() * L.length)]; this.score = 0; this.streak = 0; this.best = 0; this.right = 0; this.wrong = 0; this.rules = []; this.free = null; this.n = 0; this.row = 0;
      /* 한 판에 쓸 규칙 순서를 미리 섞어 둔다. 어려움에서는 '누구 반려'와 '누구 통과'가 부딪히지 않게 kid 규칙을 뺀다 */
      this.pool = IDS.filter(k => k !== "kid" || !this.lv.free).map(k => [this.rnd(), k]).sort((a, b) => a[0] - b[0]).map(a => a[1]); for (let i = 0; i < this.lv.start; i++) this.more(); this.doc = this.deal();
    }
    more() { const r = make(this.pool[this.rules.length], this.any); this.rules.push(r); this.fresh = r.id; return r; }
    /* 지난 시간(초)에 맞게 규칙을 늘린다. 늘었으면 새 규칙을 돌려준다 */
    tick(t) {
      const want = this.lv.start + this.lv.add.filter(a => t >= a).length; if (this.rules.length < want) { const r = this.more(); this.doc = this.deal(); return r; }
      if (this.lv.free && !this.free && t >= this.lv.free) { const v = this.any(KID); this.free = { id: "free", who: v, text: `단, ${NAME[v]}는 무조건 통과` }; this.fresh = "free"; this.doc = this.deal(); return this.free; } return null;
    }
    bad(d) { return this.free && d.kid === this.free.who ? null : this.rules.find(r => r.bad(d)) || null; }
    raw() { const r = this.rnd; return { kind: this.any(KIND), day: this.any(DAY), money: this.any(MONEY), sign: r() < .72, clip: r() < .72, stain: r() < .25, red: r() < .25, kid: this.any(KID) }; }
    deal() {
      /* 통과와 반려가 반반. 같은 답이 네 번 넘게 이어지지 않게. 반려는 되도록 규칙 하나에만 걸리게 */
      let pass = this.rnd() < .5; if (this.row >= 3) pass = false; if (this.row <= -3) pass = true; let d, k = 0;
      do { d = this.raw(); if (++k > 400) break; if (this.rules.some(r => r.bad(d))) continue; if (!pass) { const r = this.rnd() < .45 ? this.rules[this.rules.length - 1] : this.any(this.rules); r.set(d); } else if (this.free && this.rnd() < .5) { d.kid = this.free.who; this.any(this.rules).set(d); } } while (!!this.bad(d) === pass || (k < 200 && !this.free && !pass && this.rules.filter(r => r.bad(d)).length !== 1));
      d.pass = !this.bad(d); this.row = d.pass ? Math.max(1, this.row + 1) : Math.min(-1, this.row - 1); d.no = ++this.n; return d;
    }
    /* pass: 도장을 찍었는지. 맞으면 {ok, got}, 틀리면 {ok: false, why} */
    judge(pass) {
      const d = this.doc, ok = pass === d.pass; let got = 0; if (ok) { this.streak++; this.best = Math.max(this.best, this.streak); this.right++; got = 10 + Math.min(this.streak - 1, 10); this.score += got; } else { this.streak = 0; this.wrong++; this.score = Math.max(0, this.score - this.lv.loss); }
      const why = this.bad(d); this.doc = this.deal(); return { ok, got, doc: d, streak: this.streak, why: why && why.text };
    }
  }
  root.PASS = { TIME, LEVELS, KID, NAME, KIND, DAY, IDS, make, Game };
})(typeof window !== "undefined" ? window : globalThis);
