/*
  도구 안쪽 화면의 윗부분 그림과 아래 '다른 도구'를 그립니다.
  <header class="th" data-tool="photo-stamp"> 의 이름표로 tools.js 에서 그 도구를 찾습니다.
  이 파일이 없거나 늦어도 도구는 그대로 쓸 수 있습니다(그림만 안 보임).
*/
(() => {
  const head = document.querySelector(".th[data-tool]"); if (!head || !window.TB || !window.TOOLBOX) return;
  const { cats, tools } = TB.readList(window.TOOLBOX), esc = TB.esc, me = tools.find(t => t.id === head.dataset.tool);
  const color = t => `var(--f-${(cats[t.cat] || { color: "pale" }).color})`;
  const pic = t => `<span class="pic" style="--f:${color(t)}"><svg class="art" viewBox="0 0 280 186" aria-hidden="true">${TB.artOf(t)}</svg></span>`;
  head.insertAdjacentHTML("afterbegin", `<svg class="th-scene" viewBox="0 0 272 152" preserveAspectRatio="xMaxYMin slice" aria-hidden="true"><g fill="var(--branch)"><path d="M272-1V14C249 12 229 21 206 25 172 31 140 22 106 28 78 32 56 43 34 59 32 60 30 58 32 56 52 39 75 27 104 21 138 15 170 22 200 15 220 11 233 2 241-1Z"/><path d="M270-2H2400V-2C1500 0 700 24 270 14Z"/><path d="M34 57C23 55 15 60 11 71 22 73 31 68 34 57Z"/><path d="M125 22C127 11 135 6 146 7 144 17 136 23 125 22Z"/><path d="M207 22C202 38 207 52 220 62 222 64 224 61 222 60 213 49 210 37 215 23Z"/><path d="M222 61C220 70 224 78 233 81 235 71 231 64 222 61Z"/><path d="M222 60C230 56 238 59 243 66 235 70 227 69 222 60Z"/></g></svg>`);
  if (me) head.querySelector(".wrap").insertAdjacentHTML("beforeend", `<div class="th-pic" aria-hidden="true"><svg class="strings" viewBox="0 0 190 60" preserveAspectRatio="none"><path d="M88 20 44 52M88 20 128 52" stroke="var(--string)" stroke-width="2" fill="none" vector-effect="non-scaling-stroke"/></svg>${pic(me)}</div>`);

  /* 맨 위 띠: 맨 위에 있을 때는 비치고, 내려가면 지금 쓰는 도구 이름을 보여 준다 */
  const bar = document.querySelector(".th-bar");
  if (bar) {
    bar.firstElementChild.insertAdjacentHTML("beforeend", `<span class="th-now" aria-hidden="true">${esc(head.querySelector("h1").textContent)}</span>`);
    const at = () => bar.classList.toggle("top", scrollY < 8); at(); addEventListener("scroll", at, { passive: true });
  }
  /* 도구마다 세 친구: 왼쪽 친구 그림, 위에서 안내하는 친구의 말. 그림은 img/host-, img/duo- 뒤에 도구 이름 */
  const PALS = { "photo-tool": ["dia-photo", "큰 사진도 가볍게 줄여 줄게요!"], "pdf-tool": ["koni-paper", "PDF 고칠 땐 여기로 와요!"], "mask-tool": ["ru-shh", "이름도 얼굴도 쏙 가려요!"], "roster-clean": ["ru-desk", "빈 줄은 제가 다 찾을게요!"], "photo-stamp": [null, "사진에 날짜 콕! 찍어 줄게요"] }[head.dataset.tool];
  if (PALS) {
    const put = (k, f) => document.documentElement.style.setProperty(k, `url("${new URL(`img/${f}.webp`, location.href)}")`), id = head.dataset.tool;
    put("--host", `host-${id}`); if (PALS[0]) { put("--pal", PALS[0]); put("--pal2", `duo-${id}`); }
    head.querySelector(".wrap").insertAdjacentHTML("beforeend", `<div class="th-pal" aria-hidden="true"><b>${PALS[1]}</b><i></i></div>`);
    /* 저장이 끝났다는 쪽지가 뜨면 엄지를 든다 */
    const box = head.querySelector(".th-pal"), say = document.querySelector("#toast,#say"); let id2;
    if (say) new MutationObserver(() => { if (!say.classList.contains("yay") || box.classList.contains("yay")) return; box.classList.add("yay"); box.firstChild.textContent = "저장 끝! 수고했어요!"; clearTimeout(id2); id2 = setTimeout(() => { box.classList.remove("yay"); box.firstChild.textContent = PALS[1]; }, 5200); }).observe(say, { attributes: true, attributeFilter: ["class"] });
  }

  /* 카카오톡 안에서 열면 만든 파일이 저장되지 않는다. 맨 위에서 크롬이나 사파리로 옮겨 가게 한다 */
  if (/KAKAOTALK/i.test(navigator.userAgent) && /Android|iPhone|iPad/i.test(navigator.userAgent)) {
    const iphone = !/Android/i.test(navigator.userAgent), box = document.createElement("div"); box.className = "outside"; box.setAttribute("role", "note");
    box.innerHTML = `<div class="wrap"><p><b>카카오톡 안에서는 저장이 안 될 수 있어요</b>파일을 넣기 전에 ${iphone ? "사파리" : "크롬"}로 옮겨 주세요.</p><a class="btn primary" href="kakaotalk://web/openExternal?url=${encodeURIComponent(location.href)}">${iphone ? "사파리" : "크롬"}로 열기</a><p class="way">안 열리면 카카오톡 화면의 메뉴(점 세 개나 공유 단추)에서 ‘다른 브라우저로 열기’를 눌러 주세요.</p></div>`;
    head.after(box);
  }

  const others = tools.filter(t => t !== me && t.status === "on" && t.links.length).slice(0, 4);
  const link = t => { const l = t.links.find(l => l.primary) || t.links[0], out = /^https?:/.test(l.href); return `<a href="${esc(l.href)}"${out ? ' target="_blank" rel="noopener"' : ""}>${esc(t.task)}${out ? '<span class="sr"> (새 창)</span>' : ""}</a>`; };
  const foot = document.createElement("footer"); foot.className = "tf";
  foot.innerHTML = `<div class="wrap">${others.length ? `<h2>다른 도구</h2><ul>${others.map(t => `<li>${pic(t)}${link(t)}</li>`).join("")}</ul>` : ""}<div class="foot"><a class="btn" href="index.html"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11.5 12 4l8.5 7.5M6 9.8V20h12V9.8M10 20v-5.5h4V20"/></svg>홈으로, 전체 도구 보기</a><a href="idea.html?broken=${encodeURIComponent(me ? me.name : document.title)}">고장 신고</a><span>사단법인 동부디아코니아 춘천남부노인복지관</span></div></div>`;
  document.body.append(foot);
})();
