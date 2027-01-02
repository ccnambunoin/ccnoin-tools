/*
  배틀 한판의 화면. 방의 규칙은 play-battle-core.js, 게임은 고르는 화면의 게임들을 그대로 틀(iframe)에 불러 씁니다.
  게임 쪽(play.js)은 window.BATTLE 을 보고 같은 문제를 받고, 점수를 여기로 알려 줍니다.
*/
(() => {
  const P = Object.create(PLAY), R = RANK, B = BTL, $ = s => document.querySelector(s), any = P.any, esc = R.esc, NAME = Object.fromEntries(R.ALL), LONG = { dodge: "끝까지 버티기!", spot: "2분 30초", doze: "45초", pass: "1분", lunch: "끝까지 쌓기!", bung: "50초", bus: "1분", box: "45초", kart: "1분 30초", liar: "4분쯤", draw: "4분쯤", volley: "2분", quiz: "4분쯤" };
  const FACES = ["웃음", "별눈", "메롱", "의기양양", "윙크", "신남", "사랑", "냠냠", "결심", "썩소", "버럭", "콧노래"], kept = P.read("battle"), me = kept && typeof kept === "object" ? { nick: String(kept.nick || ""), kid: kept.kid, face: kept.face } : { nick: "", kid: any(P.KID), face: any(FACES) };
  if (!P.KID.includes(me.kid)) me.kid = "dia"; if (!FACES.includes(me.face)) me.face = "웃음"; if (!me.nick) me.nick = R.nick();
  const keep = () => P.write("battle", { nick: me.nick, kid: me.kid, face: me.face });
  /* 남이 보낸 별명과 얼굴은 이 화면의 규칙에 맞는 것만 */
  const tidy = m => { const n = R.tidy(m.nick); return { nick: R.check(n) ? "누군가" : n, kid: P.KID.includes(m.kid) ? m.kid : "dia", face: FACES.includes(m.face) ? m.face : "웃음" }; };
  /* 덮개가 떠 있는 동안 뒤쪽 화면은 자판으로도 못 누르게 */
  const lock = on => ["#door", "#room", "#game"].forEach(s => { $(s).inert = on; });
  P.cover = (...a) => { const c = PLAY.cover(...a); lock(true); return c; }; P.uncover = () => { PLAY.uncover(); lock(false); };
  let gift = R.ALL.some(g => g[0] === new URLSearchParams(location.search).get("g")) ? new URLSearchParams(location.search).get("g") : ""; /* 고르는 화면에서 배틀로만 하는 게임을 눌러 온 사람: 방을 만들면 그 게임이 골라져 있게 */
  /* 게임 중 이모티콘 열 가지 [얼굴, 말] */ const EMO = [["배꼽웃음", "ㅋㅋㅋ"], ["별눈", "대박!"], ["메롱", "메롱~"], ["의기양양", "봤지?"], ["윙크", "비켜!"], ["사랑", "잘한다!"], ["결심", "덤벼!"], ["영혼가출", "망했다"], ["눈물폭포", "봐줘~"], ["버럭", "두고 봐!"]];
  let room = null, frame = null, boot = false, want = false, dud = "", news = new Set(), asked = false, tries = 0, seen = null;

  /* ── 문 앞 ── */
  const mug = () => { $("#mug").innerHTML = `${P.face(me.kid, me.face)}<span>얼굴 바꾸기</span>`; };
  $("#cast").innerHTML = P.KID.map((k, i) => P.face(k, ["결심", "신남", "의기양양"][i], i === 1 ? "mid" : "")).join("");
  $("#nick").value = me.nick; $("#nick").maxLength = R.max + 4; mug();
  $("#mug").addEventListener("click", () => { const was = me.kid + me.face; do { me.kid = any(P.KID); me.face = any(FACES); } while (me.kid + me.face === was); mug(); keep(); P.sound("pop"); });
  const named = () => { const v = R.tidy($("#nick").value), no = R.check(v); $("#nerr").textContent = no; if (no) { $("#nick").focus(); return false; } me.nick = v; keep(); return true; };
  $("#nick").addEventListener("input", () => { $("#nerr").textContent = ""; });
  $("#nick").addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) $("#num").value.length === 4 ? $("#enter").requestSubmit() : e.target.blur(); });
  $("#num").addEventListener("input", e => { e.target.value = e.target.value.replace(/\D/g, "").slice(0, 4); $("#derr").textContent = ""; });
  $("#make").addEventListener("click", () => { if (named()) { tries = 0; open(B.code(), true); } });
  $("#enter").addEventListener("submit", e => { e.preventDefault(); if (!/^\d{4}$/.test($("#num").value)) { $("#derr").textContent = "번호 네 자리를 다 적어 주세요."; $("#num").focus(); return; } if (named()) open($("#num").value, false); });
  if (gift && R.MANY.includes(gift)) $("#hi1").textContent = `${R.ALL.find(g => g[0] === gift)[1]} ${B.NEED[gift] ? "셋" : "둘"}이면 시작! 여덟까지!`;
  const q = new URLSearchParams(location.search).get("room"); if (/^\d{4}$/.test(q || "")) { /* 초대 글을 눌러서 온 사람: 들어가기가 먼저 */ $("#num").value = q; $(".ways").classList.add("inv"); $("#make").classList.remove("primary"); $("#enter").previousElementSibling.textContent = `별명 적고 ${q}번 방으로 입장!`; }
  const sound = () => document.querySelectorAll("[data-snd]").forEach(b => { b.textContent = P.snd() ? "소리 끄기" : "소리 켜기"; });
  document.addEventListener("click", e => { if (e.target.closest("[data-snd]")) { P.soundToggle(); sound(); } }); sound(); P.fullShow();

  /* 새로 고쳐도 방 번호가 남아 있게 주소에 적어 둔다 */
  const here = () => `${location.pathname}?room=${room.code}`;
  /* ── 방에 들어가고 나가기 ── */
  const wait = t => P.cover(`<div class="cast one">${P.face(me.kid, "궁금", "mid")}</div><h1>${t}</h1><div class="acts"><button class="btn" type="button" data-do="no">그만두기</button></div>`, { no: () => { slow(); if (room) room.stop(); room = null; P.uncover(); } });
  let late = 0; const slow = () => clearTimeout(late);
  const open = (code, make) => {
    if (room) room.stop(); wait(make ? "방 만드는 중!" : "입장하는 중!"); slow();
    late = setTimeout(() => { if (!room || room.phase !== "join") return; room.stop(); room = null; sorry("연결이 안 된다!", "인터넷이 끊겼거나 배틀 서버가 쉬는 중이에요. 조금 뒤에 다시 해 보고, 계속 안 되면 만든 사람에게 알려 주세요."); }, 15000);
    const mine = room = new B.Room({ code, make, me, tidy, on: {
      taken: () => { room = null; if (++tries < 6) open(B.code(), true); else { slow(); sorry("방이 꽉 찼다!", "잠시 뒤에 다시 만들어 주세요."); } },
      none: () => { room = null; slow(); P.uncover(); $("#derr").textContent = `${code}번 방이 없어요. 번호를 다시 볼까요?`; $("#num").focus(); $("#num").select(); },
      full: () => { room = null; slow(); P.uncover(); $("#derr").textContent = `${B.MAX}명이 꽉 찬 방이에요.`; },
      net: ok => { if (room === mine && room.phase !== "join") $("#net").hidden = ok; },
      change: () => { draw(); reseat(); }, hello: p => { P.sound("pop"); news.add(p.nick); draw(); setTimeout(() => news.delete(p.nick), 500); }, bye: () => { draw(); reseat(); },
      shot: big => { const p = inner(); return p && p.shot ? p.shot(big) : ""; }, talk: m => { const p = inner(); hear(m, !!(p && p.talk && p.talk(m))); } /* 게임이 말풍선으로 보여 주면 아래쪽 알림은 안 띄운다 */, emo: m => { const p = inner(); if (!(p && p.emo && p.emo(m)) && !m.me && !open0()) toast({ ...m, face: EMO[m.n][0], t: EMO[m.n][1] }); }, cue: o => { const p = inner(); if (p && p.cue) p.cue(o); }, mate: o => { const p = inner(); if (p && p.mate) p.mate(o); }, pos: o => { const p = inner(); if (p && p.pos) p.pos(o); }, view: o => { const p = inner(); if (p && p.view) p.view(o); }, finds: () => { const p = inner(); return p && p.finds ? p.finds() : null; }, load: r => load(r), go: r => go(r), board: L => board(L), halt: t => halt(t), result: (L, fix) => result(L, fix)
    } });
  };
  const sorry = (t, p) => P.cover(`<div class="cast one">${P.face(me.kid, "당황", "mid")}</div><h1>${t}</h1><p>${p}</p><div class="acts"><button class="btn primary" type="button" data-do="ok">알겠다!</button></div>`, { ok: P.uncover });
  const leave = () => { hush(); shut(); if (room) room.stop(); room = null; asked = false; seen = null; P.uncover(); $("#room").hidden = true; $("#net").hidden = true; $("#door").hidden = false; if (history.state && history.state.battle) history.back(); scrollTo(0, 0); };
  let stay0 = null; const half = () => { const r = room.round, s = r && r.mine && r.S.get(room.id); return !!s && !s.d; }; /* 내 판이 아직 안 끝났나 */ const ask = () => { if (!room || asked) return; asked = true; const on = room.phase === "play" || room.phase === "load", stay = () => { asked = false; P.uncover(); if (frame) frame.contentWindow.focus(); else if (room && room.phase === "result") result(room.round.result); }; P.cover(`<div class="cast one">${P.face(me.kid, "당황", "mid")}</div><h1>나갈까?</h1><p>${on ? half() ? "지금 나가면 이번 판 순위에서 빠져요!" : "지금 판은 아직 안 끝났다!" : room.list.length < 2 ? "혼자라서 나가면 방이 사라져요!" : "방 번호로 다시 들어올 수 있어요."}</p><div class="acts"><button class="btn primary" type="button" data-do="stay">계속하기</button><button class="btn" type="button" data-do="out">나가기</button></div>`, { stay, out: leave }); stay0 = stay; };
  $("#leave").addEventListener("click", ask);
  /* 휴대폰의 뒤로 가기로 방이 통째로 날아가지 않게 */
  addEventListener("popstate", () => { if (!room || room.phase === "join") return; history.pushState({ battle: 1 }, "", here()); ask(); });
  addEventListener("keydown", e => { if (e.key !== "Escape" || !room || room.phase === "join" || e.isComposing) return; if (e.target.id === "say" && $("#chat").classList.contains("in")) { e.target.blur(); return; } if (e.target.closest && e.target.closest("#chat") && !$("#cbox").hidden && !$("#chat").classList.contains("in")) { fold(true); return; } e.preventDefault(); asked ? stay0() : ask(); });
  addEventListener("pagehide", () => { if (room) room.stop(); }); addEventListener("pageshow", e => { if (e.persisted) location.reload(); });
  addEventListener("online", () => room && room.wake()); document.addEventListener("visibilitychange", () => { if (!document.hidden && room) room.wake(); });

  /* ── 대기실 ── */
  /* 팀전 대기실: 팀마다 칸 하나. 방장이 이름을 누르면 다음 팀으로 옮긴다 */
  const crewBox = (t, L) => `<li class="crewb t${t}"><b>${B.TEAMS[t]}팀</b>${L.map(p => { const n = `${P.face(p.kid, p.face)}<span>${esc(p.nick)}</span>${p.host ? "<em>방장</em>" : ""}`, c = `${p.me ? "me" : ""}${p.off ? " off" : ""}`; return room.free ? `<button type="button" class="${c}" data-tm="${esc(p.id)}" aria-label="${esc(p.nick)}, 누르면 다른 팀으로">${n}</button>` : `<div class="${c}">${n}</div>`; }).join("") || "<small>아직 없다!</small>"}</li>`;
  const row = (p, many) => `<li class="${p.me ? "me" : ""}${p.off ? " off" : ""}${news.has(p.nick) && !p.me ? " new" : ""}">${P.face(p.kid, p.face)}<b>${esc(p.nick)}</b>${p.win ? `<span class="won">${R.CROWN}<span class="sr">이긴 판</span>${p.win}</span>` : ""}${p.host ? "<em>방장</em>" : p.me && !many ? "<em>나</em>" : ""}</li>`;
  const put = (e, html) => { if (e.was !== html) { e.was = html; e.innerHTML = html; return true; } return false; };
  /* 세 판 컵: 게임 셋을 차례로. 끝난 판은 ✓, 다음 판은 노랗게 */
  const fit = g => `<small class="fit">${B.NEED[g] ? `${B.NEED[g]}~${B.MAX}명` : B.BEST[g] ? `2~${B.BEST[g]}명 추천` : g === "spot" ? `4~${B.MAX}명 팀전` : B.DUO.includes(g) ? `2~${B.MAX}명 팀전` : `2~${B.MAX}명`}</small>`; /* 딱 좋은 인원. 어느 게임이든 여덟까지는 된다(제목 옆에 한 번) */
  const MAP = ["춘천 사계절", "복지관 대소동", "삼악산 내리막", "비 오는 밤", "소양호 뱃길", "김유정역 기찻길", "장난감 로봇 나라", "맛있는 춘천"]; /* 카트의 맵. play-kart-core.js 의 MAPS 와 같은 차례 */
  const QCAT = ["시사, 트렌드", "우리 복지관", "복지 정책", "한국사", "우리말", "춘천, 강원", "세계, 지리", "과학, 자연", "문화, 스포츠", "생활 상식"], FULL = (1 << QCAT.length) - 1, qcat = m => QCAT.filter((_, i) => m >> i & 1); /* 퀴즈의 종목. play-quiz-items.js 와 같은 차례 */
  const KTH = ["1판", "2판", "마지막 판"], cards = (C, tap) => `<ol class="cupb${C.P.length ? " slim" : ""}">${C.gs.map((g, i) => { const n = C.P.length, on = `<b>${KTH[i]}${i > 1 ? "<em>두 배!</em>" : ""}</b><svg viewBox="0 0 340 230" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ART[g][1]}</svg>${n ? "" : fit(g)}<span>${NAME[g]}</span>`; return `<li class="${i < n ? "done" : i === n && n ? "next" : ""}">${tap && !n ? `<button type="button" data-cg="${i}" aria-label="${KTH[i]} ${NAME[g]}, 누르면 다른 게임으로">${on}</button>` : `<div>${on}</div>`}</li>`; }).join("")}</ol>`;
  const tally = (L, add) => `<ol class="now cupl">${L.map(p => `<li class="${p.me ? "me" : ""}"><i class="k">${p.rank}</i>${p.L ? `<b class="tm t${p.team}">${p.nick}</b><small>${p.L.map(q => esc(q.nick)).join(", ")}</small>` : `${P.face(p.kid, p.face)}<b>${esc(p.nick)}</b>`}${add ? `<u>+${p.add}</u>` : ""}<strong>${p.s}점</strong></li>`).join("")}</ol>`;
  const focus0 = () => { const b = $("#right [aria-pressed=true]") || $("#fh"); if (!$("#room").hidden && !asked) b.focus({ preventScroll: true }); };
  const head = on => `<h2 class="hh"><span>${on ? "세 판 컵!" : "무슨 게임?"}${room.mid ? "" : `<small>모두 ${B.MAX}명까지!</small>`}</span>${room.mid ? `<button class="btn" type="button" id="uncup">그만하기</button>` : `<span class="lv mode" role="group" aria-label="몇 판 할까"><button type="button" data-mode="0" aria-pressed="${!on}">한 판</button><button type="button" data-mode="1" aria-pressed="${on}">세 판 컵</button></span>`}</h2>`;
  const draw = () => {
    if (!room || room.phase === "join") return; slow(); if (gift) { const g0 = gift; gift = ""; if (room.host && room.free) { room.set(g0, room.pick[1]); return; } } const L = room.list, [g, lv, , mp] = room.pick, T = room.T, duo = !room.cup && B.DUO.includes(room.pick[0]), lone = duo || !room.cup && B.ALONE.includes(room.pick[0]), r = room.round, busy = r && r.st !== "end" && (!r.mine || dud === r.r), C = room.cup, mid = room.mid, one = !C && P.TIMED.includes(g);
    if ($("#room").hidden) { P.uncover(); $("#door").hidden = true; $("#room").hidden = false; $("#code").innerHTML = [...room.code].map(c => `<li>${c}</li>`).join(""); if (!(history.state && history.state.battle)) history.pushState({ battle: 1 }, "", here()); P.sound("go"); scrollTo(0, 0); setTimeout(focus0); }
    $("#room").classList.toggle("host", room.host && !busy); $("#cnt").textContent = `${L.length}명 (최대 ${B.MAX}명)`; const F = $("#folk"); F.classList.toggle("many", !T && L.length > 6); F.classList.toggle("bt", !!T); const old = document.activeElement && document.activeElement.dataset.tm; if (put(F, T ? Array.from({ length: T }, (_, t) => crewBox(t, L.filter(p => p.team === t))).join("") : L.map(p => row(p, L.length > 6)).join("")) && old) { const b = [...F.querySelectorAll("[data-tm]")].find(e => e.dataset.tm === old); if (b) b.focus({ preventScroll: true }); } $("#mix").hidden = !(T && room.free) || mid; dock();
    const X = $("#right"), kind = busy ? "watch" : room.host ? lone ? "host1" : "host" : "guest", lvs = one ? "" : `<div class="lv" role="group" aria-label="난이도">${B.LEVELS.map(k => `<button type="button" data-lv="${k}" aria-pressed="${k === lv}">${P.LEVELS[k]}</button>`).join("")}</div>`;
    const course = !C && g === "kart" ? `<div class="maps" role="group" aria-label="맵">${[...MAP.map((s, i) => [i + 1, s]), [0, "아무거나"]].map(([k, s]) => `<button type="button" data-map="${k - 1}" aria-pressed="${k === mp}"><i style="--n:${k - 1}" aria-hidden="true">${k ? "" : "?"}</i><span>${s}</span></button>`).join("")}</div>`
      : !C && g === "quiz" ? `<div class="maps scope" role="group" aria-label="문제 범위, 여러 개 고를 수 있음">${["전체", ...QCAT].map((s, i) => `<button type="button" data-sc="${i}" aria-pressed="${i ? !!(mp >> i - 1 & 1) : !mp}">${s}</button>`).join("")}</div>` : "";
    const ready = L.filter(p => !p.off).length, short = T && ready < T, teams = lone ? "" : `<div class="lv tmv" role="group" aria-label="팀">${[0, 2, 3, 4].map(k => `<button type="button" data-side="${k}" aria-pressed="${k === T}">${k ? k + "팀" : "개인전"}</button>`).join("")}</div>`;
    const say = busy ? "이 판 끝나면 같이 들어간다!" : ready < room.need ? room.need - ready > 1 || ready > 1 ? `${NAME[g]} ${["", "", "두", "세"][room.need]} 명부터! 번호를 알려 주자` : "한 명만 더 오면 시작! 번호를 알려 주자" : short ? `${T}팀은 ${["", "", "두", "세", "네"][T]} 명부터!` : room.host && T && new Set(L.filter(p => !p.off).map(p => p.team)).size < T ? "빈 팀이 있다! 이름 옆 팀을 눌러 바꾸자" : C ? mid || !room.host ? room.host ? "" : "방장이 누르면 바로 출발!" : "" : duo ? ready < 4 || [0, 1].some(i => L.filter(p => p.team === i).length * 2 !== ready) ? "빨강 팀 대 파랑 팀! 모자란 자리는 모래 친구가 뛴다!" : room.host ? "빨강 팀 대 파랑 팀!" : "방장이 누르면 바로 출발!" : T && g === "spot" ? "팀끼리 같은 그림을 같이 찾는다!" : room.host && T && new Set(Array.from({ length: T }, (_, i) => L.filter(p => p.team === i).length)).size > 1 ? "팀마다 사람 수가 달라서 평균 점수로 겨룬다!" : room.host && !C && ready > B.BEST[g] ? `2~${B.BEST[g]}명일 때 제일 재밌다! 더 많아도 할 수는 있다!` : room.host && !C && !T && g === "spot" && ready > 3 ? "팀을 나누면 같은 그림을 같이 찾는다!" : room.host && one ? "퇴근길은 난이도가 하나! 갈수록 어려워진다" : room.host ? "" : "방장이 누르면 바로 출발!";
    const html = busy ? `<h2>${r.cup ? `세 판 컵 ${KTH[r.k]} 하는 중!` : "지금 한 판 하는 중!"}</h2><p class="memo" style="margin:0 0 10px">${NAME[r.g]}${P.TIMED.includes(r.g) ? "" : ` ${P.LEVELS[r.lv]}`}</p><ol class="now" id="now"></ol><div class="goes"><p role="status">${say}</p></div>`
      : room.host && C ? `${head(true)}${cards(C, true)}${mid ? tally(room.table()) : `<p class="cupn">등수로 점수를 모은다! 1등 ${B.PTS[0]}점, 2등 ${B.PTS[1]}점. 게임은 누르면 바뀐다!</p>`}<div class="goes">${mid ? "" : teams + lvs}<button class="btn primary" type="button" id="start">${KTH[C.P.length] || KTH[0]} 시작! (${ready}명)</button>${say ? `<p role="status">${say}</p>` : ""}</div>`
      : room.host ? `${head(false)}<ul class="pics">${R.ALL.map(([k, t]) => `<li><button type="button" data-g="${k}" aria-pressed="${k === g}"><svg viewBox="0 0 340 230" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ART[k][1]}</svg>${fit(k)}<span>${t}</span></button></li>`).join("")}</ul><div class="goes">${course}${teams}${lvs}<button class="btn primary" type="button" id="start">시작! (${ready}명)</button>${say ? `<p role="status">${say}</p>` : ""}</div>`
      : C ? `<h2>세 판 컵</h2>${cards(C)}${mid ? tally(room.table()) : `<p class="cupn">등수로 점수를 모은다! 1등 ${B.PTS[0]}점, 2등 ${B.PTS[1]}점${T ? `. ${T}팀 대결!` : `, 난이도는 ${P.LEVELS[lv]}!`}</p>`}<div class="goes"><p role="status">${say}</p></div>`
      : `<h2>이번 게임</h2><div class="one"><div class="shot"><svg viewBox="0 0 340 230" aria-hidden="true">${ART[g][1]}</svg></div><h3>${NAME[g]}</h3><p>${B.NEED[g] || 2}~${B.MAX}명${B.BEST[g] ? ` (2~${B.BEST[g]}명 추천)` : g === "spot" && !T ? ` (4~${B.MAX}명 팀전 추천)` : ""}<br>${g === "dodge" ? LONG[g] : `${one ? "" : P.LEVELS[lv] + ", "}${g === "lunch" ? "" : "한 판 "}${LONG[g]}`}${g === "kart" ? `<br>맵: ${mp ? MAP[mp - 1] : "아무거나"}` : g === "quiz" ? `<br>문제 범위: ${mp ? qcat(mp).join(" / ") : "전체"}` : ""}${T ? `, ${T}팀 대결${g === "spot" ? ".<br>팀끼리 같은 그림을 같이 찾는다!" : ""}` : ""}</p></div><div class="goes"><p role="status">${say}</p></div>`;
    if (X.kind !== kind || !kind.startsWith("host") || C) { const a = document.activeElement, K = X.contains(a) && ["mode", "cg", "side", "lv", "map", "sc", "g"].find(k => a.dataset[k]), v = K && a.dataset[K]; X.kind = C ? "cup" : kind; if (put(X, html) && K) { const b = X.querySelector(`[data-${K}="${v}"]`); if (b) b.focus({ preventScroll: true }); } } else if (X.was !== html) { /* 방장이 고르는 중: 누른 단추에 초점이 남게 그 자리만 바꾼다 */
      X.was = html; X.querySelectorAll("[data-g]").forEach(b => b.setAttribute("aria-pressed", b.dataset.g === g)); X.querySelectorAll("[data-side]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.side === T)); let mr = X.querySelector(".goes .maps"); if (mr && (!course || mr.matches(".scope") !== (g === "quiz"))) { mr.remove(); mr = null; } if (!mr && course) X.querySelector(".goes").insertAdjacentHTML("afterbegin", course); else if (mr) { mr.querySelectorAll("[data-map]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.map === mp - 1)); mr.querySelectorAll("[data-sc]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.sc ? !!(mp >> b.dataset.sc - 1 & 1) : !mp)); } const old = X.querySelector(".goes .lv:not(.tmv)"); if (!old !== one) { if (one) old.remove(); else X.querySelector("#start").insertAdjacentHTML("beforebegin", lvs); } else if (old) old.querySelectorAll("[data-lv]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lv === lv));
      $("#start").textContent = `시작! (${ready}명)`; const p = X.querySelector(".goes p"); if (say) { if (p) { p.textContent = say; p.className = ""; } else X.querySelector(".goes").insertAdjacentHTML("beforeend", `<p role="status">${say}</p>`); } else if (p) p.remove();
    }
    const mr = X.querySelector(".goes .maps"), on = mr && mr.querySelector("[aria-pressed=true]"); if (on && mr.was !== mp && !(mr.matches(".scope") && mr.was !== undefined)) { mr.was = mp; mr.scrollLeft = on.offsetLeft - mr.offsetLeft - (mr.clientWidth - on.offsetWidth) / 2; } /* 휴대폰: 고른 맵이 가운데 오게 */
    if (busy) board(room.board());
  };
  $("#right").addEventListener("click", e => {
    const g = e.target.closest("[data-g]"), l = e.target.closest("[data-lv]"); const d = e.target.closest("[data-side]"), m = e.target.closest("[data-mode]"), c = e.target.closest("[data-cg]"), mb = e.target.closest("[data-map]"), sc = e.target.closest("[data-sc]"); if (!room) return; if (sc) { const k = +sc.dataset.sc, v = k ? room.pick[3] ^ 1 << k - 1 : 0; room.set(room.pick[0], room.pick[1], room.pick[2], v === FULL ? 0 : v); P.sound("pop"); return; } if (mb) { room.set(room.pick[0], room.pick[1], room.pick[2], +mb.dataset.map + 1); P.sound("pop"); return; }
    if (m) { if (!!room.cup !== (m.dataset.mode === "1")) { room.setCup(m.dataset.mode === "1"); P.sound("pop"); } return; } if (c) { room.recup(+c.dataset.cg); P.sound("pop"); return; } if (e.target.closest("#uncup")) { room.setCup(false); P.sound("pop"); focus0(); return; }
    if (d) { room.set(room.pick[0], room.pick[1], +d.dataset.side); P.sound("pop"); } else if (g) { room.set(g.dataset.g, room.pick[1]); P.sound("pop"); if (g.dataset.g === "quiz" && g.isConnected) g.scrollIntoView({ block: "nearest" }); /* 범위 고르는 줄이 생겨도 고른 게임이 보이게 */ } else if (l) { room.set(room.pick[0], l.dataset.lv); P.sound("pop"); }
    else if (e.target.closest("#start") && !room.start()) { const p = $(".goes p"); if (p) p.className = "hot"; P.sound("bad"); }
  });
  $("#folk").addEventListener("click", e => { const b = e.target.closest("[data-tm]"); if (b && room) { room.swap(b.dataset.tm); P.sound("pop"); } });
  $("#mix").addEventListener("click", () => { if (room) { room.shuffle(); P.sound("pop"); } });
  $("#copy").addEventListener("click", async e => { const b = e.currentTarget; await P.copy(`쉬는 시간 배틀 한판! 방 번호 ${room.code}\n${location.origin}${location.pathname}?room=${room.code}`, b, "초대 글 복사"); });

  /* ── 게임 ── */
  const shut = () => { try { frame.contentWindow.SND.bye(); } catch { /* 게임 화면이 없다 */ } if (window.SND && SND.on !== P.snd()) SND.set(P.snd()); /* 게임 안에서 소리를 켜거나 껐다 */ sound(); document.body.classList.remove("playing"); $("#game").hidden = true; $("#game").replaceChildren(); frame = null; boot = want = false; window.BATTLE = null; };
  const inner = () => { try { return frame && frame.contentWindow && frame.contentWindow.PLAY; } catch { return null; } };
  const load = r => {
    fold(true); shut(); P.uncover(); asked = false; seen = null; dud = ""; let twice = false; if (!r.mine) { draw(); return; } const mine = room;
    window.BATTLE = { seed: r.seed, lv: r.lv, kid: me.kid, board: () => room ? room.teams() || room.board() : [], all: () => room ? room.board() : [], co: room.co, on: () => !room || room.net, cup: r.cup ? `세 판 컵 ${KTH[r.k]}${r.k > 1 ? ", 점수 두 배!" : ""}` : "", crew: r.tm ? r.who.filter(k => r.tm.get(k) === r.tm.get(room.id)).length : 1, tell: o => mine.mate(o), pos: (a, e) => mine.pos(a, e), look: k => mine.look(k), eyes: () => mine.watched, view: o => mine.view(o), cue: o => mine.cue(o), chat: t => mine.chat(t), emos: EMO, emo: n => mine.emo(n), slow: () => mine.busy, score: v => mine.score(v), done: v => { mine.score(v, true); dock(); }, tag: A => title0(r.r, A), quit: ask };
    const f = frame = document.createElement("iframe"); f.title = NAME[r.g]; f.allow = "autoplay; fullscreen"; f.src = `play-${r.g}.html?battle&lv=${r.lv}&v=1253`; document.body.classList.add("playing"); $("#game").hidden = false; $("#game").append(f); P.sound("go"); dock();
    f.addEventListener("load", async () => { try { await Promise.race([f.contentDocument.fonts.ready, new Promise(ok => setTimeout(ok, 2500))]); } catch { /* 글씨체는 없어도 된다 */ } if (frame !== f) return; if (!inner() || !inner().go) { /* 게임을 못 받아 왔다: 한 번 더 불러 보고, 그래도 안 되면 0점으로 끝내서 모두가 기다리지 않게 한다 */ if (!twice) { twice = true; f.src += "&again"; return; } dud = r.r; mine.ready(); shut(); draw(); sorry("게임을 못 켰다!", "인터넷이 잠깐 끊겼나 봐요. 이번 판은 쉬고 다음 판에 같이 해요."); if (r.st === "play") mine.score(0, true); return; } boot = true; mine.ready(); if (want) run(); });
  };
  const run = () => { inner().go(); if (!asked) frame.contentWindow.focus(); };
  const go = r => { if (!r.mine) { draw(); return; } if (dud === r.r) { room.score(0, true); return; } want = true; if (boot) run(); };
  const halt = t => { const p = inner(); if (boot && p && p.halt) p.halt(t); if (room && room.round && room.round.mine && !room.round.S.get(room.id).d) room.score(room.round.S.get(room.id).v, true); };
  const board = L => { const p = inner(); if (p && p.versus) p.versus(room.teams() || L); if (p && p.rivals) p.rivals(L); const n = $("#now"); if (n && room.round) put(n, L.map(q => `<li${q.out ? ' class="out"' : ""}><i class="k">${q.rank || "-"}</i>${P.face(q.kid, q.face)}<b>${esc(q.nick)}</b><strong>${q.out ? "나감" : P.show(room.round.g, q.s)}</strong></li>`).join("")); };

  /* ── 시상대 ── */
  const POSE = [["트로피받기", "부채춤", "난타치기"], ["쌍엄지", "박수", "쌍브이"], ["양손인사", "폴짝", "화이팅"]];
  /* 점수판을 보는 사이에 방장이 바뀌면 시작 단추가 새 방장에게 가게 다시 그린다 */
  let chief = null; const reseat = () => { const r = room && room.round; if (r && r.st === "end" && chief !== null && chief !== room.host && seen === r.r && document.querySelector("body>.podium")) result(r.result, true); };
  /* 시상대의 칭호. 게임이 알려 준 [칭호, [[사람, 값]…]]마다 값이 제일 큰 사람에게 하나씩. 셋이 넘게 비기면 안 준다 */
  let tags = { r: "", T: new Map() }; const title0 = (r, A) => { const T = new Map(); A.forEach(([t, L]) => { const top = Math.max(0, ...L.map(x => x[1])), W = top ? L.filter(x => x[1] === top) : []; if (W.length < 3) W.forEach(x => { if (!T.has(x[0])) T.set(x[0], t); }); }); tags = { r, T }; }, tag = p => { const t = room && room.round && tags.r === room.round.r && !p.out && tags.T.get(p.id); return t ? `<em class="tg">${t}</em>` : ""; };
  const result = (L, fix) => {
    if (!room) return; const r = room.round; chief = room.host;
    if (!L) { asked = false; shut(); draw(); sorry("출발을 못 했다!", "다시 시작해 주세요."); return; }
    if (!r.mine) { draw(); return; } if (fix && seen !== r.r) return; /* 이미 시상대를 닫았으면 다시 띄우지 않는다 */
    if (asked) { asked = false; } const typing = document.activeElement === $("#say"); shut(); draw(); if (r.cup && r.table) { cupEnd(r, fix, typing); return; } if (r.team) { podium(r, fix, typing); return; } const g = r.g, show = v => P.unit(g, v), w = L.filter(p => p.rank === 1 && p.s > 0), mine = L.find(p => p.me), IN = L.filter(p => !p.out), top = IN.slice(0, 3), won = w.some(p => p.me), all = L.length; /* 하다가 나간 사람은 시상대에 안 올라가고 맨 밑에 '나감' */
    const title = !w.length ? "모두 몸 풀기!" : won ? w.length > 1 ? "공동 우승이다!" : "내가 1등이다!!" : w.length > 1 ? "공동 우승!" : `${esc(w[0].nick)} 우승!`;
    const spot = [1, 0, 2].filter(i => top[i]).map(i => { const p = top[i]; const k = Math.min(p.rank, 3) - 1; return `<li class="${"abc"[k]}${p.me ? " me" : ""}">${P.pose(p.kid, POSE[k][(p.nick.length + p.s) % 3], "", false)}<div class="st"><i>${p.rank > 1 || !p.s ? "" : R.CROWN}${p.rank}등</i><b${p.nick.length > 5 ? ' class="lg"' : ""}>${esc(p.nick)}</b>${tag(p)}<strong>${show(p.s)}</strong></div></li>`; }).join("");
    const tail = [...IN.slice(3), ...L.filter(p => p.out)].map(p => `<li class="${p.me ? "me" : ""}${p.out ? " out" : ""}">${p.out ? "" : `<i class="k">${p.rank}등</i>`}<b>${esc(p.nick)}</b>${tag(p)}<strong>${p.out ? "나감" : show(p.s)}</strong></li>`).join(""), line = mine && mine.out ? "중간에 끊겨서 이번 판은 순위에서 빠졌다!" : won ? IN.length < 2 ? "끝까지 남은 사람이 이긴다!" : "" : mine && w.length ? `${mine.rank}등! 1등까지 ${show(w[0].s - mine.s)}` : "";
    P.cover(`<h1>${title}</h1>${line ? `<p>${line}</p>` : ""}<ol class="pod" style="--k:${top.length}">${spot}</ol><hr>${tail ? `<ol class="tail" start="4">${tail}</ol>` : ""}<div class="acts">${room.host ? `<button class="btn primary" type="button" data-do="more">한 판 더!</button><button class="btn" type="button" data-do="back">다른 게임 고르기</button>` : `<button class="btn primary" type="button" data-do="back">대기실로</button>`}</div>`,
      { more: () => { if (!room.start()) { back(); } }, back: () => back() }, `podium best${all > 6 ? " lots" : ""}`, fix ? 0 : 900); settle0(typing);
    if (seen !== r.r) P.sound(won ? "win" : "crown"); seen = r.r;
  };
  /* 세 판 컵: 한 판이 끝나면 지금까지 모은 점수, 마지막 판이 끝나면 시상대 */
  const cupEnd = (r, fix, typing) => {
    const G = r.table, me = G.find(p => p.me), top1 = G.filter(p => p.rank === 1 && p.s > 0), last = r.k > 1, W = (r.team || r.result).filter(p => p.rank === 1 && p.s > 0), mine = W.some(p => p.me), won = last ? top1.includes(me) : mine, two = L => L.length > 1, who = p => p.L ? p.nick : esc(p.nick);
    if (!last) {
      const t = !W.length ? "모두 몸 풀기!" : two(W) ? "이번 판은 무승부!" : mine ? r.team ? "이번 판은 우리 팀!!" : "이번 판은 내가 1등!!" : `이번 판은 ${who(W[0])} 승리!`, C = { gs: room.cup && room.cup.id === r.cup ? room.cup.gs : [], P: Array(r.k + 1) };
      P.cover(`<h1>${t}</h1>${C.gs.length ? cards(C) : ""}${tally(G, true)}<div class="acts">${room.host ? `<button class="btn primary" type="button" data-do="more">${KTH[r.k + 1]} 시작!</button><button class="btn" type="button" data-do="back">대기실로</button>` : `<p class="cupn">방장이 누르면 ${KTH[r.k + 1]} 출발!</p><button class="btn" type="button" data-do="back">대기실로</button>`}</div>`, { more: () => { if (!room.start()) back(); }, back: () => back() }, "podium best lots cup", fix ? 0 : 900);
    } else {
      const t = !top1.length ? "모두 몸 풀기!" : two(top1) ? "공동 우승!" : won ? r.team ? "우리 팀이 컵 우승!!" : "세 판 컵 우승!!" : `${who(top1[0])} 컵 우승!`, line = me && top1.length && !won ? `${me.rank}등! 우승까지 ${top1[0].s - me.s}점` : "", top = G.slice(0, 3);
      const pod = [1, 0, 2].filter(i => top[i]).map(i => { const p = top[i], k = Math.min(p.rank, 3) - 1, L = p.L ? p.L.slice(0, 2) : [p]; return `<li class="${"abc"[k]}${p.me ? " me" : ""}">${p.L ? `<div class="pr n${L.length}">` : ""}${L.map((q, n) => P.pose(q.kid, POSE[k][(q.nick.length + n) % 3], "", false)).join("")}${p.L ? "</div>" : ""}<div class="st"><i>${p.rank > 1 || !p.s ? "" : R.CROWN}${p.rank}등</i><b class="${p.L ? `tm t${p.team}` : p.nick.length > 5 ? "lg" : ""}">${who(p)}</b><strong>${p.s}점</strong></div></li>`; }).join("");
      const tail = G.slice(3).map(p => `<li class="${p.me ? "me" : ""}"><i class="k">${p.rank}등</i>${p.L ? `<b class="tm t${p.team}">${p.nick}</b>` : `<b>${esc(p.nick)}</b>`}<strong>${p.s}점</strong></li>`).join("");
      P.cover(`<h1>${t}</h1>${line ? `<p>${line}</p>` : ""}<ol class="pod" style="--k:${top.length}">${pod}</ol><hr>${tail ? `<ol class="tail" start="4">${tail}</ol>` : ""}<div class="acts">${room.host ? `<button class="btn primary" type="button" data-do="more">컵 한 번 더!</button><button class="btn" type="button" data-do="back">대기실로</button>` : `<button class="btn primary" type="button" data-do="back">대기실로</button>`}</div>`, { more: () => { if (!room.start()) back(); }, back: () => back() }, `podium best${G.length > 6 || r.team ? " lots" : ""}`, fix ? 0 : 900);
    }
    settle0(typing); if (seen !== r.r) P.sound(won ? "win" : "crown"); seen = r.r;
  };
  /* 팀전 시상대: 팀이 올라가고, 아래에 팀원들의 점수 */
  /* 시상대가 떴을 때 채팅창: 글을 쓰던 중이면 그대로 이어 쓰고(안 그러면 스페이스나 엔터가 '한 판 더!'를 누른다), 아니면 시상대를 가리지 않게 접는다 */
  const settle0 = typing => { dock(true); if (typing) { fold(false); $("#say").focus({ preventScroll: true }); } else if (innerWidth < 1360) fold(true); };
  const podium = (r, fix, typing) => {
    const g = r.g, show = v => P.unit(g, v), G = r.team, mine = G.find(p => p.me), w = G.filter(p => p.rank === 1 && p.s > 0), won = w.includes(mine), top = G.filter(p => !p.out).slice(0, 3), rest = G.filter(p => !top.includes(p));
    const title = !w.length ? "모두 몸 풀기!" : w.length > 1 ? "공동 우승!" : won ? "우리 팀이 이겼다!!" : `${w[0].nick} 우승!`, line = mine && w.length && !won ? `우리는 ${mine.rank ? mine.rank + "등! " : ""}1등까지 ${show(w[0].s - mine.s)}` : G[0].even ? "" : "팀마다 사람 수가 달라서 평균 점수로 겨뤘다!";
    const pod = [1, 0, 2].filter(i => top[i]).map(i => { const p = top[i], k = Math.min(p.rank, 3) - 1, two = p.L.filter(q => !q.out).slice(0, 2); return `<li class="${"abc"[k]}${p.me ? " me" : ""}"><div class="pr n${two.length}">${two.map((q, n) => P.pose(q.kid, POSE[k][(q.nick.length + n) % 3], "", false)).join("")}</div><div class="st"><i>${p.rank > 1 || !p.s ? "" : R.CROWN}${p.rank}등</i><b class="tm t${p.team}">${p.nick}</b><strong>${show(p.s)}</strong></div></li>`; }).join("");
    const crew = [...top, ...rest].map(p => `<li class="${p.me ? "me" : ""}"><b class="tm t${p.team}">${p.nick}</b>${p.L.map(q => `<span${q.me ? ' class="me"' : ""}>${esc(q.nick)}${B.DUO.includes(g) ? "" : ` <strong>${show(q.s)}</strong>`}${q.out ? " 나감" : tag(q)}</span>`).join("")}</li>`).join("");
    P.cover(`<h1>${title}</h1>${line ? `<p>${line}</p>` : ""}<ol class="pod" style="--k:${top.length}">${pod}</ol><hr><ul class="crew">${crew}</ul><div class="acts">${room.host ? `<button class="btn primary" type="button" data-do="more">한 판 더!</button><button class="btn" type="button" data-do="back">다른 게임 고르기</button>` : `<button class="btn primary" type="button" data-do="back">대기실로</button>`}</div>`, { more: () => { if (!room.start()) back(); }, back: () => back() }, "podium best lots", fix ? 0 : 900);
    settle0(typing); if (seen !== r.r) P.sound(won ? "win" : "crown"); seen = r.r;
  };
  const back = () => { seen = null; P.uncover(); if (room) { room.lobby(); if (room.host && room.cup && room.cup.P.length > 2) room.setCup(true); draw(); focus0(); } };
  /* ── 채팅 ── 대기실(넓은 화면)에서는 모인 사람 아래에 늘 펼쳐 두고, 그 밖에는 단추를 눌러 편다.
     내가 게임하는 동안에는 창을 닫고 온 말만 아래에 잠깐 띄운다. 글은 이 화면에만 있고, 방을 나가면 지운다 */
  const CB = $("#chat"), BX = $("#cbox"), LG = $("#clog"), IN = $("#say"), wide = matchMedia("(min-width:901px)"), QUICK = ["ㅋㅋㅋㅋ", "한 판 더!", "잘한다!"], NO = { secret: "전화번호나 주민번호는 적지 않기!", fast: "천천히! 조금 있다가 보내자", net: "끊겨서 못 보냈다! 이어지면 다시 보내자" }; let unread = 0, shutUp = false, tm = 0;
  $("#quick").innerHTML = QUICK.map(t => `<button type="button">${t}</button>`).join(""); IN.maxLength = B.SAY;
  const count = n => { unread = n; $("#cnum").hidden = !n; $("#cnum").textContent = n > 99 ? "99+" : n; }, open0 = () => !BX.hidden && !CB.hidden, end0 = () => { LG.scrollTop = LG.scrollHeight; };
  const fold = (shut, by = false) => { if (CB.classList.contains("in")) shut = false; const was = BX.hidden; BX.hidden = shut; $("#cbtn").setAttribute("aria-expanded", !shut); if (by) shutUp = shut; if (!shut) { count(0); if (was) end0(); toast(); } };
  const busy0 = () => { const r = room && room.round; return !!r && r.mine && (r.st === "play" || r.st === "load") && !r.S.get(room.id).d && dud !== r.r; };
  /* 창을 어디에 둘지. show: 시상대가 막 떴다(넓은 화면은 옆자리가 비어 있으니 펴 준다) */
  const dock = show => {
    const joined = !!room && room.phase !== "join", inn = joined && wide.matches && !$("#room").hidden && !document.body.classList.contains("playing") && !document.querySelector("body>.cover"), had = document.activeElement === IN, to = inn ? $("#left") : document.body; if (CB.parentNode !== to) { to.append(CB); if (had) IN.focus({ preventScroll: true }); end0(); }
    CB.classList.toggle("in", inn); CB.classList.toggle("low", joined && !inn && !document.querySelector("body>.cover") && !document.body.classList.contains("playing")); CB.hidden = !joined || busy0(); if (inn) fold(false); else if (show && innerWidth >= 1360 && !shutUp) fold(false); else if (was0 && !had) fold(true); was0 = inn;
  }; let was0 = false;
  const toast = m => { const e = $("#ctoast"); clearTimeout(tm); if (!m) { e.hidden = true; return; } e.innerHTML = `${P.face(m.kid, m.face)}<b>${esc(m.nick)}</b><span>${esc(m.t)}</span>`; e.classList.toggle("play", busy0()); e.hidden = false; if (m.n >= 0 && !matchMedia("(prefers-reduced-motion:reduce)").matches) { const f = e.querySelector(".fc"), i = new Image(); i.onload = () => { if (!f || !f.isConnected) return; const v = document.createElement("i"); v.className = "mv"; v.style.backgroundImage = `url(${i.src})`; f.replaceWith(v); }; i.src = `play/emo/f-${m.kid}-${m.n}.webp?v=1`; } /* 이모티콘은 움직이는 그림으로 */ tm = setTimeout(() => { e.hidden = true; }, 3200); };
  const hear = (m, own) => { /* own: 게임 안에서 말풍선으로 보여 줬다 */
    const near = LG.scrollHeight - LG.scrollTop - LG.clientHeight < 60, last = LG.lastElementChild, same = last && last.who === m.id, li = document.createElement("li"); li.who = m.id; li.className = (m.me ? "me" : "") + (same ? " same" : ""); li.innerHTML = `${m.me ? "" : `${P.face(m.kid, m.face)}<b>${esc(m.nick)}</b>`}<p>${esc(m.t)}</p>`; LG.append(li); while (LG.children.length > 80) LG.firstElementChild.remove(); if (near || m.me) end0();
    if (m.me) return; if (!open0() && !own) { count(unread + 1); toast(m); } if (!busy0()) P.sound("pop");
  };
  const send = t => { if (!room) return false; const no = room.chat(t); $("#cerr").textContent = NO[no] || ""; if (no && no !== "none") P.sound("bad"); return !no; };
  const hush = () => { LG.replaceChildren(); IN.value = ""; $("#cerr").textContent = ""; count(0); toast(); shutUp = false; CB.hidden = true; };
  $("#cbtn").addEventListener("click", () => { const o = BX.hidden; fold(!o, true); if (o && matchMedia("(hover:hover)").matches) IN.focus(); }); $("#cx").addEventListener("click", () => { fold(true, true); $("#cbtn").focus(); });
  $("#quick").addEventListener("click", e => { const b = e.target.closest("button"); if (b) send(b.textContent); });
  $("#cform").addEventListener("submit", e => { e.preventDefault(); if (send(IN.value)) { IN.value = ""; setTimeout(() => { if (IN.value.length < 2) IN.value = ""; }); /* 한글을 조합하다 엔터를 치면 마지막 글자가 남는 기기가 있다 */ } });
  IN.addEventListener("input", () => { $("#cerr").textContent = ""; }); wide.addEventListener("change", () => dock());
  /* 휴대폰 자판이 올라와도 창이 가리지 않게 */
  const tall = () => { document.documentElement.style.setProperty("--vh", Math.round(window.visualViewport ? visualViewport.height : innerHeight) + "px"); CB.classList.toggle("tiny", (window.visualViewport ? visualViewport.height : innerHeight) < 430); }; tall(); if (window.visualViewport) visualViewport.addEventListener("resize", () => { tall(); end0(); });
  new MutationObserver(() => dock()).observe(document.body, { childList: true }); /* 덮개가 뜨고 닫힐 때 */
  window.BT = { get room() { return room; }, get frame() { return frame; }, me };
})();
