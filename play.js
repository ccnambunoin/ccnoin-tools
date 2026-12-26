/*
  쉬는 시간 게임들이 함께 쓰는 것: 시계, 덮개 화면(시작·멈춤·끝), 소리, 내 기록.
  기록은 이 기기의 브라우저에만 남습니다. 이름을 묻거나 밖으로 보내지 않습니다.
*/
window.PLAY = (() => {
  const $ = s => document.querySelector(s), P = {}, KEY = "ccnoin.play.", mem = {}; /* mem: 저장이 막힌 브라우저에서 창을 닫을 때까지만 기억하는 곳 */
  const read = k => { if (k in mem) return mem[k]; try { return JSON.parse(localStorage.getItem(KEY + k)); } catch { return null; } };
  const write = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); delete mem[k]; } catch { mem[k] = v; } };
  P.read = read; P.write = write; P.n = v => Math.round(v).toLocaleString("ko-KR");
  /* 난이도: 최고 점수는 난이도마다 따로 남긴다. 보통은 난이도 없이 게임 이름 그대로 */
  P.LEVELS = { easy: "쉬움", normal: "보통", hard: "어려움" }; P.key = (id, lv = "normal") => lv === "normal" ? id : `${id}.${lv}`;
  P.best = (id, lv) => { const r = read(P.key(id, lv)); return r && Number.isFinite(r.best) ? r.best : null; };
  P.record = (game, score, lv) => {
    const id = P.key(game, lv), old = read(id) || {}, before = Number.isFinite(old.best) ? old.best : null, up = before === null || score > before;
    write(id, { best: up ? score : before, plays: (old.plays || 0) + 1 }); return { before, up };
  };

  /* 멈출 수 있는 시계 */
  P.Clock = class {
    constructor(ms) { this.ms = ms; this.sum = 0; this.at = null; }
    run() { if (this.at === null) this.at = performance.now(); return this; }
    stop() { if (this.at !== null) { this.sum += performance.now() - this.at; this.at = null; } return this; }
    get used() { return this.sum + (this.at === null ? 0 : performance.now() - this.at); }
    get left() { return Math.max(0, this.ms - this.used); }
  };

  /* 소리: 사무실이라 처음에는 꺼 둔다 */
  let ac = null, snd = !!read("sound");
  P.sound = kind => {
    if (kind === "stamp" && navigator.vibrate) try { navigator.vibrate(18); } catch { /* 진동이 없는 기기 */ }
    if (!snd) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume();
      const t = ac.currentTime, [type, f0, f1, len, vol] = { stamp: ["triangle", 190, 60, .13, .5], good: ["sine", 660, 990, .16, .22], bad: ["square", 170, 110, .2, .1], tick: ["sine", 880, 880, .05, .14], end: ["sine", 520, 260, .5, .25], win: ["sine", 520, 1040, .5, .25] }[kind];
      const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
    } catch { /* 소리가 안 나도 게임은 된다 */ }
  };

  /* 덮개 화면 */
  let cover = null;
  P.uncover = () => { if (cover) cover.remove(); cover = null; };
  /* hold: 이만큼(ms) 지나야 단추가 눌린다. 끝나는 순간 누르던 손이 결과를 넘기지 않게 */
  P.cover = (html, on = {}, cls = "", hold = 0) => {
    P.uncover(); cover = document.createElement("section"); cover.className = "cover " + cls; cover.innerHTML = `<div class="in">${html}</div>`;
    const from = performance.now() + hold; cover.addEventListener("click", e => { if (performance.now() < from) { e.preventDefault(); return; } const b = e.target.closest("[data-do]"); if (!b) return; const f = on[b.dataset.do]; if (f) f(b); });
    document.body.append(cover); const b = cover.querySelector(".primary"); if (b) b.focus({ preventScroll: true }); return cover;
  };
  P.soundButton = () => `<button class="snd" type="button" data-do="snd">${snd ? "소리 끄기" : "소리 켜기"}</button>`;
  P.soundToggle = b => { snd = !snd; write("sound", snd); b.textContent = snd ? "소리 끄기" : "소리 켜기"; if (snd) P.sound("good"); };
  /* 3, 2, 1. 돌려주는 함수를 부르면 취소된다 */
  P.count = done => {
    let n = 3, id; const show = () => { if (!n) { P.uncover(); done(); return; } P.cover(`<b aria-live="assertive">${n}</b>`, {}, "count"); P.sound("tick"); n--; id = setTimeout(show, 600); };
    show(); return () => clearTimeout(id);
  };
  P.copy = async (text, b) => {
    let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch {
      const t = document.createElement("textarea"); t.value = text; t.style.cssText = "position:fixed;opacity:0"; document.body.append(t); t.select(); try { ok = document.execCommand("copy"); } catch { /* 아래에서 알린다 */ } t.remove();
    }
    b.textContent = ok ? "복사했어요" : "복사가 안 돼요"; setTimeout(() => { if (b.isConnected) b.textContent = "결과 복사"; }, 1800);
  };
  P.link = "https://ccnambunoin.github.io/ccnoin-tools/play.html";

  /*
    한 판의 흐름: ready → count → play ⇄ pause → end
    game = { id, title, how(난이도), face, prepare(난이도), start(), pause(), resume(), stop() }
  */
  P.flow = game => {
    let state = "ready", cancel = null, back = false; /* back: 멈췄다가 이어서 셋을 세는 중 */
    const saved = P.read("lv." + game.id); let lv = Object.keys(P.LEVELS).includes(saved) ? saved : "normal", played = lv; /* lv: 고른 난이도(다음 판), played: 지금 하는 판의 난이도 */
    const row = () => `<div class="lv" role="group" aria-label="난이도">${Object.entries(P.LEVELS).map(([k, t]) => `<button type="button" data-do="lv" data-lv="${k}" aria-pressed="${k === lv}">${t}</button>`).join("")}</div>`;
    const how = () => game.how(lv).map(h => `<li>${h}</li>`).join(""), mine = () => { const b = P.best(game.id, lv); return b === null ? `${P.LEVELS[lv]}은 아직 안 해 봤어요` : `${P.LEVELS[lv]} 최고 <b>${P.n(b)}점</b>`; };
    /* 난이도를 고르면 설명과 내 최고(시작 화면), 단추 글(끝 화면)만 바꾼다 */
    const level = b => {
      lv = b.dataset.lv; P.write("lv." + game.id, lv); cover.querySelectorAll("[data-lv]").forEach(x => x.setAttribute("aria-pressed", x === b)); const h = cover.querySelector(".how"), m = cover.querySelector(".mine"), g = cover.querySelector("[data-do=go]");
      if (h) h.innerHTML = how(); if (m) m.innerHTML = mine(); if (state === "end") g.textContent = lv === played ? "한 판 더" : `${P.LEVELS[lv]}으로 한 판`;
    };
    const ready = () => {
      state = "ready";
      P.cover(`<img class="face" src="${game.face}" alt=""><h1>${game.title}</h1>${row()}<ul class="how" aria-live="polite">${how()}</ul><p class="mine">${mine()}</p><div class="acts"><button class="btn primary" type="button" data-do="go">시작하기</button><a class="btn" href="play.html">다른 게임 고르기</a></div>${P.soundButton()}`, { go: begin, lv: level, snd: P.soundToggle });
    };
    const begin = () => { if (state === "count" || state === "play") return; state = "count"; back = false; played = lv; game.prepare && game.prepare(lv); cancel = P.count(() => { state = "play"; game.start(); }); };
    const pause = why => {
      if (state !== "play") return; state = "pause"; game.pause();
      P.cover(`<h1>${why === "quit" ? "그만할까요?" : "잠깐 멈췄어요"}</h1><p>${why === "quit" ? "지금 그만하면 이번 판 점수는 남지 않아요." : "이어서 하기를 누르면 셋을 세고 다시 시작해요."}</p><div class="acts"><button class="btn primary" type="button" data-do="on">이어서 하기</button><button class="btn" type="button" data-do="off">그만하기</button></div>`, { on: resume, off: () => { if (state !== "pause") return; game.stop(); ready(); } });
    };
    const resume = () => { if (state !== "pause") return; state = "count"; back = true; cancel = P.count(() => { state = "play"; game.resume(); }); };
    const end = ({ score, title, lines = [], face, bad = false, copy }) => {
      if (state !== "play") return; state = "end"; const r = P.record(game.id, score, played), L = P.LEVELS[played];
      P.sound(bad ? "end" : "win");
      const news = r.before === null ? `${L} 첫 기록이에요!` : r.up ? `${L} 최고보다 ${P.n(score - r.before)}점 올랐어요!` : score === r.before ? `${L} 최고 점수와 같아요!` : `${L} 최고까지 ${P.n(r.before - score)}점 남았어요`;
      P.cover(`${face ? `<img class="face" src="${face}" alt="">` : ""}<h1>${title}</h1><p class="big">${P.n(score)}</p><p><b>${news}</b></p>${lines.map(l => `<p>${l}</p>`).join("")}${row()}<div class="acts"><button class="btn primary" type="button" data-do="go">한 판 더</button><div class="two"><button class="btn" type="button" data-do="copy">결과 복사</button><a class="btn" href="play.html">다른 게임</a></div></div>`,
        { go: begin, lv: level, copy: b => P.copy(`쉬는 시간 게임, ${game.title}(${L})\n${copy || `${P.n(score)}점`}\n${P.link}`, b) }, bad ? "bad" : "", 900);
    };
    $("#quit").addEventListener("click", () => pause("quit"));
    document.addEventListener("visibilitychange", () => { if (!document.hidden) return; if (state === "play") pause("away"); else if (state === "count") { if (cancel) cancel(); if (back) { state = "play"; pause("away"); } else ready(); } });
    addEventListener("keydown", e => { if (e.key === "Escape") pause("quit"); });
    ready(); return { ready, end, pause, get state() { return state; }, get level() { return state === "ready" ? lv : played; } };
  };
  return P;
})();
