/*
  쉬는 시간 게임 순위: 별명과 점수를 직원 의견함과 같은 구글 시트에 모읍니다(받는 쪽: 직원의견함/Code.gs 의 '순위').
  보내는 것은 게임, 난이도, 별명, 점수, 그리고 같은 기기의 점수를 한 줄로 모으는 임의 글자뿐입니다. 언제 했는지는 남기지 않습니다.
  WHERE 가 비어 있으면 순위와 관련된 화면은 모두 숨습니다.
*/
window.RANK = (() => {
  const WHERE = ""; /* 구글 시트 웹 앱 주소(/exec 로 끝남) */
  const P = window.PLAY, R = { on: /^https:\/\/script\.google\.com\/.+\/exec$/.test(WHERE), max: 8 };
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`); R.esc = esc;
  R.GAMES = [["docs", "합이 10이면 결재!"], ["dodge", "금요일 5시 59분"], ["spot", "틀린그림찾기"], ["doze", "졸지 마!"], ["pass", "도장 쾅, 반려 휙"], ["lunch", "도시락 탑 쌓기"]];

  const me = () => { const m = P.read("rank"); return m && typeof m === "object" ? m : {}; }, keep = o => P.write("rank", { ...me(), ...o });
  R.nick = () => typeof me().nick === "string" ? me().nick : ""; 
  /* 같이 쓰는 컴퓨터: 다른 사람이 하면 기기 표시까지 새로 만들어 앞사람 점수와 섞이지 않게 한다. sure: 이번에 창을 연 뒤로 누구인지 물어본 별명 */
  let sure = ""; try { sure = sessionStorage.getItem("ccnoin.play.sure") || ""; } catch { /* 저장이 막힌 브라우저 */ }
  const trust = nick => { sure = nick; try { sessionStorage.setItem("ccnoin.play.sure", nick); } catch { /* 저장이 막힌 브라우저 */ } };
  R.forget = () => { P.write("rank", {}); trust(""); };
  const key = () => { let k = me().key; if (!/^[a-z0-9]{24}$/.test(k || "")) { k = [...crypto.getRandomValues(new Uint8Array(24))].map(v => "abcdefghijklmnopqrstuvwxyz0123456789"[v % 36]).join(""); keep({ key: k }); } return k; };
  /* 별명 살피기(받는 쪽과 같은 규칙). 돌려주는 글이 있으면 고칠 점 */
  R.tidy = s => String(s).normalize("NFC").replace(/\s+/g, " ").trim();
  R.check = s => !s ? "별명을 적어 주세요." : s.length > R.max ? `별명은 ${R.max}글자까지예요.` : /^[가-힣ㄱ-ㅎㅏ-ㅣA-Za-z0-9 ]+$/.test(s) ? "" : "한글, 영어, 숫자만 쓸 수 있어요.";
  const WHY = { nick: "그 별명은 쓸 수 없어요. 다른 별명으로 해 주세요.", taken: "이번 주에 다른 기기에서 쓰는 별명이에요. 조금만 바꿔 볼까요?", busy: "지금 순위판이 붐벼요. 잠시 뒤 다시 눌러 주세요.", closed: "순위판이 잠시 쉬고 있어요.", net: "인터넷이 느리거나 끊겼어요. 다시 눌러 주세요.", bad: "이 점수는 올릴 수 없었어요.", error: "순위판에 문제가 생겼어요. 잠시 뒤 다시 눌러 주세요." };
  R.why = c => WHY[c] || WHY.error;

  const call = async (url, opt = {}) => {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 20000);
    try { const r = await fetch(url, { ...opt, credentials: "omit", redirect: "follow", signal: stop.signal }); if (!r.ok) throw new Error("http " + r.status); return await r.json(); } catch { return { ok: false, code: "net" }; } finally { clearTimeout(t); }
  };
  R.load = async () => { const d = await call(WHERE + "?rank=1"); return d && d.ok && d.now && d.last ? d : { ok: false, code: d && d.code || "error" }; };
  R.send = async (game, lv, score, nick) => {
    const r = await post({ kind: "score", game, lv, score, nick });
    if (r && r.ok) { trust(nick); const m = me(), sent = m.sent && m.week === r.week ? m.sent : {}; sent[`${game}.${lv}`] = r.best; keep({ nick, week: r.week, sent }); }
    return r || { ok: false, code: "error" };
  };
  const post = o => call(WHERE, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ ...o, key: key() }) });
  /* 이미 올린 점수의 별명 바꾸기, 올린 점수 지우기 */
  R.rename = async nick => { const r = R.nick() ? await post({ kind: "nick", nick }) : { ok: true }; if (r && r.ok) { keep({ nick }); trust(nick); } return r || { ok: false, code: "error" }; };
  R.leave = async () => { const r = await post({ kind: "leave" }); if (r && r.ok) R.forget(); return r || { ok: false, code: "error" }; };
  /* 이번 주(월요일 시작, 한국 시각)에 이미 더 높은 점수를 올렸으면 그 점수 */
  const week = () => { const k = new Date(Date.now() + 9 * 36e5), d = (k.getUTCDay() + 6) % 7; return new Date(k.getTime() - d * 864e5).toISOString().slice(0, 10); };
  R.sent = (game, lv) => { const m = me(); return m.week === week() && m.sent && m.sent[`${game}.${lv}`] || 0; };

  /* 결과 화면의 순위 칸. 처음에는 별명을 묻고, 그다음부터는 저절로 올린다 */
  if (R.on) P.after = ({ id, lv, level, score, box }) => {
    if (!box || !(score > 0)) return; box.className = "extra rk"; const go = `play-rank.html?game=${id}&lv=${lv}`;
    const see = `<a href="${go}">순위판 보기</a>`, live = html => { if (box.isConnected) box.innerHTML = html; };
    const ask = (say = "", value = R.nick()) => {
      live(`<form novalidate><label for="nick">별명을 적으면 순위에 올라가요</label><div><input id="nick" type="text" maxlength="${R.max + 4}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send" placeholder="예: 커피요정" value="${esc(value)}"><button class="btn" type="submit">올리기</button></div><p class="say" role="alert">${esc(say)}</p><p>이름은 적지 마세요. 별명과 점수, 기기를 구별하는 번호만 저장하고, 언제 했는지는 남기지 않아요.</p></form>`);
      const f = box.querySelector("form"); if (!f) return; f.addEventListener("submit", e => { e.preventDefault(); const v = R.tidy(f.nick.value), no = R.check(v); if (no) { f.querySelector(".say").textContent = no; f.nick.focus(); return; } up(v); });
    };
    const up = async nick => {
      live(`<p role="status">순위에 올리는 중이에요</p>`); const r = await R.send(id, lv, score, nick);
      if (r.ok) { live(`<p role="status"><b class="rank">${r.rank}등</b>이번 주 ${level} ${r.total}명 중 <span>${esc(nick)}</span></p><p>${see}</p>`); if (r.rank === 1 && r.total > 1 && box.isConnected) { P.sound("win"); P.mood("별눈", 4000); } return; }
      if (r.code === "nick" || r.code === "taken") { ask(R.why(r.code), nick); return; }
      live(`<p role="alert">${R.why(r.code)}</p><p><button type="button">다시 올리기</button>${see}</p>`); const b = box.querySelector("button"); if (b) b.addEventListener("click", () => up(nick));
    };
    const top = R.sent(id, lv), nick = R.nick();
    const other = sure === nick ? "" : `<button type="button" data-other>저는 다른 사람이에요</button>`;
    if (!nick) ask(); else if (score <= top) live(`<p>${other ? `${esc(nick)}, ` : ""}${score === top ? "이번 주 내 최고와 같은 점수예요" : `이번 주에 올린 ${P.n(top)}점이 더 높아요`}</p><p>${see}${other}</p>`);
    else if (other) live(`<p>순위에 올릴까요?</p><p><button class="btn" type="button" data-me>${esc(nick)} 이름으로 올리기</button></p><p>${other}</p>`); else up(nick);
    box.onclick = e => { const b = e.target.closest("button"); if (!b) return; if ("me" in b.dataset) up(nick); else if ("other" in b.dataset) { R.forget(); ask("", ""); } };
  };
  return R;
})();
