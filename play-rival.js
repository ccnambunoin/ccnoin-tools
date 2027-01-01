/*
  배틀에서 상대방 화면을 작게 보여 준다(play.js 가 배틀일 때만 부른다).
  넓은 화면: 넷까지 모이면 판의 양옆에 모두. 다섯 명부터는 오른쪽에 둘만(왼쪽에는 모두의 순위). 휴대폰: 맨 아래 안내줄 양 끝에 둘. 내 판이 끝나면 하고 있는 사람 하나를 골라 크게 구경한다.
  그림은 상대 기기가 그림판만 작게 줄여 0.5~4초마다 보내 준 것이고, 저장하지 않는다.
*/
(() => {
  const P = PLAY, stage = document.querySelector(".stage"), mas = document.querySelector(".mas"), id = (document.body.className.match(/\bg-(\w+)/) || [])[1], MAX = 4, GAP = 8, CAP = 30, LOW = 104; if (["kart", "liar", "draw", "volley", "quiz"].includes(id)) return; /* 카트는 상대가 길 위에 그대로 보이고, 라이어와 그림, 발리볼, 퀴즈는 모두가 한 화면에 있다 */
  let live = P.duel.all(), top0 = live.length > 4 ? 2 : MAX, ids = [], room = null, grid = null;
  const card = () => { const e = document.createElement("figure"); e.className = "rv"; e.innerHTML = `<div class="sc0"><img alt="" hidden><span class="wt">준비 중</span><em hidden>끝!</em></div><figcaption><i></i><b></b><strong></strong></figcaption>`; return e; }, pool = Array.from({ length: MAX }, card), tv = card(); let eye = "";
  const set = (e, k, v) => { if (e[k] !== v) e[k] = v; };
  const fill = (e, p) => {
    const [im, wt, em] = e.firstChild.children, [i, b, s] = e.lastChild.children; if (p.p && im.getAttribute("src") !== p.p) im.src = p.p; set(im, "hidden", !p.p); set(wt, "hidden", !!p.p); set(em, "hidden", !p.d && !p.out); set(em, "textContent", p.out ? "나감" : "끝!");
    set(i, "textContent", p.rank || "-"); set(b, "textContent", p.nick); set(s, "textContent", p.out ? "" : P.show(id, p.s)); e.dataset.t = p.team === undefined ? "" : p.team; if (e.dataset.who !== p.id) { e.dataset.who = p.id; const o = e.querySelector(".eo"); if (o) o.remove(); } e.setAttribute("aria-label", `${p.nick} 화면`);
  };
  /* 누구를 보여 줄까: 순위 앞쪽 넷(다섯 명부터는 둘). 자꾸 바뀌면 어지러우니, 보던 사람은 한 칸 밀려도 그대로 둔다 */
  const choose = () => { const me = live.find(p => p.me), R = live.filter(p => !p.me); if (me && me.team !== undefined) R.sort((a, b) => (a.team === me.team) - (b.team === me.team)); /* 팀전은 상대 팀부터 */ const ok = R.slice(0, top0 + 1).map(p => p.id); ids = ids.filter(k => ok.includes(k)); for (const k of ok) if (ids.length < top0 && !ids.includes(k)) ids.push(k); return ids.map(k => R.find(p => p.id === k)); };
  const at = (e, x, y, w, h) => { e.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px`; e.classList.toggle("nar", w < 130); if (e.parentNode !== stage) stage.append(e); };
  const veil = [0, 1].map(() => { const e = document.createElement("div"); e.className = "veil"; return e; }); let set0 = false, ratio = .8, key = ""; const place = () => {
    const S = choose(), box = stage.querySelector(":scope>.side-rk"); S.forEach((p, i) => fill(pool[i], p)); const k = [S.length, ratio.toFixed(2), room && [room.L, room.R, room.W, room.H].map(Math.round), box && !box.hidden && box.offsetHeight].join(); if (k === key) return; key = k;
    pool.slice(S.length).forEach(e => e.remove()); const slim = !room && mas; if (mas) mas.classList.toggle("duo", !!slim);
    if (slim) { const one = id === "spot" ? 1 : 2; pool.slice(0, S.length).forEach((e, i) => { e.style.cssText = ""; if (i >= one) e.remove(); else if (e.parentNode !== mas || S.length > 1) i ? mas.prepend(e) : mas.append(e); }); return; }
    if (!room) { [...pool, ...veil].forEach(e => e.remove()); return; }
    veil.forEach((e, i) => { e.style.cssText = i ? `left:${room.R + 2}px;right:0` : `left:0;width:${Math.max(0, room.L - 2)}px`; e.style.height = room.H + "px"; if (e.parentNode !== stage) stage.append(e); }); /* 옆 배경이 비쳐 어지럽지 않게 */
    /* 오른쪽, 왼쪽 번갈아. 왼쪽 위에는 순위 칸이 있으니 그 아래로. 자리가 모자라면 반대쪽으로 */
    const s = stage.getBoundingClientRect(), top = box && !box.hidden ? box.getBoundingClientRect().bottom - s.top + GAP : 10, w = Math.min(room.side - 12, 250), sizes = [room.H - 18, room.H - top - GAP], fit = sizes.map(h => Math.max(0, Math.floor((h + GAP) / (LOW + GAP)))), col = [[], []]; S.forEach((p, i) => { const a = top0 < 3 ? 0 : i % 2, b = col[a].length < fit[a] ? a : col[1 - a].length < fit[1 - a] ? 1 - a : -1; if (b < 0) pool[i].remove(); else col[b].push(pool[i]); });
    const each = Math.min(...col.map((L, c) => L.length ? (sizes[c] - GAP * (L.length - 1)) / L.length : 1e9)); col.forEach((L, c) => { if (!L.length) return; const h = Math.min(each, w / ratio + CAP), ww = Math.max(Math.min(w, 96), Math.min(w, (h - CAP) * ratio)), x = (c ? room.L - room.side / 2 : room.R + room.side / 2) - ww / 2; L.forEach((e, i) => at(e, x, (c ? top : 10) + i * (h + GAP), ww, h)); });
  };
  [...pool, tv].forEach(e => e.querySelector("img").addEventListener("load", v => { const r = v.target.naturalWidth / v.target.naturalHeight; if (e === tv) { tv.style.setProperty("--r", Math.max(.5, Math.min(1.6, r)).toFixed(2)); return; } if (r > .3 && r < 3 && !set0) { set0 = true; ratio = r; place(); } }));
  /* 구경: 내 판이 먼저 끝나면 아직 하는 사람을 하나 크게 본다. 이름을 누르면 바뀌고, 보던 사람이 끝나면 다음 사람으로 */
  const watch = () => {
    if (!grid || !grid.isConnected) return; const R = live.filter(p => !p.me && !p.d && !p.out), n = R.map(p => p.id).join(); grid.hidden = !R.length; if (!R.length) return; let p = R.find(q => q.id === eye); if (!p) { p = R[0]; eye = p.id; tv.querySelector("img").removeAttribute("src"); } P.duel.look(eye);
    if (grid.n !== n + eye) { grid.n = n + eye; const L = grid.lastChild, on = L.contains(document.activeElement); L.innerHTML = ""; [...R].sort((a, b) => a.id < b.id ? -1 : 1).forEach(q => { const b = document.createElement("button"); b.type = "button"; b.textContent = q.nick; b.dataset.id = q.id; b.setAttribute("aria-pressed", q.id === eye); if (q.team !== undefined) b.dataset.t = q.team; L.append(b); }); L.hidden = R.length < 2; if (on) L.querySelector("[aria-pressed=true]").focus(); }
    fill(tv, p);
  };
  P.rivals = L => { live = L; place(); watch(); };
  /* play-crowd.js 가 판의 자리를 잴 때마다 부른다. 참을 돌려주면 그 자리의 응원단은 쉰다 */
  P.rival = r => { room = r; place(); return live.length > 1; };
  P.watch = cover => { eye = ""; tv.querySelector("img").removeAttribute("src"); grid = document.createElement("div"); grid.className = "rvg"; grid.append(tv, document.createElement("nav")); grid.lastChild.setAttribute("aria-label", "누구 구경할까"); grid.lastChild.addEventListener("click", e => { const b = e.target.closest("[data-id]"); if (b) { eye = b.dataset.id; tv.querySelector("img").removeAttribute("src"); P.sound("pop"); watch(); } }); const w = cover.querySelector(".wait"); if (w) w.after(grid); watch(); };
  if (P.replace) P.replace();
})();
