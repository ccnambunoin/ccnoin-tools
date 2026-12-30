/*
  춘천 카트의 규칙. 화면과 소리는 play-kart.html, 그림은 play-kart-draw.js.
  z 는 출발선에서 달린 거리(m), x 는 길 가운데에서 옆으로 벗어난 거리(m, 오른쪽이 +). 같은 문제 번호(seed)면 길과 물건이 모두 같다.
  좌우로만 움직이고 앞으로는 저절로 달린다. 굽은 길에서 안쪽으로 꺾은 채 버티면 불꽃이 모이고, 손을 떼면 그만큼 튀어 나간다.
*/
(function (root) {
  const SEG = 4, HALF = 6, SOFT = 6.6, WALL = 9.6, TIME = 130, FULL = 15, AIR = 1.05, ITEMS = ["coffee", "peel", "paper", "umb", "meet"];
  const LEVELS = {
    easy: { len: 2860, top: 33, curve: .0030, hill: 7, cone: 9, pool: 3, car: 6, roll: 2, ai: [.97, .94, .955], hurt: .6 },
    normal: { len: 3260, top: 36.5, curve: .0043, hill: 10, cone: 16, pool: 7, car: 9, roll: 4, ai: [.96, .93, .945], hurt: .5 },
    hard: { len: 3660, top: 41, curve: .0056, hill: 13, cone: 20, pool: 9, car: 11, roll: 6, ai: [.93, .9, .915], hurt: .46 }
  };
  /* 춘천 한 바퀴, 사계절 한 바퀴. 길이의 몇 분의 몇부터인지. 봄(town, park) 여름(lake, lego) 가을(fall, bridge) 밤(night) 겨울(snow, goal) */
  const ZONES = [[0, "town", "복지관 앞"], [.08, "park", "공지천"], [.2, "lake", "의암호"], [.315, "lego", "레고랜드 앞"], [.415, "tunnel", "무지개 터널"], [.47, "fall", "남이섬 길"], [.59, "bridge", "소양2교"], [.68, "night", "명동 야시장"], [.8, "snow", "구봉산"], [.925, "goal", "복지관 앞"]];
  /*
    맵. 문제 번호(seed)를 맵 수로 나눈 나머지가 맵 번호라서, 배틀에서도 따로 알릴 것이 없다(mapAt, tune).
    len, top, curve, hill, cone, pool, car, roll: 난이도 값에 곱한다. rb: 무지개 길, ramp: 점프대, flat: 곳마다 오르내림, rolls: 구르는 것이 나오는 곳, cars: 느린 차
    맵마다 하나씩 다른 것 ─ desk: 책상 밑 지름길 / fall: 내리막에서 빨라짐, drop: 전체 내리막, leap: 길이 끊긴 계곡, sway: 출렁다리 / slip: 젖은 길(dry 는 빼고), splash: 물 튀기기, bolt: 번개
  */
  const MAPS = [
    { id: "four", name: "춘천 사계절", Z: ZONES, rb: [.35, .63, .84], ramp: [.225, .5, .725, .885], flat: { bridge: .4, tunnel: .4, snow: 1.35 }, rolls: [[.24, .4], [.49, .58], [.81, .91]], cars: ["van", "bun", "box", "ice", "dak"] },
    { id: "home", name: "복지관 대소동", Z: [[0, "lobby", "복지관 로비"], [.13, "hall", "긴 복도"], [.31, "food", "식당"], [.47, "desks", "사무실 책상 밑"], [.65, "show", "강당"], [.81, "roof", "옥상 정원"], [.94, "roofend", "옥상 정원"]], len: .97, top: .98, curve: 1.12, hill: .5, cone: 1.1, pool: 1.1, car: .9, roll: 1.5, rb: [.2, .7, .88], ramp: [.08, .27, .42, .76, .9], flat: { roof: 1.4 }, rolls: [[.15, .29], [.33, .45], [.67, .79]], cars: ["robo", "tray", "chair", "pot", "mail"], desk: [.36, .49, .525, .56, .6] },
    { id: "hill", name: "삼악산 내리막", Z: [[0, "peak", "삼악산 꼭대기"], [.12, "pines", "소나무 숲길"], [.3, "cable", "케이블카 길"], [.45, "gorge", "등선폭포"], [.6, "sway", "출렁다리"], [.7, "gold", "억새 언덕"], [.86, "shore", "의암호 호숫가"], [.95, "shoreend", "의암호 호숫가"]], len: 1.12, top: 1.07, curve: .92, hill: 1.75, cone: .95, pool: .8, car: .8, roll: 1.5, rb: [.22, .66, .89], ramp: [.16, .36, .78], flat: { sway: .25, shoreend: .4 }, rolls: [[.14, .29], [.31, .44], [.72, .85]], cars: ["log", "corn", "potato", "honey", "van"], fall: 1.15, drop: .026, leap: [.075, .5, .575], sway: "sway" },
    { id: "rain", name: "비 오는 밤", Z: [[0, "city", "비 오는 시내"], [.15, "umbs", "우산 거리"], [.32, "under", "지하상가"], [.43, "neon", "먹자골목"], [.62, "quay", "소양강 물안개 길"], [.78, "rails", "기찻길 옆"], [.93, "stop", "춘천역 앞"]], len: .98, top: .98, curve: 1, hill: .85, cone: .85, pool: 1.5, car: 1, roll: .7, rb: [.1, .5, .82], ramp: [.22, .55, .74, .9], flat: { under: .4, quay: .6 }, rolls: [[.17, .3], [.45, .6], [.8, .91]], cars: ["taxi", "bus", "chick", "tofu", "box"], slip: 1, dry: "under", splash: 1, bolt: 12 }
  ], mapAt = seed => MAPS[(seed >>> 0) % MAPS.length], tune = (seed, m) => { const s = seed >>> 0; return s - s % MAPS.length + m; };
  const level = (M, lv) => { const L = { ...LEVELS[lv] }; ["len", "top", "curve", "hill", "cone", "pool", "car", "roll"].forEach(k => { if (M[k]) L[k] *= M[k]; }); ["len", "cone", "pool", "car", "roll"].forEach(k => { L[k] = Math.round(L[k]); }); return L; };
  const rng = s => { let a = s >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);

  /* 길 하나: 굽은 정도(k)와 높이(y)를 4m 마다 적어 둔다 */
  function track(seed, lv) {
    const M = mapAt(seed), L = level(M, lv), R = rng(seed ^ 0x51ca7), n = Math.ceil((L.len + 420) / SEG), k = new Float32Array(n + 1), y = new Float32Array(n + 1), things = [], pick = a => a[Math.floor(R() * a.length)];
    let at = 90, side = R() < .5 ? -1 : 1; const bends = [];
    while (at < L.len - 60) { const len = 90 + R() * 110, amp = L.curve * (.5 + .5 * R()), a = Math.round(at / SEG), b = Math.min(n, Math.round((at + len) / SEG)); bends.push({ z0: at, z1: at + len, side, k: amp * side });
      for (let i = a; i <= b; i++) { const t = (i - a) / (b - a), w = t < .22 ? ease(t / .22) : t > .78 ? ease((1 - t) / .22) : 1; k[i] = amp * side * w; } at += len + 26 + R() * 60; side = R() < .78 ? -side : side; }
    const w1 = 260 + R() * 80, w2 = 140 + R() * 50, p1 = R() * 6, p2 = R() * 6, W = new Float32Array(n + 1); for (let i = 0; i <= n; i++) { const z = i * SEG, q = clamp(z / 160, 0, 1) * clamp((L.len + 60 - z) / 160, 0, 1), f = zone(z / L.len, M.Z)[1]; y[i] = q * L.hill * (.62 * Math.sin(z / w1 * 6.283 + p1) + .3 * Math.sin(z / w2 * 6.283 + p2)); W[i] = M.flat[f] || 1; } /* 다리와 터널은 평평하게, 눈길은 산이라 더 오르락내리락. 곳이 바뀌는 데서 턱이 지지 않게 넓게 고른다 */ for (let i = 0; i <= n; i++) { let s = 0, c = 0; for (let j = Math.max(0, i - 14); j <= Math.min(n, i + 14); j++) { s += W[j]; c++; } y[i] *= s / c; }
    for (let r = 0; r < 3; r++) for (let i = 2; i < n - 1; i++) y[i] = (y[i - 1] + y[i] * 2 + y[i + 1]) / 4; if (M.drop) for (let i = 0; i <= n; i++) y[i] -= i * SEG * M.drop;
    const busy = [], free = (z, gap) => z > 70 && z < L.len - 50 && busy.every(b => Math.abs(b[0] - z) > gap + b[1]), put = (z, gap, list) => { busy.push([z, gap]); things.push(...list); };
    /* 길이 끊긴 계곡: 앞에 길 전체를 막은 도약대가 있어서 누구나 뛰어넘는다. 건너는 동안 공중에 붕어빵 */
    const leaps = (M.leap || []).map((q, w) => { const z = Math.round(L.len * q / SEG) * SEG, len = 64; busy.push([z + 30, 66]); for (let j = 0; j < 7; j++) things.push({ k: j === 3 && w === 1 ? "star" : "bun", z: z + 9 + j * 7, x: 2.4 * Math.sin(j * .9 + w * 2), w: 1.7, h: 1.2 + 21 * ((9 + j * 7) / len) * (1 - (9 + j * 7) / len) }); return { z, len }; });
    /* 책상 밑: 길 한쪽을 덮은 기다란 책상. 밑으로 들어가면 빠르지만 다리에 부딪힐 수 있다 */
    const desks = (M.desk || []).map((q, w) => { const z = L.len * q, len = 52, x = (w % 2 ? 1 : -1) * (R() < .5 ? 3.1 : 2.7); busy.push([z + 24, 34]); things.push({ k: "desk", z: z + 1, x, w: 1.3 }, ...[-1, 1].map(e => ({ k: "leg", z, x: x + e * 2.5, w: .3 })), ...[0, 1, 2, 3].map(j => ({ k: "bun", z: z + 12 + j * 9, x, w: 1.25 }))); return { z, len, x }; });
    /* 물음표 상자: 한 줄에 셋, 여덟 번쯤 */
    const rows = 8; for (let i = 0; i < rows; i++) { let z = L.len * (.065 + .9 * i / rows) + R() * 40; const s = (R() - .5) * 2; if (leaps[0] || desks[0]) { for (let j = 0; j < 7 && !free(z, 12); j++) z += 14; if (!free(z, 12)) continue; } put(z, 12, [-3.7, 0, 3.7].map(a => ({ k: "box", z, x: a + s, w: 1.5 }))); }
    /* 무지개 길: 구불구불 이어진 띠를 따라가는 동안 계속 빨라진다 */
    M.rb.forEach((q, w) => { for (let i = 0; i < 9; i++) { const z = L.len * q + i * 12; if (![0, 1, 2].every(j => free(z + 8 + j * 20, 11))) continue; const x = (R() - .5) * 4, a = 1.6 + R() * 1.6, p = R() * 6; busy.push([z + 28, 34]); for (let j = 0; j < 9; j++) things.push({ k: "rb", z: z + j * 7, x: x + a * Math.sin(p + j * .62) - a * Math.sin(p), w: 1.5, j, g: w }); break; } });
    /* 발판: 굽은 길 안쪽에. 잘 돌면 덤 */
    bends.forEach(b => { if (R() < .55) { const z = mix(b.z0, b.z1, .5 + R() * .25); if (free(z, 10)) put(z, 9, [{ k: "pad", z, x: b.side * (2.6 + R() * 1.8), w: 1.9 }]); } });
    /* 붕어빵 줄: 다섯 개씩, 휘어지는 쪽으로 이어진다 */
    for (let i = 0; i < 21; i++) { const z = 90 + (L.len - 180) * (i + R() * .7) / 21; if (!free(z + 14, 16)) continue; const x = (R() - .5) * 8, d = clamp((R() - .5) * 5, -4.6 - x, 4.6 - x); put(z + 14, 15, Array.from({ length: 5 }, (_, j) => ({ k: "bun", z: z + j * 7, x: x + d * j / 4, w: 1.25 }))); }
    /* 점프대: 네 번. 뛰는 동안은 고깔도 물웅덩이도 넘어가고, 공중에 붕어빵이 떠 있다. 두 번째와 네 번째에는 가운데에 별 */
    M.ramp.forEach((q, w) => { for (let i = 0; i < 12; i++) { const z = L.len * q + i * 14 + R() * 8, x = (R() - .5) * 6; if (!free(z, 14)) continue; put(z, 16, [{ k: "ramp", z, x, w: 2.3 }, ...[0, 1, 2, 3, 4].map(j => ({ k: j === 2 && w % 2 ? "star" : "bun", z: z + 9 + j * 5, x, w: 1.6, h: 1.5 + 2.2 * Math.sin((j + 1) / 6 * Math.PI) }))]); break; } });
    /* 고깔과 물웅덩이: 언제나 한쪽은 비어 있다 */
    const drop = (kind, many, w, gap) => { for (let i = 0, tries = 0; i < many && tries < many * 14; tries++) { const z = 130 + R() * (L.len - 230); if (!free(z, gap)) continue; const x = (R() - .5) * 8.4, L2 = [{ k: kind, z, x, w }]; if (kind === "cone" && R() < .4) L2.push({ k: kind, z: z + 1.5, x: clamp(x + (x > 0 ? -2.1 : 2.1), -5, 5), w }); put(z, gap, L2); i++; } };
    drop("cone", L.cone, .95, 9); drop("pool", L.pool, 1.7, 9); /* 번개: 정해진 자리에 떨어진다. 노란 동그라미가 먼저 보인다. 시간만 알면 모두에게 똑같다 */
    const bolts = []; for (let i = 0, t = 0; i < (M.bolt || 0) && t < 200; t++) { const z = 260 + R() * (L.len - 420); if (zone(z / L.len, M.Z)[1] === M.dry || !free(z, 12)) continue; busy.push([z, 12]); bolts.push({ z, x: (R() - .5) * 7, per: 2.6 + R() * .8, p: R() * 3 }); i++; }
    things.sort((a, b) => a.z - b.z); things.forEach((t, i) => { t.i = i; });
    /* 앞서 가는 느린 차: 시간만 알면 어디 있는지 모두에게 똑같다 */
    const cars = Array.from({ length: L.car }, (_, i) => ({ z0: 150 + (L.len * .62) * (i + R() * .5) / L.car, v: L.top * (.36 + R() * .1), x: pick([-3.4, 0, 3.4]), kind: pick(M.cars), w: 1.5 })); cars.forEach(c => { const l = leaps.find(o => o.z > c.z0 - 60); if (l) { c.z1 = l.z - 46; if (c.z0 > c.z1) { c.z0 = l.z + l.len + 40; const m = leaps.find(o => o.z > c.z0 - 60); c.z1 = m ? m.z - 46 : Infinity; } } else c.z1 = Infinity; }); /* 계곡 앞에서는 길옆으로 비켜 선다 */
    /* 데굴데굴: 길을 가로질러 왔다 갔다 구르는 것(여름 수박, 가을 호박, 겨울 눈덩이). 시간만 알면 어디 있는지 모두에게 똑같다 */
    const rolls = []; for (let i = 0; i < L.roll; i++) { const [a, b] = M.rolls[i % 3]; for (let j = 0; j < 30; j++) { const z = L.len * mix(a, b, R()); if (busy.some(q => Math.abs(q[0] - z) < q[1] + 8)) continue; busy.push([z, 9]); rolls.push({ z, a: 4.4, w: .8 + R() * .5, p: R() * 6.28, r: 1.15 }); break; } }
    return { len: L.len, n, k, y, bends, things, cars, rolls, leaps, desks, bolts, pools: things.filter(o => o.k === "pool"), lv, seed, M, L, Z: M.Z };
  }
  const zone = (q, Z = ZONES) => { let z = Z[0]; for (const a of Z) if (q >= a[0]) z = a; return z; };

  class Race {
    /* who: [{ id, nick, kid, hue, me, far }] far: 다른 기기의 사람(위치를 받아서 움직인다) */
    constructor(seed, lv, who, T = track(seed, lv)) {
      this.lv = lv; this.T = T; this.M = T.M; this.L = T.L; this.R = rng(seed ^ 0x9e37 ^ (who.findIndex(w => w.me) + 1) * 7919); this.t = 0; this.events = []; this.peels = []; this.mail = []; this.done = false; this.pn = 0; this.net = who.some(w => w.far); this.told = []; this.en = 0;
      const n = who.length; this.P = who.map((w, i) => ({ ...w, i, z: -Math.floor(i / 2) * 3.4, x: n === 1 ? 0 : (i % 2 ? 1 : -1) * 2.3 + (Math.floor(i / 2) % 2 ? .5 : 0), v: 0, sv: 0, steer: 0, held: 0, drift: 0, dir: 0, boost: 0, spin: 0, star: 0, slow: 0, paper: 0, umb: 0, safe: 0, air: 0, bun: 0, item: "", roll: 0, draft: 0, fin: 0, rank: i + 1, bot: !w.me && !w.far && !w.rail, base: 0, lane: 0, think: 0, wait: 0, got: new Set(), near: {}, brush: new Map(), hits: 0, used: 0 }));
      this.me = this.P.find(p => p.me) || this.P[0]; this.P.filter(p => p.bot).forEach((p, i) => { p.base = this.L.ai[i % this.L.ai.length]; p.lane = (this.R() - .5) * 5; }); this.rank();
    }
    k(z) { const i = clamp(z / SEG, 0, this.T.n - 1), a = Math.floor(i); return mix(this.T.k[a], this.T.k[a + 1], i - a); }
    y(z) { const i = clamp(z / SEG, 0, this.T.n - 1), a = Math.floor(i); return mix(this.T.y[a], this.T.y[a + 1], i - a); }
    car(c) { return Math.min(c.z1, c.z0 + c.v * this.t); }
    carx(c) { const d = c.z1 - c.z0 - c.v * this.t; return d > 40 ? c.x : mix(c.x, c.x > 0 ? 8.3 : -8.3, ease(clamp((40 - d) / 32, 0, 1))); }
    leap(z) { for (const l of this.T.leaps) if (z > l.z && z < l.z + l.len) return l; return null; }
    desk(p) { for (const d of this.T.desks) if (p.z > d.z && p.z < d.z + d.len && Math.abs(d.x - p.x) < 2.1) return d; return null; }
    /* 방과 방 사이 문이 서는 자리: 길 조각이 시작하는 곳에 딱 맞춘다 */
    door(q) { return Math.ceil(q * this.len / SEG) * SEG; }
    /* 번개: 0 쉼, 1 곧 떨어진다, 2 찌릿찌릿. 떨어지는 순간은 bolt.at 으로 */
    bolt(b, t = this.t) { const q = (t + b.p) % b.per; return q < 1.1 ? 1 : q < 1.9 ? 2 : 0; }
    roll(o, t = this.t) { return o.a * Math.sin(t * o.w + o.p); }
    get len() { return this.T.len; }
    get zone() { return zone(this.me.z / this.len, this.T.Z); }
    say(k, p, o) { this.events.push({ k, p, ...o }); }
    /* 점수: 달리는 동안은 0~1000(얼마나 왔나), 들어오면 0.01초마다 1점씩 더. 들어온 사람이 늘 앞선다 */
    pts(p) { return p.fin ? 1000 + Math.max(0, Math.round((TIME + 5 - p.fin) * 100)) : Math.round(clamp(p.z / this.len, 0, .999) * 1000); }
    get score() { return this.pts(this.me); }
    rank() { [...this.P].sort((a, b) => !!(a.out && !a.fin) - !!(b.out && !b.fin) /* 나간 사람은 맨 뒤 */ || (a.fin || 1e9) - (b.fin || 1e9) || b.z - a.z).forEach((p, i) => { p.rank = i + 1; }); }
    /* 앞 사람: 서류 폭탄이 날아갈 곳 */
    foe(p, q) { return p !== q && (p.team === undefined || p.team !== q.team); }
    ahead(p) { return this.P.filter(q => this.foe(p, q) && !q.fin && !q.out && q.z > p.z).sort((a, b) => a.z - b.z)[0] || null; }
    push(p, s) { p.boost = Math.max(p.boost, s); }
    hurt(p, why, spin = .85) { if (p.safe > 0 || p.star > 0 || p.fin) return false; if (p.umb > 0) { p.umb = 0; p.umbOff = this.t + 9; p.safe = .9; this.say("block", p, { why }); return false; } p.spin = spin; if (p.rail) p.ouch = spin; p.v *= this.L.hurt; p.boost = 0; p.drift = 0; p.safe = spin + 1.1; p.hits++; const lost = Math.min(3, p.bun); p.bun -= lost; this.say("spin", p, { why, lost }); return true; }
    gift(p) { const n = this.P.length, q = n < 2 ? 1 : (p.rank - 1) / (n - 1), W = q === 0 ? [28, 44, 0, 28, 0] : q < .7 ? [40, 22, 20, 12, 6] : [46, 6, 26, 4, 18]; if (!this.ahead(p)) W[2] = W[4] = 0; W[4] *= Math.min(1, 4 / n); /* 사람이 많으면 회의가 너무 잦다 */ let r = this.R() * W.reduce((a, b) => a + b, 0); return ITEMS[W.findIndex(w => (r -= w) < 0)] || "coffee"; }
    use(p = this.me) {
      if (!p.item || p.roll > 0 || p.spin > 0 || p.fin || p.item === "peel" && this.leap(p.z - 3.4)) /* 계곡 위에서는 깔 데가 없다. 건너가서 쓴다 */ return false; const k = p.item; p.item = ""; p.used++;
      if (k === "coffee") this.push(p, 1.7); else if (k === "umb") p.umb = 9; else if (k === "peel") this.lay(p.z - 3.4, p.x, `${p.id || p.i}.${++this.pn}`, p); else if (k === "paper") { const q = this.ahead(p); if (q) { this.send(p, q); if (p === this.me) this.tell("s", q.id); } else this.push(p, 1); } else { if (p === this.me) this.tell("m"); this.P.forEach(q => { if (this.foe(p, q) && !q.fin && !q.out && q.z > p.z) this.send(p, q, "meet"); }); } /* 회의 소집: 앞에 있는 모두 */
      this.say("use", p, { item: k }); return true;
    }
    lay(z, x, id, by) { if (this.peels.some(b => b.id === id) || this.leap(z)) return; this.peels.push({ z, x, id, by, t: this.t }); if (by === this.me) this.tell("l", id, Math.round(z * 10) / 10, Math.round(x * 10) / 10); }
    send(from, to, kind = "paper") { this.mail.push({ from, to, kind, t: this.t, at: this.t + (kind === "meet" ? .7 : 1) }); if (kind === "paper") this.say("mail", from, { to }); }
    land(q, from, kind = "paper") { if (q.fin || q.star > 0) return; if (q === this.me && from.far) this.tell("g", from.id, kind === "meet" ? 1 : 0, q.umb > 0 ? 0 : 1); if (q.umb > 0) { q.umb = 0; q.umbOff = this.t + 9; this.say("block", q, { why: kind }); return; } if (kind === "meet") { q.slow = 1.9; q.boost = 0; this.say("meet", q, { from }); return; } q.paper = 2.4; this.say("paper", q, { from }); }

    step(dt, input = {}) {
      dt = Math.min(.05, dt); if (this.done) return; this.t += dt;
      for (const p of this.P) { if (p.far) this.glide(p, dt); else if (p.rail) this.ride(p, dt); else this.move(p, dt, p.bot ? this.think(p, dt) : p.fin ? { steer: clamp(-p.x * .4, -1, 1) } : input); }
      if (this.net) { const m = this.me, s = (m.spin > 0 ? 1 : 0) + (m.boost > 0 ? 2 : 0) + (m.air > 0 ? 4 : 0) + (m.fin ? 8 : 0) + (m.star > 0 ? 16 : 0); if (s !== this.was) { this.was = s; if (this.P.length < 5) this.hurry = true; } } /* 빙글, 슝, 폴짝은 바로 알린다 */
      for (const m of this.mail) if (this.t >= m.at && !m.over) { m.over = true; if (!m.to.far) this.land(m.to, m.from, m.kind); } this.mail = this.mail.filter(m => !m.over); this.bump(dt); const was = this.me.rank; this.rank();
      if (this.t > 3 && !this.me.fin && was !== this.me.rank) { const up = this.me.rank < was; this.say(up ? "pass" : "passed", this.me, { n: this.me.rank, q: this.P.find(p => p.rank === this.me.rank + (up ? 1 : -1) && !p.out) }); }
      if (this.t >= TIME && !this.me.fin) { this.done = true; this.say("late", this.me); }
    }
    move(p, dt, I) {
      const L = this.L, k = this.k(p.z), top = L.top * (p.bot ? p.base * this.band(p) : 1) * (1 + p.bun * .0042) * (p.z > this.len * .9 ? 1.06 : 1) /* 마지막 길은 모두 조금 빠르다 */, ok = p.spin <= 0, want = ok ? clamp(I.steer || 0, -1, 1) : 0, fast = p.v / L.top; p.steer += (want - p.steer) * Math.min(1, dt * 11); const M = this.M, F = this.leap(p.z); if (I.use) { if (this.t < .5 && !p.quick && !p.item) { p.quick = true; this.push(p, 1.2); p.v += 7; this.say("quick", p); } else this.use(p); }
      if (F) { p.air = Math.max(p.air, .12); p.v = Math.max(p.v, L.top * .9); } if (p.air > 0 && (p.air -= dt) <= 0) { p.air = 0; this.push(p, .55); this.say("land", p); }
      for (const q of ["boost", "spin", "star", "paper", "umb", "safe", "slow", "wet"]) if (p[q] > 0) p[q] = Math.max(0, p[q] - dt); if (p.roll > 0 && (p.roll -= dt) <= 0) { p.roll = 0; p.item = this.gift(p); this.say("item", p, { item: p.item }); }
      /* 데굴데굴 구르는 것 */ if (!p.fin && !p.air && p.safe <= 0) for (const o of this.T.rolls) if (Math.abs(o.z - p.z) < 1.7 && Math.abs(this.roll(o) - p.x) < o.r + .65) { o.hit = this.t; this.hurt(p, "roll", .9); }
      /* 번개가 떨어진 자리 */ if (!p.fin && !p.air && p.safe <= 0) for (const o of this.T.bolts) if (Math.abs(o.z - p.z) < 2 && Math.abs(o.x - p.x) < 2 && this.bolt(o) === 2) this.hurt(p, "bolt", .8);
      /* 책상 밑 */ if (this.T.desks.length) { const d = p.fin || p.air ? null : this.desk(p); if (d) { this.push(p, .22); if (p.under !== d) { p.under = d; this.say("desk", p); } } }
      /* 불꽃: 굽은 쪽으로 꺾은 채 버티는 동안 모인다 */
      const s = Math.abs(want) > .5 ? Math.sign(want) : 0; if (s && s === p.dir) p.held += dt; else { if (p.dir && !p.bot || p.dir) this.release(p); p.held = 0; p.dir = s; p.drift = 0; }
      const grass = Math.abs(p.x) > SOFT && !p.air; if (s && p.held > .22 && k * s > .0009 && fast > .55 && !grass && ok) { const was = p.drift; p.drift += dt * (.75 + Math.abs(k) / .0043 * .45); if (was < .7 && p.drift >= .7) this.say("spark", p, { n: 1 }); if (was < 1.5 && p.drift >= 1.5) this.say("spark", p, { n: 2 }); } else if (grass) p.drift = 0;
      /* 속도 */
      let aim = top; if (p.boost > 0) aim = top * 1.34; if (p.star > 0) aim = Math.max(aim, top * 1.24); if (grass) aim *= p.boost > 0 ? .8 : .52; if (p.paper > 0) aim *= p.bot ? .78 : .9; if (p.slow > 0) aim *= .66; if (p.wet > 0) aim *= .93; if (M.fall) aim *= 1 + clamp((this.y(p.z - 5) - this.y(p.z + 5)) / 10 * M.fall, -.07, .17); /* 내리막에서는 저절로 빨라진다 */ if (p.draft > .5) aim *= 1.07; if (p.fin) aim = top * .7;
      p.v += p.v < aim ? Math.min(aim - p.v, dt * (p.boost > 0 ? 46 : 15 * (1.15 - .6 * fast))) : Math.max(aim - p.v, -dt * (grass ? 34 : 13));
      /* 옆으로: 굽은 길에서는 바깥으로 밀린다 */
      const go = p.steer * (p.drift > .1 ? 6.4 : 8) * clamp(.35 + fast * .75, 0, 1.12); p.sv += (go - p.sv) * Math.min(1, dt * (M.slip && zone(p.z / this.len, M.Z)[1] !== M.dry ? 5 : 9)); if (p.spin > 0) p.sv *= 1 - dt * 4; const out = p.air ? 0 : -k * p.v * p.v * .56; p.x += (p.sv + out) * dt; if (M.sway && !p.air && zone(p.z / this.len, M.Z)[1] === M.sway) p.x += Math.sin(this.t * 1.9) * 2.1 * dt; /* 출렁다리 */ if (Math.abs(p.x) > WALL) { p.x = clamp(p.x, -WALL, WALL); p.sv = 0; if (p.v > L.top * .5) p.v -= dt * 26; }
      if (grass && !p.off) { p.off = true; this.say("grass", p); } else if (!grass) p.off = false; const z0 = p.z; p.z += p.v * dt; if (this.T.leaps.length && !F && this.leap(p.z)) { p.air = .2; p.drift = 0; p.v = Math.max(p.v, L.top * .98); this.say("jump", p, { big: 1 }); } this.touch(p, z0);
      if (!p.fin && p.z >= this.len) { p.fin = this.t - (p.z - this.len) / Math.max(1, p.v); this.say("finish", p); }
    }
    release(p) { const d = p.drift; p.drift = 0; if (d >= .7 && p.spin <= 0) { const n = d >= 1.5 ? 2 : 1; this.push(p, n > 1 ? 1.35 : .7); this.say("turbo", p, { n }); if (p.me) this.turbo = (this.turbo || 0) + 1; } }
    /* 컴퓨터 카트는 너무 멀어지지 않게 살짝 맞춘다 */
    band(p) { const d = this.me.z - p.z; return 1 + clamp(d / 900, -.075, .085); }
    touch(p, z0) {
      const T = this.T.things, a = z0 + .6, b = p.z + 1.4; if (p.next === undefined) p.next = 0; while (p.next < T.length && T[p.next].z < z0 - 6) p.next++;
      if (!p.fin) for (let i = p.next; i < T.length && T[i].z < b; i++) { const o = T[i]; if (o.z < a - 1.4 || p.got.has(i) || Math.abs(o.x - p.x) > o.w + .62) continue; if (o.k === "desk" || o.k === "pool" && p.safe > 0 && !this.M.splash || p.air > 0 && ["cone", "pool", "pad", "box", "rb", "leg"].includes(o.k) || o.h && !p.air) continue; p.got.add(i);
        if (o.k === "bun") { if (p.bun < FULL) p.bun++; this.say("bun", p, { o }); } else if (o.k === "star") { p.star = 4.6; p.paper = p.slow = 0; this.say("star", p, { o }); } else if (o.k === "rb") { this.push(p, .42); p.rb = p.rb && p.rb[0] === o.g ? [o.g, p.rb[1] + 1] : [o.g, 1]; this.say("rb", p, { n: p.rb[1] }); } else if (o.k === "pad") { this.push(p, 1); this.say("pad", p, { o }); } else if (o.k === "ramp") { if (p.spin <= 0 && p.v > this.L.top * .45) { p.air = AIR; p.drift = 0; p.v = Math.max(p.v, this.L.top * .96); this.say("jump", p, { o }); } } else if (o.k === "box") { o.off = this.t + 1.6; if (!p.item && p.roll <= 0) { p.roll = p.bot ? .4 : .75; } this.say("box", p, { o }); }
        else if (o.k === "cone") { o.fly = { t: this.t, d: Math.sign(o.x - p.x) || 1 }; this.hurt(p, "cone", .6); } else if (o.k === "leg") this.hurt(p, "leg", .6); else if (o.k === "pool" && this.M.splash) this.splash(p, o); else if (o.k === "pool") { if (this.hurt(p, "pool", .95)) p.sv += (this.R() - .5) * 9; } }
      for (const q of this.peels) if (!q.gone && !p.air && this.t - q.t > .35 && Math.abs(q.x - p.x) < 1.5 && q.z > z0 - 1.2 && q.z < p.z + 1.2 && !p.fin) { q.gone = true; if (p === this.me) this.tell("h", q.id); const by = q.by; this.say("peel", p, { id: q.id, by }); this.hurt(p, "peel", 1); } this.peels = this.peels.filter(q => !q.gone);
      /* 느린 차: 뒤에서 박으면 콩, 바짝 붙어 스치면 덤 */
      for (const c of this.T.cars) { const cz = this.car(c), d = cz - p.z; if (d > 40 || d < -12) continue; const cx = this.carx(c); if (d < 5 && d > -3.2 && Math.abs(cx - p.x) < 2.1 && !p.fin && !p.air) { if (p.star > 0) { if (!(c.toss > this.t - 2)) { c.toss = this.t; this.say("toss", p, { c }); } continue; } if (d > 1.5) { const hard = p.v > c.v * 1.3; if (hard && p.safe <= 0) { this.say("crash", p, { c }); if (p.umb > 0) { p.umb = 0; } p.safe = .9; p.hits++; p.boost = 0; } p.v = Math.min(p.v, c.v * .92); } p.x += Math.sign(p.x - cx || (this.R() - .5)) * .09; p.brush.delete(c); } else if (d < 3 && d > -3 && !p.air) { const e = Math.abs(cx - p.x); if (!p.brush.has(c) || p.brush.get(c) > e) p.brush.set(c, e); } else if (d <= -3 && p.brush.has(c)) { const e = p.brush.get(c); p.brush.delete(c); if (e < 3.3 && p.v > c.v * 1.4 && !p.fin && p.spin <= 0) { this.push(p, .6); this.say("close", p, { c }); } } }
    }
    /* 물웅덩이를 밟으면 살짝 느려지고, 물이 튀어 바로 뒤와 옆의 카트가 흠뻑 젖는다. 다른 기기의 사람이 밟은 것은 그 사람이 알려 준다("p") */
    splash(p, o) { if (!p.far && !p.rail && !(p.star > 0)) p.v *= .9; if (p === this.me) this.tell("p", this.T.pools.indexOf(o)); const z = p.far ? o.z : p.z, x = p.far ? o.x : p.x; this.say("splash", p, { o }); for (const q of this.P) if (this.foe(p, q) && !q.far && !q.rail && !q.fin && !q.out && !q.air && !(q.star > 0) && !(q.wet > 0) && z - q.z > -3 && z - q.z < 15 && Math.abs(q.x - x) < 4.2) { if (q.umb > 0) { this.say("block", q, { why: "wet" }); continue; } q.wet = 1.5; this.say("wet", q, { from: p }); } }
    wade(p, z0) { if (!this.M.splash || p.air > 0) return; for (const o of this.T.pools) if (o.z > z0 && o.z <= p.z && Math.abs(o.x - p.x) < o.w + .62) this.splash(p, o); }
    /* 카트끼리 부딪히면 옆으로 통, 뒤에 붙으면 바람을 덜 맞는다 */
    bump(dt) {
      const P = this.P; for (const p of P) { if (p.far || p.rail || p.fin) continue; if (p.air) { p.draft = 0; continue; } let tail = false; for (const q of P) { if (p === q || q.out || q.air || q.nap) continue; const d = q.z - p.z, e = q.x - p.x; if (d > 3.5 && d < 20 && Math.abs(e) < 1.5) tail = true; if (Math.abs(d) < 2.6 && Math.abs(e) < 2.05) { if (q.star > 0 && !(p.star > 0) && this.foe(p, q)) { this.hurt(p, "star", .9); continue; } if (p.star > 0 && q.rail && q.safe <= 0 && !q.fin) { this.hurt(q, "star", .9); if (p === this.me) this.tell("b", q.id); continue; } const s = Math.sign(e || (p.i - q.i)) || 1, new1 = !(p.near[q.i] > this.t); p.near[q.i] = this.t + .8; p.sv -= new1 ? s * 5.5 : s * dt * 24; if (Math.abs(p.sv) > 7) p.sv = Math.sign(p.sv) * 7; if (d > 1.6 && p.v > q.v) p.v -= (p.v - q.v) * Math.min(1, dt * 5); if (new1 && this.t > 1.5) this.say("bump", p, { q }); } } p.draft = tail && p.v > this.L.top * .6 ? Math.min(1.2, p.draft + dt) : Math.max(0, p.draft - dt * 2); }
    }
    /* 컴퓨터 카트: 안쪽으로 돌고, 앞의 것을 피하고, 좋은 것은 줍는다 */
    think(p, dt) {
      if (p.fin) return { steer: clamp(-p.x * .3, -1, 1) }; if (this.t > .2 && this.t < .3 && p.luck === undefined) { p.luck = this.R(); if (p.luck < { easy: .15, normal: .4, hard: .7 }[this.lv]) return { steer: 0, use: true }; } p.wait -= dt; if (p.wait <= 0) { p.wait = .3 + this.R() * .25; const k = this.k(p.z + 34), S = this.T.things; let x = clamp(p.lane * .5 + Math.sign(k) * Math.min(3.4, Math.abs(k) * 900), -4.6, 4.6), best = 1e9; for (let i = p.next || 0; i < S.length && S[i].z < p.z + 46; i++) { const o = S[i]; if (o.z < p.z + 5 || p.got.has(i)) continue; const far = o.z - p.z, near = Math.abs(o.x - p.x); if ((["pad", "box", "ramp", "rb", "desk"].includes(o.k) || o.k === "bun" && !o.h) && near < far * .22 && far < best) { if (o.k === "bun" && this.R() < .4) continue; best = far; x = o.x; } }
        const bad = [...S.slice(p.next || 0, (p.next || 0) + 14).filter(o => (o.k === "cone" || o.k === "pool" || o.k === "leg") && !p.got.has(o.i)), ...this.peels].filter(o => o.z > p.z + 2 && o.z < p.z + 30), slow = this.T.cars.map(c => ({ z: this.car(c), x: this.carx(c), w: 1.9 })).filter(c => c.z > p.z + 1 && c.z < p.z + 38), balls = this.T.rolls.filter(o => o.z > p.z + 2 && o.z < p.z + 42).map(o => ({ z: o.z, x: this.roll(o, this.t + (o.z - p.z) / Math.max(12, p.v)), w: o.r + .5 })); for (const o of this.T.bolts) if (o.z > p.z + 2 && o.z < p.z + 42 && this.bolt(o, this.t + (o.z - p.z) / Math.max(12, p.v)) === 2) balls.push({ z: o.z, x: o.x, w: 1.6 }); if (p.star <= 0) for (const o of [...bad, ...slow, ...balls]) { const w = (o.w || 1) + 1.4; if (Math.abs(o.x - x) < w && this.R() < (this.lv === "easy" ? .8 : .93)) x = o.x + (o.x > 0 || o.x === 0 && p.x < 0 ? -1 : 1) * w; } { const d = this.T.desks.length && this.desk(p); if (d) x = d.x; } p.aim = clamp(x, -5, 5); if (this.R() < .05) p.lane = (this.R() - .5) * 6;
        if (this.R() < (this.lv === "hard" ? .1 : this.lv === "normal" ? .06 : .03) && Math.abs(this.k(p.z)) > .0015) this.push(p, .7); if (p.item) p.hold = (p.hold || 0) + 1; }
      const back = this.P.some(q => q !== p && q.z < p.z - 2 && q.z > p.z - 26), use = p.item && p.hold > 3 && (p.item === "coffee" ? Math.abs(this.k(p.z + 20)) < .0022 : p.item === "peel" ? back || p.hold > 14 : p.item === "paper" || p.item === "meet" ? !!this.ahead(p) : true); if (use) p.hold = 0; return { steer: clamp(((p.aim || 0) - p.x) * .55 + this.k(p.z) * p.v * p.v * .56 / 8, -1, 1), use };
    }

    /* ── 배틀: 다른 기기의 사람 ── 받은 자리에서 그 속도로 계속 달린다고 보고, 새 자리가 오면 부드럽게 따라붙는다 */
    glide(p, dt) {
      if (p.out) return; for (const q of ["spin", "star", "boost", "umb", "paper", "slow", "air"]) if (p[q] > 0) p[q] = Math.max(0, p[q] - dt); if (!p.net) { if (this.t > .3) { p.v = this.t < 4 ? Math.min(this.L.top * .95, p.v + 13 * dt) : Math.max(0, p.v - 16 * dt); p.nap = this.t > 5; p.z += p.v * dt; } return; } /* 소식이 한참 없으면 그 자리에 천천히 선다. 앞으로 혼자 흘러가지 않게 */ const n = p.net, age = this.t - n.at, late = Math.max(0, age - 2.4), easy = Math.exp(-late / .7), z = n.z + n.v * (Math.min(age, 2.4) + .7 * (1 - easy)), x = clamp(n.x + (n.sv || 0) * Math.min(age, .35), -WALL, WALL), gap = z - p.z; p.nap = age > 4; p.v = Math.max(0, n.v * easy + clamp(gap * 4, -26, 34)); if (Math.abs(gap) > 70) p.z = z; else p.z += p.v * dt; const go = clamp((x - p.x) * 7, -11, 11); p.x += go * dt; p.steer += (clamp((n.sv || 0) / 6, -1, 1) - p.steer) * Math.min(1, dt * 7); if (p.z > this.len + 60) p.z = this.len + 60; if (this.T.leaps.length && this.leap(p.z)) p.air = Math.max(p.air, .05);
    }
    /* ── 배틀의 봇 ── 빈자리를 채운다. 봇끼리 미리 한 판을 달려 두고(같은 문제 번호면 어느 기기에서나 같다) 그대로 되풀이하니 따로 알릴 것이 없다. 맞으면 그만큼 늦어진다(lag) */
    ride(p, dt) {
      const L = p.rail; for (const q of ["ouch", "paper", "slow", "safe"]) if (p[q] > 0) p[q] = Math.max(0, p[q] - dt); if (p.fin) { p.v = Math.max(0, p.v - 9 * dt); p.z = Math.min(this.len + 60, p.z + p.v * dt); return; }
      p.lag = (p.lag || 0) + dt * (p.ouch > 0 ? .8 : p.slow > 0 ? .34 : p.paper > 0 ? .2 : 0); const f = Math.max(0, this.t - p.lag) * 10, i = Math.min(L.z.length - 2, Math.floor(f)), r = clamp(f - i, 0, 1), x0 = p.x, z0 = p.z, S = L.s[i]; p.z = mix(L.z[i], L.z[i + 1], r); p.x = mix(L.x[i], L.x[i + 1], r); p.v = (L.z[i + 1] - L.z[i]) * 10; p.steer += (clamp((p.x - x0) / Math.max(.001, dt) / 6, -1, 1) - p.steer) * Math.min(1, dt * 7);
      p.boost = S & 1 ? .3 : 0; if (!(p.umbOff > this.t)) p.umb = S & 2 ? 3 : 0; p.spin = Math.max(p.ouch || 0, S & 4 ? L.w[i] : 0); p.star = S & 64 ? .3 : 0; p.air = S & 16 ? L.w[i] : 0; if (S & 128) { p.drift = 1; p.dir = Math.sign(p.steer) || 1; } else p.drift = 0; this.wade(p, z0);
      p.ne = p.ne || 0; while (p.ne < L.e.length && L.e[p.ne][0] <= f / 10) { const [, k, n] = L.e[p.ne++]; if (k === "peel") this.lay(p.z - 3.4, p.x, `${p.id}.${n}`, p); else if (k === "paper") { const q = this.ahead(p); if (q && !q.far && !q.rail) this.send(p, q); } else if (k === "meet") this.P.forEach(q => { if (this.foe(p, q) && !q.far && !q.rail && !q.fin && q.z > p.z) this.send(p, q, "meet"); }); this.say("use", p, { item: k }); }
      for (const q of this.peels) if (!p.air && !(q.by && q.by.rail) && this.t - q.t > .35 && Math.abs(q.x - p.x) < 1.4 && Math.abs(q.z - p.z) < 1.4) { q.gone = true; this.say("peel", p, { id: q.id, by: q.by }); this.hurt(p, "peel", 1); } if (p.z >= this.len) { p.fin = this.t; this.say("finish", p); }
    }
    /* 얼마나 떠 있는지(m) */
    high(p) { const l = this.T.leaps.length && this.leap(p.z); if (l) { const q = (p.z - l.z) / l.len; return 21 * q * (1 - q); } const q = 1 - p.air / AIR; return p.air > 0 ? 14 * q * (1 - q) : 0; }
    /* 배틀에서 남에게 알릴 일: 바나나를 깔았다(l), 밟았다(h), 서류를 보냈다(s), 회의를 불렀다(m), 맞았다(g), 별 힘으로 봇을 밀쳤다(b). 소식 하나가 빠져도 되게 다음 번에도 같이 보낸다 */
    tell(k, ...a) { if (!this.net) return; this.told.push([++this.en, k, ...a]); if (this.told.length > 4) this.told.shift(); this.hurry = true; }
    hark(id, L) {
      const p = this.P.find(q => q.id === id && q.far); if (!p || !Array.isArray(L) || L.length > 4) return; const S = p.heard || (p.heard = new Set()), num = v => typeof v === "number" && Number.isFinite(v), str = v => typeof v === "string" && v.length < 20;
      for (const e of L) { if (!Array.isArray(e) || !Number.isInteger(e[0]) || S.has(e[0])) continue; S.add(e[0]); const [, k, a, b, c] = e, me = this.me;
        if (k === "l" && str(a) && num(b) && num(c)) this.lay(clamp(b, 0, this.len), clamp(c, -WALL, WALL), a, p); else if (k === "h" && str(a)) { const q = this.peels.find(o => o.id === a); if (q) { this.peels = this.peels.filter(o => o !== q); this.say("peel", p, { id: a, by: q.by }); } }
        else if (k === "s") { const q = a === me.id ? me : this.P.find(o => o.rail && o.id === a); if (q && !q.fin) this.send(p, q); } else if (k === "m") this.P.forEach(q => { if ((q === me || q.rail) && q.z > p.z && !q.fin && this.foe(p, q)) this.send(p, q, "meet"); }); else if (k === "b") { const q = this.P.find(o => o.rail && o.id === a); if (q) this.hurt(q, "star", .9); } else if (k === "p" && this.M.splash && this.T.pools[a]) this.splash(p, this.T.pools[a]); else if (k === "g" && a === me.id && c === 1) this.say(b === 1 ? "meet" : "paper", p, { from: me }); }
    }
    /* 보낼 것: 자리, 속도, 지금 상태(1 불꽃 2 우산 4 빙글 8 서류 16 점프 32 회의 64 별) */
    pack() { const p = this.me, r = v => Math.round(v * 10) / 10; return [r(p.z), r(p.x), r(p.v), r(p.sv), (p.boost > 0 ? 1 : 0) + (p.umb > 0 ? 2 : 0) + (p.spin > 0 ? 4 : 0) + (p.paper > 0 ? 8 : 0) + (p.air > 0 ? 16 : 0) + (p.slow > 0 ? 32 : 0) + (p.star > 0 ? 64 : 0), p.fin ? Math.round(p.fin * 100) : 0, Math.round(this.t * 100) / 100]; }
    hear(id, a) {
      const p = this.P.find(q => q.id === id && q.far); if (!p || !Array.isArray(a) || a.length !== 7 || !a.every(v => typeof v === "number" && Number.isFinite(v))) return; const [z, x, v, sv, st, fin, at] = a; if (p.net && at < p.net.raw) return; /* 늦게 온 옛 소식 */ p.net = { z: clamp(z, -20, this.len + 200), x: clamp(x, -WALL, WALL), v: clamp(v, 0, 80), sv: clamp(sv, -10, 10), at: clamp(at, this.t - 1.5, this.t + .8), raw: at }; /* 보낸 때를 알아서, 오는 데 걸린 시간만큼 더 앞에 그린다 */
      p.boost = st & 1 ? .6 : 0; p.umb = st & 2 ? 3 : 0; p.star = st & 64 ? .6 : 0; if (st & 4 && p.spin <= 0) p.spin = .7; if (st & 8) p.paper = 1; if (st & 32) p.slow = 1; const fly = !!(st & 16); if (fly && !p.fly && !this.leap(z) && !this.leap(p.z)) p.air = AIR * .8; else if (!fly) p.air = Math.min(p.air, .12); p.fly = fly; /* 뛰어오른 소식에 한 번만 띄운다. 나는 동안 온 소식에 또 뜨지 않게 */ if (fin > 0 && !p.fin) { p.fin = clamp(fin / 100, 20, TIME); this.say("finish", p); }
    }
  }
  /* 봇 n 명이 미리 달린 길: 0.1초마다 자리(z, x), 상태(s), 남은 시간(w), 아이템을 쓴 때(e) */
  const rails = (seed, lv, n, at = 0, all = n) => {
    const r = new Race(seed ^ 0x2b07, lv, Array.from({ length: n }, (_, i) => ({ id: "bot" + i })), track(seed, lv)); const out = r.P.map((p, i) => { const k = at + i; p.z = -Math.floor(k / 2) * 3.4; p.x = all === 1 ? 0 : (k % 2 ? 1 : -1) * 2.3 + (Math.floor(k / 2) % 2 ? .5 : 0); return { z: [], x: [], s: [], w: [], e: [], n: 0 }; });
    for (let f = 0; f < TIME * 60 && !r.P.every(p => p.z > r.len + 20); f++) { if (f % 6 === 0) r.P.forEach((p, i) => { const o = out[i]; o.z.push(p.z); o.x.push(p.x); o.s.push((p.boost > 0 ? 1 : 0) + (p.umb > 0 ? 2 : 0) + (p.spin > 0 ? 4 : 0) + (p.air > 0 ? 16 : 0) + (p.star > 0 ? 64 : 0) + (p.drift > .7 ? 128 : 0)); o.w.push(p.spin > 0 ? p.spin : p.air); }); r.step(1 / 60); r.done = false; r.events.splice(0).forEach(e => { if (e.k === "use" && e.p.i < n) { const o = out[e.p.i]; o.e.push([r.t, e.item, ++o.n]); } }); } return out;
  };
  root.KART = { rails, MAPS, mapAt, tune, level, FULL, SEG, HALF, SOFT, WALL, TIME, ITEMS, LEVELS, ZONES, zone, track, rng, Race };
})(typeof window === "undefined" ? globalThis : window);
