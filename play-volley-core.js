/*
  비치발리볼!의 규칙과 공 움직임. 화면(play-volley.html)과 떼어 놓아 node 시험에서도 같이 씁니다.
  공은 누가 건드리기 전까지 정해진 길로만 난다. 그래서 건드린 사람의 기기가 "어디서 어디로"만 한 번 보내면 모두가 같은 공을 본다.
  내가 건드렸는지는 내 기기가 정한다(인터넷이 느려도 내 손에는 바로 맞는다). 점수와 봇은 줄에서 맨 앞에 있는 사람(lead)의 기기가 정하고, 그 사람이 나가면 다음 사람이 이어받는다.
  둘이 같은 공을 같이 건드리면 공이 난 지 더 일찍 건드린 쪽이 맞다.
*/
(root => {
  const W = 6.6, EDGE = 7.6, NEAR = .55, NET = 2.95, R = .42, RUN = 5.6, JUMP = 9.4, FALL = 24, AIR = 2 * JUMP / FALL, PEAK = JUMP * JUMP / 2 / FALL, SERVE = 6.3;
  /* W: 한쪽 길이. EDGE, NEAR: 사람이 갈 수 있는 끝과 그물 앞. NET: 그물 높이. R: 공 반지름. 사람 키는 2.5쯤, 손을 뻗으면 2.95 */
  const TIME = 120, STOP = 172, REST = 2300, GRACE = 450, HOLD = .4, SLEEP = 7000, KIND = ["serve", "ace", "bump", "dig", "toss", "over", "spike", "tip", "fire", "block", "soft"], MOVE = 90;
  /* pace: 공 빠르기. bot: [얼마나 늦게 알아채나(초), 자리를 얼마나 틀리나, 때릴 마음, 막을 마음] */
  /* soft: 사람이 더 적은 팀의 봇. 봇이 초보보다 잘하면 혼자 온 사람이 못 이긴다. up: 공이 이어질수록 빨라지는 빠르기 */
  const LV = { easy: { pace: .84, wild: .8, up: 6.5, bot: [.5, .72, .4, .12], soft: [.72, 1, .22, .05] }, normal: { pace: 1, wild: 1, up: 10, bot: [.36, .56, .66, .32], soft: [.42, .64, .56, .24] }, hard: { pace: 1.14, wild: 1.2, up: 11, bot: [.25, .42, .86, .55], soft: [.25, .42, .86, .55] } };
  const SPOT = { 2: [2, 4.8], 3: [1.6, 3.6, 5.6], 4: [1.4, 2.9, 4.4, 5.9] }, SPARE = ["모래알", "파도", "갈매기", "조개", "소라", "튜브", "수박", "빙수"];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, num = (v, a, b) => typeof v === "number" && v >= a && v <= b, r3 = v => Math.round(v * 1000) / 1000;

  class Volley {
    /* P: [{ id, nick, kid, team(0 빨강 1 파랑), me }]. 모자라는 자리는 봇이 채운다 */
    constructor({ P, lv = "normal", seed = 1, send = () => {}, say = () => {}, now = 0, rnd = Math.random, slow = () => 1 }) {
      Object.assign(this, { lv, L: LV[lv], send, say, rnd, slow, t: now, t0: now, r: 0, k: "wait", sc: [0, 0], over: false, gold: false, gone: new Set(), last: null, end: now + TIME * 1000, stop: now + STOP * 1000, from: now, ball: null, hist: [], srv: -1, turn: [0, 0], rally: 0, beat: now });
      const A = [...P].sort((a, b) => a.id < b.id ? -1 : 1), T = [0, 1].map(t => A.filter(p => p.team === t)), n = this.size = Math.max(2, ...T.map(L => L.length)), kids = ["dia", "koni", "ru"]; let b = 0;
      this.P = []; for (const t of [0, 1]) for (let j = 0; j < n; j++) { const p = T[t][j], i = this.P.length; this.P.push({ ...(p || { id: "bot" + i, nick: SPARE[(seed + b) % SPARE.length], kid: kids[(seed + b++) % 3], bot: true }), team: t, s: t ? 1 : -1, i, j, x: (t ? 1 : -1) * SPOT[n][j], ox: 0, y: 0, vy: 0, d: 0, tx: null, sw: -9, dv: -9, dd: 0, aim: 0, up: false, heard: now, st: { kill: 0, block: 0, dig: 0, toss: 0, ace: 0 }, think: null }); }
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
      const g = o.g, b = { ...o, t0: t, net: null, held: 0, hold: false }, at = (x, y, vx, vy, s) => [x + vx * s, y + vy * s - g * s * s / 2, vx, vy - g * s];
      if (o.vx && Math.sign(o.vx) !== Math.sign(o.x)) { const s = -(o.x - Math.sign(o.x) * R * .6) / o.vx, [, y, , vy] = at(o.x, o.y, o.vx, o.vy, s); if (s > 0 && y > R && y < NET + R * .55) b.net = [s, Math.sign(o.x) * R * .6, y, -o.vx * .12, Math.min(vy * .25, 0)]; }
      const fall = (y, vy) => (vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * (y - R)))) / g; b.land = b.net ? b.net[0] + fall(b.net[2], b.net[4]) : fall(o.y, o.vy); b.lx = this.pos(b, b.land)[0]; return b;
    }
    pos(b, s) { const g = b.g, n = b.net; let x = b.x, y = b.y, vx = b.vx, vy = b.vy; if (n && s > n[0]) { [, x, y, vx, vy] = n; s -= n[0]; } return [x + vx * s, y + vy * s - g * s * s / 2, vx, vy - g * s]; }
    /* 지금 공: [x, y, vx, vy]. 떨어진 뒤에는 그 자리 */
    now(b = this.ball, t = this.t) { return this.pos(b, Math.min(b.land, (t - b.t0) / 1000)); }
    /* 이 높이까지 내려오는 때(초)와 자리 */
    down(b, y) { const n = b.net, g = b.g, f = (y0, vy) => { const q = vy * vy + 2 * g * (y0 - y); return q < 0 ? null : (vy + Math.sqrt(q)) / g; }; let s = f(b.y, b.vy); if (n && (s === null || s > n[0])) { s = f(n[2], n[4]); s = s === null ? n[0] : s + n[0]; } if (s === null || s < 0) s = 0; return [s, this.pos(b, s)[0]]; }
    get heat() { return clamp((this.ball ? this.ball.n - 4 + (this.size - 2) * 2 : 0) / this.L.up + (this.t > this.end ? .5 + (this.t - this.end) / 32000 : 0), 0, 2.1); } /* 오래 이어질수록 빨라지고 어려워진다 */
    get grav() { return 13 * (this.L.pace * (1 + .32 * this.heat)) ** 2; }
    /* 높이 띄우기: 꼭대기 top 을 지나 xT 로. 그물을 넘어야 하면 넘을 때까지 높인다 */
    lob(x, y, xT, top, yT = R) { const g = this.grav; let b; for (let i = 0; i < 12; i++, top += .5) { const h = Math.max(top, y + .3), vy = Math.sqrt(2 * g * (h - y)), T = (vy + Math.sqrt(2 * g * (h - yT))) / g; b = { x, y, vx: (xT - x) / T, vy, g }; if (Math.sign(x) === Math.sign(xT) || !this.path(b).net) break; } return b; }
    /* 내리꽂기: 되도록 빠르게, 그물에 걸리면 조금씩 느리게(높아지게) */
    hit(x, y, xT, v) { const g = this.grav; let T = Math.hypot(xT - x, y) / (v * this.L.pace), b; for (let i = 0; i < 40; i++, T *= 1.05) { b = { x, y, vx: (xT - x) / T, vy: (R - y) / T + g * T / 2, g }; if (!this.path(b).net) break; } return b; }

    /* ── 건드리기 ── c: 우리 쪽에서 몇 번째로 건드린 공인가(이번 것까지). q: 0 아슬아슬 1 보통 2 딱! f: 딱! 이 이어진 수 */
    can(p) { const b = this.ball; return this.k === "play" && b && !b.done && (b.side === p.s ? b.c < 3 && b.i !== p.i : true) && (b.side !== p.s || b.n > 0); }
    touch(p, a, x, y) {
      const b = this.ball, s = p.s, own = b.side === s && b.a !== "hold", c0 = own ? b.c : 0, w = this.L.wild * (1 + this.heat), rn = m => (this.rnd() * 2 - 1) * m * w, dx = Math.abs(x - p.x), to = p.aim * -s /* 1: 그물 쪽으로 누름, -1: 뒤로 누름 */, e = (this.t - b.t0) / 1000; let q = 1, f = own ? b.f : 0, o, c = c0 + 1;
      if (a === "bump") { const hot = !own && /spike|fire|ace/.test(b.a); q = dx < (hot ? .24 : .36) ? 2 : dx < (hot ? .46 : .72) ? 1 : 0; if (b.a === "fire") q = Math.max(0, q - 1); /* 센 공을 팔 끝으로 받으면 엉뚱한 데로 튄다 */ o = hot && !q ? this.lob(x, y, clamp(p.x + rn(5.4), -9, 9), 3.6 + this.rnd() * 2, 1.4) : this.lob(x, y, s * 1.9 + rn([1.9, hot ? 1.5 : .8, .2][q]), [5, 5.5, 5.8][q], 1.4); if (q === 2) f = 1; else f = 0; }
      else if (a === "dig") { q = dx < .7 ? 1 : 0; o = this.lob(x, y, s * 2.5 + rn([1.8, .9][q]), 5.6, 1.4); f = 0; }
      else if (a === "toss") { q = !p.auto && dx < .7 && y - p.y > 1.75 && y - p.y < 2.65 ? 2 : 1; /* 머리 위에서 딱 맞춰 누르면 딱! */ const j = clamp(1.7 - to * .75, .8, 3.4); o = this.lob(x, y, s * j + rn([1.2, .45, .12][q]), q === 2 ? 6.3 : 5.5, 1.4); f = q === 2 ? f + 1 : 0; }
      else if (a === "over" || a === "serve") { const deep = 3.9 + to * 1.9; o = this.lob(x, y, -s * clamp(deep + rn(.7), 1.2, 6.1), a === "serve" ? 5.6 : 6.1); f = 0; }
      else if (a === "ace") { o = this.hit(x, y, -s * clamp(4.6 + to * 1.3 + rn(.5), 2.4, 6.25), 13); f = 0; }
      else if (a === "spike") { const good = p.y > PEAK * .62; q = good ? 2 : 1; if (to < 0) { a = "tip"; o = this.lob(x, y, -s * clamp(1.7 + rn(.35), 1.1, 2.6), Math.max(y + .35, 4.7)); } else { const fire = f >= 2; if (fire) a = "fire"; o = this.hit(x, y, -s * clamp((to > 0 ? 5.7 : 3.7) + rn(.9), 1.8, 6.35), fire ? 25 : good ? 19 : 14.5); } f = 0; }
      else if (a === "block") { o = this.hit(x, y, -s * clamp(1.3 + this.rnd() * 2.6, 1, 5), 16); c = 0; f = 0; q = 2; }
      else { o = this.lob(x, y, s * (1.6 + this.rnd() * 2.2), 4.9 + this.rnd(), 1.4); c = 0; f = 0; } /* soft: 막은 손에 맞고 우리 쪽으로 높이 떴다 */
      p.sw = -9; const m = { k: "t", r: this.r, n: b.n + 1, i: p.i, a, q, f, c, e: r3(e), p: b.i, x: r3(o.x), y: r3(o.y), vx: r3(o.vx), vy: r3(o.vy), g: r3(o.g) }; this.send(m); this.put(m);
    }
    put(m) {
      const p = this.P[m.i], old = this.ball ? this.now() : null, b = this.path({ ...m, side: p.s }); if (old && this.k === "play" && !p.me) { b.ox = old[0] - m.x; b.oy = old[1] - m.y; b.ot = this.t; } this.hist.length = Math.min(this.hist.length, m.n); this.hist[m.n] = m; if (this.k === "serve") this.k = "play"; this.ball = b;
      if (m.a === "toss" && m.q === 2) p.st.toss++; if (m.a === "dig" || m.a === "bump" && m.q === 2 && this.hist[m.n - 1] && /spike|fire/.test(this.hist[m.n - 1].a)) p.st.dig++; this.P.forEach(q => { q.think = null; }); this.say("touch", { p, a: m.a, q: m.q, f: m.f, c: m.c, x: m.x, y: m.y, b });
    }
    beats(a, b) { return a.e < b.e - 1e-9 || Math.abs(a.e - b.e) < 1e-9 && a.i < b.i; }

    /* ── 사람 움직이기 ── */
    /* d: -1 왼쪽, 0 멈춤, 1 오른쪽 */
    go(d, p = this.me) { p.aim = d; if (p.d === d && p.tx === null) return; p.d = d; p.tx = null; this.tell(p); }
    walk(p, x) { x = clamp(x, p.s < 0 ? -EDGE : NEAR, p.s < 0 ? -NEAR : EDGE); if (p.tx !== null && Math.abs(p.tx - x) < .12) return; p.tx = x; p.d = 0; this.tell(p); }
    jump(p = this.me) { if (this.over || p.y > 0 || this.k === "rest" || this.k === "wait" || this.t / 1000 - p.dv < .8) return false; p.vy = JUMP; p.y = .001; p.up = true; this.tell(p, true); this.say("jump", { p }); return true; }
    /* 때리기: 공중에서는 내리꽂기, 땅에서는 공이 가까우면 띄우기나 넘기기, 멀면 몸 날리기 */
    swing(p = this.me) {
      if (this.over) return; const t = this.t / 1000; if (this.k === "serve") { if (p.i === this.srv && this.t - this.from > 350) this.shoot(p); return; } if (this.k !== "play" || t - p.dv < .8) return; p.sw = t; this.reach(p); if (p.sw < 0 || p.y > 0) { this.say("swing", { p }); return; }
      const b = this.ball, s = (this.t - b.t0) / 1000; let near = false; for (let i = 0; i <= 5; i++) { const [x, y] = this.pos(b, Math.min(b.land, s + i * .07)); if (Math.abs(x - p.x) < 1.35 && y < 3.6) near = true; }
      if (near || Math.abs(b.lx) > EDGE + .6 || Math.sign(b.lx) !== p.s) return; const [x] = this.now(), way = p.aim || Math.sign((b.land - s < 1 ? b.lx : x) - p.x) || 1; p.sw = -9; p.dv = t; p.dd = way; p.tx = null; this.tell(p, true); this.say("dive", { p });
    }
    shoot(p) { const strong = p.y > PEAK * .7; this.ball.done = false; this.touch(p, strong ? "ace" : "serve", p.x - p.s * .35, p.y + 2.5); if (p.me && p.aim) { p.d = p.aim; this.tell(p, true); } /* 방향키를 누른 채 서브했으면 그대로 달린다 */ }
    tell(p, must = false) { p.told = p.told || 0; const b = this.ball, n = this.men.length, idle = !b || Math.sign(b.lx) !== p.s || Math.abs(b.lx - p.x) > 3, gap = (p.me ? MOVE : MOVE * 1.6) * Math.max(1, this.slow()) * (n > 5 ? 2 : n > 3 ? 1.5 : 1) * (idle ? 2.5 : 1); /* 공과 먼 사람은 띄엄띄엄 */ if (!must && this.t - p.told < gap) { p.late = true; return; } p.late = false; p.told = this.t; if (this.men.length < 2) return; const t = this.t / 1000; this.send({ k: "m", r: this.r, i: p.i, x: r3(p.x), d: p.d, ...(p.tx !== null ? { to: r3(p.tx) } : {}), ...(p.y > 0 ? { y: r3(p.y), v: r3(p.vy) } : {}), ...(t - p.dv < .5 ? { dv: r3(t - p.dv), dd: p.dd } : {}) }); }
    walkers(dt) {
      const t = this.t / 1000; for (const p of this.P) {
        const lo = p.s < 0 ? -EDGE : NEAR, hi = p.s < 0 ? -NEAR : EDGE, dv = t - p.dv; p.was = p.x; if (this.k === "serve" && p.i === this.srv) { p.d = 0; p.tx = null; }
        if (dv < .8) { if (dv < .3) p.x += p.dd * 10 * dt; } else if (p.tx !== null) { const g = p.tx - p.x, m = RUN * dt; p.x += clamp(g, -m, m); } else p.x += p.d * RUN * (p.y > 0 ? .8 : 1) * dt;
        p.x = clamp(p.x, lo, hi); if (p.y > 0 || p.vy > 0) { p.y += p.vy * dt - FALL * dt * dt / 2; p.vy -= FALL * dt; if (p.y <= 0) { p.y = 0; p.vy = 0; p.up = false; this.say("foot", { p }); } } p.ox *= Math.exp(-dt * 9); p.run = (p.x - p.was) / dt;
      }
    }
    /* 닿았나 */
    reach(p) {
      const b = this.ball; if (!this.can(p)) return false; const s = (this.t - b.t0) / 1000; if (s >= b.land) return false; const t = this.t / 1000, [x, y, vx, vy] = this.now(), mineSide = Math.sign(x) === p.s, dx = Math.abs(x - p.x), h = y - p.y, dv = t - p.dv;
      /* 막기: 뛰어서 손을 뻗은 채로, 넘어오는 센 공 */
      if (p.y > .25 && b.side !== p.s && /spike|fire|ace/.test(b.a) && b.a !== "ace" && Math.abs(p.x) < 1.75 && Math.abs(x) < .75 && Math.sign(vx) === p.s && h > 1.5 && h < 3.2) { this.touch(p, b.a !== "fire" && h > 1.9 && h < 2.85 ? "block" : "soft", x, y); return true; }
      if (!mineSide || b.side !== p.s && Math.abs(x) < .3) return false; const own = b.side === p.s, c = own ? b.c : 0; if (own && s < .22) return false;
      if (t - p.sw < .17) { if (p.y > .3) { if (dx < 1.25 && h > 1.3 && h < 3.55 && own) { this.touch(p, "spike", x, y); return true; } } else if (p.y === 0 && dx < 1.3 && h > .9 && h < 3.3 && (own || vy < 0)) { p.auto = false; this.touch(p, c > 1 ? "over" : c ? "toss" : "bump", x, y); return true; } }
      if (this.lv === "easy" && p.me && p.y > .3 && own && vy < 0 && dx < 1.05 && h > 1.4 && h < 2.5) { this.touch(p, "spike", x, y); return true; } /* 쉬움은 뛰기만 해도 때린다 */
      if (dv < .5) { if (dx < 1.3 && h < 1.5) { this.touch(p, c > 1 ? "over" : "dig", x, y); return true; } return false; }
      if (dv < .8 || p.y > .5) return false; if (vy < 0 && dx < (!own && /spike|fire|ace/.test(b.a) ? .68 : .9) && h < 1.45 && !(h > .7 && this.yield(p, x))) { p.auto = true; this.touch(p, c > 1 ? "over" : c ? "toss" : "bump", x, y); return true; } return false;
    }

    /* 같이 받으러 온 우리 편이 공에 더 가까우면 먼저 양보한다(둘이 같이 쳐서 공이 두 번 튀어 보이지 않게). 그 사람이 놓치면 바로 받는다 */
    yield(p, x) { const b = this.ball, d = Math.abs(x - p.x); return this.P.some(q => { if (q === p || q.team !== p.team || q.y > .5 || b.side === q.s && b.i === q.i || this.t / 1000 - q.dv < .8 || q.gone) return false; const e = Math.abs(x - q.x); return e < .85 && (e < d - .04 || e < d + .04 && q.i < p.i); }); }

    /* ── 봇 ── */
    brain(p) {
      const b = this.ball, B = this.few === p.team ? this.L.soft : this.L.bot, t = this.t, s = (t - b.t0) / 1000, M = this.P.filter(q => q.team === p.team), rn = m => (this.rnd() * 2 - 1) * m; if (p.y > 0 && !p.think) return;
      if (!p.think) p.think = { at: t + 1000 * B[0] * (.7 + this.rnd() * .6), off: rn(B[1]), hit: this.rnd() < B[2], wall: this.rnd() < B[3], aim: this.rnd() < .28 ? p.s : this.rnd() < .5 ? 0 : -p.s, sw: rn(.05) }; const k = p.think; if (t < k.at) return;
      const come = Math.sign(b.lx) === p.s && Math.abs(b.lx) < W + .45, own = b.side === p.s, c = own ? b.c : 0;
      if (!come) { /* 상대 공: 제자리로. 그물 앞 한 명은 막으러 */
        const front = M.every(q => Math.abs(q.x) >= Math.abs(p.x) - .01); if (!own && b.side && b.c === 2 && k.wall && front) { const [q, x] = this.down(b, PEAK + 2.5); if (Math.abs(x) < 3) { this.walk(p, p.s * .8); if (s > q - .16 && s < q + .1 && Math.abs(p.x) < 1.3) this.jump(p); return; } } this.walk(p, p.s * SPOT[this.size][p.j] + (b.a === "toss" ? p.s * .3 : 0)); return;
      }
      if (own && c > 2) return; const F = M.filter(q => !(own && b.i === q.i)), rest = b.land - s, cost = q => Math.abs(q.x - b.lx) - (this.human(q) ? c === 2 ? 3 : 1.4 : 0) + (this.human(q) && Math.abs(q.x - b.lx) > rest * RUN + .9 ? 9 : 0) + (q.y > 0 || t / 1000 - q.dv < .8 ? 1.5 : 0), best = F.sort((a, z) => cost(a) - cost(z) || a.i - z.i)[0];
      if (best !== p) { const i = F.indexOf(p); this.walk(p, c === 0 ? i === 1 || own ? p.s * 2.1 : p.s * SPOT[this.size][p.j] : i === 1 && c === 1 ? p.s * 2.6 : p.s * SPOT[this.size][p.j]); return; }
      if (own && c === 2 && k.hit) { const [q, x] = this.down(b, PEAK + 2.35); if (Math.abs(x) < 4.6 && q > .3) { this.walk(p, x + p.s * .3); const lead = AIR / 2; if (p.y === 0 && s < q && s > q - lead + k.sw && Math.abs(p.x - x) < 1.1) { k.go = q; this.jump(p); } if (k.go && p.y > 0) { if (s > k.go - .06 + k.sw) { p.aim = k.aim; this.swing(p); } return; } if (s < q) return; } }
      const [q1, x1] = this.down(b, 1.5); this.walk(p, x1 + k.off); if (own && c === 1 && this.lv !== "easy" && s > 0 && !k.sent) { const [q2, x2] = this.down(b, 2.4); if (s > q2 && Math.abs(p.x - x2) < 1.2) { k.sent = true; p.aim = 0; this.swing(p); return; } }
      if (rest < .28 && Math.abs(p.x - b.lx) > 1 && Math.abs(p.x - b.lx) < 2.8 && !k.dive && q1 > 0) { k.dive = true; if (this.rnd() < B[2]) { p.aim = 0; this.swing(p); } }
    }
    human(p) { return !p.bot && !this.asleep(p); }

    /* ── 차례 ── */
    serve() { /* 새 공 */ this.r++; this.k = "serve"; this.from = this.t; this.hist = []; const p = this.P[this.srv]; this.P.forEach(q => { q.tx = null; q.d = 0; q.dv = -9; q.sw = -9; q.y = 0; q.vy = 0; q.think = null; q.x = this.home(q); q.auto = false; if (!q.me) q.aim = 0; }); this.ball = { a: "hold", n: 0, i: p.i, side: p.s, c: 0, f: 0, x: p.x, y: 1.5, vx: 0, vy: 0, g: 13, t0: this.t, land: 9e9, lx: p.x, net: null }; this.me.d = this.me.aim || 0; this.say("serve", { p }); if (this.me.d && this.me !== p) this.tell(this.me); }
    home(p) { return p.s * (p.i === this.srv ? SERVE : SPOT[this.size][p.j]); }
    first() { this.srv = this.seedSrv(); this.rest(900); }
    seedSrv() { return (this.size * 2 + (this.P[0].id.charCodeAt(0) + this.P[0].id.length)) % 2 * this.size; }
    rest(ms) { this.k = "rest"; this.from = this.t; this.until = this.t + ms; this.P.forEach(p => { p.think = null; p.tx = this.home(p); }); }
    /* 사람이 더 적은 팀(같으면 -1) */
    get few() { const n = [0, 1].map(i => this.men.filter(p => p.team === i && !p.gone).length); return n[0] === n[1] ? -1 : n[0] < n[1] ? 0 : 1; }
    /* 공을 기다리지 않고 바로 끝내기. time: 시간이 다 됐다. left: 상대 팀 사람이 모두 나갔다(남은 팀이 이긴다) */
    stopNow(y) { const sc = [...this.sc], t = this.men.find(p => !p.quit).team; if (y === "left") sc[t] = Math.max(sc[t], sc[1 - t] + 1); this.sent = { k: "p", r: this.r, w: t, y, i: -1, sc, sv: Math.max(0, this.srv), lf: Math.round(Math.max(-90000, this.end - this.t)), u: 2, by: this.me.i }; this.send(this.sent); this.again = [this.t + 600, this.t + 1500]; this.point(this.sent); }
    /* 점수: lead 만 정한다 */
    judge() {
      const b = this.ball, side = Math.sign(b.lx) || 1, inn = Math.abs(b.lx) <= W + R * .6, w = inn ? side < 0 ? 1 : 0 : b.side < 0 ? 1 : 0, sc = [...this.sc]; sc[w]++; const by = this.P[b.i], ace0 = b.c === 1 && b.n > 1 ? this.hist[b.n - 1] : null, hit = by.team === w ? b : ace0 && this.P[ace0.i].team === w && /spike|fire|ace|tip|serve|over/.test(ace0.a) ? ace0 : null, good = hit ? hit.i : -1; /* 받다가 튕겨 나간 공은 때린 사람의 득점 */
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
      if (at === 0 && !nap) { if (t > this.stop && this.k === "play") { this.stopNow("time"); return; } if (t - this.t0 > 2500 && this.men.some(p => p.quit) && [0, 1].some(i => { const L = this.men.filter(p => p.team === i); return L.length && L.every(p => p.quit); }) && this.men.some(p => !p.quit)) { this.stopNow("left"); return; } }
      this.walkers(dt); if (this.k === "rest") { if (t >= this.until) this.serve(); return; }
      for (const p of this.P) { if (p.late && this.ctl(p)) this.tell(p); if (p.me && this.men.length > 1 && t - (p.told || 0) > 3000) this.tell(p, true); }
      if (this.k === "serve") { const p = this.P[this.srv]; if (!p.d && !p.y) p.x = this.home(p); this.ball.x = p.x - p.s * .4; const w = t - this.from; if (this.ctl(p) && !p.me) { p.think = p.think || { at: 800 + this.rnd() * 700, j: this.rnd() < this.L.bot[2] * .6 }; if (w > p.think.at) { if (p.think.j && !p.y && !p.think.up) { p.think.up = true; this.jump(p); } else if (!p.think.up || p.vy < 1) { p.aim = this.rnd() < .5 ? 0 : -p.s; this.shoot(p); } } } else if (p.me ? w > 6000 : w > 8500 + at * 900) this.shoot(p); return; }
      if (this.k !== "play") return; const s = (t - b.t0) / 1000;
      if (s < b.land) {
        for (const p of this.P) if (this.ctl(p)) { if (!p.me) { this.brain(p); if (this.ball !== b) return; } if (this.reach(p)) return; }
        /* 다른 기기의 사람이 받을 공: 소식이 올 때까지 손 위에서 아주 잠깐 기다린다 */
        b.hold = false; if (b.held < HOLD) for (const p of this.P) if (!this.ctl(p) && !p.gone && this.can(p) && p.y === 0) { const [x, y, , vy] = this.now(); if (vy < 0 && Math.sign(x) === p.s && Math.abs(x - p.x) < .7 && y < 1.35 && (b.side !== p.s || s > .22)) { b.held += dt; b.t0 += dt * 1000; b.hold = true; break; } }
        return;
      }
      if (!b.down) { b.down = t; this.say("land", { x: b.lx, inn: Math.abs(b.lx) <= W + R * .6, b }); } if (at === 0 ? t - b.down > (this.men.length > 1 ? GRACE : 60) && !nap : t - b.down > GRACE + 1600 + at * 900 && !nap) this.judge();
    }
    /* ── 남이 보낸 것 ── */
    hear(id, o) {
      const s = this.men.find(p => p.id === id); if (!s || s.me || !o || this.over) return; s.heard = this.t; if (s.gone) this.leave(id, false); const T = this.t; if (o.k === "z") { s.nod = o.h === 1; return; } if (s.nod) s.nod = false;
      if (o.k === "m") {
        if (!int(o.i, 0, this.P.length - 1) || !num(o.x, -EDGE - .1, EDGE + .1) || o.r !== this.r || this.k === "rest") return; const p = this.P[o.i]; if (p !== s && !(p.bot || this.asleep(p) || p.gone) || p.me) return;
        const seen = p.x + p.ox; p.x = clamp(o.x, p.s < 0 ? -EDGE : NEAR, p.s < 0 ? -NEAR : EDGE); p.ox = clamp(seen - p.x, -3, 3); p.d = int(o.d, -1, 1) ? o.d : 0; p.tx = num(o.to, -EDGE, EDGE) ? o.to : null; if (num(o.y, 0, 3) && num(o.v, -12, 12)) { if (!p.y) this.say("jump", { p }); p.y = Math.max(.001, o.y); p.vy = o.v; } if (num(o.dv, 0, 1) && int(o.dd, -1, 1)) { if (T / 1000 - p.dv > .8) this.say("dive", { p }); p.dv = T / 1000 - o.dv; p.dd = o.dd; } return;
      }
      if (o.k === "t") {
        if (!int(o.r, 1, 99) || !int(o.n, 1, 400) || !int(o.i, 0, this.P.length - 1) || !KIND.includes(o.a) || !int(o.q, 0, 2) || !int(o.f, 0, 3) || !int(o.c, 0, 3) || !num(o.e, 0, 99) || !num(o.x, -12, 12) || !num(o.y, -.5, 9) || !num(o.vx, -40, 40) || !num(o.vy, -40, 40) || !num(o.g, 5, 40)) return;
        if (o.r > this.r + 1 || o.r < this.r || o.r === this.r && this.k === "rest") return; if (o.r === this.r + 1) { if (this.k !== "rest") return; this.serve(); } if (this.k === "serve" && o.n > 0) this.srv = this.srv; const had = this.hist[o.n];
        if (o.L) { const z = this.hist[this.hist.length - 1]; if (s === this.lead && !(z && z.n === o.n && z.i === o.i && z.e === o.e)) this.put(o); return; } if (had) { if (had.i === o.i && had.e === o.e) return; if (this.beats(o, had)) this.put(o); if (this.mine) this.send({ ...this.hist[this.hist.length - 1], L: 1 }); return; }
        if (o.n > 1 && this.hist[o.n - 1] && this.hist[o.n - 1].i !== o.p) { if (this.mine) this.send({ ...this.hist[this.hist.length - 1], L: 1 }); return; } this.put(o); return;
      }
      if (o.k === "p") {
        if (!int(o.r, 0, 99) || o.r > this.r + 3 && s !== this.lead || !int(o.w, 0, 1) || !Array.isArray(o.sc) || o.sc.length !== 2 || !o.sc.every((v, i) => int(v, 0, 99) && v <= this.sc[i] + Math.max(4, o.r - this.r + 1)) || !int(o.sv, 0, this.P.length - 1) || !int(o.i, -1, this.P.length - 1) || !int(o.lf, -90000, TIME * 1000) || !int(o.u, 0, 2) || typeof o.y !== "string") return;
        if (o.r < this.r || o.r === this.r && this.k === "rest" && (!this.last || this.last.r !== o.r ? false : !(o.by < this.last.by))) return; if (this.last && this.last.r === o.r && this.last.by === o.by) return; this.point(o);
      }
    }
    /* quit: 방에서 아주 나갔다(먼저 끝낸 것과 다르다) */
    leave(id, gone, quit = false) { const p = this.men.find(q => q.id === id); if (!p || p.me) return; p.quit = quit; if (!!p.gone === gone || this.over) return; p.gone = gone; if (!gone) p.heard = this.t; this.say(gone ? "leave" : "back", { p }); }
    /* 내가 다른 앱을 보러 갔다 왔다 */
    hide(h) { this.me.nod = h; if (!this.over) this.send({ k: "z", h: h ? 1 : 0 }); }
  }
  root.VOLLEY = { Volley, W, EDGE, NET, R, PEAK, AIR, TIME, STOP, REST, LV, SPOT };
})(typeof window !== "undefined" ? window : globalThis);
