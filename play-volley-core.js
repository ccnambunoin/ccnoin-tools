/*
  비치발리볼!의 규칙과 공 움직임. 화면(play-volley.html)과 떼어 놓아 node 시험에서도 같이 씁니다.
  공은 누가 건드리기 전까지 정해진 길로만 난다. 그래서 건드린 사람의 기기가 "어디서 어디로"만 한 번 보내면 모두가 같은 공을 본다.
  내가 건드렸는지는 내 기기가 정한다(인터넷이 느려도 내 손에는 바로 맞는다). 점수와 봇은 줄에서 맨 앞에 있는 사람(lead)의 기기가 정하고, 그 사람이 나가면 다음 사람이 이어받는다.
  둘이 같은 공을 같이 건드리면 공이 난 지 더 일찍 건드린 쪽이 맞다.
*/
(root => {
  const W = 7.4, EDGE = 8.5, DEEP = 2.7, SIDE = 3.35, NEAR = .5, NET = 2.35, R = .36, RUN = 6.5, JUMP = 7.5, FALL = 19.2, AIR = 2 * JUMP / FALL, PEAK = JUMP * JUMP / 2 / FALL, SERVE = 7.1;
  /* 자리는 셋으로 적는다. x: 그물에서 좌우로, z: 깊이(앞이 +, 뒤가 -), y: 높이.
     W: 한쪽 길이. DEEP: 깊이의 반. EDGE, SIDE, NEAR: 사람이 갈 수 있는 끝과 그물 앞. NET: 그물 높이. R: 공 반지름. 사람 키는 1.9쯤, 손을 뻗으면 2.3 */
  const TIME = 120, STOP = 172, REST = 2300, GRACE = 450, HOLD = .4, SLEEP = 7000, BACK = 12000, KIND = ["serve", "ace", "bump", "dig", "toss", "over", "spike", "tip", "fire", "block", "soft"], MOVE = 90, TWICE = .42, EARLY = .3, LOW = .95, HAND = 2.15;
  /* TWICE: 이 안에 또 누르면 두 번 누른 것. EARLY: 공이 오기 전에 미리 눌러도 봐 주는 시간. LOW: 바닥에서 공을 받아치는 높이. HAND: 뛰어서 때릴 때 발에서 손까지 */
  /* pace: 공 빠르기. wide: 손이 닿는 거리. bot: [얼마나 늦게 알아채나(초), 자리를 얼마나 틀리나, 때릴 마음, 막을 마음] */
  /* soft: 사람이 더 적은 팀의 봇. 봇이 초보보다 잘하면 혼자 온 사람이 못 이긴다. up: 공이 이어질수록 빨라지는 빠르기 */
  const LV = { easy: { pace: .84, wild: .8, wide: 1.2, up: 6, bot: [.5, .62, .4, .12], soft: [.72, .85, .22, .05] }, normal: { pace: 1, wild: 1, wide: 1, up: 8, bot: [.36, .48, .66, .32], soft: [.42, .55, .56, .24] }, hard: { pace: 1.14, wild: 1.2, wide: .95, up: 9, bot: [.25, .36, .86, .55], soft: [.25, .36, .86, .55] } };
  const SPOT = { 2: [[2.5, -.9], [5.2, .9]], 3: [[1.9, 0], [4.9, -1.4], [4.9, 1.4]], 4: [[1.7, -1.5], [3, 1.5], [4.5, -1.5], [6, 1.5]] }, SPARE = ["모래알", "파도", "갈매기", "조개", "소라", "튜브", "수박", "빙수"];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, num = (v, a, b) => typeof v === "number" && v >= a && v <= b, r3 = v => Math.round(v * 1000) / 1000, HOT = /spike|fire|ace/, SENT = /^(serve|ace|over|spike|tip|fire|block)$/;

  class Volley {
    /* P: [{ id, nick, kid, team(0 빨강 1 파랑), me }]. 모자라는 자리는 봇이 채운다 */
    constructor({ P, lv = "normal", seed = 1, send = () => {}, say = () => {}, now = 0, rnd = Math.random, slow = () => 1 }) {
      Object.assign(this, { lv, L: LV[lv], send, say, rnd, slow, t: now, t0: now, r: 0, k: "wait", sc: [0, 0], over: false, gold: false, gone: new Set(), last: null, end: now + TIME * 1000, stop: now + STOP * 1000, from: now, ball: null, hist: [], srv: -1, turn: [0, 0], rally: 0, beat: now });
      const A = [...P].sort((a, b) => a.id < b.id ? -1 : 1), T = [0, 1].map(t => A.filter(p => p.team === t)), n = this.size = Math.max(2, ...T.map(L => L.length)), kids = ["dia", "koni", "ru"]; let b = 0;
      this.P = []; for (const t of [0, 1]) for (let j = 0; j < n; j++) { const p = T[t][j], i = this.P.length; this.P.push({ ...(p || { id: "bot" + i, nick: SPARE[(seed + b) % SPARE.length], kid: kids[(seed + b++) % 3], bot: true }), team: t, s: t ? 1 : -1, i, j, x: (t ? 1 : -1) * SPOT[n][j][0], z: SPOT[n][j][1], ox: 0, oz: 0, y: 0, vy: 0, d: 0, e: 0, tx: null, tz: 0, sw: -9, tp: -9, sp: -9, sv: -9, dv: -9, dd: 0, de: 0, aim: 0, aiz: 0, mag: null, up: false, run: 0, spd: 0, heard: now, st: { kill: 0, block: 0, dig: 0, toss: 0, ace: 0 }, think: null }); }
      this.me = this.P.find(p => p.me) || this.P[0]; this.men = this.P.filter(p => !p.bot).sort((a, b) => a.id < b.id ? -1 : 1);
    }
    get score() { return this.sc[this.me.team]; }
    get here() { const L = this.men.filter(p => !p.gone); return [...L.filter(p => !p.nod), ...L.filter(p => p.nod)]; } /* nod: 다른 앱을 보는 중. 맨 뒤로 미뤄서 봇과 점수를 다음 사람이 바로 이어받는다 */
    get lead() { return this.here[0]; }
    get mine() { return this.lead === this.me; }
    left(t = this.t) { return Math.max(0, this.end - t); }
    asleep(p) { return !p.me && !p.bot && (p.gone || p.nod || this.t - p.heard > SLEEP); }
    /* 내 기기가 움직이는 사람인가: 나, 그리고 내가 맨 앞이면 봇과 자리 비운 사람 */
    ctl(p) { return p.me || this.mine && (p.bot || this.asleep(p)); }

    /* ── 공의 길 ── 만들어질 때 그물에 걸리는지, 언제 어디에 떨어지는지를 한 번에 셈한다 */
    path(o, t = this.t) {
      const g = o.g, b = { ...o, t0: t, net: null, held: 0, hold: false }, at = s => [o.x + o.vx * s, o.y + o.vy * s - g * s * s / 2, o.vx, o.vy - g * s, o.z + o.vz * s];
      if (o.vx && Math.sign(o.vx) !== Math.sign(o.x)) { const s = -(o.x - Math.sign(o.x) * R * .6) / o.vx, [, y, , vy, z] = at(s); if (s > 0 && y > R && y < NET + R * .55) b.net = [s, Math.sign(o.x) * R * .6, y, -o.vx * .12, Math.min(vy * .25, 0), z, o.vz * .3]; }
      const fall = (y, vy) => (vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * (y - R)))) / g; b.land = b.net ? b.net[0] + fall(b.net[2], b.net[4]) : fall(o.y, o.vy); [b.lx, , , , b.lz] = this.pos(b, b.land); return b;
    }
    pos(b, s) { const g = b.g, n = b.net; let x = b.x, y = b.y, vx = b.vx, vy = b.vy, z = b.z, vz = b.vz; if (n && s > n[0]) { [, x, y, vx, vy, z, vz] = n; s -= n[0]; } return [x + vx * s, y + vy * s - g * s * s / 2, vx, vy - g * s, z + vz * s]; }
    /* 지금 공: [x, y, vx, vy, z]. 떨어진 뒤에는 그 자리 */
    now(b = this.ball, t = this.t) { return this.pos(b, Math.min(b.land, (t - b.t0) / 1000)); }
    /* 이 높이까지 내려오는 때(초)와 자리 [때, x, z] */
    down(b, y) { const n = b.net, g = b.g, f = (y0, vy) => { const q = vy * vy + 2 * g * (y0 - y); return q < 0 ? null : (vy + Math.sqrt(q)) / g; }; let s = f(b.y, b.vy); if (n && (s === null || s > n[0])) { s = f(n[2], n[4]); s = s === null ? n[0] : s + n[0]; } if (s === null || s < 0) s = Math.max(0, b.vy / g); const p = this.pos(b, s); return [s, p[0], p[4]]; }
    get heat() { return clamp((this.ball ? this.ball.n - 4 + (this.size - 2) * 2 : 0) / this.L.up + (this.t > this.end ? .5 + (this.t - this.end) / 32000 : 0), 0, 3); } /* 오래 이어질수록 빨라지고 어려워진다 */
    get grav() { return 10.4 * (this.L.pace * (1 + .32 * this.heat)) ** 2; }
    /* 높이 띄우기: 꼭대기 top 을 지나 xT, zT 로. 그물을 넘어야 하면 넘을 때까지 높인다 */
    lob(x, y, z, xT, zT, top, yT = R) { const g = this.grav; let b; for (let i = 0; i < 12; i++, top += .4) { const h = Math.max(top, y + .25), vy = Math.sqrt(2 * g * (h - y)), T = (vy + Math.sqrt(2 * g * (h - yT))) / g; b = { x, y, z, vx: (xT - x) / T, vy, vz: (zT - z) / T, g }; if (Math.sign(x) === Math.sign(xT) || !this.path(b).net) break; } return b; }
    /* 내리꽂기: 되도록 빠르게, 그물에 걸리면 조금씩 느리게(높아지게) */
    hit(x, y, z, xT, zT, v) { const g = this.grav; let T = Math.hypot(xT - x, y, zT - z) / (v * this.L.pace), b; for (let i = 0; i < 44; i++, T *= 1.05) { b = { x, y, z, vx: (xT - x) / T, vy: (R - y) / T + g * T / 2, vz: (zT - z) / T, g }; if (!this.path(b).net) break; } return b; }

    /* ── 건드리기 ── c: 우리 쪽에서 몇 번째로 건드린 공인가(이번 것까지). q: 0 아슬아슬 1 보통 2 딱! f: 딱! 이 이어진 수 */
    /* 순번은 없다. 우리 쪽에서 세 번 안이면 누구든, 같은 사람이 이어서라도 칠 수 있다. 다만 이미 상대에게 넘긴 공은 그물에 걸려 떨어질 때만 */
    can(p) { const b = this.ball; if (this.k !== "play" || !b || b.done) return false; if (b.side !== p.s) return true; if (b.a === "over" && b.i === p.i && p.sp > 0 && !b.net && this.t - b.t0 < 650) return true; /* 세 번째를 살짝 넘긴 바로 뒤에 한 번 더 누르면 따라 뛰어 내리꽂는다 */ return b.n > 0 && b.c < 3 && (!SENT.test(b.a) || !!b.net && (this.t - b.t0) / 1000 > b.net[0]); }
    /* 띄울 자리: 방향키를 누르고 있으면 그쪽으로, 아니면 그물 쪽으로 조금. 봇은 같은 팀 사람 쪽으로 띄워 준다 */
    feed(p) {
      const s = p.s, pal = !p.me && !this.human(p) ? this.P.filter(q => q.team === p.team && this.human(q)).sort((a, b) => Math.abs(a.x - p.x) + Math.abs(a.z - p.z) - Math.abs(b.x - p.x) - Math.abs(b.z - p.z))[0] : null; if (pal) return [s * clamp(Math.abs(pal.x) * .8, 1.5, 4.2), clamp(pal.z * .9, -2, 2)];
      const n = p.aim && p.aiz ? .75 : 1; return [s * clamp(Math.abs(p.x) * (p.aim ? 1 : .78) + p.aim * s * 2.5 * n, 1.2, W - 1.1), clamp(p.z * (p.aiz ? 1 : .85) + p.aiz * 2.1 * n, .5 - DEEP, DEEP - .5)];
    }
    touch(p, a, x, y, z) {
      const b = this.ball, s = p.s, own = b.side === s && b.a !== "hold", c0 = own ? b.c : 0, w = this.L.wild * (1 + this.heat), rn = m => (this.rnd() * 2 - 1) * m * w, d = Math.hypot(x - p.x, z - p.z), to = p.aim * -s /* 1: 그물 쪽으로 누름, -1: 뒤로 누름 */, e = (this.t - b.t0) / 1000, hot = !own && HOT.test(b.a), side = (m, i) => clamp((p.aiz ? p.aiz * m : p.z * i) + rn(.55), .25 - DEEP, DEEP - .25); let q = 1, f = own ? b.f : 0, o, c = Math.min(3, c0 + 1); const tapped = !p.auto, here = !p.aim && !p.aiz; /* 방향키 없이 띄우면 낮게: 바로 한 번 더 눌러 때릴 수 있게 */
      if (a === "bump") {
        q = tapped ? d < .8 ? 2 : 1 : d < (hot ? .6 : .9) ? 1 : 0; if (b.a === "fire") q = Math.max(0, q - 1); /* 때맞춰 누르면 딱! 센 공을 팔 끝으로 받으면 엉뚱한 데로 튄다 */
        if (hot && !q) o = this.lob(x, y, z, clamp(p.x + rn(4.6), -9.4, 9.4), clamp(p.z + rn(2.8), -4, 4), 3 + this.rnd() * 1.6, 1.1); else { const [fx, fz] = tapped ? this.feed(p) : [s * clamp(Math.abs(p.x) * .62, 1.6, 4), p.z * .6]; o = this.lob(x, y, z, fx + rn([1.5, .5, .12][q]), clamp(fz + rn([1.1, .4, .1][q]), .3 - DEEP, DEEP - .3), tapped && here ? 4.1 : [4.1, 4.5, 4.8][q], 1.1); } f = q === 2 ? 1 : 0;
      }
      else if (a === "dig") { q = d < .7 ? 1 : 0; o = this.lob(x, y, z, s * 2.8 + rn([1.6, .8][q]), p.z * .6 + rn([1, .5][q]), 4.6, 1.1); f = 0; }
      else if (a === "toss") { q = tapped && d < .85 && y > 1.15 ? 2 : 1; const [fx, fz] = this.feed(p); o = this.lob(x, y, z, fx + rn([1, .35, .1][q]), clamp(fz + rn([.8, .3, .08][q]), .3 - DEEP, DEEP - .3), here && p.me ? 4 : q === 2 ? 4.9 : 4.5, 1.1); f = q === 2 ? Math.min(3, f + 1) : 0; }
      else if (a === "over" || a === "serve") { o = this.lob(x, y, z, -s * clamp(4.4 + to * 2.1 + rn(.7), 1.3, W - .5), side(1.9, .4), a === "serve" ? 4.5 : 4.8); f = 0; }
      else if (a === "ace") { o = this.hit(x, y, z, -s * clamp(5.3 + to * 1.4 + rn(.5), 2.6, W - .35), side(2, .3), 13); f = 0; }
      else if (a === "spike") {
        const air = p.y > .3, good = air && y > 2.95 && b.vy - b.g * e < 2.2; q = good ? 2 : air ? 1 : 0; /* 높이 떠서 내려오는 공을 때릴수록 세다 */
        if (to < 0 && air) { a = "tip"; o = this.lob(x, y, z, -s * clamp(1.9 + rn(.35), 1.2, 2.9), side(1.9, .5), Math.max(y + .3, 3.8)); } else { const fire = f >= 2 && air; if (fire) a = "fire"; o = this.hit(x, y, z, -s * clamp((to > 0 ? 6.2 : 4.5) + rn(.8), 2, W - .3), side(2.1, -.35), fire ? 23 : [11, 14.5, 18][q]); } f = 0;
      }
      else if (a === "block") { o = this.hit(x, y, z, -s * clamp(1.4 + this.rnd() * 3, 1, 5.5), clamp(z + rn(1), -DEEP, DEEP), 14); c = 0; f = 0; q = 2; }
      else { o = this.lob(x, y, z, s * (1.8 + this.rnd() * 2.4), clamp(z + rn(1), -2.2, 2.2), 4 + this.rnd() * .8, 1.1); c = 0; f = 0; } /* soft: 막은 손에 맞고 우리 쪽으로 높이 떴다 */
      p.sw = -9; if (/spike|tip|fire|over|serve|ace|block|soft/.test(a)) p.sp = -9; const m = { k: "t", r: this.r, n: b.n + 1, i: p.i, a, q, f, c, e: r3(e), p: b.i, x: r3(o.x), y: r3(o.y), z: r3(o.z), vx: r3(o.vx), vy: r3(o.vy), vz: r3(o.vz), g: r3(o.g) }; this.send(m); this.put(m);
    }
    put(m) {
      const p = this.P[m.i], old = this.ball ? this.now() : null, b = this.path({ ...m, side: p.s }); if (old && this.k === "play" && !p.me) { b.ox = old[0] - m.x; b.oy = old[1] - m.y; b.oz = old[4] - m.z; b.ot = this.t; } this.hist.length = Math.min(this.hist.length, m.n); this.hist[m.n] = m; if (this.k === "serve") this.k = "play"; this.ball = b;
      if (m.a === "toss" && m.q === 2) p.st.toss++; if (m.a === "dig" || m.a === "bump" && m.q === 2 && this.hist[m.n - 1] && /spike|fire/.test(this.hist[m.n - 1].a)) p.st.dig++; this.P.forEach(q => { q.think = null; }); this.say("touch", { p, a: m.a, q: m.q, f: m.f, c: m.c, x: m.x, y: m.y, z: m.z, b });
    }
    beats(a, b) { return a.e < b.e - 1e-9 || Math.abs(a.e - b.e) < 1e-9 && a.i < b.i; }

    /* ── 사람 움직이기 ── */
    /* d: -1 왼쪽, 1 오른쪽. e: -1 뒤(위로), 1 앞(아래로). 누르고 있는 쪽이 공을 보낼 쪽이기도 하다 */
    go(d, e = 0, p = this.me) { p.aim = d; p.aiz = e; if (p.d === d && p.e === e && p.tx === null) return; p.d = d; p.e = e; p.tx = null; this.tell(p); }
    fit(s, x, z) { return [clamp(x, s < 0 ? -EDGE : NEAR, s < 0 ? -NEAR : EDGE), clamp(z, -SIDE, SIDE)]; }
    walk(p, x, z) { [x, z] = this.fit(p.s, x, z); if (p.tx !== null && Math.abs(p.tx - x) + Math.abs(p.tz - z) < .14) return; p.tx = x; p.tz = z; p.d = p.e = 0; this.tell(p); }
    jump(p = this.me) { if (this.over || p.y > 0 || this.k === "rest" || this.k === "wait" || this.t / 1000 - p.dv < .8) return false; p.vy = JUMP; p.y = .001; p.up = true; this.tell(p, true); this.say("jump", { p }); return true; }
    /* 단추(스페이스) 하나로: 한 번은 토스, 잇달아 두 번은 뛰어서 상대에게 내리꽂기. 서브도 한 번은 살짝, 두 번은 강서브 */
    tap(p = this.me) {
      if (this.over) return; const t = this.t / 1000, twice = t - p.tp < TWICE; p.tp = twice ? -9 : t;
      if (this.k === "serve") { if (p.i !== this.srv || this.t - this.from < 350) { p.tp = -9; return; } if (p.sv < 0) { p.sv = t; this.tell(p, true); this.say("up", { p }); } else if (!p.up && t - p.sv < .55) this.jump(p); return; }
      if (this.k !== "play" || t - p.dv < .8) return; if (twice) { this.smash(p); return; }
      p.sw = t; p.auto = false; if (this.reach(p)) return; if (p.y > 0) { this.say("swing", { p }); return; }
      /* 공이 곧 떨어지는데 손이 안 닿으면 몸을 날린다 */
      const b = this.ball, left = b.land - (t - b.t0 / 1000), dx = b.lx - p.x, dz = b.lz - p.z, d = Math.hypot(dx, dz); if (!this.can(p) || Math.sign(b.lx) !== p.s || left > .5 || d < 1.15 || d > 3.9 || Math.abs(b.lx) > EDGE + .6 || Math.abs(b.lz) > SIDE + .6) return;
      const v = clamp((d - .5) / .28, 3, 9.6); p.sw = -9; p.dv = t; p.dd = dx / d * v; p.de = dz / d * v; p.tx = null; this.tell(p, true); this.say("dive", { p });
    }
    /* 휴대폰의 스파이크 단추: 잇달아 두 번 누른 것과 같다 */ slam(p = this.me) { p.tp = -9; this.tap(p); if (p.tp > 0) this.tap(p); }
    /* 때리겠다고 마음먹기. 상대 공이면 바로 뛰어 막고, 우리 공이면 때맞춰 저절로 뛴다(fly) */
    smash(p) { const b = this.ball, t = this.t / 1000; p.sw = -9; p.auto = false; p.sp = t; if (b.side !== p.s ? Math.sign(b.lx) !== p.s : !this.can(p)) { p.sp = -9; if (b.side !== p.s) this.jump(p); return; } this.fly(p); }
    fly(p) {
      if (p.sp < 0) { p.mag = null; return; } const t = this.t / 1000, b = this.ball, s = t - b.t0 / 1000; if (t - p.sp > 1.7 || t - p.dv < .8 || !this.can(p) || Math.sign(b.lx) !== p.s && b.side !== p.s) { if (p.y === 0) p.sp = -9; p.mag = null; return; }
      if (p.y > 0) { const [x, , , , z] = this.pos(b, Math.min(b.land, s + .07)); p.mag = this.fit(p.s, x + p.s * .3, z); return; }
      /* 지금 뛰면 손과 공이 만나나 */ for (let u = .12; u < .36; u += .04) { const [x, y, , , z] = this.pos(b, Math.min(b.land, s + u)), h = y - (JUMP * u - FALL * u * u / 2); if (Math.sign(x) === p.s && h > 1.5 && h < 2.7 && Math.hypot(x + p.s * .3 - p.x, z - p.z) < .75 + RUN * u) { p.mag = this.fit(p.s, x + p.s * .3, z); this.jump(p); return; } }
      /* 아직이면 방향키를 안 누르고 있을 때만 그 자리로 걸어간다 */ const [, x, z] = this.down(b, PEAK * .8 + HAND); p.mag = p.d || p.e || p.tx !== null ? null : this.fit(p.s, x + p.s * .3, z);
    }
    shoot(p) { const strong = p.y > PEAK * .5; this.ball.done = false; p.auto = false; p.sv = -9; this.touch(p, strong ? "ace" : "serve", p.x - p.s * .35, p.y + 2, p.z); if (p.me && (p.aim || p.aiz)) { p.d = p.aim; p.e = p.aiz; this.tell(p, true); } /* 방향키를 누른 채 서브했으면 그대로 달린다 */ }
    tell(p, must = false) { p.told = p.told || 0; const b = this.ball, n = this.men.length, idle = !b || Math.sign(b.lx) !== p.s || Math.abs(b.lx - p.x) + Math.abs(b.lz - p.z) > 3.5, gap = (p.me ? MOVE : MOVE * 1.6) * Math.max(1, this.slow()) * (n > 5 ? 2 : n > 3 ? 1.5 : 1) * (idle ? 2.5 : 1); /* 공과 먼 사람은 띄엄띄엄 */ if (!must && this.t - p.told < gap) { p.late = true; return; } p.late = false; p.told = this.t; if (this.men.length < 2) return; const t = this.t / 1000, to = p.mag || (p.tx !== null ? [p.tx, p.tz] : null); this.send({ k: "m", r: this.r, i: p.i, x: r3(p.x), z: r3(p.z), d: p.d, e: p.e, ...(to ? { to: to.map(r3) } : {}), ...(p.y > 0 ? { y: r3(p.y), v: r3(p.vy) } : {}), ...(t - p.dv < .5 ? { dv: r3(t - p.dv), dd: r3(p.dd), de: r3(p.de) } : {}), ...(p.sv > 0 ? { u: r3(t - p.sv) } : {}), ...(must && p.me && this.r ? { sy: this.state() } : {}) }); }
    /* ── 끊겼다 돌아온 기기 맞추기 ── 다른 사람 소식을 5초 넘게 하나도 못 들은 기기는 cold. 먼저 만난 멀쩡한 기기의 점수와 공으로 갈아탄다 */
    state() { return [this.sc[0], this.sc[1], Math.max(0, this.srv), Math.round(Math.max(-90000, this.end - this.t)), this.gold ? 1 : 0, this.k === "rest" ? 0 : 1, this.cold ? 1 : 0]; }
    alone() { const L = this.men.filter(p => !p.me && !p.bye); if (L.length && L.every(p => this.t - p.heard > 5000)) this.cold = true; }
    meet(s, r, y) {
      if (!Array.isArray(y) || y.length !== 7 || !int(r, 1, 99) || !int(y[0], 0, 99) || !int(y[1], 0, 99) || !int(y[2], 0, this.P.length - 1) || !int(y[3], -90000, TIME * 1000) || !y.slice(4).every(v => v === 0 || v === 1)) return;
      if (!this.cold) { if (y[6] && this.here.filter(p => p !== s)[0] === this.me) this.help(); return; }
      if (y[6] && s !== this.lead) { if (this.mine) { this.cold = false; this.help(); } return; } this.cold = false; this.want = this.t + 2500; this.end = this.t + y[3]; this.gold = !!y[4];
      if (r === this.r && y[0] === this.sc[0] && y[1] === this.sc[1] && (this.k !== "rest") === !!y[5]) return;
      this.sc = [y[0], y[1]]; this.srv = y[2]; this.turn[this.P[y[2]].team] = this.P[y[2]].j; this.again = null; if (y[5]) { this.r = r - 1; this.serve(); } else { this.r = r; if (this.ball) this.ball.done = true; this.rest(900); } this.say("sync", {});
    }
    /* 돌아온 사람에게 지금 점수와 공을 바로 알려 준다 */
    help() { if (this.t - (this.helped || -9e9) < 900) return; this.helped = this.t; this.tell(this.me, true); const z = this.hist[this.hist.length - 1]; if (z && this.k === "play") this.send({ ...z, L: 1 }); }
    walkers(dt) {
      const t = this.t / 1000; for (const p of this.P) {
        const dv = t - p.dv, x0 = p.x, z0 = p.z, at = (x, z, v) => { const gx = x - p.x, gz = z - p.z, g = Math.hypot(gx, gz), m = Math.min(1, v * dt / (g || 1)); p.x += gx * m; p.z += gz * m; }; if (this.k === "serve" && p.i === this.srv) { p.d = p.e = 0; p.tx = null; p.mag = null; }
        if (dv < .8) { if (dv < .3) { p.x += p.dd * dt; p.z += p.de * dt; } } else if (p.mag && p.sp > 0) at(p.mag[0], p.mag[1], RUN * 1.05); else if (p.tx !== null) at(p.tx, p.tz, RUN); else { const v = RUN * (p.y > 0 ? .8 : 1) * (p.d && p.e ? .7071 : 1) * dt; p.x += p.d * v; p.z += p.e * v; }
        /* 봇은 같은 팀 사람 위에 겹쳐 서지 않는다 */ if (p.bot && dv > .8 && !p.y && p.sp < 0 && this.k === "play" && this.ctl(p)) for (const q of this.P) if (q.team === p.team && !q.bot) { const gx = p.x - q.x, gz = p.z - q.z, g = Math.hypot(gx, gz); if (g < 1.05) { const m = 3.2 * dt / (g || 1); p.x += (g ? gx : -p.s * .1) * m; p.z += (gz || .1) * m; } }
        [p.x, p.z] = this.fit(p.s, p.x, p.z); if (p.y > 0 || p.vy > 0) { p.y += p.vy * dt - FALL * dt * dt / 2; p.vy -= FALL * dt; if (p.y <= 0) { p.y = 0; p.vy = 0; p.up = false; this.say("foot", { p }); } } const f = Math.exp(-dt * 9); p.ox *= f; p.oz *= f; p.run = (p.x - x0) / dt; p.spd = Math.hypot(p.x - x0, p.z - z0) / dt;
      }
    }
    /* 닿았나. 순번도 차례도 없이 손에 닿으면 친다 */
    reach(p) {
      const b = this.ball; if (!this.can(p)) return false; const s = (this.t - b.t0) / 1000; if (s >= b.land) return false; const t = this.t / 1000, [x, y, vx, vy, z] = this.now(), mineSide = Math.sign(x) === p.s, d = Math.hypot(x - p.x, z - p.z), h = y - p.y, dv = t - p.dv, G = this.L.wide, hot = b.side !== p.s && HOT.test(b.a);
      /* 막기: 뛰어서 손을 뻗은 채로, 넘어오는 센 공 */
      if (p.y > .2 && b.side !== p.s && /spike|fire/.test(b.a) && Math.abs(p.x) < 1.8 && Math.abs(x) < .8 && Math.abs(z - p.z) < 1.15 && Math.sign(vx) === p.s && h > 1.1 && h < 2.7) { this.touch(p, b.a !== "fire" && Math.abs(z - p.z) < .75 && h > 1.4 ? "block" : "soft", x, y, z); return true; }
      if (!mineSide || b.side !== p.s && Math.abs(x) < .3) return false; const own = b.side === p.s, c = own ? b.c : 0; if (own && s < .2) return false; const say = (a, auto) => { p.auto = auto; this.touch(p, a, x, y, z); return true; };
      /* 뛰어서 때리기 */
      if (p.sp > 0 && p.y > .25) return d < 1.2 * G && h > 1.2 && h < 2.9 && (p.vy < JUMP * .38 || h < 1.45 || vy > 0 && h > 2.4) ? say("spike", false) : false;
      if (dv < .5) return d < 1.3 && h < 1.25 && say(c > 1 ? "over" : "dig", false); if (dv < .8 || p.y > .4) return false;
      /* 때맞춰 누르기. 세 번째에는 두 번 누르는지 잠깐 기다렸다가 넘긴다 */
      const since = t - p.sw; if (since < EARLY && d < 1.3 * G && h > .6 && h < 2.5 && (own || vy < 0) && !(c > 1 && since < .2 && h > .7)) return say(c > 1 ? "over" : c ? "toss" : "bump", false);
      if (vy < 0 && d < (hot ? .78 : .98) * G && h < LOW + .2 && !(c > 1 && since < .2 && h > .7)) { if (p.sp > 0 && !hot) return say("spike", false); /* 뛸 새가 없었으면 선 채로 넘긴다 */ if (h > .6 && this.yield(p, d)) return false; return say(c > 1 ? "over" : c ? "toss" : "bump", true); } return false;
    }

    /* 지금 누르면 바로 손에 닿나(단추와 공에 불을 켜 준다) */
    ripe(p = this.me) { const b = this.ball; if (!b || this.over) return false; if (this.k === "serve") return p.i === this.srv && p.sv < 0; if (!this.can(p) || p.y > 0) return false; const [x, y, , vy, z] = this.now(), own = b.side === p.s; return Math.sign(x) === p.s && Math.hypot(x - p.x, z - p.z) < 1.3 * this.L.wide && y > .6 && y < 2.5 && (own ? (this.t - b.t0) / 1000 > .2 : vy < 0); }

    /* 봇은 가까이 온 사람에게 늘 양보한다. 사람끼리는 공에 확실히 더 가까운 쪽이 먼저(둘이 같이 쳐서 공이 두 번 튀어 보이지 않게). 단추를 누른 사람은 양보하지 않는다 */
    yield(p, d) { const [x, , , , z] = this.now(), man = this.human(p); return this.P.some(q => { if (q === p || q.team !== p.team || q.y > .4 || this.t / 1000 - q.dv < .8 || q.gone) return false; const e = Math.hypot(x - q.x, z - q.z), h = this.human(q); if (man) return h && e < .8 && e < d - .15; return h ? e < 1.05 : e < .8 && (e < d - .04 || e < d + .04 && q.i < p.i); }); }

    /* ── 봇 ── */
    brain(p) {
      const b = this.ball, B = this.few === p.team ? this.L.soft : this.L.bot, t = this.t, s = (t - b.t0) / 1000, M = this.P.filter(q => q.team === p.team), rn = m => (this.rnd() * 2 - 1) * m; if (p.y > 0 && !p.think || p.sp > 0) return;
      if (!p.think) p.think = { at: t + 1000 * B[0] * (.7 + this.rnd() * .6), ox: rn(B[1]), oz: rn(B[1]), hit: this.rnd() < B[2], wall: this.rnd() < B[3], aim: this.rnd() < .2 ? p.s : this.rnd() < .5 ? 0 : -p.s, aiz: [-1, 0, 1][this.rnd() * 3 | 0] }; const k = p.think; if (t < k.at) return;
      const [hx, hz] = SPOT[this.size][p.j], come = Math.sign(b.lx) === p.s && Math.abs(b.lx) < W + .45 && Math.abs(b.lz) < DEEP + .45, own = b.side === p.s, c = own ? b.c : 0, home = () => this.walk(p, p.s * hx, hz + clamp(b.lz * .2, -.5, .5));
      if (!come) { /* 상대 공: 제자리로. 그물 앞 한 명은 막으러 */
        const front = M.every(q => Math.abs(q.x) >= Math.abs(p.x) - .01); if (!own && b.side && b.c === 2 && k.wall && front) { const [q, x, z] = this.down(b, PEAK * .8 + HAND); if (Math.abs(x) < 3.2) { this.walk(p, p.s * .8, z); if (s > q - .14 && s < q + .1 && Math.abs(p.x) < 1.3 && Math.abs(p.z - z) < .9) this.jump(p); return; } } home(); return;
      }
      if (!this.can(p)) return; /* 누가 맡나. 사람이 갈 만하면 사람에게 맡긴다 */
      const rest = b.land - s, far = q => Math.hypot(q.x - b.lx, q.z - b.lz), cost = q => { const d = far(q), h = this.human(q), late = h && d > rest * RUN * .85 + .8; return d + (own && b.i === q.i && !h ? 1.3 : 0) - (h && !late ? c ? 3 : 1.5 : 0) + (late ? 9 : 0) + (q.y > 0 || t / 1000 - q.dv < .8 ? 1.5 : 0); }, F = [...M].sort((a, z) => cost(a) - cost(z) || a.i - z.i), best = F[0];
      if (best !== p) { if (F[1] === p && M.length === 2 && c) this.walk(p, p.s * (Math.abs(best.x) > 3.6 ? 2.2 : 4.8), clamp(-Math.sign(best.z || 1) * 1.1, -2, 2)); else home(); return; }
      if (own && (c === 2 || c === 1 && k.hit && k.aim === 0 && b.q === 2) && k.hit) { const [q, x, z] = this.down(b, PEAK * .8 + HAND); if (Math.abs(x) < 5.4 && q > s + .1) { this.walk(p, x + p.s * .3 + k.ox * .5, z + k.oz * .5); if (s > q - .32 && Math.hypot(p.x - x, p.z - z) < 1.7) { p.aim = k.aim; p.aiz = k.aiz; this.smash(p); } return; } }
      const [q1, x1, z1] = this.down(b, 1.2); this.walk(p, x1 + k.ox, z1 + k.oz); if (own && c === 1 && this.lv !== "easy" && !k.sent) { const [q2, x2, z2] = this.down(b, 1.9); if (s > q2 && Math.hypot(p.x - x2, p.z - z2) < 1.1) { k.sent = true; p.aim = p.aiz = 0; p.auto = false; p.sw = t / 1000; } }
      if (rest < .3 && far(p) > 1.15 && far(p) < 2.9 && !k.dive && q1 > 0) { k.dive = true; if (this.rnd() < B[2]) { p.aim = p.aiz = 0; this.tap(p); p.tp = -9; } }
    }
    human(p) { return !p.bot && !this.asleep(p); }

    /* ── 차례 ── */
    serve() { /* 새 공 */ this.r++; this.k = "serve"; this.from = this.t; this.hist = []; const p = this.P[this.srv]; this.P.forEach(q => { q.tx = null; q.mag = null; q.d = q.e = 0; q.dv = q.sw = q.tp = q.sp = q.sv = -9; q.y = 0; q.vy = 0; q.up = false; q.think = null; [q.x, q.z] = this.home(q); q.auto = false; if (!q.me) q.aim = q.aiz = 0; }); this.ball = { a: "hold", n: 0, i: p.i, side: p.s, c: 0, f: 0, q: 1, x: p.x, y: 1.2, z: p.z, vx: 0, vy: 0, vz: 0, g: 10.4, t0: this.t, land: 9e9, lx: p.x, lz: p.z, net: null }; this.me.d = this.me.aim || 0; this.me.e = this.me.aiz || 0; this.say("serve", { p }); if ((this.me.d || this.me.e) && this.me !== p) this.tell(this.me); }
    home(p) { const [x, z] = SPOT[this.size][p.j]; return p.i === this.srv ? [p.s * SERVE, z * .6] : [p.s * x, z]; }
    first() { this.srv = this.seedSrv(); this.rest(900); }
    seedSrv() { return (this.size * 2 + (this.P[0].id.charCodeAt(0) + this.P[0].id.length)) % 2 * this.size; }
    rest(ms) { this.k = "rest"; this.from = this.t; this.until = this.t + ms; this.P.forEach(p => { p.think = null; p.mag = null; p.sp = -9; [p.tx, p.tz] = this.home(p); }); }
    /* 사람이 더 적은 팀(같으면 -1) */
    get few() { const n = [0, 1].map(i => this.men.filter(p => p.team === i && !p.gone).length); return n[0] === n[1] ? -1 : n[0] < n[1] ? 0 : 1; }
    /* 공을 기다리지 않고 바로 끝내기. time: 시간이 다 됐다. left: 상대 팀 사람이 모두 나갔다(남은 팀이 이긴다) */
    stopNow(y) { const sc = [...this.sc], t = this.men.find(p => !p.quit).team; if (y === "left") sc[t] = Math.max(sc[t], sc[1 - t] + 1); this.sent = { k: "p", r: this.r, w: t, y, i: -1, sc, sv: Math.max(0, this.srv), lf: Math.round(Math.max(-90000, this.end - this.t)), u: 2, by: this.me.i }; this.send(this.sent); this.again = [this.t + 600, this.t + 1500]; this.point(this.sent); }
    inside(b) { return Math.abs(b.lx) <= W + R * .6 && Math.abs(b.lz) <= DEEP + R * .6; }
    /* 점수: lead 만 정한다 */
    judge() {
      const b = this.ball, side = Math.sign(b.lx) || 1, inn = this.inside(b), w = inn ? side < 0 ? 1 : 0 : b.side < 0 ? 1 : 0, sc = [...this.sc]; sc[w]++; const by = this.P[b.i], ace0 = b.c === 1 && b.n > 1 ? this.hist[b.n - 1] : null, hit = by.team === w ? b : ace0 && this.P[ace0.i].team === w && /spike|fire|ace|tip|serve|over/.test(ace0.a) ? ace0 : null, good = hit ? hit.i : -1; /* 받다가 튕겨 나간 공은 때린 사람의 득점 */
      let sv = this.srv; if (this.P[this.srv].team !== w) { this.turn[w] = (this.turn[w] + 1) % this.size; sv = w * this.size + this.turn[w]; }
      const lf = Math.round(this.end - this.t), done = this.gold || lf <= 0 && sc[0] !== sc[1] || this.t > this.stop - 4000 ? 1 : 0; this.sent = { k: "p", r: this.r, w, y: hit ? hit.n === 1 ? "ace" : hit.a : inn ? "miss" : "out", i: good, sc, sv, lf, u: done ? 2 : lf <= 0 ? 1 : 0, by: this.me.i }; this.send(this.sent); this.again = [this.t + 600, this.t + 1500]; this.point(this.sent);
    }
    point(m) {
      this.sc = [...m.sc]; const p = this.P[m.i], b = this.ball; if (p) p.st[m.y === "ace" ? "ace" : m.y === "block" ? "block" : "kill"]++; this.srv = m.sv; this.turn[this.P[m.sv].team] = this.P[m.sv].j; if (!this.mine) this.end = this.t + m.lf; this.r = m.r; if (b) b.done = true; this.gold = m.u === 1; this.last = m; this.rest(REST);
      if (m.u === 2) { this.over = true; this.k = "over"; } this.say("point", { ...m, p, n: b ? b.n : 0 }); if (this.over) this.say("over", {});
    }
    tick(t) {
      if (this.again && t > this.again[0]) { this.again.shift(); this.send(this.sent); if (!this.again.length) this.again = null; } /* 점수 소식은 빠지면 안 되니 두 번 더 보낸다 */
      if (this.over) { const dt = Math.min(.05, Math.max(0, (t - this.t) / 1000)); this.t = t; if (dt) this.walkers(dt); return; } if (t - this.t > 1500) { /* 굳었다 깨어남 */ this.nap = t + 900; if (this.ball) this.ball.t0 += t - this.t - 100; this.t = t - 100; }
      while (this.t < t - .01) { const dt = Math.min(1000 / 90, t - this.t); this.t += dt; this.step(dt / 1000); if (this.over) return; }
    }
    step(dt) {
      const t = this.t, b = this.ball, at = this.here.indexOf(this.me), nap = t < this.nap; if (this.k === "wait") { if (t - this.t0 > 0) this.first(); return; }
      if (at === 0 && !nap) { if (t > this.stop && this.k === "play") { this.stopNow("time"); return; } if (t - this.t0 > 2500 && this.men.some(p => p.quit) && [0, 1].some(i => { const L = this.men.filter(p => p.team === i); return L.length && L.every(p => p.quit && (p.bye || t - p.qt > BACK)); }) && this.men.some(p => !p.quit)) { this.stopNow("left"); return; } }
      this.alone(); this.walkers(dt); if (this.k === "rest") { if (t >= this.until) this.serve(); return; }
      for (const p of this.P) { if (p.late && this.ctl(p)) this.tell(p); if (p.me && this.men.length > 1 && t - (p.told || 0) > 3000) this.tell(p, true); }
      if (this.k === "serve") {
        const p = this.P[this.srv]; if (!p.y) [p.x, p.z] = this.home(p); this.ball.x = p.x - p.s * .4; this.ball.z = p.z; const w = t - this.from, now = t / 1000; if (!this.ctl(p)) { if (w > 8500 + at * 900) this.shoot(p); return; }
        if (!p.me && p.sv < 0) { p.think = p.think || { at: 800 + this.rnd() * 700, j: this.rnd() < this.L.bot[2] * .6 }; if (w > p.think.at) { p.aim = this.rnd() < .5 ? 0 : -p.s; p.aiz = [-1, 0, 1][this.rnd() * 3 | 0]; p.sv = now; this.tell(p, true); this.say("up", { p }); } }
        else if (!p.me && p.think && p.think.j && !p.up && now - p.sv > .16) { p.think.j = false; this.jump(p); } else if (p.me && p.sv < 0 && w > 6000) this.tap(p);
        if (p.sv > 0 && (p.up ? p.vy < JUMP * .3 : now - p.sv > .56)) this.shoot(p); return;
      }
      if (this.k !== "play") return; const s = (t - b.t0) / 1000;
      if (s < b.land) {
        for (const p of this.P) if (this.ctl(p)) { if (!p.me) { this.brain(p); if (this.ball !== b) return; } this.fly(p); if (this.reach(p)) return; }
        /* 다른 기기의 사람이 받을 공: 소식이 올 때까지 손 위에서 아주 잠깐 기다린다 */
        b.hold = false; if (b.held < HOLD) for (const p of this.P) if (!this.ctl(p) && !p.gone && this.can(p) && p.y === 0) { const [x, y, , vy, z] = this.now(); if (vy < 0 && Math.sign(x) === p.s && Math.hypot(x - p.x, z - p.z) < .75 && y < 1.1 && (b.side !== p.s || s > .2)) { b.held += dt; b.t0 += dt * 1000; b.hold = true; break; } }
        return;
      }
      if (!b.down) { b.down = t; this.say("land", { x: b.lx, z: b.lz, inn: this.inside(b), b }); } if (at === 0 ? t - b.down > (this.men.length > 1 ? GRACE : 60) && !nap : t - b.down > GRACE + 1600 + at * 900 && !nap) this.judge();
    }
    /* ── 남이 보낸 것 ── */
    hear(id, o) {
      const s = this.men.find(p => p.id === id); if (!s || s.me || !o) return; if (this.over) { if (o.k === "m" && Array.isArray(o.sy) && this.last && this.last.u === 2 && this.t - (this.helped || -9e9) > 900) { this.helped = this.t; this.send({ ...this.last, by: this.me.i }); } return; } s.heard = this.t; if (s.gone) this.leave(id, false); const T = this.t; if (o.k === "z") { s.nod = o.h === 1; return; } if (s.nod) s.nod = false;
      if (o.k === "m") {
        if (o.sy) { this.meet(s, o.r, o.sy); if (this.over) return; }
        if (!int(o.i, 0, this.P.length - 1) || !num(o.x, -EDGE - .1, EDGE + .1) || !num(o.z, -SIDE - .1, SIDE + .1) || o.r !== this.r || this.k === "rest") return; const p = this.P[o.i]; if (p !== s && !(p.bot || this.asleep(p) || p.gone) || p.me) return;
        const sx = p.x + p.ox, sz = p.z + p.oz; [p.x, p.z] = this.fit(p.s, o.x, o.z); p.ox = clamp(sx - p.x, -3, 3); p.oz = clamp(sz - p.z, -3, 3); p.d = int(o.d, -1, 1) ? o.d : 0; p.e = int(o.e, -1, 1) ? o.e : 0; p.tx = null; if (Array.isArray(o.to) && num(o.to[0], -EDGE, EDGE) && num(o.to[1], -SIDE, SIDE)) [p.tx, p.tz] = this.fit(p.s, o.to[0], o.to[1]); if (num(o.y, 0, 3) && num(o.v, -12, 12)) { if (!p.y) this.say("jump", { p }); p.y = Math.max(.001, o.y); p.vy = o.v; } if (num(o.u, 0, 1) && p.i === this.srv && this.k === "serve" && p.sv < 0) { p.sv = T / 1000 - o.u; this.say("up", { p }); } if (num(o.dv, 0, 1) && num(o.dd, -10, 10) && num(o.de, -10, 10)) { if (T / 1000 - p.dv > .8) this.say("dive", { p }); p.dv = T / 1000 - o.dv; p.dd = o.dd; p.de = o.de; } return;
      }
      if (o.k === "t") {
        if (!int(o.r, 1, 99) || !int(o.n, 1, 400) || !int(o.i, 0, this.P.length - 1) || !KIND.includes(o.a) || !int(o.q, 0, 2) || !int(o.f, 0, 3) || !int(o.c, 0, 3) || !num(o.e, 0, 99) || !num(o.x, -12, 12) || !num(o.y, -.5, 9) || !num(o.z, -8, 8) || !num(o.vz, -40, 40) || !num(o.vx, -40, 40) || !num(o.vy, -40, 40) || !num(o.g, 5, 40)) return;
        if (o.r > this.r + 1 || o.r < this.r || o.r === this.r && this.k === "rest") return; if (o.r === this.r + 1) { if (this.k !== "rest") return; this.serve(); } if (this.k === "serve" && o.n > 0) this.srv = this.srv; const had = this.hist[o.n];
        if (o.L) { const z = this.hist[this.hist.length - 1]; if ((s === this.lead || this.want > T) && !(z && z.n === o.n && z.i === o.i && z.e === o.e)) this.put(o); return; } if (had) { if (had.i === o.i && had.e === o.e) return; if (this.beats(o, had)) this.put(o); if (this.mine) this.send({ ...this.hist[this.hist.length - 1], L: 1 }); return; }
        if (o.n > 1 && this.hist[o.n - 1] && this.hist[o.n - 1].i !== o.p) { if (this.mine) this.send({ ...this.hist[this.hist.length - 1], L: 1 }); return; } this.put(o); return;
      }
      if (o.k === "p") { /* 앞장선 사람이 경기를 끝냈다: 같은 점수를 이미 들었어도 끝은 받는다 */ const fin = o.u === 2 && (s === this.lead && !!this.last && this.last.u !== 2 && o.r === this.last.r || !!this.cold);
        if (!int(o.r, 0, 99) || o.r > this.r + 3 && s !== this.lead && !this.cold || !int(o.w, 0, 1) || !Array.isArray(o.sc) || o.sc.length !== 2 || !o.sc.every((v, i) => int(v, 0, 99) && v <= this.sc[i] + Math.max(4, o.r - this.r + 1)) || !int(o.sv, 0, this.P.length - 1) || !int(o.i, -1, this.P.length - 1) || !int(o.lf, -90000, TIME * 1000) || !int(o.u, 0, 2) || typeof o.y !== "string") return;
        if (!fin && (o.r < this.r || o.r === this.r && this.k === "rest" && (!this.last || this.last.r !== o.r ? false : !(o.by < this.last.by)))) return; if (!fin && this.last && this.last.r === o.r && this.last.by === o.by) return; this.point(o);
      }
    }
    /* quit: 방에서 아주 나갔다(먼저 끝낸 것과 다르다) */
    leave(id, gone, quit = false, bye = false) { const p = this.men.find(q => q.id === id); if (!p || p.me) return; if (quit && !p.quit) p.qt = this.t; p.quit = quit; p.bye = bye; if (!!p.gone === gone || this.over) return; p.gone = gone; if (!gone) p.heard = this.t; this.say(gone ? "leave" : "back", { p }); }
    /* 내가 다른 앱을 보러 갔다 왔다 */
    hide(h) { this.me.nod = h; if (!this.over) this.send({ k: "z", h: h ? 1 : 0 }); }
  }
  root.VOLLEY = { Volley, W, EDGE, DEEP, SIDE, NET, R, PEAK, AIR, TIME, STOP, REST, LV, SPOT };
})(typeof window !== "undefined" ? window : globalThis);
