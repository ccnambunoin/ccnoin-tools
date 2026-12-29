/*
  배틀 한판의 방: 누가 있는지, 무슨 게임인지, 누가 몇 점인지. 화면(play-battle.js)과 떼어 놓아 node 시험에서도 같이 씁니다.
  주고받는 것은 별명, 얼굴 그림 이름, 고른 게임, 점수, 방에서 쓰는 임의 글자뿐이고 아무 데도 저장하지 않습니다.
  번호 부르기와 같은 Supabase 프로젝트의 실시간 통로만 빌려 씁니다(표는 읽지도 쓰지도 않습니다).
*/
(root => {
  const HOST = "emlhxudunuceelbcxzlt.supabase.co", KEY = "sb_publishable_YoIzohU1s7wZSh6sXKxq2w_qZ8nd4oZ"; /* 공개해도 되는 열쇠(번호 부르기 화면에도 있음) */
  const MAX = 20, GRACE = 6000, QUIET = 20000, READ = 4500, WAIT = 11000, COUNT = 2400;
  /* MAX: 한 방에 많아야. GRACE: 끊겨도 이만큼은 기다려 준다. QUIET: 이만큼 소식이 없으면 나간 것으로 본다. READ: 설명 읽을 시간. WAIT: 늦게 켜지는 사람을 이만큼까지 기다린다. COUNT: 3, 2, 1 */
  /* 한 판이 길어도 이만큼(초). 지나면 그때 점수로 끝낸다 */
  const LONG = { box: 63, docs: 104, dodge: 300, spot: 195, doze: 61, pass: 102, lunch: 61, bung: 66, bus: 76 }, GAMES = Object.keys(LONG), LEVELS = ["easy", "normal", "hard"];
  const long = (g, lv) => (typeof LONG[g] === "number" ? LONG[g] : LONG[g][lv]) * 1000;
  const every = n => n <= 4 ? 1000 : n <= 8 ? 1500 : n <= 12 ? 2000 : 4000; /* 사람이 많으면 점수를 띄엄띄엄 알린다 */
  const id = () => [...crypto.getRandomValues(new Uint8Array(10))].map(v => "abcdefghijklmnopqrstuvwxyz0123456789"[v % 36]).join(""), num = (v, a, b) => Math.max(a, Math.min(b, Math.floor(Number(v)) || 0));

  /* 실시간 통로. 끊기면 스스로 다시 잇는다. on: up, down, people(사람들), cast(무엇, 내용), fail */
  class Wire {
    constructor(topic, me, on) { Object.assign(this, { topic: "realtime:" + topic, me, on, ref: 0, tries: 0, metas: new Map(), meta: null, shut: false, up: false, heard: 0 }); this.open(); }
    open() {
      clearTimeout(this.again); let w; try { w = new WebSocket(`wss://${HOST}/realtime/v1/websocket?apikey=${KEY}&vsn=1.0.0`); } catch { this.lost(); return; } this.w = w; const mine = f => e => { if (this.w === w) f(e); };
      this.slow = setTimeout(() => { if (this.w === w && !this.up) { try { w.close(); } catch { /* 이미 닫힘 */ } this.lost(); } }, 12000);
      w.onopen = mine(() => { this.join = String(++this.ref); this.raw("phx_join", { config: { broadcast: { self: false, ack: false }, presence: { enabled: true, key: this.me }, private: false } }, this.join); this.heard = Date.now(); clearInterval(this.beat); this.beat = setInterval(() => { if (Date.now() - this.heard > 45000) { this.lost(); return; } this.raw("heartbeat", {}, String(++this.ref), "phoenix"); }, 20000); });
      w.onmessage = mine(e => { this.heard = Date.now(); this.asked = 0; let m; try { m = JSON.parse(e.data); } catch { return; } this.take(m); });
      w.onclose = mine(() => this.lost()); w.onerror = () => { /* 닫힘에서 다룬다 */ };
    }
    raw(event, payload, ref = String(++this.ref), topic = this.topic) { if (!this.w || this.w.readyState !== 1) return false; this.w.send(JSON.stringify({ topic, event, payload, ref, join_ref: this.join })); return true; }
    take({ topic, event, payload: p, ref }) {
      if (topic !== this.topic || !p) return;
      if (event === "phx_reply" && ref === this.join) { if (p.status !== "ok") { this.on.fail && this.on.fail(p.response); this.lost(); return; } clearTimeout(this.slow); this.up = true; this.tries = 0; this.on.up && this.on.up(); }
      else if (event === "presence_state") { this.metas = new Map(Object.entries(p).map(([k, v]) => [k, v.metas || []])); this.tell(); }
      else if (event === "presence_diff") {
        for (const [k, v] of Object.entries(p.joins || {})) { const now = this.metas.get(k) || [], ids = (v.metas || []).map(m => m.phx_ref); this.metas.set(k, [...now.filter(m => !ids.includes(m.phx_ref)), ...(v.metas || [])]); }
        for (const [k, v] of Object.entries(p.leaves || {})) { const ids = (v.metas || []).map(m => m.phx_ref), now = (this.metas.get(k) || []).filter(m => !ids.includes(m.phx_ref)); if (now.length) this.metas.set(k, now); else this.metas.delete(k); } this.tell();
      } else if (event === "broadcast") { if (p.event && p.payload && typeof p.payload === "object") this.on.cast(String(p.event), p.payload); }
      else if (event === "phx_error" || event === "phx_close" || event === "system" && p.status === "error") this.lost();
    }
    tell() { this.on.people(new Map([...this.metas].filter(e => e[1].length).map(([k, L]) => [k, L[L.length - 1]]))); }
    cast(event, payload) { return this.up && this.raw("broadcast", { type: "broadcast", event, payload }); }
    track(meta) { this.meta = meta; return this.up && this.raw("presence", { type: "presence", event: "track", payload: meta }); }
    lost() { clearInterval(this.beat); clearTimeout(this.slow); const w = this.w, was = this.up; this.w = null; this.up = false; if (w) { w.onclose = w.onmessage = w.onopen = null; try { w.close(); } catch { /* 이미 닫힘 */ } } if (this.shut) return; if (was || !this.tries) this.on.down && this.on.down(); clearTimeout(this.again); this.again = setTimeout(() => this.open(), Math.min(8000, 500 * 2 ** this.tries++)); }
    /* 휴대폰을 껐다 켜거나 인터넷이 돌아오면 바로 살펴본다 */
    wake() { if (this.shut) return; if (!this.w || this.w.readyState > 1 || this.up && Date.now() - this.heard > 30000) { this.tries = 0; this.lost(); } }
    /* 게임 중에 한동안 조용하면 이어져 있는지 물어보고, 답이 없으면 다시 잇는다(와이파이가 말없이 끊긴 때) */
    probe() { const t = Date.now(); if (!this.up || t - this.heard < 6000) return; if (!this.asked) { this.asked = t; this.raw("heartbeat", {}, String(++this.ref), "phoenix"); } else if (t - this.asked > 5000) { this.asked = 0; this.tries = 0; this.lost(); } }
    close() { this.shut = true; clearTimeout(this.again); clearTimeout(this.slow); clearInterval(this.beat); const w = this.w; this.w = null; this.up = false; if (w) { w.onclose = null; setTimeout(() => { try { w.close(); } catch { /* 이미 닫힘 */ } }, 60); } }
  }

  /*
    방 하나. phase: join(들어가는 중) → lobby(대기실) → load(게임 켜는 중) → play → result → lobby …
    방장은 번호표(n)가 가장 빠른 사람. 방장이 나가면 다음 사람이 저절로 방장이 된다.
    on: change(대기실이 바뀜), load(판), go(판), board(순위), halt(제목), result(순위), taken, none, full, hello(사람), bye(사람), net(이어짐)
  */
  class Room {
    constructor({ code, me, make, on, tidy = m => m, wire = (t, i, o) => new Wire(t, i, o), now = () => Date.now(), key = id() }) {
      Object.assign(this, { code, make, on, tidy, now, id: key, me: { nick: me.nick, kid: me.kid, face: me.face, win: 0, n: 0 }, pick: ["docs", "normal"], phase: "join", all: new Map(), left: new Map(), round: null, old: new Set(), byes: new Set(), net: false, back: 0, seen: now(), last: null, retold: 0, born: now() });
      this.wire = wire("battle-" + code, key, { up: () => { this.net = true; this.upat = this.now(); this.say("net", true); }, down: () => { this.back = this.back || this.now(); this.net = false; this.say("net", false); }, people: m => this.people(m), cast: (e, p) => this.hear(e, p), fail: () => {} });
      this.timer = setInterval(() => this.tick(), 250);
    }
    say(k, ...a) { if (!this.shut && this.on[k]) this.on[k](...a); }
    /* 남이 보낸 것은 모두 살펴보고 쓴다 */
    clean(m) { const p = this.tidy({ nick: String(m.nick || "").slice(0, 12), kid: String(m.kid || ""), face: String(m.face || "") }); return { ...p, n: num(m.n, 1, 1e6), win: num(m.win, 0, 999), pick: Array.isArray(m.pick) && GAMES.includes(m.pick[0]) && LEVELS.includes(m.pick[1]) ? [m.pick[0], m.pick[1]] : null, on: m.on && typeof m.on === "object" ? m.on : null }; }
    people(map) {
      const t = this.now(), had = this.all; map.delete(this.id); this.byes.forEach(k => map.delete(k)); /* 나간다고 한 사람은 늦게 온 소식으로 되살아나지 않는다 */ const all = new Map([...map].filter(([, m]) => m && Number.isInteger(m.n) && m.n > 0).slice(0, MAX + 10).map(([k, m]) => [k, this.clean(m)]));
      if (this.phase === "join") {
        const n = [...all.values()];
        if (this.make) { if (map.size) { this.stop("taken"); return; } this.me.n = 1; }
        else { if (!n.length) { if (t - this.born > 4000) this.stop("none"); else { clearTimeout(this.look); this.look = setTimeout(() => { if (this.phase === "join") this.stop("none"); }, 1800); } return; } if (n.length >= MAX) { this.stop("full"); return; } this.me.n = Math.max(...n.map(p => p.n)) + 1; }
        clearTimeout(this.look); this.phase = "lobby"; this.back = 0; this.all = all; this.follow(true); this.push(); this.say("change"); return;
      }
      if (this.back) this.again(all);
      for (const [k, p] of had) if (!all.has(k) && !this.left.has(k)) this.left.set(k, { p, at: t });
      for (const [k, p] of all) { const back = this.left.delete(k); if (!had.has(k) && !back) this.say("hello", p); }
      this.all = all; this.follow(); this.say("change");
    }
    /* 끊겼다 다시 이어짐: 오래 비웠으면 번호표를 맨 뒤로(그사이 방장이 된 사람의 판을 빼앗지 않게) */
    again(all) { if (this.now() - this.back > GRACE && all.size) this.me.n = Math.max(...[...all.values()].map(p => p.n)) + 1; this.back = 0; this.all = all; this.sent = ""; this.push(); const r = this.round; if (r && r.mine && r.st === "end" && !r.sure) this.send(); /* 끊긴 채로 혼자 끝낸 판: 점수를 보내면 방장이 진짜 결과를 다시 알려 준다 */ }
    /* 지금 방에 있는 사람들(잠깐 끊긴 사람까지), 번호표 순서 */
    get list() { const L = [[this.id, this.me], ...this.all, ...[...this.left].map(([k, v]) => [k, v.p])].map(([k, p]) => ({ id: k, ...p, me: k === this.id, off: this.left.has(k) })).sort((a, b) => a.n - b.n || (a.id < b.id ? -1 : 1)); if (L[0]) L[0].host = true; return L; }
    get host() { return this.phase !== "join" && this.list[0].id === this.id; }
    here(k) { return k === this.id || this.all.has(k) || this.left.has(k); }
    push() { const r = this.round, m = { nick: this.me.nick, kid: this.me.kid, face: this.me.face, n: this.me.n, win: this.me.win }; if (this.host) { m.pick = this.pick; if (r && r.st !== "end") m.on = { r: r.r, g: r.g, lv: r.lv, seed: r.seed, who: r.who, go: r.st === "play" }; } const s = JSON.stringify(m); if (s === this.sent) return; this.sent = s; this.wire.track(m); }
    /* 방장이 고른 게임과 하고 있는 판을 따라간다(들어온 지 얼마 안 된 사람, 소식을 놓친 사람도) */
    follow(first = false) { const h = this.list[0]; if (!h || h.me) { if (this.phase !== "join") this.push(); return; } if (h.pick) this.pick = h.pick; if (h.on) { this.begin(h.on, first); if (this.round && h.on.go === true && this.round.r === h.on.r) this.go(); } }
    set(g, lv) { if (!this.host || this.round && this.round.st !== "end" || !GAMES.includes(g) || !LEVELS.includes(lv)) return; this.pick = [g, lv]; this.push(); this.say("change"); }
    look2(me) { Object.assign(this.me, me); this.push(); this.say("change"); }

    /* 한 판: 방장이 부르면 모두 게임을 켜고, 다 켜지면 같이 시작한다 */
    start() { if (!this.host || this.round && this.round.st !== "end") return false; const L = this.list.filter(p => !p.off); if (L.length < 2) return false; const o = { r: id(), g: this.pick[0], lv: this.pick[1], seed: crypto.getRandomValues(new Uint32Array(1))[0], who: L.map(p => p.id) }; this.wire.cast("load", o); this.begin(o); this.push(); return true; }
    begin(o, late = false) {
      if (!o || typeof o.r !== "string" || !GAMES.includes(o.g) || !LEVELS.includes(o.lv) || !Array.isArray(o.who) || this.old.has(o.r) || this.round && this.round.r === o.r) return;
      if (this.round && this.round.st === "play" && this.round.mine) return; /* 하던 판을 끊지 않는다 */
      const who = o.who.filter(k => typeof k === "string").slice(0, MAX), P = new Map(this.list.map(p => [p.id, p])), t = this.now();
      this.old.add(o.r); this.round = { r: o.r, g: o.g, lv: o.lv, seed: num(o.seed, 0, 4294967295), who, st: "load", at: t, t0: 0, ready: new Set(), sent: 0, told: null, mine: who.includes(this.id) && !(late && o.go), S: new Map(who.map(k => { const p = P.get(k) || {}; return [k, { nick: p.nick || "누군가", kid: p.kid || "dia", face: p.face || "웃음", v: 0, d: false, o: false, at: t }]; })) };
      this.phase = "load"; this.say("load", this.round); this.say("board", this.board());
    }
    ready() { const r = this.round; if (!r || !r.mine) return; r.up = true; r.ready.add(this.id); r.oks = this.now(); this.wire.cast("ok", { r: r.r, i: this.id }); }
    go() { const r = this.round; if (!r || r.st !== "load") return; r.st = "play"; r.t0 = this.now(); r.S.forEach(s => { s.at = r.t0; }); this.phase = "play"; this.push(); this.say("go", r); }
    /* 게임이 알려 주는 내 점수. done: 내 판이 끝남 */
    score(v, done = false) { const r = this.round; if (!r || !r.mine || r.st !== "play") return; const s = r.S.get(this.id); if (s.d) return; const old = s.v; s.v = num(v, 0, 9999999); s.at = this.now(); if (done) { s.d = true; s.t = s.at; this.send(); } else if (s.v !== old) this.say("board", this.board()); }
    send() { const r = this.round, s = r.S.get(this.id); r.sent = this.now(); r.told = s.v; this.wire.cast("s", { r: r.r, i: this.id, v: s.v, d: s.d ? 1 : 0 }); this.say("board", this.board()); }
    gone(k) { const r = this.round, s = r.S.get(k); return k !== this.id && (!this.here(k) || r.st === "play" && !s.d && this.now() - s.at > QUIET); }
    /* 지금 순위: 점수가 같으면 같은 등수. 하다가 나간 사람(out)은 점수가 높아도 맨 아래, 등수 없음(0). 제 판을 다 끝내고 나간 사람은 그대로 둔다. 다시 들어와 이어지면 순위에도 돌아온다 */
    left0(k, s) { return !s.d && this.gone(k); }
    board() { const r = this.round; if (!r) return []; let rank = 0, last = null; return [...r.S].map(([k, s]) => ({ id: k, nick: s.nick, kid: s.kid, face: s.face, s: s.v, d: s.d, out: r.st === "end" ? s.o : this.left0(k, s), me: k === this.id })).sort((a, b) => a.out - b.out || b.s - a.s).map((p, i) => { if (p.out) return { ...p, rank: 0 }; if (p.s !== last) { rank = i + 1; last = p.s; } return { ...p, rank }; }); }
    hear(e, p) {
      const r = this.round, k = String(p.i || "");
      if (e === "bye") { this.byes.add(k); if (!this.all.has(k) && !this.left.has(k)) return; const q = this.all.get(k) || this.left.get(k).p; this.all.delete(k); this.left.delete(k); this.say("bye", q); this.follow(); this.say("change"); return; }
      if (e === "load") { if (this.phase !== "join") this.begin(p); return; }
      /* 끝난 판의 점수를 아직도 보내는 사람: 끊긴 사이에 끝난 것을 모른다. 방장이 결과를 다시 알려 준다 */
      if (e === "s" && this.host && this.last && p.r === this.last.r && this.now() - this.retold > 900) { this.retold = this.now(); this.wire.cast("end", this.last); }
      if (!r || p.r !== r.r) return;
      if (r.st === "end") { if (e === "end" && r.result && !r.sure && this.fix(p.l)) { r.sure = true; this.settle(); this.say("result", r.result, true); this.say("change"); } return; } /* 먼저 끝낸 뒤에 온 방장의 결과로 바로잡는다 */
      if (e === "ok") { if (r.S.has(k)) { r.ready.add(k); r.S.get(k).at = this.now(); this.say("board", this.board()); } }
      else if (e === "go") this.go();
      else if (e === "s" && k !== this.id && r.S.has(k)) { const s = r.S.get(k); s.at = this.now(); if (!s.d) { s.v = num(p.v, 0, 9999999); s.d = !!p.d; } if (r.st === "load") this.go(); this.say("board", this.board()); }
      else if (e === "end" && r.st === "play" && this.fix(p.l)) { r.sure = true; this.finish(); }
    }
    fix(l) { if (!Array.isArray(l)) return false; const r = this.round; for (const L of l) if (Array.isArray(L) && r.S.has(L[0])) { const s = r.S.get(L[0]); s.v = num(L[1], 0, 9999999); s.d = !!L[2]; s.o = L.length > 3 ? !!L[3] : this.left0(L[0], s); } return true; }
    /* 등수를 정하고, 1등이면 왕관 하나(바로잡으면 다시 셈한다) */
    settle() { const r = this.round; r.result = this.board(); const w = r.result.find(p => p.me), won = r.mine && w && w.rank === 1 && w.s > 0 && r.result.length > 1 ? 1 : 0; this.me.win = Math.max(0, this.me.win + won - (r.won || 0)); r.won = won; this.push(); }
    tick() {
      const t = this.now(), r = this.round, slept = t - this.seen > 3000; this.seen = t; if (this.shut) return; if (this.back && this.net && t - this.upat > 3000) this.again(this.all);
      let drop = false; for (const [k, v] of this.left) if (t - v.at > GRACE) { this.left.delete(k); drop = true; this.say("bye", v.p); } if (drop) { this.follow(); this.say("change"); }
      if (!r || r.st === "end") return; if (this.wire.probe && !slept) this.wire.probe(); if (!this.net || slept) r.S.forEach(s => { s.at = t; }); /* 내가 끊겼거나 자다 깬 동안에는 남이 나갔다고 보지 않는다 */ const own = r.S.get(this.id);
      if (r.st === "load") {
        if (r.up && t - r.oks > Math.max(1500, every(r.who.length))) this.ready();
        const all = r.who.every(k => r.ready.has(k) || !this.here(k)); if (this.host && (all && t - r.at > READ || t - r.at > WAIT)) { const o = { r: r.r }; this.wire.cast("go", o); [350, 1000].forEach(ms => setTimeout(() => { if (!this.shut) this.wire.cast("go", o); }, ms)); this.go(); }
        else if (t - r.at > WAIT + 9000) this.finish(); /* 방장도 소식도 없으면 대기실로 */ return;
      }
      const gap = every(r.who.length), end = r.t0 + COUNT + long(r.g, r.lv), rest = r.who.filter(k => k !== this.id);
      if (r.mine) {
        if (own.v !== r.told && t - r.sent >= gap || t - r.sent >= Math.max(4000, gap * 2)) this.send();
        /* 퇴근길: 다 끝나고 내가 가장 오래 버텼으면 거기서 우승. 나간 사람의 기록은 넘지 않아도 된다 */
        if (!own.d && !r.cut && r.g === "dodge" && rest.length && rest.every(k => r.S.get(k).d || this.gone(k)) && own.v > Math.max(0, ...rest.filter(k => !this.left0(k, r.S.get(k))).map(k => r.S.get(k).v))) { r.cut = true; this.say("halt", "끝까지 살아남았다!"); }
        if (!own.d && !r.cut && t > end) { r.cut = true; this.say("halt", "시간 끝!"); }
      }
      if ([...r.S].every(([k, s]) => s.d || this.gone(k) || k === this.id && !r.mine) && t - r.t0 > COUNT || t > end + 4000) { if (this.host) { this.finish(); return; } if (!r.over) r.over = t; else if (t - r.over > 1600) this.finish(); /* 방장이 알려 주는 결과를 잠깐 기다린다 */ } else r.over = 0;
    }
    finish() {
      const r = this.round; if (!r || r.st === "end") return; const was = r.st; const lost = this.back && this.now() - this.back > GRACE; if (!r.sure) r.S.forEach((s, k) => { s.o = this.left0(k, s) || k === this.id && !!lost && !(s.d && s.t < this.back); }); /* lost: 내가 오래 끊겨 있다. 남들 화면에서는 내가 나간 것이므로 내 화면도 그렇게 */ /* 누가 나갔는지는 끝나는 순간에 정한다(방장이 알려 준 것이 있으면 그대로) */ const l = [...r.S].map(([k, s]) => [k, s.v, s.d ? 1 : 0, s.o ? 1 : 0]);
      if (this.host && was === "play" && !r.sure && !lost) { const o = { r: r.r, l }; r.sure = true; [0, 500, 1400].forEach(ms => setTimeout(() => { if (!this.shut) this.wire.cast("end", o); }, ms)); }
      r.st = "end"; this.phase = was === "play" ? "result" : "lobby"; if (was === "play") { this.last = { r: r.r, l }; this.settle(); } else this.push(); this.say("result", r.result || null); this.say("change"); if (!this.host) this.follow(); /* 그사이 다음 판이 시작됐으면 바로 들어간다 */
    }
    lobby() { if (this.phase === "result") { this.phase = "lobby"; this.say("change"); } }
    /* why: 들어가지 못한 까닭(taken, none, full). 없으면 스스로 나감 */
    stop(why) { if (this.shut) return; if (this.phase !== "join") this.wire.cast("bye", { i: this.id }); clearInterval(this.timer); clearTimeout(this.look); this.wire.close(); if (why) this.say(why); this.shut = true; }
    wake() { if (this.wire.wake) this.wire.wake(); }
  }
  root.BTL = { MAX, GAMES, LEVELS, LONG, READ, WAIT, GRACE, QUIET, COUNT, long, every, Wire, Room, code: () => String(1000 + crypto.getRandomValues(new Uint32Array(1))[0] % 9000) };
})(typeof window !== "undefined" ? window : globalThis);
