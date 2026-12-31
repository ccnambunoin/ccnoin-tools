/*
  그림 맞히기!의 규칙과 낱말. 차례는 play-party-core.js 가 맞춘다.
  한 명이 그리고 나머지가 맞힌다. 그림은 사진이 아니라 선을 이루는 점의 숫자로만 보낸다(가볍다). 돌아가며 그리고, 마지막에 전시회에서 제일 마음에 드는 그림을 뽑는다.
*/
(root => {
  const { Party, make, mix, int } = root.PARTY;
  /* | 뒤는 같은 답으로 쳐 주는 말 */
  const W = {
    easy: "고양이|야옹이/강아지|개|멍멍이/토끼/코끼리/기린/나비/거북이|거북/물고기|생선/펭귄/달팽이/사과/바나나/수박/포도/당근/아이스크림/케이크|케익|케잌|생일케이크/햄버거/피자/달걀프라이|계란프라이|달걀후라이|계란후라이|계란|달걀|후라이|프라이/우산/안경/모자/신발|구두|운동화/양말/가위/열쇠/시계|손목시계|벽시계/전화기|전화|휴대폰|핸드폰|스마트폰/텔레비전|티비|tv|테레비|텔레비젼|티브이|티뷔/자동차|차|승용차/버스/자전거/비행기/기차|열차|ktx/배|돛단배|보트|요트/집/나무/꽃/선인장/해|태양|해님|햇님/달|초승달|달님|반달|보름달/별/구름/무지개/눈사람/산/하트|사랑/풍선/선물|선물상자/촛불|초|양초/의자/컵|머그컵|잔|찻잔|커피잔/숟가락|수저|숫가락|스푼/칫솔|치솔/빗자루/사다리/망치/북|드럼/기타",
    normal: "붕어빵/떡볶이|떡볶기|떡복이|떡뽁이/김밥/닭갈비/막국수/커피|커피잔/라면/정수기/계산기/노트북|컴퓨터/마우스/키보드/선풍기/에어컨|에어콘/우체통|우편함/신호등/소화기/엘리베이터|엘레베이터|승강기|엘베/횡단보도|건널목/주차장/놀이터/미끄럼틀|미끄럼/그네/낙하산/로켓|로케트|우주선/우주인|우주비행사/잠수함/등대/무인도|섬/캠핑|텐트/낚시|낚시꾼/수영/줄넘기/축구|축구공/농구|농구공/볼링|볼링공/스키/썰매|눈썰매/산타|산타할아버지|산타클로스/루돌프/허수아비/유령|귀신/공룡/로봇|로보트/인어공주|인어/마술사|마술|마법사/경찰차|순찰차/소방차/구급차|앰뷸런스|응급차|엠뷸런스|119/택배|택배상자|상자|박스/도장/도시락/돋보기/확성기|메가폰|스피커/카메라|사진기/지도/보물상자|보물/왕관/방귀|방구/재채기|제채기|에취/하품/샤워|목욕/양치질|양치|이닦기|칫솔질/빨래|빨랫줄/세탁기/냉장고/벚꽃/단풍잎|단풍|낙엽/고드름/불꽃놀이|폭죽|불꽃/회전목마/롤러코스터/바이킹/솜사탕",
    hard: "고양이 앞에 쥐|고양이 앞의 쥐/칼퇴|칼퇴근|정시퇴근|퇴근/야근/회식/지각/연차|휴가/월급날|월급|급여/출근길|출근/점심시간|점심/결재|결제|서명/회의|미팅/닭 쫓던 개|닭 쫓던 개 지붕 쳐다본다/승진|진급/낮잠/다이어트/치통|충치/감기/늦잠/지하철|전철/만원버스/소나기/태풍|회오리/해돋이|일출|해맞이/첫눈/김장/이사/분리수거|재활용|분리배출/층간소음/장보기/잔소리/짝사랑/데이트/결혼식|결혼/돌잔치/소풍/보물찾기/숨바꼭질|숨박꼭질|술래잡기/가위바위보/줄다리기/이어달리기|계주/윷놀이/제기차기/연날리기/케이블카/그림의 떡|그림에 떡/누워서 떡 먹기/우물 안 개구리|우물 안의 개구리|우물 속 개구리/꿩 대신 닭/수박 겉핥기|수박 겉할기|수박 겉햝기/하늘의 별 따기|하늘에 별 따기|별따기/식은 죽 먹기/도토리 키 재기|도토리 키제기/독 안에 든 쥐|독안에 든 쥐/물 만난 고기|물 만난 물고기/소 잃고 외양간 고치기|소 잃고 외양간 고친다/일석이조|일타쌍피"
  }; const LIST = Object.fromEntries(Object.entries(W).map(([k, s]) => [k, s.split("/").map(w => w.split("|"))]));
  const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ", cho = c => { const n = c.charCodeAt(0) - 44032; return n < 0 || n > 11171 ? c : CHO[Math.floor(n / 588)]; };
  const flat = s => String(s).normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""), PT = [100, 85, 70, 60, 50, 45, 40], CUT = 14, TRY = 5, REST = 15000; /* 틀린 답은 한 팀이(개인전은 한 사람이) TRY 번까지. 다 쓰면 다른 팀이 한마디 할 때까지 쉰다. REST 동안 아무도 말이 없으면 모두 처음부터 다시 센다 */
  /* 답과 얼마나 가까운가: 2 정답, 1 거의(한 글자 차이), 0 아니다 */
  const match = (s, A) => { const f = flat(s); if (!f) return 0; if (A.some(a => flat(a) === f)) return 2; const w = flat(A[0]), a = [...w], b = [...f]; if (a.length < 2 || Math.abs(a.length - b.length) > 1) return 0; if (a.length === b.length) { const D = a.filter((c, i) => c !== b[i]).length; return D === 1 && (a.length > 2 || a.every((c, i) => cho(c) === cho(b[i]))) ? 1 : 0; } /* 두 글자 낱말은 첫소리까지 같아야 아깝다 */ const [x, y] = a.length > b.length ? [a, b] : [b, a]; return y.length > 1 && x.some((_, i) => x.filter((_, k) => k !== i).join("") === y.join("")) ? 1 : 0; };
  const MS = { pick: 7000, show: 5200, hall: 12000, last: 4200 }, LAST = 300000, WIDE = 1000, HIGH = 750, MOST = 6000; /* 그림판은 1000 x 750 칸. MOST: 한 그림의 점은 이만큼까지 */
  class Draw extends Party {
    constructor(o) { super(o); this.KINDS = ["pick", "draw", "show", "hall", "last", "over"]; this.slow = o.slow || (() => 1); const r = make(this.seed ^ 0x3c1); this.order = mix(this.P.map(p => p.i), r); if (this.N < 4) this.order = [...this.order, ...this.order]; this.words = mix(LIST[this.lv].map((_, i) => i), r); this.S = []; this.q = 0; this.out = []; this.pen = 0; this.cnt = 0; this.album = []; this.st = { hit: 0, first: 0, fan: 0 }; }
    get time() { return ([40, 40, 40, 40, 42, 40, 36, 32, 28][this.N] + (this.lv === "hard" ? 5 : 0)) * 1000; } /* 사람이 많으면 한 차례를 짧게 */
    get drawer() { return this.P[this.d.D]; }
    get mine() { return this.d.D === this.me.i; }
    get answer() { return LIST[this.lv][this.d.w]; }
    opts(d = this.d) { return [0, 1, 2].map(i => this.words[(d.t * 3 + i) % this.words.length]); }
    /* ── 다섯 번까지 말하기 ── 팀이 있으면 팀이 함께 쓴다. 막는 것은 말하는 사람의 기기에서만 한다: 소식이 엇갈려도 점수가 달라지지 않게 */
    side(i) { const p = this.P[i]; return Number.isInteger(p.team) ? "t" + p.team : "p" + i; }
    tries(i = this.me.i) { return Math.max(0, TRY - (this.said.get(this.side(i)) || 0)); }
    /* 쉬어야 하면 남은 시간(밀리초). 답을 말할 다른 팀이 없으면 안 쉰다 */
    wait(i = this.me.i, t = this.t) { const s = this.side(i); if (this.k !== "draw" || this.tries(i) || !this.P.some((p, k) => !p.gone && k !== this.d.D && !this.right.includes(k) && this.side(k) !== s)) return 0; return Math.max(0, this.rest.get(s) + REST - t); }
    count(i, m) { const s = this.side(i); if (!this.tries(i) && !this.wait(i)) this.said.clear(); [...this.said].forEach(([k, n]) => { if (k !== s && n >= TRY) this.said.delete(k); }); /* 다른 팀이 말했으니 쉬던 팀은 다시 다섯 번 */ if (m === 2) return; const n = this.said.get(s) || 0; if (n >= TRY) return; /* 같은 팀 둘이 동시에 마지막 한 번을 쓴 때 */ this.said.set(s, n + 1); if (n + 1 === TRY) this.rest.set(s, this.t); }
    put(v) { if (this.k === "draw" && this.wait()) return false; return super.put(v); }
    fit(k, d) { const L = (a, x, y) => Array.isArray(a) && a.every(v => int(v, x, y)); if (k === "over") return true; if (k === "hall") return true; if (k === "last") return L(d.b, 0, 99) && L(d.v, 0, 9); return int(d.t, 0, this.order.length - 1) && int(d.D, 0, this.N - 1) && (k === "pick" || int(d.w, 0, LIST[this.lv].length - 1)) && (k !== "show" || L(d.R, 0, this.N - 1) && L(d.g, 0, 999) && d.g.length === this.N); }
    ok(i, v) { const k = this.k, d = this.d; if (this.P[i].gone) return false; if (k === "pick") return i === d.D && int(v, 0, 2) && !this.IN.has(i); if (k === "draw") return i !== d.D && typeof v === "string" && flat(v).length > 0 && [...v].length <= CUT && !this.right.includes(i); if (k === "show") return v === 1; if (k === "hall") return int(v, 0, this.order.length - 1) && this.order[v] !== i; return false; } /* 전시회의 표는 몇 번째 차례의 그림인지로 */
    take(i, v) { if (this.k !== "draw") { super.take(i, v); return; } const m = match(v, this.answer); this.count(i, m); if (m === 2) this.right.push(i); this.IN.set(i, v); this.say("guess", { p: this.P[i], v, m, n: this.right.length }); }
    got() { return this.k === "draw" ? this.right : super.got(); }
    again() { if (this.k !== "draw") super.again(); else if (this.right.includes(this.me.i)) this.send({ k: "in", n: this.n, v: this.answer[0] }); }
    done() { const k = this.k, d = this.d, H = this.here; if (this.drawer && this.drawer.gone && (k === "pick" || k === "draw")) return true; if (k === "pick") return this.IN.has(d.D); if (k === "draw") return H.every(p => p.i === d.D || this.right.includes(p.i)); return k === "last" ? false : k === "hall" ? H.every(p => this.IN.has(p.i) || !this.album.some(a => a.D !== p.i)) : this.all(); }
    step() {
      const d = this.d, k = this.k, H = this.here; if (H.length < 2) { this.move("over", 1, {}); return; }
      if (!k) this.next(0); else if (k === "pick") { if (this.drawer.gone) this.next(d.t + 1); else this.move("draw", this.time, { t: d.t, D: d.D, w: this.opts()[this.IN.has(d.D) ? this.IN.get(d.D) : 0] }); }
      else if (k === "draw") { const R = [...this.right], n = H.filter(p => p.i !== d.D).length, g = this.P.map((p, i) => p.gone ? 0 : i === d.D ? Math.round(100 * Math.min(1, R.length / Math.max(1, n))) : R.includes(i) ? PT[R.indexOf(i)] : 0); this.P.forEach((p, i) => { p.pt += g[i]; }); this.move("show", MS.show, { ...d, R, g }); }
      else if (k === "show") this.next(d.t + 1);
      else if (k === "hall") { const v = this.order.map((_, i) => [...this.IN.values()].filter(x => x === i).length), top = Math.max(0, ...v), b = top > 1 || v.filter(c => c === top).length < 2 && top ? v.map((c, i) => c === top ? i : -1).filter(i => i >= 0) : []; v.forEach((c, i) => { this.P[this.order[i]].pt += c * 20; }); new Set(b.map(i => this.order[i])).forEach(i => { this.P[i].pt += 40; }); /* 한 표에 20점, 제일 많이 받은 그림은 40점 더 */ this.move("last", MS.last, { b, v }); } else this.move("over", 1, {});
    }
    next(t) { while (t < this.order.length && this.P[this.order[t]].gone) t++; if (t < this.order.length && (t < this.N || this.t - this.t0 < LAST - this.time)) { /* 한 바퀴는 꼭 돈다 */ this.move("pick", MS.pick, { t, D: this.order[t] }); return; } if (this.album.length > 1) this.move("hall", MS.hall, {}); else this.move("over", 1, {}); }
    enter(keep) {
      const k = this.k, d = this.d; if (keep) return; if (k === "pick" || k === "draw") { this.S = []; this.q = 0; this.out = []; this.cnt = 0; this.right = []; this.asked = 0; this.said = new Map(); this.rest = new Map(); } if (k === "show") { /* 시상대의 칭호 */ d.R.forEach((i, n) => { const p = this.P[i]; p.hits = (p.hits || 0) + 1; if (!n) p.quick = (p.quick || 0) + 1; }); if (!d.R.length && this.S.length) this.P[d.D].odd = 1; if (d.D !== this.me.i && !d.R.includes(this.me.i)) this.st.miss = LIST[this.lv][d.w][0]; if (this.S.length && !this.album.some(a => a.t === d.t)) this.album.push({ t: d.t, D: d.D, w: d.w, S: this.S }); const i = d.R.indexOf(this.me.i); if (i >= 0) { this.st.hit++; if (!i) this.st.first++; } } if (k === "last") d.b.forEach(i => { this.P[this.order[i]].best = 1; if (this.order[i] === this.me.i) this.st.fan = 1; });
      if (k === "hall") this.album.sort((a, b) => a.t - b.t);
    }
    /* ── 선 ── 그리는 사람: ink 로 쌓고 0.4초마다 묶어 보낸다. n: 새 선(색, 굵기, 자리), p: 이어진 점들, u: 되돌리기, c: 싹 지우기 */
    ink(o) { if (this.k !== "draw" || !this.mine || this.cnt > MOST && (o[0] === "n" || o[0] === "p")) return; this.lay(o); const L = this.out[this.out.length - 1]; if (o[0] === "p" && L && (L[0] === "p" || L[0] === "n")) L.push(...o.slice(1)); else this.out.push([...o]); }
    lay(o) { const S = this.S; if (o[0] === "n") { S.push({ c: o[1], w: o[2], P: o.slice(3) }); this.cnt += (o.length - 3) / 2; } else if (o[0] === "p" && S.length) { S[S.length - 1].P.push(...o.slice(1)); this.cnt += (o.length - 1) / 2; } else if (o[0] === "u") S.pop(); else if (o[0] === "c") S.length = 0; }
    turn(o, by, keep) { if (this.k === "draw" && this.mine) this.flush(); super.turn(o, by, keep); } /* 마지막 한 획까지 보내고 넘어간다 */
    flush() { if (!this.out.length) return; const o = this.out; this.out = []; this.send({ k: "s", n: this.n, q: ++this.q, o }); }
    tick(t) { super.tick(t); if (this.k === "draw") for (const [s, n] of this.said) if (n >= TRY && !this.wait(this.P.findIndex((_, i) => this.side(i) === s))) { this.said.clear(); break; } if (this.k === "draw" && this.mine && t - this.pen > 400 * this.slow()) { this.pen = t; this.flush(); } }
    sane(L) { const xy = A => A.length % 2 === 0 && A.length <= 2 * MOST && A.every(v => int(v, -60, 1060)); return Array.isArray(L) && L.length < 400 && L.every(o => Array.isArray(o) && (o[0] === "u" || o[0] === "c" || o[0] === "p" && xy(o.slice(1)) || o[0] === "n" && int(o[1], 0, 9) && int(o[2], 1, 120) && o.length > 4 && xy(o.slice(3)))); }
    other(s, o) {
      if (o.k === "ask" && this.mine && this.k === "draw" && o.n === this.n && this.t - (this.told || -1e9) > 900) { this.told = this.t; this.flush(); this.send({ k: "all", n: this.n, q: this.q, o: this.S.map(a => ["n", a.c, a.w, ...a.P]) }); return; }
      if (s.i !== this.d.D || !int(o.q, 0, 1e6)) return; if (this.k === "show" && o.n === this.n - 1 && o.k === "s" && o.q === this.q + 1 && this.sane(o.o)) { this.q = o.q; o.o.forEach(a => this.lay(a)); this.say("ink", { all: true }); return; } /* 늦게 온 마지막 획 */
      if (this.k !== "draw" || o.n !== this.n) return;
      if (o.k === "s" && this.sane(o.o)) { if (o.q <= this.q) return; if (o.q !== this.q + 1) { if (this.t - this.asked > 1500 || !this.asked) { this.asked = this.t; this.send({ k: "ask", n: this.n }); } return; } this.q = o.q; o.o.forEach(a => this.lay(a)); this.say("ink", { o: o.o }); }
      else if (o.k === "all" && this.sane(o.o) && o.q > this.q) { this.q = o.q; this.S = []; this.cnt = 0; o.o.forEach(a => this.lay(a)); this.say("ink", { all: true }); }
    }
    /* 맞히는 사람에게 보이는 칸. 쉬움: 글자 수와 첫 초성, 절반 지나면 초성 모두. 보통: 절반에 첫 초성, 끝 무렵 모두. 어려움: 글자 수만, 끝 무렵 첫 초성 */
    hint(t = this.t) { const q = 1 - this.left(t) / this.len, n = { easy: [0, .5], normal: [.45, .75], hard: [.6, 2] }[this.lv], L = [...this.answer[0]]; let first = true; return L.map(c => { if (c === " ") return " "; const on = q >= n[1] || first && q >= n[0]; first = false; return on ? cho(c) : "_"; }); }
  }
  /* 전시회의 주제. 판마다 다르다(문제 번호로 골라서 모두 같다): [고르는 말, 1등의 이름] */
  const SHOW = [["제일 마음에 드는 그림을 콕!", "오늘의 화가"], ["제일 웃긴 그림을 콕!", "오늘의 웃음 대장"], ["제일 알쏭달쏭한 그림을 콕!", "추상화 거장"], ["사무실에 걸 그림을 콕!", "사무실 전속 화가"], ["제일 용감한 그림을 콕!", "겁 없는 화가"]];
  root.DRAW = { SHOW, Draw, LIST, MS, CUT, TRY, REST, WIDE, HIGH, match, flat };
})(typeof window !== "undefined" ? window : globalThis);
