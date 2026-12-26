/*
  내기 한판: 사다리 타기, 룰렛, 붕어빵 뽑기, 달리기 시합, 폭탄 돌리기, 악어 이빨, 손가락 고르기.
  누가 걸리는지는 pick-core.js 가 뽑고, 여기서는 보여 주기만 한다. 적은 이름은 이 기기에만 남는다.
*/
(() => {
  const $ = (s, e = document) => e.querySelector(s), P = PLAY, C = PICK, LN = "#4a2c17", MAX = 16;
  const CLR = ["#d8402c", "#2b74c8", "#2b8f52", "#c77700", "#7b4bc9", "#d1508a", "#13858a", "#91552b", "#5f7f1c", "#e0632a", "#46618f", "#ad2f7f", "#2d8fb8", "#8f7300", "#6d6660", "#1f4e5f"];
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), calm = matchMedia("(prefers-reduced-motion:reduce)").matches, snd = (k, n) => P.sound(k, n), wait = ms => new Promise(r => setTimeout(r, ms));
  const TOUCH = navigator.maxTouchPoints > 1, cut = (s, n = 8) => [...String(s || "")].slice(0, n).join("");

  /* ── 적어 둔 것: 사람과 걸린 것 ── */
  const old = P.read("pick") || {}, S = { n: Math.max(2, Math.min(MAX, old.n | 0 || 4)), who: Array.isArray(old.who) ? old.who.slice(0, MAX).map(x => cut(x)) : [], pay: Array.isArray(old.pay) && old.pay.length ? old.pay.slice(0, 5).map(p => ({ t: cut(p.t, 10), n: Math.max(1, p.n | 0) })) : [{ t: "커피 사기", n: 1 }], log: Array.isArray(old.log) ? old.log.slice(0, 5) : [] };
  const save = () => P.write("pick", S), nameOf = i => (S.who[i] || "").trim() || `${i + 1}번`, sum = () => S.pay.reduce((a, p) => a + p.n, 0);
  const QUICK = ["커피 사기", "점심 사기", "간식 쏘기", "아이스크림 쏘기", "뒷정리 당번", "심부름", "먼저 고르기"], label = p => (p.t || "").trim() || "걸림";

  /* 다시 그려도 누르던 단추에 그대로 머문다(자판으로 쓰는 사람) */
  const keep = (box, draw, or) => { const a = document.activeElement, on = a && a.tagName === "BUTTON" && $(box).contains(a), [k, v] = on ? Object.entries(a.dataset)[0] || [] : []; draw(); if (!on || document.activeElement === a && a.isConnected) return; const same = $(`${box} [data-${k}="${v}"]`); (same && !same.disabled ? same : $(or))?.focus(); };
  const drawWho = focus => {
    $("#full").textContent = "";
    $("#n").textContent = `${S.n}명`; $("[data-n='-1']").disabled = S.n <= 2; $("[data-n='1']").disabled = S.n >= MAX;
    $("#who").innerHTML = Array.from({ length: S.n }, (_, i) => `<li><i style="--c:${CLR[i]}">${i + 1}</i><input data-i="${i}" maxlength="8" value="${esc(S.who[i] || "")}" placeholder="${i + 1}번" aria-label="${i + 1}번 별명" autocomplete="off" enterkeyhint="next">${S.n > 2 ? `<button type="button" data-x="${i}" aria-label="${esc(nameOf(i))} 빼기">✕</button>` : ""}</li>`).join("");
    if (focus !== undefined) $(`#who [data-i="${focus}"]`)?.focus(); fit();
  };
  /* 걸린 사람 수가 모두를 넘지 않게 줄인다 */
  const fit = () => { while (sum() > S.n) { const p = [...S.pay].reverse().find(p => p.n > 1); if (p) p.n--; else S.pay.pop(); } drawPay(); };
  const drawPay = () => {
    const full = sum() >= S.n;
    $("#pay").innerHTML = S.pay.map((p, i) => `<li><span><input data-p="${i}" maxlength="10" value="${esc(p.t)}" placeholder="직접 적기" aria-label="걸 것" autocomplete="off"></span><div class="step"><button type="button" data-m="${i}" aria-label="걸리는 사람 줄이기"${p.n <= 1 ? " disabled" : ""}>−</button><b>${p.n}명</b><button type="button" data-a="${i}" aria-label="걸리는 사람 늘리기"${full ? " disabled" : ""}>+</button></div>${S.pay.length > 1 ? `<button class="x" type="button" data-d="${i}" aria-label="빼기">✕</button>` : ""}</li>`).join("");
    $("#quick").innerHTML = QUICK.map(q => `<button type="button" data-q="${q}">${q}</button>`).join("") + (S.pay.length < 5 && !full ? `<button class="more" type="button" data-more>+ 하나 더</button>` : "");
    $("#rest").textContent = S.n > sum() ? `나머지 ${S.n - sum()}명은 통과!` : "이러면 다 걸려요!"; save();
  };
  /* 이름 칸 아래 한 줄로 알린다 */
  const hush = s => { $("#full").textContent = s; };
  let last = 0; /* 마지막에 만진 칸 */
  $("#cnt").addEventListener("click", e => { const b = e.target.closest("[data-n]"); if (!b) return; S.n = Math.max(2, Math.min(MAX, S.n + +b.dataset.n)); drawWho(); });
  $("#who").addEventListener("input", e => {
    const i = +e.target.dataset.i, v = e.target.value; S.who[i] = cut(v); save();
  });
  /* 여러 명을 한꺼번에 붙여 넣으면 칸마다 나눠 준다 */
  $("#who").addEventListener("paste", e => { const t = (e.clipboardData || window.clipboardData).getData("text"), L = t.split(/[\n,\t/]+/).map(x => x.trim()).filter(Boolean); if (L.length < 2) return; e.preventDefault(); const i = +e.target.dataset.i; L.slice(0, MAX - i).forEach((x, k) => { S.who[i + k] = cut(x); }); S.n = Math.max(S.n, Math.min(MAX, i + L.length)); drawWho(); if (i + L.length > MAX) hush(`${MAX}명까지만! ${i + L.length - MAX}명은 못 넣었어요.`); });
  $("#who").addEventListener("keydown", e => { if (e.key !== "Enter" || e.isComposing || e.target.tagName !== "INPUT") return; const i = +e.target.dataset.i; e.preventDefault(); if (i + 1 < S.n) $(`#who [data-i="${i + 1}"]`).focus(); else if (S.n < MAX && e.target.value.trim()) { S.n++; drawWho(i + 1); } else e.target.blur(); });
  $("#who").addEventListener("click", e => { const b = e.target.closest("[data-x]"); if (!b) return; const i = +b.dataset.x; for (let k = 0; k < MAX; k++) S.who[k] = S.who[k] || ""; S.who.splice(i, 1); S.n--; keep("#who", drawWho, "#cnt button:not(:disabled)"); });
  $("#clear").addEventListener("click", () => { S.who = []; drawWho(); });
  $("#pay").addEventListener("input", e => { S.pay[+e.target.dataset.p].t = e.target.value; save(); }); $("#pay").addEventListener("focusin", e => { if (e.target.dataset.p) last = +e.target.dataset.p; });
  $("#pay").addEventListener("click", e => { const d = e.target.closest("button")?.dataset; if (!d) return; if (d.a) S.pay[d.a].n++; else if (d.m) S.pay[d.m].n--; else if (d.d) { S.pay.splice(+d.d, 1); last = 0; } else return; keep("#pay", fit, "#pay button:not(:disabled), #quick button"); });
  $("#quick").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if ("more" in b.dataset) { S.pay.push({ t: "", n: 1 }); last = S.pay.length - 1; drawPay(); $(`#pay [data-p="${last}"]`).focus(); return; } last = Math.min(last, S.pay.length - 1); S.pay[last].t = b.dataset.q; keep("#quick", drawPay, "#quick button"); });
  const drawLog = () => { $("#old").hidden = !S.log.length; $("#log").innerHTML = S.log.map(l => `<li>${esc(l.t)}<span>${esc(l.m)}</span></li>`).join(""); };
  $("#wipe").addEventListener("click", () => { S.log = []; save(); drawLog(); });

  /* ── 방법 고르기 ── */
  const g = (b, s) => `<svg style="--b:${b}" viewBox="0 0 200 118" aria-hidden="true"><g stroke="${LN}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${s}</g></svg>`, face = (kid, f, x, y, w) => { const [n, i] = P.FACE.includes(f) ? [14, P.FACE.indexOf(f)] : [18, P.MOREF.indexOf(f)]; return `<svg x="${x}" y="${y}" width="${w}" height="${w * .75}" viewBox="${i * 240} ${P.KID.indexOf(kid) * 180} 240 180" stroke="none"><image href="play/faces${n === 14 ? "" : "2"}.webp?v=6" width="${n * 240}" height="540"/></svg>`; };
  const bungArt = (fill = "#e9a350", more = "") => `<path d="M14 50Q34 16 74 24 98 29 108 42L142 18V84L108 60Q96 80 70 82 34 84 14 50z" fill="${fill}"/><path d="M62 34q12 18 0 40M84 36q10 14 0 34" fill="none"/><circle cx="36" cy="46" r="4" fill="${LN}" stroke="none"/>${more}`;
  const bombArt = `<path d="M70 26q4-20 26-14" fill="none" stroke-width="5"/><path d="M98 2l4 7 8 1-6 6 2 8-8-4-7 4 1-8-6-6 9-1z" fill="#ffd23f"/><path d="M58 22h26v14H58z" fill="#6b6460"/><circle cx="70" cy="68" r="38" fill="#4b4543"/><path d="M46 58q4-14 16-18" fill="none" stroke="#fff" stroke-width="5"/>`;
  const M = {
    ladder: { t: "사다리 타기", s: "두근두근, 쭉 내려간다", art: g("#bfe0f5", `<g fill="none" stroke-width="7"><path d="M40 14V104M80 14V104M120 14V104M160 14V104M40 34H80M80 52H120M120 30H160M40 72H80M120 74H160M80 90H120"/></g><path d="M40 14V34H80V52H120V74H160V104" fill="none" stroke="#e3301b" stroke-width="8"/>${face("dia", "신남", 6, -4, 62)}`) },
    wheel: { t: "룰렛", s: "빙글빙글, 딱!", art: g("#ffe08a", `<g transform="translate(100 62)">${["#ee5d4b", "#fff", "#3f8fd8", "#fff", "#5fb35a", "#fff", "#ffc42e", "#fff"].map((c, i) => `<path d="M0 0L${50 * Math.cos(i * Math.PI / 4)} ${50 * Math.sin(i * Math.PI / 4)}A50 50 0 0 1 ${50 * Math.cos((i + 1) * Math.PI / 4)} ${50 * Math.sin((i + 1) * Math.PI / 4)}z" fill="${c}"/>`).join("")}<circle r="9" fill="${LN}"/></g><path d="M100 24l-12-20h24z" fill="#e3301b"/>`) },
    fish: { t: "붕어빵 뽑기", s: "하나는 고추냉이 맛", art: g("#f6cf8f", `<g transform="translate(24 12)">${bungArt()}</g><g transform="translate(152 70) rotate(8)"><path d="M-10 0q-12-22 4-32 2 10 9 12 2-10 10-14 8 22-3 34z" fill="#9ccb3b"/></g>`) },
    race: { t: "달리기 시합", s: "꼴찌가 쏜다", art: g("#e39a76", `<path d="M-4 44H204M-4 82H204" stroke="#fff" /><svg x="86" y="14" width="78" height="91" viewBox="0 0 238 277" stroke="none"><image href="play/run.webp?v=6" width="1904" height="831"/></svg><svg x="24" y="30" width="72" height="84" viewBox="238 277 238 277" stroke="none"><image href="play/run.webp?v=6" width="1904" height="831"/></svg><path d="M182-4V122" stroke="${LN}" stroke-width="14" stroke-dasharray="9 9" stroke-linecap="butt"/>`) },
    bomb: { t: "폭탄 돌리기", s: "말하고 빨리 넘겨!", art: g("#cdb9f2", `<g transform="translate(34 6)">${bombArt}</g><path d="M124 36q22 4 26 24M150 60l-9-6M150 60l5-10" fill="none"/>${face("ru", "턱빠짐", 122, 52, 80)}`) },
    croc: { t: "악어 이빨", s: "아픈 이빨 누르면, 콱!", art: g("#a8dcc8", `<path d="M18 92Q20 40 52 36 56 14 76 20 86 26 86 36H118Q118 22 132 18 150 16 150 38 180 46 182 92z" fill="#6cb554"/><circle cx="70" cy="34" r="7" fill="#fff"/><circle cx="134" cy="34" r="7" fill="#fff"/><path d="M70 34v1M134 34v1" stroke-width="7"/><path d="M34 78H166V106Q100 126 34 106z" fill="#8f2231"/>${[46, 68, 90, 112, 134].map(x => `<path d="M${x} 78h18l-3 15h-12z" fill="#fff"/>`).join("")}`) },
    finger: { t: "손가락 고르기", s: "휴대폰에 손가락 하나씩", art: g("#f7c3d6", `<rect x="58" y="8" width="84" height="120" rx="12" fill="#fffdf6"/>${[[82, 42, 0], [120, 60, 1], [88, 88, 2]].map(([x, y, i]) => `<circle cx="${x}" cy="${y}" r="${i === 1 ? 19 : 13}" fill="${CLR[i]}"/>`).join("")}<path d="M120 60m-26 0a26 26 0 1 0 52 0a26 26 0 1 0-52 0" fill="none" stroke-dasharray="5 7"/>`) }
  };
  const LIST = Object.keys(M).filter(k => k !== "finger" || TOUCH);
  $("#modes").innerHTML = LIST.map((k, i) => `<button type="button" data-k="${k}"${k === "finger" ? ' class="fin2"' : ""}>${M[k].art}<span><b>${M[k].t}</b><small>${M[k].s}</small></span></button>`).join("") + `<button class="any${LIST.length % 2 ? "" : " odd"}${LIST.length % 3 === 1 ? " two" : ""}" type="button" data-k="any">${P.face("ru", "메롱")}<span><b>아무거나!</b><small>고르기도 귀찮을 때</small></span></button>`;

  /* ── 화면 바꾸기 ── */
  let run = null, mode = "", token = 0; const pit = $("#pit"), foot = $("#foot"), turn = $("#turn");
  const people = () => { const N = Array.from({ length: S.n }, (_, i) => nameOf(i)); return N.map((x, i) => ({ i, name: N.indexOf(x) === N.lastIndexOf(x) ? x : `${x}(${i + 1})`, c: CLR[i], kid: P.KID[i % 3] })); }, pays = () => C.mix(S.pay.flatMap(p => Array(p.n).fill(label(p)))).slice(0, S.n);
  const say = h => { turn.innerHTML = h; }, b = p => `<b>${esc(p.name)}</b>`;
  const btn = (t, f, cls = "") => { const e = document.createElement("button"); e.type = "button"; e.className = "btn " + cls; e.textContent = t; e.addEventListener("click", f); foot.append(e); return e; };
  /* 화면이 막 바뀌었을 때 두 번째 누르기가 엉뚱한 데 닿지 않게 한다 */
  let born = -999; const early = e => { if (performance.now() - born > 400 || !e.isTrusted || e.type === "click" && !e.detail || mode === "finger") return; e.stopPropagation(); if (e.type === "click") e.preventDefault(); };
  ["pointerdown", "click"].forEach(k => ["#home", "#play"].forEach(s => $(s).addEventListener(k, early, true)));
  const close = () => { token++; if (run && run.stop) run.stop(); run = null; pit.replaceChildren(); pit.className = "pit"; foot.replaceChildren(); $(".res")?.remove(); };
  const start = k => { close(); mode = k; born = performance.now(); const me = token; $("#home").hidden = true; $("#play").hidden = false; document.body.classList.add("on"); $("#name").textContent = M[k].t; document.title = `${M[k].t} | 내기 한판`; run = GO[k]({ all: people(), pays: pays(), live: () => me === token, done: r => { if (me === token) result(r); } }) || {}; };
  const home = () => { close(); mode = ""; born = performance.now(); $("#play").hidden = true; $("#home").hidden = false; document.body.classList.remove("on"); document.title = "내기 한판 | 업무도구함"; drawLog(); };
  const open = k => { if (k === "any") k = C.any(LIST.filter(x => x !== "finger")); if (location.hash !== "#" + k) history.pushState({ k }, "", "#" + k); start(k); scrollTo(0, 0); };
  $("#modes").addEventListener("click", e => { const k = e.target.closest("[data-k]")?.dataset.k; if (k) { snd("pop"); open(k); } });
  let gone = -999; $("#back").addEventListener("click", () => { if (performance.now() - gone < 500) return; gone = performance.now(); if (history.state && history.state.k) history.back(); else { history.replaceState(null, "", location.pathname); home(); } });
  const route = () => { const k = location.hash.slice(1); if (M[k] && LIST.includes(k)) start(k); else home(); };
  addEventListener("popstate", route); addEventListener("keydown", e => { if (e.key === "Escape" && mode) $("#back").click(); });
  const sndOn = () => !!P.read("sound"), sndText = () => document.querySelectorAll("[data-snd]").forEach(e => { e.textContent = sndOn() ? "소리 끄기" : "소리 켜기"; }); sndText();
  document.addEventListener("click", e => { if (!e.target.closest("[data-snd]")) return; P.write("sound", !sndOn()); if (window.SND) SND.set(sndOn()); sndText(); snd("good", 3); });

  /* ── 결과 ── */
  const copy = async t => { try { await navigator.clipboard.writeText(t); return true; } catch { const a = document.createElement("textarea"); a.value = t; a.style.cssText = "position:fixed;opacity:0"; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand("copy"); } catch { /* 복사가 막힌 브라우저 */ } a.remove(); return ok; } };
  const result = R => {
    snd("win"); const by = new Map(); R.forEach(r => { const w = r.what; if (!by.has(w)) by.set(w, []); by.get(w).push(r.name); });
    const line = [...by].map(([w, n]) => `${w}: ${n.join(", ")}`), many = by.size > 2 || R.length > 3; S.log.unshift({ t: line.join(" / "), m: M[mode].t }); S.log.length = Math.min(5, S.log.length); save();
    const d = document.createElement("div"); d.className = "res" + (many ? " many" : ""); d.tabIndex = -1; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "내기 결과");
    d.innerHTML = `<div class="in">${P.face(C.any(P.KID), C.any(["배꼽웃음", "눈물폭포", "턱빠짐", "메롱", "영혼가출"]))}<ul>${[...by].map(([w, n], i) => `<li style="animation-delay:${.12 + i * .14}s"><span>${esc(w)}</span><b>${esc(n.join(", "))}</b></li>`).join("")}</ul><div class="acts"><button class="btn primary" type="button" data-r="again">한 번 더!</button><button class="btn" type="button" data-r="copy">결과 복사</button><button class="btn" type="button" data-r="other">다른 방법</button></div></div>`;
    d.addEventListener("click", async e => { const r = e.target.closest("[data-r]"); if (!r) return; if (r.dataset.r === "again") start(mode); else if (r.dataset.r === "other") $("#back").click(); else { const ok = await copy(`내기 한판 (${M[mode].t})\n${line.join("\n")}`); r.textContent = ok ? "복사 끝!" : "복사가 안 돼요"; setTimeout(() => { r.textContent = "결과 복사"; }, 1500); } });
    $("#play").append(d); d.focus();
  };

  /* 화면 그리기 되풀이 */
  const loop = f => { let id = 0, was = null, sum = 0, off = false; const go = t => { if (off) return; if (was !== null) sum += Math.min(250, t - was); was = t; if (f(sum / 1000) !== false) id = requestAnimationFrame(go); }; id = requestAnimationFrame(go); return () => { off = true; cancelAnimationFrame(id); }; };

  const GO = {};
  /* 사다리 타기: 이름을 누르면 내려간다. 아래 칸은 닿아야 뒤집힌다 */
  GO.ladder = ({ all, pays, live, done }) => {
    const n = all.length, L = C.ladder(n), slot = C.slots(pays, n), TR = all.map((_, i) => C.trace(L, i)), gone = new Set(), end = new Set(), stops = []; let found = 0, fin = false;
    pit.innerHTML = `<div class="lad" style="--cols:${n}"><div class="in"><div class="row up">${all.map(p => `<button type="button" data-i="${p.i}" style="--c:${p.c}">${esc(p.name)}</button>`).join("")}</div><div class="mid"><svg aria-hidden="true"></svg></div><div class="row dn">${slot.map(() => "<div>?</div>").join("")}</div></div></div>`;
    const box = $(".lad"), inn = $(".in", box), mid = $(".mid", box), svg = $("svg", box); let W = 0, H = 0;
    const xy = (c, y) => [(c + .5) * W / n, y * H];
    const lay = () => { const w = pit.clientWidth, col = Math.max(44, Math.min(150, (w - 16) / n)); inn.style.width = col * n + "px"; box.classList.toggle("slim", col < 62); W = col * n; H = mid.clientHeight; svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      let d = ""; for (let c = 0; c < n; c++) d += `M${xy(c, 0)[0]} 0V${H}`; for (let c = 0; c < n - 1; c++) L.at[c].forEach((on, r) => { if (on) { const y = (r + 1) / (L.rows + 1) * H; d += `M${xy(c, 0)[0]} ${y}H${xy(c + 1, 0)[0]}`; } });
      const wide = Math.max(5, Math.min(9, col / 11)); svg.innerHTML = `<path d="${d}" fill="none" stroke="${LN}" stroke-width="${wide}" stroke-linecap="round"/>` + all.map(p => `<path data-t="${p.i}" d="M${TR[p.i].points.map(q => xy(...q).join(" ")).join("L")}" fill="none" stroke="${p.c}" stroke-width="${wide + 1}" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="${end.has(p.i) ? 0 : 1}" ${gone.has(p.i) ? "" : 'visibility="hidden"'}/>`).join("");
      inn.querySelectorAll("[data-at]").forEach(e => { const [x, y] = xy(+e.dataset.at, 1); e.style.transform = `translate(${x}px,${mid.offsetTop + y}px)`; }); };
    lay(); const ro = new ResizeObserver(lay); ro.observe(pit);
    const ask = () => say(gone.size ? "다음은 누구?" : "이름을 눌러! 내려간다!"); ask();
    const go = i => {
      if (gone.has(i) || fin) return; gone.add(i); const p = all[i], T = TR[i]; $(`[data-i="${i}"]`, box).disabled = true; if (gone.size === n) allBtn.disabled = true; snd("pop");
      inn.insertAdjacentHTML("beforeend", P.face(p.kid, "신남", "run")); const f = inn.lastElementChild, seg = [], top = () => mid.offsetTop; let sum = 0; const len = () => { seg.length = 0; sum = 0; for (let k = 1; k < T.points.length; k++) { const a = xy(...T.points[k - 1]), z = xy(...T.points[k]), d = Math.hypot(z[0] - a[0], z[1] - a[1]); seg.push([a, z, d]); sum += d; } }; const time = calm ? .4 : 2.6; let turnAt = 0;
      stops.push(loop(t => { len(); const u = Math.min(1, t / time), e = u; let left = e * sum, k = 0; while (k < seg.length - 1 && left > seg[k][2]) left -= seg[k++][2]; const [a, z, d] = seg[k], q = d ? Math.min(1, left / d) : 1; const x = a[0] + (z[0] - a[0]) * q; f.style.transform = `translate(${x}px,${top() + a[1] + (z[1] - a[1]) * q}px)`; if (gone.size - end.size === 1 && W > box.clientWidth) box.scrollLeft += Math.round((x - box.clientWidth / 2 - box.scrollLeft) * .14); const path = $(`[data-t="${i}"]`, svg); path.removeAttribute("visibility"); path.setAttribute("stroke-dashoffset", 1 - e); if (k !== turnAt) { turnAt = k; snd("tick"); } if (u < 1) return; end.add(i); land(i, f); return false; }));
    };
    const land = (i, f) => { const c = TR[i].end, w = slot[c], cell = $(".dn", box).children[c]; cell.className = w ? "hit" : "pass"; cell.textContent = w || "통과"; f.outerHTML = P.face(all[i].kid, w ? "눈물폭포" : "의기양양", "run").replace('style="', `data-at="${c}" style="transform:${f.style.transform};`); if (w) { snd("bust"); found++; say(`${b(all[i])} ${esc(w)}!`); } else { snd("good", 2); if (!fin) say(`${b(all[i])} 통과!`); }
      if (found === pays.length && !fin) { fin = true; box.querySelectorAll(".up button").forEach(x => { x.disabled = true; }); allBtn.disabled = true; const R = all.filter(p => slot[TR[p.i].end]).map(p => ({ name: p.name, what: slot[TR[p.i].end] })); setTimeout(() => done(R), 1300); } };
    $(".up", box).addEventListener("click", e => { const x = e.target.closest("[data-i]"); if (x) go(+x.dataset.i); });
    const allBtn = btn("한꺼번에 출발!", () => { all.forEach((p, k) => setTimeout(() => { if (live()) go(p.i); }, k * 90)); allBtn.disabled = true; }, "primary");
    return { stop() { ro.disconnect(); stops.forEach(f => f()); }, slot, TR };
  };

  /* 룰렛 */
  GO.wheel = ({ all, pays, live, done }) => {
    let left = [...all], todo = [...pays], R = [], rot = 0, stop = null, w = null; const FAN = ["#ee5d4b", "#fff4d8", "#3f8fd8", "#ffd23f", "#5fb35a", "#f7a8c4", "#8f74d8", "#fff4d8", "#f08a3c", "#7ccfc0"];
    pit.innerHTML = `<div class="whl"><div class="w"><svg viewBox="-210 -210 420 420" aria-hidden="true"></svg><svg class="pin" viewBox="0 0 46 56" aria-hidden="true" style="position:absolute;width:46px;height:56px"><path d="M4 6h38L23 52z" fill="#ffd23f" stroke="${LN}" stroke-width="4" stroke-linejoin="round"/></svg>${P.face("koni", "축하나팔", "hub")}</div></div>`;
    const box = $(".w", pit), svg = $("svg", box), pin = $(".pin", box), lay = () => box.style.setProperty("--d", Math.max(180, Math.min(pit.clientWidth - 28, pit.clientHeight - 44, 620)) + "px"); lay(); const ro = new ResizeObserver(lay); ro.observe(pit);
    const pt = (r, a) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
    const draw = () => { w = C.wheel(left.length); const k = w.cut, s = Math.PI * 2 / k; svg.innerHTML = `<g data-g transform="rotate(${rot})"><circle r="204" fill="${LN}"/>${Array.from({ length: k }, (_, i) => { const p = left[i % left.length], a = i * s - Math.PI / 2, m = a + s / 2, fs = Math.min(27, 195 * s * .62, 118 / Math.max(2, [...p.name].length) * 1.25), bg = FAN[(i + (i === k - 1 && k % FAN.length === 1 ? 4 : 0)) % FAN.length]; return `<path d="M0 0L${pt(196, a)}A196 196 0 ${s > Math.PI ? 1 : 0} 1 ${pt(196, a + s)}z" fill="${bg}" stroke="${LN}" stroke-width="3.500"/><text transform="rotate(${m * 180 / Math.PI}) translate(184 0)" text-anchor="end" dominant-baseline="central" font-family="Jua,sans-serif" font-size="${fs.toFixed(1)}" fill="#3a2210">${esc(p.name)}</text>`; }).join("")}${Array.from({ length: k }, (_, i) => `<circle cx="0" cy="-200" r="5" fill="#ffd23f" transform="rotate(${i * 360 / k})"/>`).join("")}<circle r="50" fill="#fffdf6" stroke="${LN}" stroke-width="5"/></g>`; };
    const ask = () => say(`누가 걸릴까? <b>${esc(todo[0])}</b>`);
    const spin = () => {
      go.disabled = true; const cut = 360 / w.cut, to = Math.ceil(rot / 360) * 360 + (calm ? 0 : 6 * 360) + 360 - (w.hit + w.in) * cut, from = rot, time = calm ? .5 : 5.6, G = $("[data-g]", svg); let was = Math.floor(from / cut), kick = 0;
      stop = loop(t => { const u = Math.min(1, t / time), e = 1 - (1 - u) ** 3.4; rot = from + (to - from) * e; G.setAttribute("transform", `rotate(${rot})`); const at = Math.floor(rot / cut); if (at !== was) { was = at; kick = 1; if (u > .25 || at % 3 === 0) snd("tick"); } kick *= .86; pin.style.transform = `rotate(${-kick * 22}deg)`; if (u < 1) return; hit(left[w.who]); return false; });
    };
    const hit = p => { const what = todo.shift(); R.push({ name: p.name, what }); snd("bust"); say(`${b(p)} 당첨!`); left = left.filter(x => x !== p); setTimeout(() => { if (!live()) return; if (left.length && left.length === todo.length) { left.forEach(x => R.push({ name: x.name, what: todo.shift() })); } if (!todo.length) return done(R); rot %= 360; draw(); ask(); go.disabled = false; go.textContent = "또 돌려!"; }, 1500); };
    const go = btn("돌려!", spin, "primary"); draw(); if (left.length === todo.length && left.length === 1) go.disabled = true; ask(); return { stop() { ro.disconnect(); if (stop) stop(); }, get w() { return w; }, get left() { return left; } };
  };

  /* 붕어빵 뽑기: 차례대로 하나씩 고른다 */
  GO.fish = ({ all, pays, live, done }) => {
    const n = all.length, slot = C.slots(pays, n), order = C.mix(all); let k = 0, found = 0, over = false; const R = [];
    pit.innerHTML = `<div class="pan">${slot.map((_, i) => `<button type="button" data-i="${i}" aria-label="붕어빵 ${i + 1}"><svg viewBox="0 0 156 100" aria-hidden="true"><g stroke="${LN}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${bungArt(["#e9a350", "#eeae5c", "#e29a45"][i % 3])}</g></svg></button>`).join("")}</div>`;
    const pan = $(".pan"), lay = () => { const w = pit.clientWidth, h = pit.clientHeight; let best = 1, z = 0; for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), s = Math.min(w / c, h / r * 1.35) - (r * c - n) * 2; if (s > z) z = s, best = c; } pan.style.setProperty("--c", best); }; lay(); const ro = new ResizeObserver(lay); ro.observe(pit);
    const ask = () => say(`${b(order[k])} 차례! 하나 골라`); ask();
    pan.addEventListener("click", e => {
      const x = e.target.closest("[data-i]"); if (!x || x.disabled || over) return; const what = slot[+x.dataset.i], p = order[k++]; x.disabled = true; x.className = "open pop2" + (what ? " hit" : "");
      x.innerHTML = `<svg viewBox="0 0 156 100" aria-hidden="true"><g stroke="${LN}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M66 24Q90 26 108 42L142 18V84L108 60Q96 80 68 82L78 68 64 58 78 46z" fill="#e9a350"/><path d="M66 32L78 46 64 58 78 68 70 76Q92 74 100 58 104 48 92 38 82 32 66 32z" fill="${what ? "#9ccb3b" : "#6d3524"}"/>${what ? `<path d="M22 30q-7 9 0 18M42 26q-7 10 0 22" fill="none" stroke="#e3301b"/>` : `<path d="M20 40h.1M36 58h.1M44 38h.1" stroke-width="8"/>`}</g></svg><em>${esc(p.name)}${what ? "" : " 통과"}</em>`;
      if (what) { found++; snd("bust"); R.push({ name: p.name, what }); say(`${b(p)} 앗, 매워! <b>${esc(what)}</b>`); } else { snd("good", Math.min(6, k)); }
      if (found === pays.length) { over = true; pan.querySelectorAll("button").forEach(y => { y.disabled = true; }); setTimeout(() => done(R), 1500); } else if (what) setTimeout(() => { if (live() && !over) ask(); }, 1100); else ask();
    });
    return { stop() { ro.disconnect(); }, slot, order };
  };

  /* 달리기 시합: 늦게 들어온 사람부터 걸린다 */
  GO.race = ({ all, pays, live, done }) => {
    const n = all.length, r = C.race(n); let stop = null;
    pit.innerHTML = `<div class="trk">${all.map(p => `<div class="ln" style="--c:${p.c}"><span class="tag nm">${esc(p.name)}</span><div class="go"><i class="rn" style="--k:${P.KID.indexOf(p.kid)};--f:1"></i></div><i class="fin"></i><b class="pos"></b></div>`).join("")}</div>`;
    const trk = $(".trk"), RN = [...trk.querySelectorAll(".rn")], RK = [...trk.querySelectorAll(".pos")]; let W = 0, sw = 0; const NOSE = [.89, .99, .94]; /* 달리는 그림에서 코끝이 있는 자리 */
    const lay = () => { const w = pit.clientWidth, h = (pit.clientHeight - 16) / n; sw = Math.max(26, Math.min(112, h * .92 / 1.1639 * (n > 7 ? 1.12 : 1), w * .17)); trk.style.setProperty("--w", sw + "px"); trk.classList.toggle("thin", h < 46); trk.style.setProperty("--nw", Math.min(120, Math.max(74, w * .15)) + "px"); trk.style.setProperty("--fw", Math.min(130, Math.max(76, w * .15)) + "px"); W = trk.querySelector(".go").clientWidth; }; lay(); const ro = new ResizeObserver(() => { lay(); put(now); }); let now = 0; ro.observe(pit);
    const put = t => r.run.forEach((q, i) => { const u = Math.max(0, C.place(q, t)), on = Math.max(0, Math.min(1, (t - q.end) / .45)); /* 코끝이 선에 닿는 때가 곧 들어온 때 */ RN[i].style.transform = `translateX(${u * (W - sw * NOSE[P.KID.indexOf(all[i].kid)]) + on * (2 - on) * sw * .3}px)`; RN[i].style.setProperty("--f", t >= q.end + .45 || !t ? 1 : (Math.floor(t * 9 + i * 1.7) % 4) + (t > q.end * .62 && q.rank > n / 2 ? 4 : 0)); }); put(0);
    say(pays.length > 1 ? `꼴찌부터 ${pays.length}명이 걸린다!` : `꼴찌가 <b>${esc(pays[0])}</b>`);
    const last = [...r.order].reverse().slice(0, pays.length), what = i => { const k = last.indexOf(i); return k < 0 ? "" : pays[k]; }, home = new Set();
    const run = () => stop = loop(t => { now = t; put(t); r.run.forEach((q, i) => { if (home.has(i) || t < q.end) return; home.add(i); const w = what(i); RK[i].textContent = w ? trk.classList.contains("thin") ? "걸림!" : w : `${q.rank}등`; if (w) { RK[i].className = "pos pay2"; snd("bust"); } else snd("good", Math.max(1, 6 - q.rank)); if (q.rank === 1) say(`1등 ${b(all[i])}! 꼴찌는?`); }); if (t < r.last + .5) return; say(`꼴찌는 ${b(all[last[0]])}!`); setTimeout(() => done(last.map(i => ({ name: all[i].name, what: what(i) }))), 1400); return false; });
    const go = btn("출발!", async () => { go.disabled = true; const c = document.createElement("div"); c.className = "big"; c.setAttribute("aria-hidden", "true"); pit.append(c); for (const x of ["3", "2", "1"]) { c.innerHTML = `<b>${x}</b>`; snd("count"); await wait(calm ? 250 : 620); if (!live()) return; } c.innerHTML = "<b>출발!</b>"; snd("go"); run(); setTimeout(() => c.remove(), 600); }, "primary");
    return { stop() { ro.disconnect(); if (stop) stop(); }, r };
  };

  /* 폭탄 돌리기: 주제에 맞는 말을 하고 화면을 누르면 다음 사람에게 넘어간다 */
  const TOPIC = ["과일 이름", "분식집 메뉴", "편의점에서 파는 것", "빨간 것", "동그란 것", "냉장고에 있는 것", "커피집 메뉴", "두 글자 음식", "네 글자 말", "겨울 간식", "국물 있는 음식", "책상 위에 있는 것", "바다에 사는 것", "라면에 넣으면 맛있는 것", "‘ㅅ’으로 시작하는 음식", "‘ㄱ’으로 시작하는 동물", "주머니에 들어가는 것", "나라 이름", "꽃 이름", "운동 이름", "아이스크림 맛", "빵 이름", "노란 것", "소리 나는 것", "하늘에 있는 것", "세 글자 과자", "뜨거운 것", "찍어 먹는 것", "바퀴 달린 것", "여행 갈 때 챙기는 것"];
  GO.bomb = ({ all, pays, live, done }) => {
    let left = C.mix(all), todo = [...pays], cur = 0, on = false, stop = null, end = 0, moved = 0; const R = [];
    pit.innerHTML = `<div class="bmb"><div class="q"><i>이번 주제</i><p></p><small></small></div>${left.map(p => `<span class="tag p" data-i="${p.i}" style="--c:${p.c}">${esc(p.name)}</span>`).join("")}<div class="b"><svg viewBox="22 -4 96 114" aria-hidden="true"><g stroke="${LN}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${bombArt}</g></svg></div></div>`;
    const box = $(".bmb"), bomb = $(".b", box), ring = [...left], N = ring.length;
    /* 좁은 화면에서는 주제를 위로 올리고, 이름을 두 줄로 세워 폭탄이 그 사이로 다닌다 */
    const tight = () => pit.clientHeight < 330 ? "rows" : pit.clientWidth < 480 && N > 6 ? "cols" : pit.clientHeight < 500 ? "rows" : "", two = (i, way) => { const w = pit.clientWidth, h = pit.clientHeight, a = Math.ceil(N / 2), first = i < a, m = first ? a : N - a, k = first ? i : i - a, top = 64, bot = h - 24; if (way === "rows") { const x = w * ((first ? k : m - 1 - k) + .5) / m; return [x, first ? top + 8 : bot, x, (top + bot) / 2]; } const y = m === 1 ? (top + bot) / 2 : first ? top + 16 + (bot - top - 16) * k / (m - 1) : bot - (bot - top - 16) * k / (m - 1), side = first ? 1 : -1; return [w / 2 + side * (w / 2 - 54), y, w / 2 + side * 22, Math.min(bot - 14, y)]; };
    const at = p => { const i = ring.indexOf(p), way = tight(); if (way) return two(i, way); const a = -Math.PI / 2 + i / ring.length * Math.PI * 2, w = pit.clientWidth, h = pit.clientHeight, rx = Math.min(440, w / 2 - 54), top = 134, bot = h - 26, cy = (top + bot) / 2, ry = (bot - top) / 2, sg = v => Math.sign(v) * Math.abs(v) ** .72; return [w / 2 + rx * sg(Math.cos(a)), cy + ry * sg(Math.sin(a))]; };
    const lay = () => { ring.forEach(p => { const e = $(`[data-i="${p.i}"]`, box), [x, y] = at(p); e.style.left = x + "px"; e.style.top = y + "px"; e.classList.toggle("me", on && p === left[cur]); e.classList.toggle("out", !left.includes(p)); }); const way = tight(); box.classList.toggle("tight", !!way); box.style.setProperty("--pm", (way === "rows" ? Math.max(60, Math.min(170, pit.clientWidth / Math.ceil(N / 2) - 10)) : 94) + "px"); /* 이름표는 자리가 허락하는 만큼 길게 */ const [x, y, X = x, Y = y] = at(left[cur]); bomb.style.transform = `translate(${X}px,${Y}px)`; }; const ro = new ResizeObserver(lay); ro.observe(pit);
    const topic = () => { $(".q p", box).textContent = C.any(TOPIC); }, hint = t => { $(".q small", box).textContent = t; }; topic(); hint("하나 말하고 화면을 콕 누르면 옆으로 넘어가요."); lay();
    const ask = () => say(on ? `${b(left[cur])} 빨리 말해!` : `터질 때 들고 있으면 <b>${esc(todo[0])}</b>`); ask();
    const pass = () => { if (!on || performance.now() - moved < 380) return; moved = performance.now(); cur = (cur + 1) % left.length; snd("swish"); lay(); ask(); };
    box.addEventListener("pointerdown", pass); const key = e => { if ((e.code === "Space" || e.code === "Enter") && on && !e.repeat && !e.target.closest?.(".gb")) { e.preventDefault(); pass(); } }; addEventListener("keydown", key);
    const light = () => { on = true; moved = performance.now(); foot.replaceChildren(); btn("넘겨!", e => { e.stopPropagation(); pass(); }, "primary"); hint(""); end = C.fuse(left.length); let beat = 0; lay(); ask(); stop = loop(t => { if (t >= beat) { snd("tick"); beat = t + (.62 - .3 * ((t * .37) % 1)); } bomb.style.setProperty("--v", (.6 - .3 * ((t * .37) % 1)).toFixed(2) + "s"); if (t < end) return; bang(); return false; }); };
    const bang = () => { on = false; const p = left[cur], what = todo.shift(); R.push({ name: p.name, what }); snd("crash"); foot.replaceChildren(); say(`${b(p)} 펑!!`); const e = document.createElement("div"); e.className = "boom"; e.innerHTML = `<svg viewBox="0 0 400 300" aria-hidden="true"><path d="M200 6l28 56 62-34-8 66 76 4-52 48 66 40-76 10 14 66-66-30-34 62-34-60-64 34 12-70-86-2 60-50-68-40 84-10-14-64 66 30z" fill="#ffd23f" stroke="${LN}" stroke-width="7" stroke-linejoin="round"/><path d="M200 60l18 36 42-20-6 42 50 6-36 28 40 28-50 4 8 42-42-20-24 40-22-38-44 22 8-46-54-4 40-30-42-28 54-4-8-42 42 20z" fill="#ee5d4b"/>${face(p.kid, "어질어질", 122, 88, 160)}</svg>`; pit.append(e);
      setTimeout(() => { if (!live()) return; e.remove(); left.splice(cur, 1); if (left.length) cur %= left.length; if (left.length && left.length === todo.length) left.forEach(x => R.push({ name: x.name, what: todo.shift() })); if (!todo.length) return done(R); topic(); lay(); ask(); btn("또 돌려!", light, "primary"); btn("주제 바꾸기", topic); }, 1500); };
    btn("시작!", light, "primary"); btn("주제 바꾸기", topic);
    return { stop() { ro.disconnect(); removeEventListener("keydown", key); if (stop) stop(); }, get end() { return end; } };
  };

  /* 악어 이빨: 돌아가며 이빨을 하나씩 누른다 */
  GO.croc = ({ all, pays, live, done }) => {
    let left = C.mix(all), todo = [...pays], cur = 0, hitAt = 0, trap = 0, T = [], busy = false, sel = 0; const R = [];
    pit.innerHTML = `<div class="crc" tabindex="0" role="application" aria-label="악어 이빨. 화살표로 고르고 스페이스로 누르기"></div>`; const box = $(".crc");
    const draw = () => {
      const k = C.teeth(left.length); trap = C.rnd(k); busy = false; sel = 0; T = Array.from({ length: k }, (_, i) => { const up = i >= Math.ceil(k / 2), m = up ? k - Math.ceil(k / 2) : Math.ceil(k / 2), j = up ? i - Math.ceil(k / 2) : i, u = m === 1 ? .5 : j / (m - 1), x = 118 + u * 404, bow = 1 - ((u - .5) * 2) ** 2; return { x, y: up ? 196 - bow * 34 : 414 + bow * 44, up, in: false, w: Math.min(56, 404 / Math.max(1, m - 1) * .84) }; });
      const tooth = (t, i) => `<g class="t" data-i="${i}" style="transform-origin:50% ${t.up ? 0 : 100}%"><path d="${t.up ? `M${t.x - t.w / 2} ${t.y - 8}h${t.w}l${-t.w * .12} 46q${-t.w * .38} 18 ${-t.w * .76} 0z` : `M${t.x - t.w / 2} ${t.y + 8}h${t.w}l${-t.w * .12}-46q${-t.w * .38}-18 ${-t.w * .76} 0z`}" fill="#fffdf6"/></g>`;
      box.classList.remove("snap"); box.innerHTML = `<svg viewBox="0 -20 640 610" aria-hidden="true"><g class="wide" stroke="${LN}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"><path d="M60 180H580L560 470Q320 560 80 470z" fill="#8f2231"/><ellipse cx="320" cy="430" rx="120" ry="58" fill="#e8798a"/><path d="M320 392V450" fill="none"/>${T.map((t, i) => t.up ? "" : tooth(t, i)).join("")}<path d="M46 300Q34 330 40 400 52 580 320 584 588 580 600 400 606 330 594 300 572 290 556 312 566 400 500 438 420 474 320 474 220 474 140 438 74 400 84 312 68 290 46 300z" fill="#6cb554"/><path d="M150 520q20 12 44 16M446 536q24-4 44-16M296 548h48" fill="none"/><g class="up">${T.map((t, i) => t.up ? tooth(t, i) : "").join("")}<path d="M40 300Q30 210 70 156 96 118 140 104 128 34 188 18 248 10 260 78 320 70 380 78 392 10 452 18 512 34 500 104 544 118 570 156 610 210 600 300 584 316 560 296 572 224 520 198 430 160 320 160 210 160 120 198 68 224 80 296 56 316 40 300z" fill="#7cc463"/><circle cx="194" cy="66" r="27" fill="#fff"/><circle cx="446" cy="66" r="27" fill="#fff"/><circle cx="200" cy="70" r="11" fill="${LN}" stroke="none"/><circle cx="440" cy="70" r="11" fill="${LN}" stroke="none"/><path d="M288 118q-8-12 2-18M352 118q8-12-2-18M104 176h.1M126 158h.1M536 176h.1M514 158h.1" fill="none" stroke-width="9"/></g></g><g class="shut" stroke="${LN}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"><path d="M34 400Q30 300 100 258 122 246 146 242 134 172 194 156 254 148 266 216 320 208 374 216 386 148 446 156 506 172 494 242 518 246 540 258 610 300 606 400 600 520 500 556 410 578 320 578 230 578 140 556 40 520 34 400z" fill="#7cc463"/><path d="M168 200q26 22 54 0M418 200q28 22 54 0" fill="none" stroke-width="9"/><path d="M288 262q-8-12 2-18M352 262q8-12-2-18M92 322h.1M114 304h.1M548 322h.1M526 304h.1" fill="none" stroke-width="9"/><path d="M62 392Q190 440 320 440T578 392" fill="none" stroke-width="8"/>${[110, 172, 236, 300, 364, 428, 490].map((x, i) => { const y = 440 - ((x + 16 - 320) / 258) ** 2 * 48; return i % 2 ? `<path d="M${x} ${y}l16-34 18 34z" fill="#fffdf6"/>` : `<path d="M${x} ${y}l17 36 17-36z" fill="#fffdf6"/>`; }).join("")}<circle cx="86" cy="430" r="20" fill="#f49b9b" stroke="none"/><circle cx="554" cy="430" r="20" fill="#f49b9b" stroke="none"/></g></svg>`; mark();
    };
    const mark = () => box.querySelectorAll(".t").forEach(e => e.classList.toggle("sel", keyed && +e.dataset.i === sel)), ask = () => say(`${b(left[cur])} 차례! 이빨 하나 꾹`); let keyed = false;
    const press = i => { if (busy || !T[i] || T[i].in) return; T[i].in = true; $(`.t[data-i="${i}"]`, box).classList.add("in"); if (i !== trap) { snd("pop"); cur = (cur + 1) % left.length; ask(); return; }
      busy = true; const p = left[cur], what = todo.shift(); R.push({ name: p.name, what }); setTimeout(() => { box.classList.add("snap"); snd("crash"); if (navigator.vibrate) try { navigator.vibrate(120); } catch { /* 진동이 없는 기기 */ } say(`콱! ${b(p)} 물렸다!`); }, 90);
      setTimeout(() => { if (!live()) return; left.splice(cur, 1); if (left.length) cur %= left.length; if (left.length && left.length === todo.length) left.forEach(x => R.push({ name: x.name, what: todo.shift() })); if (!todo.length) return done(R); draw(); ask(); }, 1900); };
    box.addEventListener("pointerdown", e => { const s = $("svg", box), m = s.getScreenCTM().inverse(), q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); if (performance.now() - hitAt < 280) return; let bi = -1, bd = 74; T.forEach((t, i) => { const d = Math.hypot(q.x - t.x, (q.y - (t.y + (t.up ? 18 : -18))) * .8); if (d < bd) bd = d, bi = i; }); if (bi >= 0 && !T[bi].in) { hitAt = performance.now(); keyed = false; mark(); press(bi); } });
    const key = e => { const go = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: 0, ArrowDown: 0 }[e.key]; if (go === undefined && e.code !== "Space" && e.key !== "Enter") return; if ($(".res") || e.target.closest?.("button")) return; e.preventDefault(); keyed = true; if (go === undefined) press(sel); else { const h = Math.ceil(T.length / 2); if (go) { let k = 0; do sel = (sel + go + T.length) % T.length; while (T[sel].in && ++k < T.length); } else sel = sel < h ? Math.min(T.length - 1, sel + h) : sel - h; mark(); } }; addEventListener("keydown", key);
    draw(); ask(); return { stop() { removeEventListener("keydown", key); }, get trap() { return trap; }, get T() { return T; }, get left() { return left; } };
  };

  /* 손가락 고르기: 모두 손가락을 대고 있으면 몇을 고른다 */
  GO.finger = ({ all, pays, live, done }) => {
    const most = navigator.maxTouchPoints || 5, no = pays.length >= all.length ? "모두 걸리는 내기라 고를 사람이 없어요." : pays.length >= most ? `이 휴대폰은 손가락을 ${most}개까지만 알아봐요.` : "";
    if (no) { pit.innerHTML = `<div class="fng"><p>걸리는 사람이 너무 많아!<small>${no}<br>‘뭐 걸까?’에서 ${Math.min(all.length, most) - 1}명까지로 줄여 주세요.</small></p></div>`; say(`${pays.length}명은 못 골라요`); btn("줄이러 가기", () => $("#back").click(), "primary"); return {}; }
    pit.innerHTML = `<div class="fng"><p>한 명씩 손가락 꾹!<small>모두 올리고 잠깐 기다리면 딱 골라요.<br>${pays.length + 1}명은 있어야 해요.</small></p></div>`; const box = $(".fng"), F = new Map(); let timer = 0, over = false, used = 0; say(`${pays.length}명을 고른다! <b>${esc([...new Set(pays)].join(", "))}</b>`);
    const put = e => { const r = box.getBoundingClientRect(), f = F.get(e.pointerId); if (f) f.el.style.transform = `translate(${e.clientX - r.left}px,${e.clientY - r.top}px)`; };
    const arm = () => { clearTimeout(timer); $("p", box).hidden = F.size > 0; if (F.size > pays.length) { say(`${F.size}명 올렸다! 떼지 마!`); let k = 3; const tick = () => { if (!live() || over) return; if (!k--) return pick(); snd("count"); timer = setTimeout(tick, 650); }; timer = setTimeout(tick, 700); } else if (F.size) say("손가락 더, 더!"); };
    const pick = () => { over = true; const L = C.mix([...F.values()]), win = L.slice(0, pays.length); snd("win"); L.forEach(f => f.el.classList.add("lost")); win.forEach((f, i) => { f.el.classList.remove("lost"); f.el.classList.add("got"); f.el.innerHTML = `<b>${esc(pays[i])}</b>`; const B = box.getBoundingClientRect(), e = f.el.firstChild; if (e.getBoundingClientRect().top < B.top + 6) f.el.classList.add("low"); const r = e.getBoundingClientRect(); e.style.marginLeft = Math.max(0, B.left + 10 - r.left) - Math.max(0, r.right - B.right + 10) + "px"; }); say("딱 걸렸다!"); if (navigator.vibrate) try { navigator.vibrate(200); } catch { /* 진동이 없는 기기 */ } S.log.unshift({ t: `${[...new Set(pays)].join(", ")}: 손가락 ${pays.length}명`, m: M.finger.t }); S.log.length = Math.min(5, S.log.length); save(); btn("한 번 더!", () => start("finger"), "primary"); };
    box.addEventListener("pointerdown", e => { if (over || F.size >= 10) return; e.preventDefault(); try { box.setPointerCapture(e.pointerId); } catch { /* 이미 뗀 손가락 */ } const el = document.createElement("i"); el.style.setProperty("--c", CLR[used++ % CLR.length]); box.append(el); F.set(e.pointerId, { el }); put(e); snd("pop"); arm(); });
    box.addEventListener("pointermove", put); const off = e => { const f = F.get(e.pointerId); if (!f || over) return; f.el.remove(); F.delete(e.pointerId); arm(); }; ["pointerup", "pointercancel"].forEach(k => box.addEventListener(k, off)); box.addEventListener("contextmenu", e => e.preventDefault());
    return { stop() { clearTimeout(timer); } };
  };

  /* ── 첫 화면 ── */
  $("#hey").outerHTML = P.face(C.any(P.KID), C.any(["메롱", "의기양양", "별눈", "윙크"])); $("#tip").textContent = C.any(["오늘은 누가 쏠까?", "나만 아니면 돼!", "걸리면 군말 없기!", "지갑 단단히 잡아!"]);
  /* 휴대폰에서는 고를 것이 아래에 있어서, 보일 때까지 내려가는 단추를 띄운다 */
  const down = $("#down"); down.addEventListener("click", () => $(".how").scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" })); new IntersectionObserver(L => { down.hidden = L[L.length - 1].isIntersecting || L[L.length - 1].boundingClientRect.top < 0; }, { threshold: 0, rootMargin: "0px 0px -90px 0px" }).observe($("#modes"));
  drawWho(); drawLog(); window.BET = { S, M, LIST, get run() { return run; }, start, C }; if (location.hash) route();
})();
