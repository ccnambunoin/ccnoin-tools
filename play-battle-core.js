/*
  배틀 한판의 방: 누가 있는지, 무슨 게임인지, 누가 몇 점인지. 화면(play-battle.js)과 떼어 놓아 node 시험에서도 같이 씁니다.
  주고받는 것은 별명, 얼굴 그림 이름, 고른 게임과 팀, 점수, 작게 줄인 게임 화면(그림판만), 채팅 글, 방에서 쓰는 임의 글자뿐이고 아무 데도 저장하지 않습니다.
  번호 부르기와 같은 Supabase 프로젝트의 실시간 통로만 빌려 씁니다(표는 읽지도 쓰지도 않습니다).
*/
(root => {
  const HOST = "emlhxudunuceelbcxzlt.supabase.co", KEY = "sb_publishable_YoIzohU1s7wZSh6sXKxq2w_qZ8nd4oZ"; /* 공개해도 되는 열쇠(번호 부르기 화면에도 있음) */
  const MAX = 8, GRACE = 6000, QUIET = 20000, READ = 4500, WAIT = 11000, COUNT = 2400;
  /* MAX: 한 방에 많아야. GRACE: 끊겨도 이만큼은 기다려 준다. QUIET: 이만큼 소식이 없으면 나간 것으로 본다. READ: 설명 읽을 시간. WAIT: 늦게 켜지는 사람을 이만큼까지 기다린다. COUNT: 3, 2, 1 */
  /* 한 판이 길어도 이만큼(초). 지나면 그때 점수로 끝낸다 */
  const LONG = { box: 63, dodge: 300, spot: 195, doze: 61, pass: 102, lunch: 300 /* 떨어뜨릴 때까지. 길어도 5분 */, bung: 66, bus: 76, kart: 135, liar: 330, draw: 400, volley: 185, quiz: 395 }, MAPS = 8 /* 카트의 맵 수: play-kart-core.js 의 KART.MAPS 와 같게 */, SCOPE = 1023 /* 퀴즈의 문제 범위: 종목 열 개를 켜고 끈 것. 0은 전체 */, plus = (g, v) => num(v, 0, g === "kart" ? MAPS : g === "quiz" ? SCOPE : 0), GAMES = Object.keys(LONG), LEVELS = ["easy", "normal", "hard"];
  /* LIVE: 다 같이 한 판을 하는 게임(라이어, 기린 그림, 비치발리볼, 퀴즈). 화면 그림 대신 그때그때 한 일만 주고받는다(cue). PLAIN: 상대 화면을 안 보내는 게임. NEED: 적어도 이만큼은 모여야 한다. ALONE: 팀을 안 나눈다. DUO: 늘 빨강과 파랑 두 팀(점수는 팀이 함께 쓴다) */
  const LIVE = ["liar", "draw", "volley", "quiz"], DUO = ["volley"], PLAIN = ["kart", ...LIVE], NEED = { liar: 3, draw: 3 }, ALONE = ["liar"];
  /* 방 하나가 1초에 서버에 지우는 짐(보낸 것 + 받는 사람마다 하나). 무료 서버는 모든 방을 더해 1초에 100까지다. FAIR: 이만큼이 넘으면 모든 방이 같은 비율로 띄엄띄엄 보낸다 */
  const FAIR = 72, weigh = (g, n) => Math.round(g === "kart" ? n < 3 ? 20 : 43 : g === "draw" ? 3 * n : g === "volley" ? n < 3 ? 9 : n < 5 ? 20 : .92 * n * n : LIVE.includes(g) ? 1.6 * n : n < 4 ? 2 * n * n : n < 5 ? 16 : .68 * n * n);
  const long = (g, lv) => (typeof LONG[g] === "number" ? LONG[g] : LONG[g][lv]) * 1000;
  const every = n => n <= 4 ? 1000 : 1500; /* 사람이 많으면 점수를 띄엄띄엄 알린다 */
  const id = () => [...crypto.getRandomValues(new Uint8Array(10))].map(v => "abcdefghijklmnopqrstuvwxyz0123456789"[v % 36]).join(""), num = (v, a, b) => Math.max(a, Math.min(b, typeof v === "number" ? Math.floor(v) || 0 : 0)), str = v => typeof v === "string" ? v : "";

  /* 채팅: 한 줄로, SAY 글자까지. 눈에 안 보이는 글자와 겹겹이 쌓은 부호는 뺀다. 전화번호, 주민번호처럼 생긴 것은 보내지 않는다 */
  const EMOS = 10, SAY = 60, line = s => [...String(s).normalize("NFC").replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u115f\u1160\u2800\u3164\uffa0\u200b\u200c\u200e\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, " ").replace(/(\p{M})\p{M}+/gu, "$1").replace(/\s+/g, " ").trim()].slice(0, SAY).join("").trim(), secret = s => /(^|\D)(0\d{1,2}|82[^\p{L}\d]{0,3}\d{1,2})[^\p{L}\d]{0,3}\d{3,4}[^\p{L}\d]{0,3}\d{4}(\D|$)|(^|\D)\d{6}[^\p{L}\d]{0,3}[1-8]\d{6}(\D|$)/u.test(String(s).normalize("NFKC"));
  /* 팀전: 2~4팀. PEEK: 이만큼 모이면 모두 화면을 보내고, 더 많으면 순위 앞쪽만 보낸다(받는 쪽은 둘만 보여 준다). PIC: 받아 주는 그림의 모양과 크기 */
  const TEAMS = ["빨강", "파랑", "노랑", "초록"], PEEK = 4, PIC = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]{100,40000}$/, sides = v => [2, 3, 4].includes(v) ? v : 0;

  /* 세 판 컵: 1분 안쪽 게임 셋을 이어서 하고 등수로 점수를 모은다. 마지막 판은 두 배. gs: 게임 셋, P: 끝난 판마다 [누구(사람 번호나 팀 t0~t3), 딴 점수] */
  const OPEN = ["dodge", "lunch"]; /* 시간 제한 없이 죽을 때까지 하는 게임 */
  const SHORT = ["box", "doze", "pass", "lunch", "bung", "bus", "kart"], PTS = [10, 8, 6, 5, 4, 3, 2, 1], mix0 = L => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [L[i], L[k]] = [L[k], L[i]]; } return L; };
  const BEST = { kart: 4, dodge: 4 }; /* 넷까지가 제일 매끄럽고 안 기다리는 게임. 더 많아도 할 수는 있다 */
  const deal = (was = [], n = 0) => { const ok = g => !(BEST[g] < n); return { id: id(), gs: mix0([...mix0(SHORT.filter(g => ok(g) && !was.includes(g))), ...mix0(was.filter(ok))].slice(0, 3)), P: [] }; }; /* 다음 컵은 되도록 안 한 게임으로 */
  const cup0 = c => c && typeof c.id === "string" && c.id.length < 13 && Array.isArray(c.gs) && c.gs.length === 3 && c.gs.every(g => SHORT.includes(g)) && Array.isArray(c.P) && c.P.length < 4 && c.P.every(L => Array.isArray(L) && L.length <= MAX * 3 && L.every(a => Array.isArray(a) && typeof a[0] === "string" && a[0].length < 13 && Number.isInteger(a[1]) && a[1] >= 0 && a[1] <= PTS[0] * 2)) ? { id: c.id, gs: [...c.gs], P: c.P.map(L => L.map(a => [a[0], a[1]])) } : null;

  /* 실시간 통로. 끊기면 스스로 다시 잇는다. on: up, down, people(사람들), cast(무엇, 내용), fail */
  class Wire {
    constructor(topic, me, on) { Object.assign(this, { topic: "realtime:" + topic, me, on, ref: 0, tries: 0, metas: new Map(), meta: null, shut: false, up: false, heard: 0 }); this.open(); }
    open() {
      clearTimeout(this.again); let w; try { w = new WebSocket(`wss://${HOST}/realtime/v1/websocket?apikey=${KEY}&vsn=1.0.0`); } catch { this.lost(); return; } this.w = w; this.early = []; const mine = f => e => { if (this.w === w) f(e); };
      this.slow = setTimeout(() => { if (this.w === w && !this.up) { try { w.close(); } catch { /* 이미 닫힘 */ } this.lost(); } }, 12000);
      w.onopen = mine(() => { this.join = String(++this.ref); this.raw("phx_join", { config: { broadcast: { self: false, ack: false }, presence: { enabled: true, key: this.me }, private: false } }, this.join); this.heard = Date.now(); clearInterval(this.beat); this.beat = setInterval(() => { if (Date.now() - this.heard > 45000) { this.lost(); return; } this.raw("heartbeat", {}, String(++this.ref), "phoenix"); }, 20000); });
      w.onmessage = mine(e => { this.heard = Date.now(); this.asked = 0; let m; try { m = JSON.parse(e.data); } catch { return; } this.take(m); });
      w.onclose = mine(() => this.lost()); w.onerror = () => { /* 닫힘에서 다룬다 */ };
    }
    raw(event, payload, ref = String(++this.ref), topic = this.topic) { if (!this.w || this.w.readyState !== 1) return false; this.w.send(JSON.stringify({ topic, event, payload, ref, join_ref: this.join })); return true; }
    take({ topic, event, payload: p, ref }) {
      if (topic !== this.topic || !p) return;
      if (event === "phx_reply" && ref === this.join) { if (p.status !== "ok") { this.on.fail && this.on.fail(p.response); this.lost(); return; } clearTimeout(this.slow); this.up = true; this.tries = 0; this.marks = []; this.on.up && this.on.up(); }
      else if (event === "presence_state") { this.metas = new Map(Object.entries(p).map(([k, v]) => [k, v.metas || []])); const L = this.early || []; this.early = null; L.forEach(d => this.differ(d)); this.tell(); }
      else if (event === "presence_diff") { if (this.early) { this.early.push(p); return; } /* 처음 명단보다 먼저 온 드나듦은 모아 두었다가 명단 뒤에 맞춘다 */ this.differ(p); this.tell();
      } else if (event === "broadcast") { if (p.event && p.payload && typeof p.payload === "object") this.on.cast(String(p.event), p.payload); }
      else if (event === "phx_error" || event === "phx_close" || event === "system" && p.status === "error") this.lost();
    }
    differ(p) {
      for (const [k, v] of Object.entries(p.joins || {})) { const now = this.metas.get(k) || [], ids = (v.metas || []).map(m => m.phx_ref); this.metas.set(k, [...now.filter(m => !ids.includes(m.phx_ref)), ...(v.metas || [])]); }
      for (const [k, v] of Object.entries(p.leaves || {})) { const ids = (v.metas || []).map(m => m.phx_ref), now = (this.metas.get(k) || []).filter(m => !ids.includes(m.phx_ref)); if (now.length) this.metas.set(k, now); else this.metas.delete(k); }
    }
    tell() { this.on.people(new Map([...this.metas].filter(e => e[1].length).map(([k, L]) => [k, L[L.length - 1]]))); }
    cast(event, payload) { return this.up && this.raw("broadcast", { type: "broadcast", event, payload }); }
    /* 내 이름표(현황). 무료 서버는 한 사람이 30초에 다섯 번까지만 받고 넘으면 줄을 끊는다: 네 번까지 바로 보내고, 넘치면 기다렸다가 마지막 것만 보낸다 */
    track(meta) {
      this.meta = meta; if (!this.up) return false; const t = Date.now(); this.marks = (this.marks || []).filter(a => t - a < 31000); clearTimeout(this.later);
      if (this.marks.length > 3) { this.later = setTimeout(() => this.track(this.meta), this.marks[0] + 31050 - t); return true; } this.marks.push(t); return this.raw("presence", { type: "presence", event: "track", payload: meta });
    }
    lost() { clearTimeout(this.later); clearInterval(this.beat); clearTimeout(this.slow); const w = this.w, was = this.up; this.w = null; this.up = false; if (w) { w.onclose = w.onmessage = w.onopen = null; try { w.close(); } catch { /* 이미 닫힘 */ } } if (this.shut) return; if (was || !this.tries) this.on.down && this.on.down(); clearTimeout(this.again); this.again = setTimeout(() => this.open(), Math.min(8000, 500 * 2 ** this.tries++)); }
    /* 휴대폰을 껐다 켜거나 인터넷이 돌아오면 바로 살펴본다 */
    wake() { if (this.shut) return; if (!this.w || this.w.readyState > 1 || this.up && Date.now() - this.heard > 30000) { this.tries = 0; this.lost(); } }
    /* 게임 중에 한동안 조용하면 이어져 있는지 물어보고, 답이 없으면 다시 잇는다(와이파이가 말없이 끊긴 때) */
    probe() { const t = Date.now(); if (!this.up || t - this.heard < 6000) return; if (!this.asked) { this.asked = t; this.raw("heartbeat", {}, String(++this.ref), "phoenix"); } else if (t - this.asked > 5000) { this.asked = 0; this.tries = 0; this.lost(); } }
    close() { this.shut = true; clearTimeout(this.later); clearTimeout(this.again); clearTimeout(this.slow); clearInterval(this.beat); const w = this.w; this.w = null; this.up = false; if (w) { w.onclose = null; setTimeout(() => { try { w.close(); } catch { /* 이미 닫힘 */ } }, 60); } }
  }

  /*
    방 하나. phase: join(들어가는 중) → lobby(대기실) → load(게임 켜는 중) → play → result → lobby …
    방장은 번호표(n)가 가장 빠른 사람. 방장이 나가면 다음 사람이 저절로 방장이 된다.
    on: change(대기실이 바뀜), load(판), go(판), board(순위), halt(제목), result(순위), taken, none, full, hello(사람), bye(사람), net(이어짐)
  */
  class Room {
    constructor({ code, me, make, on, tidy = m => m, wire = (t, i, o) => new Wire(t, i, o), now = () => Date.now(), key = id() }) {
      Object.assign(this, { code, make, on, tidy, now, id: key, me: { nick: me.nick, kid: me.kid, face: me.face, win: 0, n: 0 }, pick: ["box", "normal", 0, 0], cup: null, tm: new Map(), talks: new Map(), phase: "join", all: new Map(), left: new Map(), round: null, old: new Set(), byes: new Set(), net: false, back: 0, q: 0, told: "", core: "", soon: 0, fresh: null, seen: now(), last: null, retold: 0, born: now() });
      this.dial = wire; this.busy = 1; this.hall = null;
      this.wire = wire("battle-" + code, key, { up: () => { this.net = true; this.upat = this.now(); this.say("net", true); }, down: () => { this.back = this.back || this.now(); this.net = false; this.say("net", false); }, people: m => this.people(m), cast: (e, p) => this.hear(e, p), fail: () => {} });
      this.timer = setInterval(() => this.tick(), 250);
    }
    say(k, ...a) { if (!this.shut && this.on[k]) this.on[k](...a); }
    /* 남이 보낸 것은 모두 살펴보고 쓴다 */
    clean(m) { const p = this.tidy({ nick: str(m.nick).slice(0, 12), kid: str(m.kid), face: str(m.face) }); return { ...p, n: num(m.n, 1, 1e6), q: num(m.q, 0, 1e6), win: num(m.win, 0, 999), pick: Array.isArray(m.pick) && GAMES.includes(m.pick[0]) && LEVELS.includes(m.pick[1]) ? [m.pick[0], m.pick[1], sides(m.pick[2]), plus(m.pick[0], m.pick[3])] : null, tm: Array.isArray(m.tm) ? m.tm.slice(0, MAX + 10).filter(a => Array.isArray(a) && typeof a[0] === "string" && [0, 1, 2, 3].includes(a[1])) : null, cup: cup0(m.cup), on: m.on && typeof m.on === "object" ? m.on : null }; }
    people(map) {
      const t = this.now(), had = this.all; map.delete(this.id); this.byes.forEach(k => map.delete(k)); /* 나간다고 한 사람은 늦게 온 소식으로 되살아나지 않는다 */ const all = new Map([...map].filter(([, m]) => m && Number.isInteger(m.n) && m.n > 0).slice(0, MAX + 10).map(([k, m]) => [k, this.clean(m)])); this.newer(all);
      if (this.phase === "join") {
        const n = [...all.values()];
        if (this.make) { if (map.size) { this.stop("taken"); return; } this.me.n = 1; }
        else { if (!n.length) { this.knock(); return; } if (n.length >= MAX) { this.stop("full"); return; } this.me.n = Math.max(...n.map(p => p.n)) + 1; }
        clearTimeout(this.peep); this.phase = "lobby"; this.back = 0; this.all = all; this.follow(true); this.push(); this.say("change"); return;
      }
      if (this.back) this.again(all);
      for (const [k, p] of had) if (!all.has(k) && !this.left.has(k)) this.left.set(k, { p, at: t });
      if (this.round) this.round.S.forEach((s, k) => { const p = s.anon && all.get(k); if (p && p.nick) { s.anon = false; s.nick = p.nick; s.kid = p.kid; s.face = p.face; } }); /* 판이 시작된 뒤에야 이름표가 온 사람 */
      let hi = false; for (const [k, p] of all) { const back = this.left.delete(k); if (!had.has(k)) hi = true; if (!had.has(k) && !back) this.say("hello", p); }
      this.all = all; if (this.phase === "lobby" && t - this.born < 9000 && !this.round && this.list.findIndex(p => p.me) >= MAX) { this.stop("full"); return; } /* 마지막 한 자리에 둘이 같이 들어왔다: 늦은 사람이 나간다 */ this.follow(); if (hi && this.host) setTimeout(() => { if (!this.shut && this.host) this.tellPick(); }, 300); /* 막 들어온 사람에게 지금 고른 것을 한 번 더 */ this.say("change");
    }
    /* 방 번호로 들어왔는데 명단이 비었다: 서버가 이름표를 늦게 옮겨 줄 때가 있다(2초 넘게도). 문을 두드려서 안에서 답하면 이름표를 더 기다리고, 조용하면 없는 방이다 */
    knock() { clearTimeout(this.peep); if (this.phase !== "join" || this.shut) return; const t = this.now(); this.rang = this.rang || t; if (t - this.rang > (this.heard ? 15000 : 4000)) { this.stop("none"); return; } this.wire.cast("knock", { i: this.id }); this.peep = setTimeout(() => this.knock(), 700); }
    /* 끊겼다 다시 이어짐: 오래 비웠으면 번호표를 맨 뒤로(그사이 방장이 된 사람의 판을 빼앗지 않게) */
    again(all) { if (this.now() - this.back > GRACE && all.size) this.me.n = Math.max(...[...all.values()].map(p => p.n)) + 1; this.back = 0; this.all = all; this.sent = ""; this.push(); const r = this.round; if (r && r.mine && r.st === "end" && !r.sure) this.send(); /* 끊긴 채로 혼자 끝낸 판: 점수를 보내면 방장이 진짜 결과를 다시 알려 준다 */ }
    /* 지금 방에 있는 사람들(잠깐 끊긴 사람까지), 번호표 순서 */
    get list() { const L = [[this.id, this.me], ...this.all, ...[...this.left].map(([k, v]) => [k, v.p])].map(([k, p]) => ({ id: k, ...p, me: k === this.id, off: this.left.has(k) })).sort((a, b) => a.n - b.n || (a.id < b.id ? -1 : 1)); if (L[0]) L[0].host = true; if (this.T) L.forEach(p => { p.team = this.tm.get(p.id); }); return L; }
    /* 이번에 몇 팀으로 하는지. 팀을 안 나누는 게임은 0(고른 팀 수는 다른 게임을 위해 그대로 둔다) */
    get T() { return !this.cup && ALONE.includes(this.pick[0]) ? 0 : this.T0; }
    /* 팀을 나눠 둘 수. 비치발리볼은 무엇을 골라 두었든 두 팀(고른 팀 수는 다른 게임을 위해 그대로 둔다) */
    get T0() { return !this.cup && DUO.includes(this.pick[0]) ? 2 : this.pick[2]; }
    get need() { return !this.cup && NEED[this.pick[0]] || 2; }
    get host() { return this.phase !== "join" && this.list[0].id === this.id; }
    here(k) { return k === this.id || this.all.has(k) || this.left.has(k); }
    push() { const r = this.round, m = { nick: this.me.nick, kid: this.me.kid, face: this.me.face, n: this.me.n, win: this.me.win }; if (this.host && r && r.st !== "end") m.on = { r: r.r, g: r.g, lv: r.lv, seed: r.seed, who: r.who, tm: r.tm ? r.who.map(k => r.tm.get(k)) : 0, go: r.st === "play", c: r.cup ? [r.cup, r.k] : 0 };
      const core = JSON.stringify(m); if (this.host) { m.pick = this.pick; m.cup = this.cup || 0; if (this.T0) { this.split(); m.tm = [...this.tm]; } const now = JSON.stringify([m.pick, m.tm, m.cup]); if (now !== this.told) { this.told = now; this.q++; this.tellPick(); } m.q = this.q; }
      const s = JSON.stringify(m); if (s === this.sent) return; if (core === this.core && this.sent) { this.soon = this.soon || setTimeout(() => { this.soon = 0; this.core = ""; if (!this.shut) this.push(); }, 2500); return; }
      clearTimeout(this.soon); this.soon = 0; this.sent = s; this.core = core; this.wire.track(m);
    }
    /* 방장이 고른 것(게임, 난이도, 팀, 컵)은 말로 바로 알린다. 이름표는 자주 못 바꾸니 조금 모았다가 바꾼다. q: 몇 번째로 고른 것인지 */
    tellPick() { this.wire.cast("pick", { i: this.id, q: this.q, pick: this.pick, tm: this.T0 ? [...this.tm] : null, cup: this.cup || 0 }); }
    newer(all) { const f = this.fresh, p = f && all.get(f.k); if (p && f.q > p.q) { p.pick = f.pick; p.tm = f.tm; p.cup = f.cup; } }
    /* 방장이 고른 게임과 하고 있는 판을 따라간다(들어온 지 얼마 안 된 사람, 소식을 놓친 사람도) */
    follow(first = false) { const h = this.list[0]; if (!h || h.me) { if (this.phase !== "join") this.push(); return; } if (h.pick) { this.pick = h.pick; this.take(h.cup); } if (h.tm) this.tm = new Map(h.tm); if (h.on) { this.begin(h.on, first); if (this.round && h.on.go === true && this.round.r === h.on.r) this.go(); } }
    /* 팀 나누기는 방장이 한다. 새로 온 사람은 사람이 적은 팀으로. mix: 처음부터 다시 섞는다 */
    split(mix = false) {
      const T = this.T0, L = this.list, old = mix ? new Map() : this.tm, now = new Map(), n = Array(T).fill(0); if (!T) return; if (mix) for (let i = L.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [L[i], L[k]] = [L[k], L[i]]; }
      L.forEach(p => { const t = old.get(p.id); if (t < T) { now.set(p.id, t); n[t]++; } }); L.forEach(p => { if (!now.has(p.id)) { const t = n.indexOf(Math.min(...n)); now.set(p.id, t); n[t]++; } }); if (!mix) old.forEach((v, k) => { if (!now.has(k) && v < T && !this.byes.has(k) && now.size < MAX * 2) now.set(k, v); }); /* 끊긴 사람은 돌아올 자리를 둔다 */ this.tm = now;
    }
    /* 방장이 알려 준 컵을 따라간다. 늦게 온 옛 소식으로 끝난 판이 지워지지는 않게 */
    take(c) { const C = this.cup, r = this.round; if (!c) { if (!(r && r.st !== "end" && r.cup)) this.cup = null; } else if (!C || C.id !== c.id || c.P.length >= C.P.length) this.cup = c; }
    get mid() { return !!this.cup && this.cup.P.length > 0 && this.cup.P.length < 3; } /* 컵을 하던 중: 팀 수와 난이도는 못 바꾼다 */
    setCup(on) { if (!this.free) return; const C = this.cup, was = this.T0; this.cup = on ? deal(C ? C.gs : [], this.list.filter(p => !p.off).length) : null; if (this.T0 !== was) this.split(true); this.push(); this.say("change"); }
    /* 컵 시작 전에 게임 하나만 바꾸기 */
    recup(i) { const C = this.cup; if (!this.free || !C || C.P.length || !(i in C.gs)) return; const rest = SHORT.filter(g => !C.gs.includes(g)), now = SHORT.indexOf(C.gs[i]), g = rest.find(k => SHORT.indexOf(k) > now) || rest[0]; this.cup = { ...C, gs: C.gs.map((k, n) => n === i ? g : k) }; this.push(); this.say("change"); }
    /* 컵 순위: 지금 방에 있는 사람(팀)만. s: 모은 점수, add: 방금 판에서 딴 점수, a: 판마다 */
    table() {
      const C = this.cup; if (!C) return null; const T = this.pick[2], val = k => C.P.map(L => (L.find(a => a[0] === k) || [0, 0])[1]), L = this.list, all = T ? Array.from({ length: T }, (_, t) => { const M = L.filter(p => p.team === t); return M.length ? { id: "t" + t, team: t, nick: TEAMS[t] + "팀", L: M, me: M.some(p => p.me) } : null; }).filter(Boolean) : L; let rank = 0, last = null;
      return all.map(p => { const a = val(p.id); return { ...p, a, add: a.length ? a[a.length - 1] : 0, s: a.reduce((x, y) => x + y, 0) }; }).sort((a, b) => b.s - a.s).map((p, i) => { if (p.s !== last) { rank = i + 1; last = p.s; } return { ...p, rank }; });
    }
    get free() { return this.host && !(this.round && this.round.st !== "end"); }
    shuffle() { if (!this.free || !this.T0 || this.mid) return; this.split(true); this.push(); this.say("change"); }
    swap(k) { if (!this.free || !this.T0 || !this.tm.has(k)) return; this.tm.set(k, (this.tm.get(k) + 1) % this.T0); this.push(); this.say("change"); }
    set(g, lv, T = this.pick[2], map = g === this.pick[0] ? this.pick[3] : this.more && this.more[g]) { if (!this.host || this.mid || this.round && this.round.st !== "end" || !GAMES.includes(g) || !LEVELS.includes(lv)) return; const was = this.T0, had = new Map(this.tm); this.pick = [g, lv, sides(T), plus(g, map)]; this.more = { ...this.more, [g]: this.pick[3] }; /* 넷째는 게임마다 더 고르는 것. 카트의 맵(0 아무거나, 1부터 맵 차례), 퀴즈의 문제 범위(0 전체) */ if (this.T0 !== was) { const K = this.kept; if (DUO.includes(g)) this.kept = [was, had]; if (K && !DUO.includes(g) && K[0] === this.T0) { this.tm = K[1]; this.split(); } else this.split(true); } /* 발리볼에 다녀와도 짜 놓은 팀은 그대로 */ this.push(); this.say("change"); }
    look2(me) { Object.assign(this.me, me); clearTimeout(this.dress); this.dress = setTimeout(() => { if (!this.shut) this.push(); }, 500); /* 얼굴을 여러 번 눌러도 한 번만 */ this.say("change"); }

    /* 한 판: 방장이 부르면 모두 게임을 켜고, 다 켜지면 같이 시작한다 */
    /* 문제 번호. 카트는 맵 수로 나눈 나머지가 맵이다(play-kart-core.js 의 tune). 퀴즈는 1024로 나눈 나머지가 문제 범위다(play-quiz-core.js). 세 판 컵은 늘 아무 맵 */
    course(cup) { const s = crypto.getRandomValues(new Uint32Array(1))[0], m = this.pick[3]; return !cup && this.pick[0] === "quiz" ? s - s % (SCOPE + 1) + m : !cup && this.pick[0] === "kart" && m ? s - s % MAPS + m - 1 : s; }
    start() { if (!this.host || this.round && this.round.st !== "end") return false; const L = this.list.filter(p => !p.off).slice(0, MAX); if (L.length < this.need) return false; const T = this.T; if (T) { this.split(); if (new Set(L.map(p => this.tm.get(p.id))).size < T) return false; } if (this.cup && this.cup.P.length > 2) this.cup = deal(this.cup.gs, L.length); const C = this.cup, o = { r: id(), g: C ? C.gs[C.P.length] : this.pick[0], c: C ? [C.id, C.P.length] : 0, cup: C || 0, lv: this.pick[1], seed: this.course(C), who: L.map(p => p.id), tm: T ? L.map(p => this.tm.get(p.id)) : 0 }; this.wire.cast("load", o); this.begin(o); this.push(); return true; }
    begin(o, late = false) {
      if (!o || typeof o.r !== "string" || !GAMES.includes(o.g) || !LEVELS.includes(o.lv) || !Array.isArray(o.who) || this.old.has(o.r) || this.round && this.round.r === o.r) return;
      if (this.round && this.round.st === "play" && this.round.mine) return; /* 하던 판을 끊지 않는다 */
      const who = o.who.filter(k => typeof k === "string").slice(0, MAX), P = new Map(this.list.map(p => [p.id, p])), t = this.now(), tm = Array.isArray(o.tm) && o.tm.length === o.who.length && o.tm.every(v => [0, 1, 2, 3].includes(v)) ? new Map(who.map((k, i) => [k, o.tm[i]])) : null;
      const C = cup0(o.cup); if (C) this.take(C); const cup = Array.isArray(o.c) && this.cup && this.cup.id === o.c[0] && [0, 1, 2].includes(o.c[1]) && o.c[1] <= this.cup.P.length ? o.c : null;
      this.old.add(o.r); this.round = { r: o.r, cup: cup && cup[0], k: cup ? cup[1] : 0, g: o.g, lv: o.lv, seed: num(o.seed, 0, 4294967295), who, tm, st: "load", at: t, t0: 0, ready: new Set(), sent: 0, told: null, mine: who.includes(this.id) && !(late && o.go), S: new Map(who.map(k => { const p = P.get(k) || {}; return [k, { nick: p.nick || "누군가", kid: p.kid || "dia", face: p.face || "웃음", anon: !p.nick, v: 0, d: false, o: false, p: "", at: t }]; })) };
      this.phase = "load"; this.say("load", this.round); this.say("board", this.board());
    }
    ready() { const r = this.round; if (!r || !r.mine) return; r.up = true; r.ready.add(this.id); r.oks = this.now(); this.wire.cast("ok", { r: r.r, i: this.id }); }
    go() { const r = this.round; if (!r || r.st !== "load") return; r.st = "play"; r.t0 = this.now(); r.S.forEach(s => { s.at = r.t0; }); this.phase = "play"; this.push(); this.say("go", r); }
    /* 게임이 알려 주는 내 점수. done: 내 판이 끝남 */
    score(v, done = false) { const r = this.round; if (!r || !r.mine || r.st !== "play") return; const s = r.S.get(this.id); if (s.d) return; const old = s.v; s.v = num(v, 0, 9999999); s.at = this.now(); if (done) { s.d = true; s.t = s.at; this.send(); } else if (s.v !== old) this.say("board", this.board()); }
    send() { const r = this.round, s = r.S.get(this.id); r.sent = this.now(); r.told = s.v; const pic = !s.d && this.peek && !PLAIN.includes(r.g) && (r.who.length < 5 || this.watched || !r.pic || (r.turn = !r.turn)) /* 다섯 명부터는 두 번에 한 번만. 첫 그림은 되는 대로 바로 */ ? this.on.shot && this.on.shot(this.watched) : "", m = { r: r.r, i: this.id, v: s.v, d: s.d ? 1 : 0 }; if (s.d && r.eye) m.w = r.eye; if (pic && PIC.test(pic)) { m.p = pic; r.pic = true; } const f = this.co && this.on.finds && this.on.finds(); if (this.host && this.busy > 1) m.x = Math.round(this.busy * 10); if (f) m.f = f; /* 팀 틀린그림: 내가 찾은 곳을 늘 같이 보내서, 소식이 빠지거나 늦게 켜져도 다음 번에 맞춰진다 */ this.wire.cast("s", m); this.say("board", this.board()); }
    /* 내 화면도 보낼까: 순위 앞쪽 사람만(모두 보내면 사람 수의 제곱으로 무거워진다) */
    get peek() { const r = this.round; if (!r || !r.mine || r.st !== "play") return false; if (r.g === "dodge" && !this.alive.length) return false; /* 퇴근길 구경은 그림 대신 숫자로 보낸다(view) */ if (r.who.length <= PEEK || this.watched && r.g !== "dodge") return true; const L = this.board(), i = L.findIndex(p => p.me); if (i < 0) return false; if (i < PEEK) return true; /* 남들은 자기 말고(팀전은 상대 팀에서) 앞쪽 셋까지만 본다(play-rival.js) */ return !!r.tm && [...new Set(r.tm.values())].some(t => t !== L[i].team && L.slice(0, i).filter(p => p.team !== t).length < 3); }
    /* 구경: 먼저 끝난 사람이 하고 있는 사람 하나를 골라 본다. 점수 소식에 실어 보내고, 뽑힌 사람만 그림을 조금 크게 보낸다(나머지는 그대로라 무거워지지 않는다) */
    look(k) { const r = this.round; if (!r || !r.mine || r.st !== "play" || !r.S.get(this.id).d || r.eye === k || !r.S.has(k)) return; r.eye = k; this.send(); }
    get alive() { const r = this.round; return r.who.filter(k => k !== this.id && !r.S.get(k).d && !this.gone(k)); } /* 나 말고 아직 하는 사람 */
    /* 퇴근길 구경: 하는 사람이 판의 모습을 숫자로 보내면, 구경하는 쪽이 이어 달리며 똑같이 그린다(play-dodge-core.js 의 Ghost) */
    view(o) { const r = this.round; if (r && r.mine && r.st === "play" && !r.S.get(this.id).d) this.wire.cast("v", { r: r.r, i: this.id, o }); }
    get watched() { const r = this.round; return !!r && [...r.S].some(([k, s]) => s.w === this.id && this.here(k)); }
    gone(k) { const r = this.round, s = r.S.get(k); return k !== this.id && (!this.here(k) || r.st === "play" && !s.d && this.now() - s.at > QUIET); }
    /* 지금 순위: 점수가 같으면 같은 등수. 하다가 나간 사람(out)은 점수가 높아도 맨 아래, 등수 없음(0). 제 판을 다 끝내고 나간 사람은 그대로 둔다. 다시 들어와 이어지면 순위에도 돌아온다 */
    left0(k, s) { return !s.d && this.gone(k) && !this.lead(k); }
    /* 퇴근길이나 도시락 탑에서 혼자 남아 이미 1등 기록인 사람. 더 달리다가 인터넷이 끊겨도 이긴 것은 그대로다(스스로 나가면 빠진다) */
    lead(k) { const r = this.round; return OPEN.includes(r.g) && !this.byes.has(k) && r.S.size > 1 && [...r.S].every(([q, s]) => q === k || (s.d || this.gone(q)) && s.v < r.S.get(k).v); }
    board() { const r = this.round; if (!r) return []; let rank = 0, last = null; return [...r.S].map(([k, s]) => ({ id: k, nick: s.nick, kid: s.kid, face: s.face, s: s.v, d: s.d, p: s.p, team: r.tm ? r.tm.get(k) : undefined, out: r.st === "end" ? s.o : this.left0(k, s), bye: this.byes.has(k), me: k === this.id })).sort((a, b) => a.out - b.out || b.s - a.s).map((p, i) => { if (p.out) return { ...p, rank: 0 }; if (p.s !== last) { rank = i + 1; last = p.s; } return { ...p, rank }; }); }
    /* 팀 순위. 팀 점수는 팀원 점수의 합. 팀마다 사람 수가 다르면 평균으로 겨룬다. 나간 사람이 그때까지 딴 점수는 남는다(남은 팀원이 억울하지 않게) */
    teams() {
      const r = this.round; if (!r || !r.tm) return null; const G = new Map(); this.board().forEach(p => { if (!G.has(p.team)) G.set(p.team, []); G.get(p.team).push(p); }); const one = DUO.includes(r.g), even = one || r.g === "spot" || new Set([...G.values()].map(L => L.length)).size < 2; /* 틀린그림은 팀이 함께 찾아서 나눌 점수가 정해져 있다: 사람 수가 달라도 합 */ let rank = 0, last = null;
      return [...G].map(([t, L]) => { const sum = one ? Math.max(...L.map(p => p.s)) /* 팀이 함께 딴 점수라 더하지 않는다 */ : L.reduce((a, p) => a + p.s, 0); return { id: "t" + t, team: t, nick: TEAMS[t] + "팀", kid: L[0].kid, face: L[0].face, L, s: even ? sum : Math.round(sum / L.length), even, d: L.every(p => p.d || p.out), out: L.every(p => p.out), me: L.some(p => p.me) }; }).sort((a, b) => a.out - b.out || b.s - a.s || a.team - b.team).map((p, i) => { if (p.out) return { ...p, rank: 0 }; if (p.s !== last) { rank = i + 1; last = p.s; } return { ...p, rank }; });
    }
    /* 팀이 함께 찾는 틀린그림: 찾은 곳을 우리 팀에게 바로 알린다. k: hit(찾음), cut(헛손질로 줄어든 시간), go(다음 그림으로). n: 몇 번째 그림, i: 찾은 곳, f: 지금까지 찾은 곳 모두(소식이 하나 빠져도 다음 소식으로 맞춰진다) */
    get co() { const r = this.round; return !!r && r.g === "spot" && !!r.tm && r.mine; }
    /* 카트: 길 위의 자리와 방금 한 일. 그림 대신 숫자만 보낸다. 점수도 같이 실어서 따로 안 보낸다 */
    pos(a, e) { const r = this.round; if (!r || r.g !== "kart" || !r.mine || r.st !== "play") return; const s = r.S.get(this.id); if (s.d) return; r.sent = this.now(); r.told = s.v; this.wire.cast("k", { r: r.r, i: this.id, v: s.v, a, e, ...(this.host && this.busy > 1 ? { x: Math.round(this.busy * 10) } : {}) }); }
    /* 다 같이 하는 게임에서 방금 한 일. 받는 쪽 게임이 내용을 살펴보고 쓴다 */
    cue(o) { const r = this.round; return !!r && LIVE.includes(r.g) && r.mine && r.st === "play" && !!this.wire.cast("g", { r: r.r, i: this.id, o }); }
    mate(o) { const r = this.round; if (this.co && r.st === "play") this.wire.cast("m", { r: r.r, i: this.id, o }); }
    /* 채팅 보내기. 보냈으면 빈 글자, 못 보냈으면 까닭(none, secret, fast, net)을 돌려준다 */
    chat(text) {
      const t = this.now(), s = line(text); if (!s || this.phase === "join" || this.shut) return "none"; if (secret(s)) return "secret"; if (this.flood(this.id, t, 5)) return "fast"; if (!this.wire.cast("talk", { i: this.id, t: s })) return "net";
      this.talks.get(this.id).push(t); this.say("talk", { id: this.id, nick: this.me.nick, kid: this.me.kid, face: this.me.face, t: s, me: true }); return "";
    }
    /* 게임 중 이모티콘: 번호만 보낸다 */
    emo(n) { const t = this.now(), k = "e" + this.id; if (!Number.isInteger(n) || n < 0 || n >= EMOS || this.phase === "join" || this.shut) return "none"; if (this.flood(k, t, 4)) return "fast"; if (!this.wire.cast("emo", { i: this.id, n })) return "net"; this.talks.get(k).push(t); this.say("emo", { id: this.id, nick: this.me.nick, kid: this.me.kid, n, me: true }); return ""; }
    flood(k, t, n) { const L = (this.talks.get(k) || []).filter(a => t - a < 6000); this.talks.set(k, L); return L.length >= n; }
    hear(e, p) {
      const r = this.round, k = str(p.i);
      if (e === "knock") { if (this.phase !== "join" && this.list.slice(0, 2).some(q => q.me)) this.wire.cast("yes", { i: this.id }); return; } if (this.phase === "join") this.heard = true; if (e === "yes") return;
      if (e === "bye") { this.byes.add(k); if (!this.all.has(k) && !this.left.has(k)) return; const q = this.all.get(k) || this.left.get(k).p; this.all.delete(k); this.left.delete(k); this.say("bye", q); this.follow(); this.say("change"); return; }
      if (e === "talk") { const q = this.all.get(k) || this.left.get(k) && this.left.get(k).p, s = line(str(p.t)), t = this.now(); if (this.phase === "join" || !q || !s || this.flood(k, t, 8)) return; this.talks.get(k).push(t); this.say("talk", { id: k, nick: q.nick, kid: q.kid, face: q.face, t: s, me: false }); return; }
      if (e === "emo") { const q = this.all.get(k), t = this.now(); if (this.phase === "join" || !q || q.me || k === this.id || !Number.isInteger(p.n) || p.n < 0 || p.n >= EMOS || this.flood("e" + k, t, 6)) return; this.talks.get("e" + k).push(t); this.say("emo", { id: k, nick: q.nick, kid: q.kid, n: p.n, me: false }); return; }
      if (e === "pick") { const m = this.clean({ ...p, on: null }); if (!m.pick || this.fresh && this.fresh.k === k && this.fresh.q > m.q) return; this.fresh = { k, q: m.q, pick: m.pick, tm: m.tm, cup: m.cup }; if (this.phase === "join" || !this.all.has(k)) return; this.newer(this.all); if (this.list[0].id === k) { this.follow(); this.say("change"); } return; }
      if (e === "load") { if (this.phase !== "join") this.begin(p); return; }
      /* 끝난 판의 점수를 아직도 보내는 사람: 끊긴 사이에 끝난 것을 모른다. 방장이 결과를 다시 알려 준다 */
      if (e === "s" && this.host && this.last && p.r === this.last.r && this.now() - this.retold > 900) { this.retold = this.now(); this.wire.cast("end", this.last); }
      if (!r || p.r !== r.r) return;
      if (r.st === "end") { if (e === "end" && r.result && !r.sure && this.fix(p.l)) { r.sure = true; this.settle(); this.say("result", r.result, true); this.say("change"); } return; } /* 먼저 끝낸 뒤에 온 방장의 결과로 바로잡는다 */
      if (e === "ok") { if (r.S.has(k)) { r.ready.add(k); r.S.get(k).at = this.now(); this.say("board", this.board()); } }
      else if (e === "m") { const o = p.o, whole = (v, b) => Number.isInteger(v) && v >= 0 && v <= b; if (this.co && r.st === "play" && k !== this.id && r.tm.has(k) && r.tm.get(k) === r.tm.get(this.id) && o && ["hit", "cut", "go"].includes(o.k) && whole(o.n, 9) && whole(o.i, 30) && whole(o.f, 2 ** 31) && whole(o.c, 5000)) this.say("mate", { k: o.k, n: o.n, i: o.i, f: o.f, c: o.c, nick: r.S.get(k).nick, first: k < this.id }); }
      else if (e === "go") this.go();
      else if (e === "g" && LIVE.includes(r.g)) { if (k === this.id || !r.S.has(k)) return; if (r.st === "load") this.go(); r.S.get(k).at = this.now(); if (p.o && typeof p.o === "object") this.say("cue", { id: k, o: p.o }); }
      else if (e === "s" && k !== this.id && r.S.has(k)) { const s = r.S.get(k); s.at = this.now(); this.ease(k, p.x); const saw = s.w; s.w = typeof p.w === "string" ? p.w : ""; if (s.w === this.id && saw !== s.w && this.peek && this.on.shot) this.on.shot(true); /* 구경꾼이 막 왔다: 미리 크게 한 장 찍어 둔다 */ if (!s.d) { s.v = num(p.v, 0, 9999999); s.d = !!p.d; if (typeof p.p === "string" && PIC.test(p.p)) s.p = p.p; } if (r.st === "load") this.go(); if (this.co && r.tm.get(k) === r.tm.get(this.id) && Array.isArray(p.f) && p.f.length <= 5 && p.f.every(v => Number.isInteger(v) && v >= 0 && v <= 2 ** 31)) this.say("mate", { k: "all", f: p.f, nick: s.nick, first: k < this.id }); this.say("board", this.board()); }
      else if (e === "v" && r.g === "dodge" && r.mine && r.st === "play" && k === r.eye && r.S.has(k) && r.S.get(this.id).d) this.say("view", { id: k, o: p.o });
      else if (e === "k" && r.g === "kart" && k !== this.id && r.S.has(k) && r.st === "play") { const s = r.S.get(k); s.at = this.now(); this.ease(k, p.x); if (!s.d) s.v = num(p.v, 0, 9999999); this.say("pos", { id: k, a: p.a, e: p.e }); if ((!r.mine || r.S.get(this.id).d) && s.at - (r.kb || 0) > 700) { r.kb = s.at; this.say("board", this.board()); } /* 구경만 하는 사람의 순위도 움직이게 */ }
      else if (e === "end" && r.st === "play" && this.fix(p.l)) { r.sure = true; this.finish(); }
    }
    fix(l) { if (!Array.isArray(l)) return false; const r = this.round; for (const L of l) if (Array.isArray(L) && r.S.has(L[0])) { const s = r.S.get(L[0]); s.v = num(L[1], 0, 9999999); s.d = !!L[2]; s.o = L.length > 3 ? !!L[3] : this.left0(L[0], s); } return true; }
    /* 등수를 정하고, 1등이면 왕관 하나(바로잡으면 다시 셈한다) */
    settle() { const r = this.round; r.result = this.board(); r.team = this.teams();
      if (r.cup && this.cup && this.cup.id === r.cup) { const P = [...this.cup.P]; P[r.k] = (r.team || r.result).map(p => [p.id, p.out || !p.s ? 0 : PTS[p.rank - 1] * (r.k > 1 ? 2 : 1)]); this.cup = { ...this.cup, P }; r.table = this.table(); } /* 0점은 0점. 결과가 바로잡히면 그 판만 다시 셈한다 */
      const w = r.result.find(p => p.me), T = r.team && r.team.find(p => p.me), won = r.mine && w && (r.team ? !w.out && T.rank === 1 && T.s > 0 : w.rank === 1 && w.s > 0 && r.result.length > 1) ? 1 : 0; this.me.win = Math.max(0, this.me.win + won - (r.won || 0)); r.won = won; this.push(); }
    /* 다른 방들도 배틀 중이면 서로 양보한다. 방장끼리만 따로 모이는 통로(battle-now)에 자기 방의 짐을 적어 두고, 다 더한 만큼 모두가 띄엄띄엄 보낸다. 방 사람들은 방장이 실어 보내는 x 를 따른다 */
    ease(k, x) { const h = this.list[0]; if (h && h.id === k && !this.host) this.busy = x === undefined ? 1 : num(x, 10, 40) / 10; }
    sense() {
      const r = this.round, on = this.host && !!r && r.st === "play" && !this.shut; if (!on) { if (this.hall) { this.hall.close(); this.hall = null; this.busy = 1; } return; } if (this.hall) return;
      const w = weigh(r.g, r.who.length), h = this.hall = this.dial("battle-now", this.id, { up: () => h && h.track({ w }), people: m => { let sum = 0; m.forEach(v => { sum += num(v && v.w, 0, 60); }); this.busy = Math.max(1, Math.min(4, sum / FAIR)); }, cast: () => {}, fail: () => {} });
    }
    tick() {
      const t = this.now(), r = this.round, slept = t - this.seen > 3000; this.seen = t; if (this.shut) return; if (this.back && this.net && t - this.upat > 3000) this.again(this.all);
      let drop = false; for (const [k, v] of this.left) if (t - v.at > GRACE) { this.left.delete(k); drop = true; this.say("bye", v.p); } if (drop) { this.follow(); this.say("change"); }
      this.sense(); if (!r || r.st === "end") return; if (this.wire.probe && !slept) this.wire.probe(); if (!this.net || slept) r.S.forEach(s => { s.at = t; }); /* 내가 끊겼거나 자다 깬 동안에는 남이 나갔다고 보지 않는다 */ const own = r.S.get(this.id);
      if (r.st === "load") {
        if (r.up && t - r.oks > Math.max(1500, every(r.who.length))) this.ready();
        const all = r.who.every(k => r.ready.has(k) || !this.here(k)); if (this.host && (all && t - r.at > READ || t - r.at > WAIT)) { const o = { r: r.r }; this.wire.cast("go", o); [350, 1000].forEach(ms => setTimeout(() => { if (!this.shut) this.wire.cast("go", o); }, ms)); this.go(); }
        else if (t - r.at > WAIT + 9000) this.finish(); /* 방장도 소식도 없으면 대기실로 */ return;
      }
      const small = r.mine && !own.d && this.on.shot && this.peek && !PLAIN.includes(r.g), gap = this.busy * (PLAIN.includes(r.g) ? 4000 : small && (r.who.length < 4 || this.watched && !this.alive.length /* 혼자 남아 모두가 구경 중 */) ? 500 : r.g === "dodge" && !small && r.who.length > 4 ? 3000 /* 퇴근길은 점수가 버틴 시간이라 늘 바뀐다 */ : every(r.who.length)), end = r.t0 + COUNT + long(r.g, r.lv), rest = r.who.filter(k => k !== this.id);
      if (r.mine) {
        if ((small || own.v !== r.told) && t - r.sent >= gap || t - r.sent >= Math.max(4000, gap * 2)) this.send();
        /* 퇴근길: 남들이 다 끝나도 남은 사람은 끝까지 달리고, 끝난 사람은 구경한다(용인님). 모두 방을 나가 볼 사람이 없으면 거기서 끝 */
        if (!own.d && !r.cut && OPEN.includes(r.g) && rest.length && rest.every(k => this.gone(k)) && (r.tm ? this.ahead() : own.v > Math.max(0, ...rest.filter(k => !this.left0(k, r.S.get(k))).map(k => r.S.get(k).v)))) { r.cut = true; this.say("halt", "끝까지 살아남았다!"); }
        if (!own.d && !r.cut && t > end) { r.cut = true; this.say("halt", "시간 끝!"); }
      }
      if ([...r.S].every(([k, s]) => s.d || this.gone(k) || k === this.id && !r.mine) && t - r.t0 > COUNT || t > end + 4000) { if (this.host) { this.finish(); return; } if (!r.over) r.over = t; else if (t - r.over > 1600) this.finish(); /* 방장이 알려 주는 결과를 잠깐 기다린다 */ } else r.over = 0;
    }
    ahead() { const L = this.teams(), a = L.find(p => p.me); return L.every(p => p === a || p.out || a.s > p.s); }
    finish() {
      const r = this.round; if (!r || r.st === "end") return; const was = r.st; const lost = this.back && this.now() - this.back > GRACE; if (!r.sure) r.S.forEach((s, k) => { s.o = this.left0(k, s) || k === this.id && !!lost && !(s.d && s.t < this.back) && !this.lead(k); }); /* lost: 내가 오래 끊겨 있다. 남들 화면에서는 내가 나간 것이므로 내 화면도 그렇게 */ /* 누가 나갔는지는 끝나는 순간에 정한다(방장이 알려 준 것이 있으면 그대로) */ const l = [...r.S].map(([k, s]) => [k, s.v, s.d ? 1 : 0, s.o ? 1 : 0]);
      if (this.host && was === "play" && !r.sure && !lost) { const o = { r: r.r, l }; r.sure = true; [0, 500, 1400].forEach(ms => setTimeout(() => { if (!this.shut) this.wire.cast("end", o); }, ms)); }
      r.st = "end"; this.phase = was === "play" ? "result" : "lobby"; if (was === "play") { this.last = { r: r.r, l }; this.settle(); } else this.push(); this.say("result", r.result || null); this.say("change"); if (!this.host) this.follow(); /* 그사이 다음 판이 시작됐으면 바로 들어간다 */
    }
    lobby() { if (this.phase === "result") { this.phase = "lobby"; this.say("change"); } }
    /* why: 들어가지 못한 까닭(taken, none, full). 없으면 스스로 나감 */
    stop(why) { if (this.shut) return; if (this.phase !== "join") this.wire.cast("bye", { i: this.id }); clearInterval(this.timer); clearTimeout(this.peep); this.wire.close(); if (this.hall) { this.hall.close(); this.hall = null; } if (why) this.say(why); this.shut = true; }
    wake() { if (this.wire.wake) this.wire.wake(); }
  }
  root.BTL = { MAX, SAY, TEAMS, line, secret, GAMES, LEVELS, LONG, SHORT, BEST, NEED, ALONE, DUO, LIVE, PTS, OPEN, READ, WAIT, GRACE, QUIET, COUNT, long, every, Wire, Room, code: () => String(1000 + crypto.getRandomValues(new Uint32Array(1))[0] % 9000) };
})(typeof window !== "undefined" ? window : globalThis);
