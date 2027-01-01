/* 퇴근길을 사수하라!(일감 피하며 달리기): 화면과 상관없는 규칙. 1초를 120번으로 나눠 계산해서 기기 속도가 달라도 똑같이 움직입니다.
   난이도는 없습니다. 10초까지는 몸풀기, 그 뒤로 쏟아지고 2분과 3분에 한 단계씩 더 빨라집니다. 끝이 없어서 맞을 때까지 달립니다.
   기록은 버틴 시간(부딪히면 3초씩 빠짐)입니다. */
(root => {
  const H = 520, DT = 1 / 120, SPEED = 560, GROUND = H - 22, TOP = 46, EDGE = 18, SAFE = 1.3, FINE = 3 /* 부딪히면 기록에서 빠지는 시간(초) */, WALK = 46, SUCK = EDGE + 16; /* TOP: 물건이 나오는 선반의 아래쪽 */
  /* 배경이 지나간 거리. 건물을 나서면(1분) 성큼성큼, 2분과 3분에는 더 빨리 지나간다. when: 그 거리에 닿는 때 */
  const HASTE = [[0, WALK], [60, 34], [120, 16], [180, 44]], way = t => HASTE.reduce((s, [a, v]) => s + v * Math.max(0, t - a), 0), when = d => { let t = 0, s = 0, v = 0; for (const [a, k] of HASTE) { const n = s + v * (a - t); if (n > d) break; s = n; t = a; v += k; } return t + (d - s) / v; };
  /* 떨어지는 것. r: 반지름, f: 떨어지는 빠르기(저마다 달라서 나중에 나온 것이 앞지르기도 한다). urgent: 위에서 깜빡인 뒤 쏜살같이 */
  const KIND = { paper: { r: 15, f: 1 }, stack: { r: 16, f: .84 }, phone: { r: 13, f: 1.1 }, clock: { r: 14, f: 1 }, meet: { r: 15, f: .92 }, msg: { r: 14, f: 1.16 }, urgent: { r: 14, f: 1.8 }, call: { r: 14, f: 1.8 }, say: { h: 26, f: .95 }, drink: { r: 17 }, bread: { r: 17 } };
  const HOLD = .6; /* 긴급이 떨어지기 전 깜빡이는 시간 */
  /* 떨어지는 말풍선. MUST는 두 배로 자주 나온다. LONG은 길어서 한 번에 하나만, 띄엄띄엄 나온다 */
  const MUST = ["결재 가져와~", "줄 서!", "경로식당 몇 시예요?", "따르르르르르릉"],
    LONG = ["왜 당구장 아무나 이용 못 하냐고!!!", "탁구장 평수를 1,000평으로 넓혀 달라고~", "따르르르르르르르르르르르르르르르릉", "퇴근하는데 미안한데 하나만 물어볼게~", "이건 진짜 최종이고 그건 진짜 진짜 최종!", "메일 보냈고 톡도 남겼고 전화도 했어~"],
    TALK = ["잠깐만~", "이것만 좀!", "하나만 더!", "급해, 급해!", "5분이면 돼!", "금방 끝나~", "아 참, 그거!", "복사 좀!", "회의하자~", "어디 가~?", "가방 왜 싸?", "야식 시킬까?", "파일 날아갔어!", "엑셀 멈췄어!", "저장 안 했어…", "비번 뭐였지?", "프린터 또 걸렸어!", "와이파이 안 돼!", "내 텀블러 봤어?", "간식 누가 먹었어?", "수정 한 번만 더!", "최종_진짜_최종", "폰트만 바꿔 줘~", "로고 좀 더 크게!", "그냥 간단하게~", "아까 그거 말고!", "어제까지였대!", "메일 봤어?", "사진 100장만 골라 줘~", "PPT 한 장만~", "말로 하면 5분인데~", "월요일에 볼까?"],
    MORE = { late: ["야근 콜?", "저녁 먹고 하자!", "불 켜 놔~", "막차 언제야?", "컵라면 물 끓는다~"], call: ["잠깐 와 볼래?", "3분이면 돼!", "지금 통화돼?", "회의실로!", "전화 왜 안 받아~?", "자료 어디 있어?"], chief: ["관장실로!", "들어와!", "얼른!", "지금 당장!", "거기 서!"], aroma: ["한 잔만~", "시럽 넣을까?", "쿠폰 다 찼어!", "신메뉴 나왔대~", "사이즈 업?"], car: ["빵빵!!", "타~ 태워 줄게!", "어디까지 가?", "벌써 퇴근해?", "같은 방향이지?"], chat: ["ㅋㅋㅋㅋㅋㅋ", "넵!", "넵넵!", "모두 확인!", "읽었으면 답 좀!", "사진 24장", "투표 올렸어~"] };
  /* 빨간 말풍선: 다른 말풍선보다 훨씬 빠르다. 12초부터 띄엄띄엄 하나씩 */
  const RED = "자기는 왜 그래?", DASH = t => 1.7 - .35 * step(t, 60, 60); /* 뒤로 갈수록 다른 것도 빨라지니 앞지르는 만큼은 줄인다(보고 피할 틈) */
  /* 주황 말풍선: 긴 말풍선 자리에 다섯 번에 두 번은 이것 */
  const TICKET = "결재하려면 번호표 뽑아 뽑아, 안오면 다음 ~";
  /* 말풍선 폭: 글자 크기 15에 맞춘 어림값(한글 14.6, 숫자·영문 9, 띄어쓰기·부호 5.5) */
  const wideOf = s => Math.min(300, Math.round(24 + [...s].reduce((n, c) => n + (/[가-힣ㅋ]/.test(c) ? 14.6 : /[0-9A-Za-z_~…]/.test(c) ? 9 : 5.5), 0)));
  /* 경보. 속도 1~5단계: v는 떨어지는 빠르기, g는 나오는 사이. 3단계가 예전 야근 경보다. 5단계는 관장님 호통과 과장님 호출에서만 */
  const LV = [null, { v: .82, g: .76, name: "어슬렁" }, { v: .92, g: .69, name: "총총총" }, { v: 1, g: .62, name: "후다닥" }, { v: 1.17, g: .6, name: "우다다다" }, { v: 1.42, g: .56, name: "초고속" }];
  const LAST = { late: 6, chief: 5, call: 7, aroma: 6, car: 5, chat: 6 }, MIX = { late: null, chief: ["say", "say", "paper", "meet", "urgent"], call: ["say", "say", "phone", "meet", "msg"], aroma: ["say", "say", "paper", "clock"], car: ["say", "say", "phone", "paper", "stack"], chat: ["msg", "msg", "say", "say", "phone"] };
  /* 경보가 끝나고 다음 경보까지 쉬는 시간: 갈수록 짧아진다 */
  const DIAL = .92; /* 과장님 호출: 서 있는 자리로 전화가 이만큼(초)마다 하나씩 */
  const rest = t => Math.max(5.5, 15 - .07 * t), RIDE = 3.4;
  /* 방향키: 짧게 누르면 조금, 길게 누르면 점점 빨라진다(처음 빠르기, 1초에 붙는 빠르기, 끝) */
  const KEY = [105, 900, 440];
  /* 지나는 곳. t: 언제부터(건물 안팎 처음 일곱 곳), len: 그 뒤로는 배경의 길이만큼. bad: 자주 나오는 것 */
  const OUTS = ["paper", "phone", "clock", "say", "say", "msg", "meet"], OUT2 = ["paper", "phone", "clock", "say", "say", "msg", "stack"], PLACE = {
    office: { t: 0, name: "2층 사무실", bad: ["paper", "paper", "stack", "phone", "say", "say", "meet"] },
    stairs: { t: 18, name: "1층으로 내려가는 계단", bad: ["stack", "paper", "clock", "say", "say", "msg"] },
    cafe: { t: 30, name: "1층 카페 방송길86", bad: ["paper", "phone", "say", "say", "stack", "msg"] },
    lobby: { t: 46, name: "1층 퇴근문", bad: ["phone", "say", "say", "paper", "clock", "meet"] },
    front: { t: 60, name: "복지관 앞", bad: ["paper", "stack", "clock", "say", "say", "msg"] },
    street: { t: 72, len: 1510, name: "방송길 상가거리", bad: OUTS },
    market: { t: 91, len: 680, name: "풍물시장 골목", bad: OUT2, talk: ["떡볶이 먹고 가~", "호떡 두 개 천 원!", "어묵 국물 공짜야~", "귤 한 봉지만 사~", "시식하고 가~"] },
    lego: { len: 1420, name: "레고랜드 앞", bad: OUTS, talk: ["한 번만 타고 가~", "솜사탕 먹을래?", "폐장 시간이야~", "사진 찍어 줘~", "줄 두 시간이래!"] },
    soyang: { len: 1500, name: "소양2교", bad: OUT2, talk: ["야경 미쳤다!", "사진 한 장만!", "강바람 시원하지?", "노래 한 곡 하고 가~", "다리 위에서 뛰지 마~"] },
    dak: { len: 1230, name: "닭갈비 골목", bad: OUTS, talk: ["닭갈비 2인분이요~", "볶음밥은 먹어야지!", "우동 사리 추가?", "막국수도 있어~", "앞치마 드릴까?"] },
    station: { len: 1190, name: "춘천역", bad: OUT2, talk: ["막차 놓친다!", "서울 가는 거야?", "문 닫힙니다~", "내려야 돼, 비켜 줘~", "승차권 어디 뒀어?"] },
    river: { len: 760, name: "공지천 다리", bad: OUT2, talk: ["오리배 탈 사람~?", "달 보고 가~", "강바람 시원하지?", "사진 한 장만!"] },
    cable: { len: 1260, name: "의암호 케이블카", bad: OUTS, talk: ["무서우면 손 잡아!", "저 아래 봐 봐!", "마지막 탑승이요~", "호수 진짜 예쁘다~"] },
    far: { len: 1120, name: "우리 동네", bad: OUTS, talk: ["배달 왔습니다~", "분리수거 오늘이야!", "엘리베이터 잡아 줘~"] },
    alley: { len: 900, name: "집 앞 골목", bad: OUTS, talk: ["야옹~", "어디 가? 집 여기야!", "열쇠 어디 뒀어?"] }
  };
  /* 집 앞을 지나치면 상가거리부터 다시 한 바퀴. lap: 몇 바퀴째(15분어치를 미리 늘어놓는다) */
  const ROUTE = Object.keys(PLACE), STAGE = []; for (let i = 0, t = 0; t < 905; i++) { const back = ROUTE.length - 5, lap = i < ROUTE.length ? 1 : 2 + Math.floor((i - ROUTE.length) / back), id = i < ROUTE.length ? ROUTE[i] : ROUTE[5 + (i - ROUTE.length) % back], p = PLACE[id]; if (lap === 1 && p.t !== undefined) t = p.t; STAGE.push({ ...p, t, id, lap }); if (p.len) t = when(way(t) + p.len); }
  /* 버틴 시간에 따라: 떨어지는 빠르기, 나오는 사이(폭 360에 하나), 서 있는 쪽으로 오는 정도, 흔들리는 폭 */
  const step = (t, a, d = 3) => Math.max(0, Math.min(1, (t - a) / d)), warm = t => step(t, 10, 2) * Math.exp(-Math.max(0, Math.min(t, 180) - 10) / 60); /* warm: 10초에 확 오르고 갈수록 옅어진다 */
  /* 처음 1분은 어렵게(OPEN: 원래 난이도의 90%. 빨간 말풍선이 더해져서 이만큼이 예전과 같다), 1분에서 1분 30초까지는 숨 돌리게, 그 뒤로 35초에 걸쳐 원래대로. k: 숨 돌릴 때 몇 배로 낮출지 */
  const OPEN = .9, ease = (t, k) => k + (1 - k) * Math.max(OPEN * (1 - step(t, 56, 8)), step(t, 95, 35)), SOFT = { fall: .82, many: .66, alarm: .25, dial: .5, gap: .4 };
  const FAST = 1.482, MANY = 1.482; /* 예전(1.14)의 1.3배씩: 떨어지는 빠르기, 나오는 양 */
  const pace = t => (1 + .1 * step(t, 120)) * (1 + .75 * step(t, 180)); /* 2분에 조금 더, 3분에 그 1.7배 */
  const fall = t => { const u = Math.min(t, 120); return ease(t, SOFT.fall) * FAST * (140 + 2.7 * Math.min(u, 60) + 1.8 * Math.max(0, u - 60) + .8 * Math.max(0, Math.min(t, 180) - 120) + 16 * step(u, 60)) * (1 + .22 * warm(t)) * pace(t); }, topv = t => 1150 + 620 * step(t, 180) /* 아무리 빨라도 여기까지 */, gapOf = t => (.3 + 1.3 * Math.exp(-Math.min(t, 180) / 65)) / MANY / ease(t, SOFT.many) / (1 + .8 * warm(t)), aim = t => Math.min(.34, .03 + t * .0026), swing = t => t < 40 ? 0 : Math.min(64, (t - 40) * .9);
  const rng = seed => { let a = seed >>> 0; const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.at = v => v === undefined ? a >>> 0 : (a = v >>> 0); return f; };
  /* 부딪히는 몸: 그림보다 조금 작은 동그라미 둘(머리, 몸통) */
  const BODY = [{ dy: -43, r: 11.5 }, { dy: -18, r: 8.5 }];
  const gapTo = (it, px, b) => {
    const cy = GROUND + b.dy; if (it.r) return Math.hypot(it.x - px, it.y - cy) - it.r - b.r;
    return Math.hypot(Math.max(0, Math.abs(it.x - px) - it.w / 2), Math.max(0, Math.abs(it.y - cy) - it.h / 2)) - b.r;
  };
  const PACE = [10, 120, 180]; /* 한 단계씩 확 오르는 때(초) */
  class Game {
    /* W: 달릴 수 있는 폭. 넓은 화면은 넓게, 대신 그만큼 더 많이 떨어진다(빽빽한 정도는 같다) */
    constructor(seed, W = 400) { this.W = W; this.cup = 1; /* 생명: 하나가 한 번 막아 준다. 방송길86 음료와 옥수수빵을 먹으면 하나씩, 끝없이 는다 */ this.safe = 0; this.rnd = rng(seed); this.n = 0; this.t = 0; this.px = W / 2; this.vx = 0; this.speed = 0; this.items = []; this.over = false; this.cut = 0; this.near = 0; this.snack = 0; this.next = .9; this.brew = 8; this.acc = 0; this.id = 0; this.hit = null; this.events = []; this.at = 0;
      this.alarm = null; this.ring = 15; this.boost = 1; this.off = 0; /* 커피 향기에 끌려 어긋난 만큼 */ this.long = 24; this.red = 12; this.did = {}; this.prev = ""; this.gear = 0; this.cars = 0; this.bag = []; }
    get tenths() { return Math.max(0, Math.floor(this.n / 12) - this.cut * 10); } /* 버틴 시간(0.1초 단위, 버림). 부딪힌 만큼 뺀다 */
    get score() { return this.tenths; }
    get stage() { return STAGE[this.at]; }
    get wail() { return !!this.alarm; }
    /* 지금 지나가는 차: who 0 관장님 차, 1 부장님 차 */
    get car() { const a = this.alarm, q = a && a.type === "car" ? (this.t - a.from - .7) / RIDE : -1; return q >= 0 && q < 1 ? { who: a.who, q } : null; }
    get edge() { const a = this.alarm; return a && a.type === "aroma" ? a.side : 0; }
    /* 말풍선 고르기: 한 바퀴 다 나오기 전에는 되풀이하지 않는다. 경보 중에는 그 경보의 말도 섞는다 */
    talk() { const a = this.alarm, r = this.rnd; if (a && r() < .6) { const L = MORE[a.type]; return L[Math.floor(r() * L.length)]; } const S = this.stage.talk; if (S && r() < .5) return S[Math.floor(r() * S.length)]; if (!this.bag.length) { this.bag = [...TALK, ...MUST, ...MUST]; for (let i = this.bag.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [this.bag[i], this.bag[k]] = [this.bag[k], this.bag[i]]; } } return this.bag.pop(); }
    spawn(kind, text) {
      const k = KIND[kind], W = this.W, r = this.rnd, good = kind === "drink" || kind === "bread", t = this.t, red = text === RED, long = !!text && !red, s = text || (kind === "say" ? this.talk() : ""), w = s ? wideOf(s) : 0, half = k.r || w / 2;
      let x = half + 4 + r() * Math.max(0, W - 2 * half - 8); if (kind === "call") x = Math.max(half + 4, Math.min(W - half - 4, this.px)); else if (!good && !long && r() < aim(t) * 400 / W) x = Math.max(half + 4, Math.min(W - half - 4, this.px + (r() - .5) * 50)); /* 가만히 있으면 맞는다 */
      if (long) { const free = Math.max(0, W - w - 96) * r() + 4; x = r() < .5 ? half + free : W - half - free; } /* 긴 말풍선은 한쪽에 지나갈 틈(96)을 꼭 남긴다 */
      const it = { id: ++this.id, kind, good, x, y: TOP - 26, v: good ? Math.min(250, 150 + t * .8) : Math.min(topv(t), fall(t) * k.f * (red ? DASH(t) : long ? .76 : .76 + .08 * step(t, 180) + r() * (.5 - .16 * step(t, 180)))), r: k.r || 0, w, h: s ? k.h : 0, text: s, long, red, hold: kind === "urgent" || kind === "call" ? HOLD : 0, best: 99, done: false, rot: (r() - .5) * .5, spin: (r() - .5) * 1.4, skin: Math.floor(r() * 2) }, z = swing(t);
      if (it.hold) { it.y = TOP + 12; it.rot = it.spin = 0; }
      if (z && !good && (kind === "paper" || kind === "msg" || t > 90 && kind === "stack") && r() < .7) { it.sway = z * (.7 + r() * .3); it.mid = Math.max(half + 4 + it.sway, Math.min(W - half - 4 - it.sway, x)); it.at = r() * Math.PI * 2; it.x = it.mid + it.sway * Math.sin(it.at); }
      this.items.push(it);
    }
    /* 다음 경보: 건물 안은 야근 경보, 카페는 커피 향기, 퇴근문 앞은 관장님 호통, 건물 앞은 부장님 차, 상가거리에 들어서면 과장님 호출. 그 뒤로는 섞어서 */
    pick() {
      const id = this.stage.id, d = this.did; if (id === "office" || id === "stairs") return "late"; if (id === "cafe") return d.aroma ? "late" : "aroma"; if (id === "lobby") return d.chief ? "late" : "chief"; if (id === "front") return "car"; if (!d.call) return "call"; if (this.cars < 2 && this.t > 92) return "car";
      const L = ["chat", "chat", "car", "car", "aroma", "chief", "call"].filter(k => k !== this.prev); return L[Math.floor(this.rnd() * L.length)];
    }
    warn(type = this.pick(), lv) { const r = this.rnd, a = { type, lv: type === "chief" || type === "call" ? 5 : lv || 1 + Math.floor(r() * 4), from: this.t, till: this.t + LAST[type], side: r() < .5 ? -1 : 1, who: 0 }; if (type === "car") a.who = this.cars++ % 2 ? 0 : 1; if (type === "call") a.dial = this.t + 1; this.did[type] = true; this.prev = type; this.alarm = a; this.events.push({ k: "alarm", ...a }); }
    calm(caught = false) { const a = this.alarm; this.alarm = null; this.ring = this.t + rest(this.t) * (.9 + this.rnd() * .2); this.events.push({ k: "calm", type: a.type, caught }); }
    /* 맞았다: 생명이 있으면 하나 쓰고 잠깐 안 맞는다. 없으면 끝 */
    lose(it) { if (this.t < this.safe) return; if (this.cup > 0) { this.cup--; this.safe = this.t + SAFE; const f = Math.min(FINE, Math.floor(this.tenths / 10)); this.cut += f; this.events.push({ k: "save", fine: f, x: this.px, y: GROUND - 72, left: this.cup, by: it.kind }); } else { this.over = true; this.hit = it; } }
    /* want: 가고 싶은 자리(마우스, 손가락). dir: 방향키(-1, 0, 1). 방향키를 누르고 있으면 그쪽이 먼저다 */
    step(want, dir = 0, at = NaN) { /* at: 관전할 때 그 사람이 있던 자리 */
      if (this.over) return; const g = this; g.t = ++g.n / 120; const a = g.alarm, on = a && a.type === "aroma" ? Math.min(1, (g.t - a.from) / .9) : 0;
      /* 커피 향기: 방향키나 손을 뗀 때는 한쪽으로 흘러가고, 마우스·손가락은 가리키는 곳이 그쪽으로 어긋난다 */
      g.off += ((on ? a.side * (40 + 15 * a.lv) : 0) - g.off) * Math.min(1, DT * 2.4);
      let mv = 0; if (dir) { g.speed = g.dir === dir ? Math.min(KEY[2], g.speed + KEY[1] * DT) : KEY[0]; mv = dir * g.speed * DT; } else if (Number.isFinite(want)) { const m = SPEED * DT; mv = Math.max(-m, Math.min(m, want + g.off - g.px)); } if (on && (dir || !Number.isFinite(want))) mv += a.side * (30 + 14 * a.lv) * on * DT; g.dir = dir;
      const to = Math.max(EDGE, Math.min(g.W - EDGE, Number.isFinite(at) ? at : g.px + mv)); g.vx = (to - g.px) / DT; g.px = to; if (g.log && g.n % LOG === 0 && g.log.length < 400) g.log.push(Math.round(to * 10) / 10);
      if (PACE[g.gear] && g.t >= PACE[g.gear]) g.events.push({ k: "pace", at: PACE[g.gear++] });
      if (g.at + 1 < STAGE.length && g.t >= STAGE[g.at + 1].t) { g.at++; g.events.push({ k: "stage", at: g.at }); }
      if (a && g.t >= a.till) g.calm(); else if (!a && g.t >= g.ring) g.warn();
      if (on && g.t - a.from > 1.4 && (a.side < 0 ? g.px < SUCK : g.px > g.W - SUCK) && g.t >= g.safe) { g.lose({ kind: "aroma" }); if (g.over) return; if (g.alarm) g.calm(true); }
      const L = g.alarm ? LV[g.alarm.lv] : null; g.boost += ((L ? L.v > 1 ? 1 + (L.v - 1) * ease(g.t, SOFT.alarm) : L.v : 1) - g.boost) * Math.min(1, DT * 4);
      if (g.t >= g.next) {
        const M = g.alarm && MIX[g.alarm.type] || g.stage.bad, tight = L && g.alarm.lv > 3; let k = M[Math.floor(g.rnd() * M.length)]; if (g.t > 9 && g.rnd() < Math.min(.13, .05 + g.t * .0007)) k = "urgent"; let wait = 1;
        if (g.t >= g.long && !tight && g.edge === 0 && !g.items.some(i => i.long)) { g.spawn("say", g.rnd() < .4 ? TICKET : LONG[Math.floor(g.rnd() * LONG.length)]); g.long = g.t + Math.max(11, 19 - g.t * .05) * (.85 + g.rnd() * .3); wait = 1.7; } else if (g.t >= g.red && !tight) { g.spawn("say", RED); g.red = g.t + 10 + g.rnd() * 5; } else g.spawn(k);
        g.next = g.t + gapOf(g.t) * (360 / g.W) * (.8 + g.rnd() * .4) * (L ? (1 - (1 - L.g) * ease(g.t, SOFT.gap)) * (g.alarm.type === "aroma" ? 1.3 : 1) : 1) * wait;
      }
      if (a && a === g.alarm && a.type === "call" && g.t >= a.dial && g.t < a.till - .4) { g.spawn("call"); a.dial += DIAL / ease(g.t, SOFT.dial); }
      if (g.t >= g.brew) { g.spawn(g.rnd() < .5 ? "drink" : "bread"); g.brew = g.t + 12 + g.rnd() * 5; }
      for (const it of g.items) {
        if (it.hold > 0) { it.hold -= DT; continue; }
        it.y += it.v * (it.good ? 1 : Math.min(g.boost, Math.max(1, topv(g.t) / it.v))) * DT; if (it.sway) { it.at += 3.2 * DT; it.x = it.mid + it.sway * Math.sin(it.at); it.rot = .45 * Math.cos(it.at); } else if (it.kind !== "urgent") it.rot += it.spin * DT; if (it.done) continue;
        const gap = Math.min(gapTo(it, g.px, BODY[0]), gapTo(it, g.px, BODY[1])); it.best = Math.min(it.best, gap);
        if (it.good) { if (gap < 9) { it.done = it.gone = true; g.snack++; g.cup++; g.events.push({ k: "eat", what: it.kind, x: it.x, y: it.y }); } }
        else if (gap < 0) { it.done = it.gone = true; g.lose(it); if (g.over) { it.gone = false; return; } continue; }
        if (it.y > GROUND - 14) { it.done = true; if (!it.good && it.best < 15) { g.near++; g.events.push({ k: "near", x: g.px, y: GROUND - 72 }); } }
      }
      g.items = g.items.filter(it => !it.gone && it.y < H + 50);
    }
    /* 그릴 때만: 1/120초로 나누고 남은 자투리만큼 앞으로 옮겨 놓고, 돌려놓는 함수를 준다. 안 그러면 165번 그리는 화면에서 물건이 네 장면에 한 번씩 멈춰 떨려 보인다. 규칙(맞았는지, 기록)은 그대로 */
    lead(s = this.acc) {
      if (this.over || !(s > 0)) return () => {}; const px = this.px, old = this.items.map(i => [i, i.x, i.y, i.rot]); this.px = Math.max(EDGE, Math.min(this.W - EDGE, px + this.vx * s));
      for (const i of this.items) { if (i.hold > 0) continue; i.y += i.v * (i.good ? 1 : Math.min(this.boost, Math.max(1, topv(this.t) / i.v))) * s; if (i.sway) { const a = i.at + 3.2 * s; i.x = i.mid + i.sway * Math.sin(a); i.rot = .45 * Math.cos(a); } else if (i.kind !== "urgent") i.rot += i.spin * s; }
      return () => { this.px = px; old.forEach(([i, x, y, r]) => { i.x = x; i.y = y; i.rot = r; }); };
    }
    /* 실제로 흐른 시간(초)만큼. 화면이 잠깐 멎어도 한꺼번에 0.1초까지만 */
    run(sec, want, dir) { this.acc += Math.min(.1, Math.max(0, sec)); while (this.acc >= DT && !this.over) { this.step(want, dir); this.acc -= DT; } }
  }
  /* 관전: 하는 사람이 판의 모습(pack)과 그사이 지나온 자리(log)를 숫자로 보내면, 구경하는 쪽이 같은 규칙으로 이어 달려서 똑같이 그린다. 그림을 보내는 것보다 가볍고 매끄럽다 */
  const LOG = 3 /* 자리를 적는 사이(1초를 120으로 나눈 칸) */, NUMS = ["W", "n", "px", "vx", "cup", "safe", "cut", "near", "snack", "next", "brew", "id", "at", "ring", "boost", "off", "long", "red", "gear", "cars"], IT = ["id", "x", "y", "v", "sway", "mid", "at", "rot", "spin", "skin", "hold", "best"], AL = ["lv", "from", "till", "side", "who", "dial"], has = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k), cutn = v => Math.round((v || 0) * 1e3) / 1e3, sure = (v, a = -1e6, b = 1e6) => { if (typeof v !== "number" || !(v >= a && v <= b)) throw 0; return v; };
  const pack = g => ({ g: NUMS.map(k => cutn(g[k])), r: g.rnd.at(), d: Object.keys(g.did), p: g.prev, b: g.bag.map(s => WORDS.indexOf(s)), a: g.alarm ? [g.alarm.type, ...AL.map(k => cutn(g.alarm[k]))] : 0, o: g.over ? [g.hit.kind, g.hit.text || ""] : 0, i: g.items.map(i => [i.kind, i.text, (i.long ? 1 : 0) + (i.red ? 2 : 0) + (i.done ? 4 : 0) + (i.sway ? 8 : 0), ...IT.map(k => cutn(i[k]))]) });
  /* 남이 보낸 것이니 하나하나 확인한다. 이상하면 없던 일로 */
  const open = o => {
    try {
      const g = new Game(sure(o.r, 0, 4294967295), sure(o.g[0], 300, 700)); NUMS.forEach((k, i) => { g[k] = sure(o.g[i]); }); if (!STAGE[g.at] || !Number.isInteger(g.n) || g.n < 0 || !Number.isInteger(g.cup) || g.cup < 0) return null; g.t = g.n / 120; g.prev = String(o.p).slice(0, 9); o.d.slice(0, 9).forEach(k => { if (has(LAST, k)) g.did[k] = true; }); g.bag = o.b.slice(0, 80).map(i => WORDS[i]).filter(Boolean);
      if (o.a) { if (!has(LAST, o.a[0])) return null; g.alarm = { type: o.a[0] }; AL.forEach((k, i) => { g.alarm[k] = sure(o.a[i + 1]); }); if (!LV[g.alarm.lv]) return null; }
      g.items = o.i.slice(0, 60).map(a => { if (!has(KIND, a[0])) throw 0; const k = KIND[a[0]], f = sure(a[2], 0, 15), s = String(a[1] || "").slice(0, 40), i = { kind: a[0], text: s, good: a[0] === "drink" || a[0] === "bread", long: !!(f & 1), red: !!(f & 2), done: !!(f & 4), r: k.r || 0, w: s ? wideOf(s) : 0, h: s ? k.h : 0 }; IT.forEach((q, n) => { i[q] = sure(a[n + 3]); }); if (!(f & 8)) delete i.sway; return i; });
      if (o.o) { g.over = true; g.hit = { kind: String(o.o[0]), text: String(o.o[1]).slice(0, 40) }; } return g;
    } catch { return null; }
  };
  class Ghost {
    constructor() { this.game = null; this.q = []; this.acc = 0; this.hold = 0; this.end = -1; }
    /* m: { g: 지금 모습, x: 지난번 뒤로 지나온 자리, f: 지난번이 몇 번째 칸이었는지 } */
    take(m) {
      const g = m && open(m.g); if (!g) return false; const x = Array.isArray(m.x) && m.x.length <= 400 && m.x.every(v => typeof v === "number" && v >= 0 && v <= 700) ? m.x : null;
      if (!this.game || !x || m.f !== this.end || g.n < this.end || this.q.length > 6) { const e = this.game ? this.game.events : []; this.game = this.tame(g); g.events = e; this.q = []; this.hold = .15; } /* 처음이거나 하나 빠졌으면 바로 그 모습으로 */ else { if (!this.q.length && this.dry) this.hold = .12; this.q.push({ g, x }); } this.dry = false; this.end = g.n; return true;
    }
    /* 되살린 판에서는 끝나지 않는다. 끝은 그 사람이 알려 줄 때만 */
    tame(g) { const real = g.lose; g.lose = it => { if (g.cup > 0) real.call(g, it); }; return g; }
    run(sec) {
      const dt = Math.min(.1, Math.max(0, sec)); if (!this.game) return; if (this.hold > 0) { this.hold -= dt; return; } if (!this.q.length) { this.dry = true; this.acc = 0; return; } this.acc += dt * (this.q.length > 2 ? 1.25 : this.q.length > 1 ? 1.06 : 1); /* 밀렸으면 살짝 빨리 따라간다 */
      while (this.acc >= DT && this.q.length) {
        const s = this.q[0], g = this.game; if (g.n >= s.g.n) { const n = this.tame(s.g); n.events = g.events; n.dir = g.dir; if (n.cup < g.cup) n.events.push({ k: "save", fine: Math.max(0, n.cut - g.cut), x: n.px, y: GROUND - 72, left: n.cup, by: "" }); this.game = n; this.q.shift(); s.x = null; continue; }
        if (s.n0 === undefined) { s.n0 = g.n; s.p0 = g.px; s.k0 = Math.floor(g.n / LOG) + 1; } const n = g.n + 1, k = Math.ceil(n / LOG), at = k * LOG, ok = at <= s.g.n && s.x[k - s.k0] !== undefined, a = Math.max(s.n0, at - LOG), b = ok ? at : s.g.n, pa = a === s.n0 ? s.p0 : s.x[k - 1 - s.k0], pb = ok ? s.x[k - s.k0] : s.g.px; g.step(NaN, 0, pa + (pb - pa) * Math.min(1, (n - a) / Math.max(1, b - a))); this.acc -= DT;
      }
    }
  }
  /* 화면에 맞는 폭: 휴대폰은 400, 넓은 화면은 640까지 */
  const wide = (w, h) => Math.round(Math.max(400, Math.min(640, w / h * H * (w > h * 1.2 ? .8 : 1))));
  const WORDS = [TALK, MUST, LONG, [RED], ...Object.values(MORE), ...Object.values(PLACE).map(s => s.talk || []), TICKET].flat();
  root.DODGE = { H, DT, FINE, SPEED, GROUND, EDGE, BODY, KIND, KEY, STAGE, SAFE, SUCK, TOP, LV, HOLD, WORDS, way, when, fall, gapOf, rest, wide, wideOf, gapTo, Game, pack, Ghost };
})(typeof window !== "undefined" ? window : globalThis);
