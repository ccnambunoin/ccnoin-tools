/*
  쉬는 시간 게임 순위: 별명과 점수를 직원 의견함과 같은 구글 시트에 모읍니다(받는 쪽: 직원의견함/Code.gs 의 '순위').
  보내는 것은 게임, 난이도, 별명, 점수, 그리고 같은 기기의 점수를 한 줄로 모으는 임의 글자뿐입니다. 언제 했는지는 남기지 않습니다.
  WHERE 가 비어 있으면 순위와 관련된 화면은 모두 숨습니다.
*/
window.RANK = (() => {
  const WHERE = "https://script.google.com/macros/s/AKfycby3kVINwg3q22CuVR9IFWhVewNCjj4P1d-WrOaKmixEH1HdYOQI181vi12LT0ea7y8n/exec"; /* 구글 시트 웹 앱 주소(/exec 로 끝남) */
  const P = window.PLAY, R = { on: /^https:\/\/script\.google\.com\/.+\/exec$/.test(WHERE), max: 8 };
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`); R.esc = esc;
  R.GAMES = [["docs", "결재해주세요!"], ["dodge", "퇴근길을 사수하라!"], ["spot", "틀린그림찾기"], ["doze", "졸지 마!"], ["pass", "도장 쾅, 반려 휙"], ["lunch", "도시락 탑 쌓기"]];
  /* 종합 점수: 게임마다 가장 잘한 난이도 하나를 골라 더한다. 쉬움 600, 보통 800, 어려움 1000점 만점이라 여섯 게임이면 6000점.
     그 난이도의 1등 점수(1등이 PAR 보다 낮으면 PAR)와 견준다. PAR 은 꽤 잘한 점수이고, 고치면 직원의견함/Code.gs 의 PAR 도 같이 고친다 */
  R.FULL = { easy: 600, normal: 800, hard: 1000 };
  R.PAR = { docs: [1700, 1400, 800], dodge: [0, 1200, 0], spot: [2300, 2500, 2500], doze: [1450, 1600, 1850], pass: [2400, 1200, 900], lunch: [1250, 1500, 650] };
  R.point = (game, lv, score, top = 0) => { const i = ["easy", "normal", "hard"].indexOf(lv), full = P.TIMED.includes(game) ? 1000 : R.FULL[lv]; return Math.round(full * Math.min(1, score / Math.max(1, R.PAR[game][i], top))); };
  /* 이 기기의 기록으로 셈한 내 종합 점수: [합, 게임마다 [점수, 난이도]]. d: 받아 온 순위(있으면 1등 점수와 견준다) */
  R.mine = d => { const top = k => { const L = d && d[k] && d[k].top; return L && L.length ? Number(L[0][1]) || 0 : 0; }; let sum = 0; const by = {}; for (const [g] of R.GAMES) { let best = null; for (const lv of P.levels(g)) { const v = P.best(g, lv); if (v === null) continue; const p = R.point(g, lv, v, top(`${g}.${lv}`)); if (!best || p > best[0]) best = [p, lv]; } by[g] = best; if (best) sum += best[0]; } return [sum, by]; };
  R.GIFT = "종합 1·2·3등 하면 권사원이 쏜다!";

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
  const WHY = { nick: "그 별명은 쓸 수 없어요. 다른 별명으로 해 주세요.", taken: "이번 주에 다른 기기에서 쓰는 별명이에요. 조금만 바꿔 볼까요?", busy: "지금 순위판이 붐벼요. 잠시 뒤 다시 눌러 주세요.", closed: "순위판이 잠시 쉬고 있어요.", net: "인터넷이 느리거나 끊겼어요. 다시 눌러 주세요.", bad: "이 점수는 못 올렸어요.", error: "순위판에 문제가 생겼어요. 잠시 뒤 다시 눌러 주세요." };
  R.why = c => WHY[c] || WHY.error;

  const call = async (url, opt = {}) => {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 20000);
    try { const r = await fetch(url, { ...opt, credentials: "omit", redirect: "follow", signal: stop.signal }); if (!r.ok) throw new Error("http " + r.status); return await r.json(); } catch { return { ok: false, code: "net" }; } finally { clearTimeout(t); }
  };
  R.load = async () => { const d = await call(WHERE + "?rank=1"); return d && d.ok && d.now && d.last && d.all ? d : { ok: false, code: d && d.code || "error" }; };
  R.send = async (game, lv, score, nick) => {
    { const m = me(); if (!m.nick && m.olds && Object.prototype.hasOwnProperty.call(m.olds, nick)) keep({ key: m.olds[nick] }); }
    const r = await post({ kind: "score", game, lv, score, nick });
    if (r && r.ok) { trust(nick); const m = me(), sent = m.sent && m.week === r.week ? m.sent : {}; sent[`${game}.${lv}`] = r.best; keep({ nick, week: r.week, sent }); }
    return r || { ok: false, code: "error" };
  };
  const post = o => call(WHERE, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ ...o, key: key() }) });
  /* 이미 올린 점수의 별명 바꾸기, 올린 점수 지우기 */
  R.rename = async nick => { const r = R.nick() ? await post({ kind: "nick", nick }) : { ok: true }; if (r && r.ok) { keep({ nick }); trust(nick); } return r || { ok: false, code: "error" }; };
  R.leave = async () => { const r = await post({ kind: "leave" }); if (r && r.ok) R.forget(true); return r || { ok: false, code: "error" }; };
  /* 이번 주(월요일 시작, 한국 시각)에 이미 더 높은 점수를 올렸으면 그 점수 */
  const week = () => { const k = new Date(Date.now() + 9 * 36e5), d = (k.getUTCDay() + 6) % 7; return new Date(k.getTime() - d * 864e5).toISOString().slice(0, 10); };
  R.sent = (game, lv) => { const m = me(); return m.week === week() && m.sent && m.sent[`${game}.${lv}`] || 0; };

  /* ── 순위 칸 ── 게임 화면 왼쪽 위 빈 곳과 끝 화면 왼쪽에 이번 주 순위를 보여 준다. 순위판이 꺼져 있으면 난이도마다 내 기록.
     자리는 play-crowd.js 가 알려 주고(P.aside), 무엇을 보여 줄지는 play.js 가 알려 준다(P.ranks). 옆이 좁은 휴대폰은 시작 화면의 한 줄(P.first)만 나온다 */
  const stage = document.querySelector(".stage"), id = (document.body.className.match(/\bg-(\w+)/) || [])[1];
  if (stage && R.GAMES.some(g => g[0] === id)) {
    let data = null, room = null, lv = "normal", shown = false; const box = document.createElement("aside"); box.className = "side-rk"; box.hidden = true; box.setAttribute("aria-label", "순위"); stage.append(box);
    const fill = (e, n) => {
      const one = P.TIMED.includes(id), best = P.best(id, lv), L = one ? "" : P.LEVELS[lv], top = data && data.ok && data.now[`${id}.${lv}`] ? data.now[`${id}.${lv}`].top : [];
      const own = !R.on || !!data && !data.ok; e.classList.toggle("own", own);
      if (own) { e.innerHTML = `<h2>내 기록</h2><ol>${P.levels(id).map(k => { const b = P.best(id, k); return `<li${k === lv ? ' class="me"' : ""}><b>${one ? "최고" : P.LEVELS[k]}</b><strong>${b === null ? "-" : P.show(id, b)}</strong></li>`; }).join("")}</ol>`; return; }
      let rank = 0, last = null; const me = R.nick(), row = top.slice(0, n).map(([who, s], i) => { if (s !== last) { rank = i + 1; last = s; } return `<li${String(who) === me ? ' class="me"' : ""}><i>${rank}</i><b>${esc(who)}</b><strong>${P.show(id, Number(s) || 0)}</strong></li>`; });
      e.innerHTML = `<h2>이번 주 순위${L ? `<small>${L}</small>` : ""}</h2>${!data ? "<p>순위 가져오는 중</p>" : row.length ? `<ol>${row.join("")}</ol>` : "<p>1등 자리 비었다!</p>"}${best === null ? "" : `<p class="my">내 최고 <strong>${P.show(id, best)}</strong></p>`}`;
    };
    const draw = () => {
      const n = room ? Math.min(5, Math.floor((room.height - 108) / 31)) : 0, thin = !!room && room.width < 170; box.hidden = !shown || !room || (!R.on || data && !data.ok) && P.levels(id).every(k => P.best(id, k) === null) || room.height < 150 || n < 1; stage.classList.toggle("ranked", !box.hidden);
      if (!box.hidden) { const w = Math.min(room.width - (thin ? 10 : 32), 250); box.classList.toggle("thin", thin); box.style.width = w + "px"; box.style.top = (room.top || 0) + (thin ? 10 : 18) + "px"; box.style.left = room.left + (room.width - w) / 2 + "px"; fill(box, thin ? Math.min(3, Math.floor((room.height - 108) / 50)) : n); }
      document.querySelectorAll(".cover .side-rk").forEach(e => fill(e, 5));
    };
    const load = async () => { if (!R.on) return; const d = await R.load(); if (d.ok || !data) data = d; draw(); if (P.renew) P.renew(); };
    P.aside = r => { room = r; draw(); };
    P.ranks = (k, cover) => { lv = k; shown = true; if (cover) { const e = document.createElement("aside"); e.className = "side-rk"; e.setAttribute("aria-label", "순위"); cover.append(e); } draw(); };
    P.first = k => { const d = data && data.ok && data.now[`${id}.${k}`]; return d && d.top.length ? `<br>이번 주 1등 ${esc(d.top[0][0])} <b>${P.unit(id, Number(d.top[0][1]) || 0)}</b>` : ""; };
    R.reload = load; load();
  }

  /* 결과 화면에서 점수 올리기. 처음에는 별명을 묻고, 그다음부터는 저절로 올린다 */
  if (R.on) P.after = ({ id, lv, level, score, box }) => {
    if (!box || !(score > 0)) return; box.className = "extra rk"; const go = `play-rank.html?game=${id}&lv=${lv}`;
    const see = `<a href="${go}">명예의 전당 보기</a>`, live = html => { if (box.isConnected) box.innerHTML = html; };
    const ask = (say = "", value = R.nick()) => {
      live(`<form novalidate><label for="nick">별명 적고 순위 도전!</label><div><input id="nick" type="text" maxlength="${R.max + 4}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send" placeholder="예: 커피요정" value="${esc(value)}"><button class="btn" type="submit">올리기</button></div><p class="say" role="alert">${esc(say)}</p><p>실명은 쓰지 마세요. 별명, 점수, 기기 번호가 저장되고 8주 뒤에 지워져요.</p></form>`);
      const f = box.querySelector("form"); if (!f) return; f.addEventListener("submit", e => { e.preventDefault(); const v = R.tidy(f.nick.value), no = R.check(v); if (no) { f.querySelector(".say").textContent = no; f.nick.focus(); return; } up(v); });
    };
    const up = async nick => {
      live(`<p role="status">순위에 올리는 중</p>`); const r = await R.send(id, lv, score, nick);
      if (r.ok) { if (R.reload) R.reload(); live(`<p role="status"><b class="rank">${r.rank}등</b>이번 주 ${P.TIMED.includes(id) ? "" : level + " "}${r.total}명 중 <span>${esc(nick)}</span></p>${r.sum ? `<p>종합 <b>${r.sum.rank}등</b> ${P.n(r.sum.point)}점</p>` : ""}<p>${see}</p>`); if (r.rank === 1 && r.total > 1 && box.isConnected) { P.sound("win"); P.mood("별눈", 4000); } return; }
      if (r.code === "nick" || r.code === "taken") { ask(R.why(r.code), nick); return; }
      live(`<p role="alert">${R.why(r.code)}</p><p><button type="button">다시 올리기</button>${see}</p>`); const b = box.querySelector("button"); if (b) b.addEventListener("click", () => up(nick));
    };
    const top = R.sent(id, lv), nick = R.nick();
    const other = sure === nick ? "" : `<button type="button" data-other>내 별명 아니에요</button>`;
    if (!nick) ask(); else if (score <= top) live(`<p>${other ? `${esc(nick)}, ` : ""}${score === top ? "이번 주 최고랑 동점!" : `이번 주에 올린 ${P.unit(id, top)}${P.TIMED.includes(id) ? "가" : "이"} 더 ${P.TIMED.includes(id) ? "길어" : "높아"}요`}</p><p>${see}${other}</p>`);
    else if (other) live(`<p>순위에 올릴까요?</p><p><button class="btn" type="button" data-me>${esc(nick)} 이름으로 올리기</button></p><p>${other}</p>`); else up(nick);
    box.onclick = e => { const b = e.target.closest("button"); if (!b) return; if ("me" in b.dataset) up(nick); else if ("other" in b.dataset) { R.forget(); ask("", ""); } };
  };
  return R;
})();
