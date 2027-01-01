/*
  쉬는 시간 게임 순위: 별명과 점수를 직원 의견함과 같은 구글 시트에 모읍니다(받는 쪽: 직원의견함/Code.gs 의 '순위').
  보내는 것은 게임, 난이도, 별명, 점수, 그리고 같은 기기의 점수를 한 줄로 모으는 임의 글자뿐입니다. 언제 했는지는 남기지 않습니다.
  WHERE 가 비어 있는 동안에도 순위 칸은 빈칸 다섯 줄로 보입니다. 점수 올리기만 숨습니다.
*/
window.RANK = (() => {
  const WHERE = "https://script.google.com/macros/s/AKfycby3kVINwg3q22CuVR9IFWhVewNCjj4P1d-WrOaKmixEH1HdYOQI181vi12LT0ea7y8n/exec"; /* 구글 시트 웹 앱 주소(/exec 로 끝남) */
  const P = window.PLAY, duel = P.duel, R = { on: !duel && /^https:\/\/script\.google\.com\/.+\/exec$/.test(WHERE), max: 8 }, RULE = 2; /* RULE: 점수 셈이 바뀐 횟수. 받는 쪽(Code.gs 의 RANK.RULE)과 같아야 한다. 올리면 옛 규칙으로 올린 점수는 이 기기에서도 없던 것으로 친다 */
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`); R.esc = esc;
  R.GAMES = [["kart", "달려라 춘천 카트!"], ["box", "택배 뜯어라!"], ["dodge", "퇴근길을 사수하라!"], ["spot", "틀린그림찾기"], ["doze", "졸지 마!"], ["pass", "도장 쾅, 반려 휙"], ["lunch", "도시락 탑 쌓기"], ["bung", "붕어빵 나왔습니다!"], ["bus", "송영차 나갑니다!"]];
  /* 고르는 화면과 배틀에 나오는 모두. GAMES: 순위와 종합 점수에 들어가는 게임(받는 쪽 Code.gs 의 GAMES, PAR 과 짝이 맞아야 한다). MANY: 여럿이 배틀로만 하는 게임. 늘 맨 뒤에 둔다 */
  R.ALL = [...R.GAMES, ["liar", "라이어를 찾아라!"], ["draw", "내가 그린 기린 그림!"], ["volley", "비치발리볼!"], ["quiz", "저요! 저요!"]]; R.MANY = ["liar", "draw", "volley", "quiz"]; R.ranked = id => R.GAMES.some(g => g[0] === id);
  /* 종합 점수: 게임마다 가장 잘한 난이도 하나를 골라 더한다. 쉬움 600, 보통 800, 어려움 1000점 만점이고 모든 게임을 더한다.
     그 난이도의 1등 점수(1등이 PAR 보다 낮으면 PAR)와 견준다. PAR 은 꽤 잘한 점수이고, 고치면 직원의견함/Code.gs 의 PAR 도 같이 고친다 */
  R.FULL = { easy: 600, normal: 800, hard: 1000 };
  R.PAR = { kart: [7000, 6600, 6200], dodge: [0, 1200, 0], spot: [1800, 2200, 2400], doze: [1250, 1350, 1500], pass: [1700, 850, 600], lunch: [2100, 1600, 750], bung: [1000, 1000, 1000], bus: [1000, 1000, 1000], box: [1500, 1200, 950] };
  R.point = (game, lv, score, top = 0) => { const i = ["easy", "normal", "hard"].indexOf(lv), full = P.TIMED.includes(game) ? 1000 : R.FULL[lv]; return Math.round(full * Math.min(1, score / Math.max(1, R.PAR[game][i], top))); };
  /* 게임 1등(고르는 화면의 금빛 이름표): 난이도마다 점수가 나오는 폭이 달라서, 배율을 곱해 견주고 가장 높은 사람을 뽑는다. 보통이 1배. 같은 솜씨면 쉬움 < 보통 < 어려움이 되게 만점(FULL)과 기준 점수(PAR)로 정했다 */
  R.RATE = { kart: [.8, 1, 1.25], box: [.6, 1, 1.6], spot: [.9, 1, 1.1], doze: [.8, 1, 1.1], pass: [.4, 1, 1.8], lunch: [.6, 1, 2.7], bung: [.8, 1, 1.3], bus: [.8, 1, 1.3] };
  R.rate = (game, lv) => R.RATE[game] ? R.RATE[game][["easy", "normal", "hard"].indexOf(lv)] : 1;
  /* d: 받아 온 순위의 한 묶음(이번 달). 없으면 null. 곱한 점수가 같으면 더 어려운 쪽 */
  R.champ = (d, game) => { let best = null; for (const lv of P.levels(game)) { const t = d && d[`${game}.${lv}`], a = t && t.top && t.top[0]; if (!a) continue; const s = Number(a[1]) || 0, v = s * R.rate(game, lv); if (!best || v >= best.v) best = { lv, nick: String(a[0]), s, v }; } return best; };
  /* 이 기기의 기록으로 셈한 내 종합 점수: [합, 게임마다 [점수, 난이도]]. d: 받아 온 순위(있으면 1등 점수와 견준다) */
  R.mine = d => { const top = k => { const L = d && d[k] && d[k].top; return L && L.length ? Number(L[0][1]) || 0 : 0; }; let sum = 0; const by = {}; for (const [g] of R.GAMES) { let best = null; for (const lv of P.levels(g)) { const v = P.best(g, lv); if (v === null) continue; const p = R.point(g, lv, v, top(`${g}.${lv}`)); if (!best || p > best[0]) best = [p, lv]; } by[g] = best; if (best) sum += best[0]; } return [sum, by]; };
  R.NEW = ["quiz"]; /* 고르는 화면에 새 게임 딱지 */
  R.GIFT = "종합점수 1등하면 개발자가 쏜다!";

  const me = () => { const m = P.read("rank"); return m && typeof m === "object" ? m : {}; }, keep = o => P.write("rank", { ...me(), ...o });
  R.nick = () => typeof me().nick === "string" ? me().nick : ""; 
  /* 같이 쓰는 컴퓨터: 다른 사람이 하면 기기 표시까지 새로 만들어 앞사람 점수와 섞이지 않게 한다. sure: 이번에 창을 연 뒤로 누구인지 물어본 별명 */
  let sure = ""; try { sure = sessionStorage.getItem("ccnoin.play.sure") || ""; } catch { /* 저장이 막힌 브라우저 */ }
  const trust = nick => { sure = nick; try { sessionStorage.setItem("ccnoin.play.sure", nick); } catch { /* 저장이 막힌 브라우저 */ } };
  /* olds: 이 기기에서 쓰던 별명과 기기 표시. 같은 컴퓨터를 돌려 쓰다가 다시 그 별명을 적으면 이어서 쓴다 */
  R.forget = (wipe = false) => { const { nick, key, olds } = me(), o = olds && typeof olds === "object" ? { ...olds } : {}; if (nick) { if (key && !wipe) o[nick] = key; else delete o[nick]; } P.write("rank", { olds: Object.fromEntries(Object.entries(o).slice(-20)) }); trust(""); };
  const key = () => { let k = me().key; if (!/^[a-z0-9]{24}$/.test(k || "")) { k = [...crypto.getRandomValues(new Uint8Array(24))].map(v => "abcdefghijklmnopqrstuvwxyz0123456789"[v % 36]).join(""); keep({ key: k }); } return k; };
  /* 별명 살피기(받는 쪽과 같은 규칙). 돌려주는 글이 있으면 고칠 점 */
  R.tidy = s => String(s).normalize("NFC").replace(/\s+/g, " ").trim();
  R.check = s => !s ? "별명을 적어 주세요." : s.length > R.max ? `별명은 ${R.max}글자까지예요.` : /^[가-힣ㄱ-ㅎㅏ-ㅣA-Za-z0-9 ]+$/.test(s) ? "" : "한글, 영어, 숫자만 쓸 수 있어요.";
  const WHY = { nick: "그 별명은 쓸 수 없어요. 다른 별명으로 해 주세요.", taken: "이번 달에 다른 기기에서 쓰는 별명이에요. 조금만 바꿔 볼까요?", busy: "지금 순위판이 붐벼요. 잠시 뒤 다시 눌러 주세요.", closed: "순위판이 잠시 쉬고 있어요.", net: "인터넷이 느리거나 끊겼어요. 다시 눌러 주세요.", bad: "이 점수는 못 올렸어요.", old: "게임이 새로 바뀌었어요. 화면을 새로 고치고 한 판 더 해 주세요.", error: "순위판에 문제가 생겼어요. 잠시 뒤 다시 눌러 주세요." };
  R.why = c => WHY[c] || WHY.error;

  const call = async (url, opt = {}) => {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 20000);
    try { const r = await fetch(url, { ...opt, credentials: "omit", redirect: "follow", signal: stop.signal }); if (!r.ok) throw new Error("http " + r.status); return await r.json(); } catch { return { ok: false, code: "net" }; } finally { clearTimeout(t); }
  };
  R.load = async () => { const d = await call(WHERE + "?rank=1"); return d && d.ok && d.now && d.last && d.all ? d : { ok: false, code: d && d.code || "error" }; };
  R.send = async (game, lv, score, nick) => {
    again(nick);
    const r = await post({ kind: "score", game, lv, score: Math.min(score, { dodge: 9000, lunch: 6000 }[game] || score) /* 받는 쪽이 받아 주는 끝 점수 */, nick, rule: RULE });
    if (r && r.ok) { trust(nick); const m = me(), sent = m.sent && m.month === r.month && m.rule === RULE ? m.sent : {}; sent[`${game}.${lv}`] = r.best; keep({ nick, month: r.month, rule: RULE, sent }); }
    return r || { ok: false, code: "error" };
  };
  const post = o => call(WHERE, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ ...o, key: key() }) });
  /* 이미 올린 점수의 별명 바꾸기, 올린 점수 지우기 */
  /* 이 기기에서 쓰던 별명이면 그때의 기기 표시를 되살린다(남의 별명으로 막히지 않게) */
  const again = nick => { const m = me(); if (!m.nick && m.olds && Object.prototype.hasOwnProperty.call(m.olds, nick)) keep({ key: m.olds[nick] }); };
  R.rename = async nick => { again(nick); const r = R.nick() ? await post({ kind: "nick", nick }) : { ok: true }; if (r && r.ok) { keep({ nick }); trust(nick); } return r || { ok: false, code: "error" }; };
  R.leave = async () => { const r = await post({ kind: "leave" }); if (r && r.ok) R.forget(true); return r || { ok: false, code: "error" }; };
  /* 이번 달(1일 시작, 한국 시각)에 이미 더 높은 점수를 올렸으면 그 점수 */
  const month = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 7) + "-01";
  R.sent = (game, lv) => { const m = me(); return m.month === month() && m.rule === RULE && m.sent && m.sent[`${game}.${lv}`] || 0; };

  /* 1~5등. 같은 점수는 같은 등수, 사람이 없는 자리는 n 이 없다 */
  R.five = (top = [], max = 5, mine = true) => { let rank = 0, last = null; const me = mine ? R.nick() : ""; /* mine: 내 줄을 칠한다. 별명은 이번 달 안에서만 하나뿐이라 지난 기록에서는 칠하지 않는다 */ return Array.from({ length: Math.max(5, Math.min(max, top.length)) }, (_, i) => { if (!top[i]) return { rank: i + 1 }; const [n, s] = top[i]; if (s !== last) { rank = i + 1; last = s; } return { rank, n: String(n), s: Number(s) || 0, me: !!me && String(n) === me }; }); };
  R.CROWN = `<svg viewBox="0 0 60 48" aria-hidden="true"><path d="M7 41 3 14l15 11L30 5l12 20 15-11-4 27z" fill="#ffb02e" stroke="#4a2c17" stroke-width="5" stroke-linejoin="round"/><path d="M9 34h42" stroke="#4a2c17" stroke-width="4"/><g fill="#e3301b" stroke="#4a2c17" stroke-width="3"><circle cx="30" cy="7" r="5"/><circle cx="5" cy="15" r="4"/><circle cx="55" cy="15" r="4"/></g></svg>`;
  const EMPTY = `<b><span class="sr">빈자리</span></b>`;

  /* ── 순위 칸 ── 이번 달 1~5등을 언제나 보여 준다. 사람이 없는 자리는 빈칸.
     게임 중: 왼쪽 위 빈 곳(자리는 play-crowd.js 가 P.aside 로 알려 준다). 옆이 좁은 화면은 위쪽 띠 밑에 한 줄(휴대폰은 3등까지).
     시작 화면: 제목 오른쪽 아래에 1등 이름표(P.king), 그리고 다섯 줄. 끝 화면: 다섯 줄. 무엇을 보여 줄지는 play.js 가 알려 준다(P.ranks) */
  const stage = document.querySelector(".stage"), id = (document.body.className.match(/\bg-(\w+)/) || [])[1];
  if (stage && R.ranked(id) && !(duel && id === "kart")) { /* 카트 배틀은 달리는 화면에 등수가 따로 있다 */
    let data = null, at = 0, room = null, lv = "normal", shown = false, now = "", flips = 0, size = ""; const one = P.TIMED.includes(id), aside = cls => { const e = document.createElement("aside"); e.className = cls; e.setAttribute("aria-label", duel ? "지금 순위" : "이번 달 순위"); return e; }, box = aside("side-rk"), strip = aside("rkl"); const chip = document.createElement("b"); chip.className = "vsme"; chip.hidden = true; if (duel) { box.classList.add("duel"); strip.classList.add("duel"); document.querySelector(".gh>div").append(chip); } /* chip: 낮은 화면(휴대폰 가로)에서는 내 등수만 */ box.hidden = strip.hidden = true; stage.append(box); document.querySelector(".gh").append(strip);
    const five = k => R.five(data && data.ok && data.now[`${id}.${k}`] ? data.now[`${id}.${k}`].top.slice(0, 5) : []), note = () => duel ? "" : !R.on ? "순위판은 곧 열려요!" : !data ? "순위 가져오는 중" : data.ok ? "" : "순위를 못 불러왔어요";
    /* 배틀: 이번 달 순위 대신 지금 같이 하는 사람들의 순위. 내가 밖으로 밀리면 마지막 줄에 나를 */
    let live = duel ? duel.board() : [], N0 = 5; const cut = n => { const L = live.slice(0, n), i = live.findIndex(p => p.me); return i >= n ? [...L.slice(0, n - 1), live[i]] : L; }, face = p => P.face(p.kid, p.face).replace(/i(?= class)|i(?=>$)/g, "span"); /* 등수 동그라미(i)와 헷갈리지 않게 */
    const fight = (e, n = 5) => /* n: 몇 줄. 다섯 명부터는 왼쪽이 비어 있어 여덟 명까지 다 보여 준다 */ { const html = `<h2>지금 순위<small>${live.length}${live[0] && live[0].L ? "팀" : "명"}</small></h2><ol>${cut(n).map(p => `<li class="${p.me ? "me" : ""}${p.out ? " out" : ""}"><i>${p.rank || "-"}</i>${face(p)}<b${p.nick.length > 6 ? ' class="lg"' : ""}>${esc(p.nick)}</b><strong>${p.out ? "나감" : P.show(id, p.s)}</strong></li>`).join("")}</ol>`; if (e.was !== html) { e.was = html; e.innerHTML = html; } };
    if (duel) P.versus = L => { const a = live.find(p => p.me), b = L.find(p => p.me); live = L; draw(); if (a && b && b.rank < a.rank && b.s > 0 && !matchMedia("(prefers-reduced-motion:reduce)").matches) [box, strip].forEach(e => { if (!e.hidden) e.animate([{ scale: 1.07 }, { scale: 1 }], { duration: 320, easing: "ease-out" }); }); };
    const fill = (e, my = true) => { if (duel) { fight(e, e === box ? N0 : 5); return; } const best = P.best(id, lv), say = note(); e.innerHTML = `<h2>이번 달 순위${one ? "" : `<small>${P.LEVELS[lv]}</small>`}</h2><ol>${five(lv).map(r => `<li class="${r.me ? "me" : r.n ? "" : "emp"}"><i>${r.rank}</i>${r.n ? `<b>${esc(r.n)}</b><strong>${P.show(id, r.s)}</strong>` : EMPTY}</li>`).join("")}</ol>${say ? `<p class="nt">${say}</p>` : ""}${my && best !== null ? `<p class="my">내 최고 <strong>${P.show(id, best)}</strong></p>` : ""}`; };
    const slim = () => room.width < (one ? 250 : 226); /* 좁으면 점수를 빼고 별명을 다 보여 준다 */
    /* 옆자리에 다섯 줄이 들어가는지. 낮은 화면은 줄 사이를 좁히고 '내 최고'를 뺀다. 그래도 안 되면 null */
    const fit = () => { if (duel && live.length > 5) { N0 = Math.min(8, live.length); const f = fit1(); if (f) return f; } N0 = 5; return fit1(); }, fit1 = () => { if (!room || room.width < 126) return null; const top = (room.top || 0) + (slim() ? 10 : 18), h = room.height + (room.top || 0) - top, use = 62 + (note() ? 26 : 0), my = duel || P.best(id, lv) === null ? 0 : 45; if (duel && slim()) { const r = Math.min(42, Math.floor((h - use) / Math.max(2, Math.min(N0, live.length)))); if (r >= 35) return { top, row: r, my: true, two: true }; } /* 배틀은 점수가 중요하니 좁아도 두 줄로 보여 준다 */ const row = Math.min(31, Math.floor((h - use - my) / N0)); if (row >= 25) return { top, row, my: true }; const low = Math.min(31, Math.floor((h - use) / N0)); return low >= 23 ? { top, row: low, my: false } : null; };
    const draw = () => {
      const s = innerWidth + "x" + innerHeight; if (s !== size) { size = s; flips = 0; } const f = shown ? fit() : null; let want = !shown ? "" : f ? "box" : innerHeight >= 480 ? "line" : "";
      if (want === "box" && now === "line" && ++flips > 2) want = "line"; /* 띠가 나오고 들어가며 판 크기가 바뀌어 왔다 갔다 하지 않게 */ now = want; box.hidden = want !== "box"; strip.hidden = want !== "line"; stage.classList.toggle("ranked", want === "box");
      if (want === "box") { const thin = slim(), w = Math.min(room.width - (thin ? 10 : 32), 250); box.classList.toggle("thin", thin); box.classList.toggle("two", !!f.two); const z = !thin && innerHeight >= 1100 && innerWidth >= 2200 && room.width > w * 1.35 + 30 ? 1.35 : 1; /* 큰 모니터에서는 글자도 크게 */ box.style.cssText = `zoom:${z};width:${w}px;top:${f.top / z}px;left:${(room.left + (room.width - w * z) / 2) / z}px;--rh:${f.row}px`; fill(box, f.my); }
      if (duel) { const m = live.find(p => p.me), t = m && live.length > 1 ? `${m.rank}등 / ${live.length}${m.L ? "팀" : "명"}` : ""; chip.hidden = !shown || !!want || !t; if (chip.textContent !== t) chip.textContent = t; }
      if (want === "line" && duel) { const html = cut(innerWidth < 600 ? 3 : 5).map(p => `<span class="${p.me ? "me" : ""}${p.out ? " out" : ""}"><i>${p.rank || "-"}</i><b>${esc(p.nick)}</b><em>${p.out ? "나감" : P.show(id, p.s)}</em></span>`).join(""); if (strip.was !== html) { strip.was = html; strip.innerHTML = html; } }
      else if (want === "line") strip.innerHTML = five(lv).map(r => `<span class="${r.me ? "me" : r.n ? "" : "emp"}"><i>${r.rank}</i>${r.n ? `<b>${esc(r.n)}</b>` : EMPTY}</span>`).join("");
      document.querySelectorAll(".cover .side-rk").forEach(e => fill(e));
    };
    const load = async () => { if (!R.on) return; at = Date.now(); const d = await R.load(); if (d.ok || !data) data = d; draw(); if (P.renew) P.renew(); };
    P.aside = r => { room = r; draw(); };
    /* cover: 순위 칸을 넣을 덮개 화면. 넣을 자리(.rk5)가 있으면 거기에, 없으면 맨 아래에 */
    P.ranks = (k, cover) => { lv = k; shown = true; flips = 0; if (cover) (cover.querySelector(".rk5") || cover.querySelector(".in")).append(aside("side-rk")); else if (at && Date.now() - at > 120000) load(); draw(); };
    if (!duel) P.king = k => { const r = five(k)[0]; return r.n ? `<p class="king">${R.CROWN}<span>1등</span><b>${esc(r.n)}</b><em>${P.unit(id, r.s)}</em></p>` : R.on && data && !data.ok ? `<p class="king free off"></p>` : `<p class="king free">${R.on && !data ? "1등은 누구?" : "1등 자리 비었다!"}</p>`; };
    R.reload = load; if (!duel) load();
  }

  /* 결과 화면에서 점수 올리기. 처음에는 별명을 묻고, 그다음부터는 저절로 올린다 */
  if (R.on) P.after = ({ id, lv, level, score, box }) => { if (!R.ranked(id)) return;
    if (!box || !(score > 0)) return; box.className = "extra rk"; const go = `play-rank.html?game=${id}&lv=${lv}`;
    const see = `<a href="${go}">명예의 전당 보기</a>`, live = html => { if (box.isConnected) box.innerHTML = html; };
    const ask = (say = "", value = R.nick()) => {
      live(`<form novalidate><label for="nick">별명 적고 순위 도전!</label><div><input id="nick" type="text" maxlength="${R.max + 4}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send" placeholder="예: 커피요정" value="${esc(value)}"><button class="btn" type="submit">올리기</button></div><p class="why" role="alert">${esc(say)}</p><p>실명은 쓰지 마세요. 별명, 점수, 기기 번호가 저장되고 다다음 달 초에 지워져요.</p></form>`);
      const f = box.querySelector("form"); if (!f) return; f.addEventListener("submit", e => { e.preventDefault(); const v = R.tidy(f.nick.value), no = R.check(v); if (no) { f.querySelector(".why").textContent = no; f.nick.focus(); return; } up(v); });
    };
    const up = async nick => {
      live(`<p role="status">순위에 올리는 중</p>`); const r = await R.send(id, lv, score, nick);
      if (r.ok) { if (R.reload) R.reload(); live(`<p role="status"><b class="rank">${r.rank}등</b>이번 달 ${P.TIMED.includes(id) ? "" : level + " "}${r.total}명 중 <span>${esc(nick)}</span></p>${r.sum ? `<p>종합 <b>${r.sum.rank}등</b> ${P.n(r.sum.point)}점</p>` : ""}<p>${see}</p>`); if (r.rank === 1 && r.total > 1 && box.isConnected) { P.sound("win"); P.mood("별눈", 4000); } return; }
      if (r.code === "bad" && R.NEW.includes(id)) { live(`<p>이 게임 순위는 곧 열려요! 점수는 이 기기에 남았어요.</p><p>${see}</p>`); return; } /* 받는 쪽(Code.gs)이 새 게임을 아직 모를 때 */
      if (r.code === "nick" || r.code === "taken") { ask(R.why(r.code), nick); return; }
      live(`<p role="alert">${R.why(r.code)}</p><p>${r.code === "old" ? "" : `<button type="button">다시 올리기</button>`}${see}</p>`); const b = box.querySelector("button"); if (b) b.addEventListener("click", () => up(nick));
    };
    const top = R.sent(id, lv), nick = R.nick();
    const other = sure === nick ? "" : `<button type="button" data-other>내 별명 아니에요</button>`;
    if (!nick) ask(); else if (score <= top) live(`<p>${other ? `${esc(nick)}, ` : ""}${score === top ? "이번 달 최고랑 동점!" : `이번 달에 올린 ${P.unit(id, top)}${P.TIMED.includes(id) ? "가" : "이"} 더 ${P.TIMED.includes(id) ? "길어" : "높아"}요`}</p><p>${see}${other}</p>`);
    else if (other) live(`<p>순위에 올릴까요?</p><p><button class="btn" type="button" data-me>${esc(nick)} 이름으로 올리기</button></p><p>${other}</p>`); else up(nick);
    box.onclick = e => { const b = e.target.closest("button"); if (!b) return; if ("me" in b.dataset) up(nick); else if ("other" in b.dataset) { R.forget(); ask("", ""); } };
  };
  return R;
})();
