/*
  쉬는 시간 게임들이 함께 쓰는 것: 시계, 덮개 화면(시작·멈춤·끝), 소리, 내 기록,
  그리고 웃긴 얼굴과 말풍선(맞음·틀림 표시, 재촉하는 코니).
  판 바깥의 응원단과 움직이는 배경은 play-crowd.js 가 맡고, 여기서는 무슨 일이 생겼는지만 알려 준다(P.tell).
  기록은 이 기기의 브라우저에만 남습니다. 이름을 묻거나 밖으로 보내지 않습니다.
*/
window.PLAY = (() => {
  const $ = s => document.querySelector(s), P = {}, KEY = "ccnoin.play.", mem = {}; /* mem: 저장이 막힌 브라우저에서 창을 닫을 때까지만 기억하는 곳 */
  const read = k => { if (k in mem) return mem[k]; try { return JSON.parse(localStorage.getItem(KEY + k)); } catch { return null; } };
  const write = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); delete mem[k]; } catch { mem[k] = v; } };
  const drop = k => { delete mem[k]; try { localStorage.removeItem(KEY + k); } catch { /* 저장이 막힌 브라우저 */ } };
  /* 2026년 12월에 난이도를 한 단계씩 올렸다. 예전 보통은 지금의 쉬움, 예전 어려움은 지금의 보통이라 기록을 한 번만 옮긴다.
     피하기는 규칙이 많이 바뀌어 새로 시작한다 */
  if (read("v") !== 2) {
    for (const g of ["docs", "spot"]) { const n = read(g), h = read(g + ".hard"); [g, g + ".easy", g + ".hard"].forEach(drop); if (n) write(g + ".easy", n); if (h) write(g, h); }
    ["dodge", "dodge.easy", "dodge.hard"].forEach(drop); write("v", 2);
  }
  P.read = read; P.write = write; P.n = v => Math.round(v).toLocaleString("ko-KR");
  /* 난이도: 최고 점수는 난이도마다 따로 남긴다. 보통은 난이도 없이 게임 이름 그대로 */
  P.LEVELS = { easy: "쉬움", normal: "보통", hard: "어려움" }; P.key = (id, lv = "normal") => lv === "normal" ? id : `${id}.${lv}`;
  P.best = (id, lv) => { const r = read(P.key(id, lv)); return r && Number.isFinite(r.best) ? r.best : null; };
  P.record = (game, score, lv) => {
    const id = P.key(game, lv), old = read(id) || {}, before = Number.isFinite(old.best) ? old.best : null, up = before === null || score > before;
    write(id, { best: up ? score : before, plays: (old.plays || 0) + 1 }); return { before, up };
  };

  /* 오래된 브라우저: 둥근 네모를 못 그리면 네모로 그린다 */
  if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };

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
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== "running") ac.resume();
      const t = ac.currentTime, [type, f0, f1, len, vol] = { stamp: ["triangle", 190, 60, .13, .5], good: ["sine", 660, 990, .16, .22], bad: ["square", 170, 110, .2, .1], tick: ["sine", 880, 880, .05, .14], end: ["sine", 520, 260, .5, .25], win: ["sine", 520, 1040, .5, .25], boss: ["sawtooth", 330, 150, .28, .12], pop: ["triangle", 420, 760, .09, .25], drop: ["triangle", 300, 90, .12, .4] }[kind];
      const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
    } catch { /* 소리가 안 나도 게임은 된다 */ }
  };

  /* 캐릭터 얼굴: play/faces.webp(웃긴 얼굴 14가지)와 play/faces2.webp(귀여운 얼굴 18가지). 세로로 디아·코니·루 */
  const KID = ["dia", "koni", "ru"], FACE = ["웃음", "미소", "의기양양", "별눈", "메롱", "배꼽웃음", "턱빠짐", "영혼가출", "눈물폭포", "삐침", "썩소", "화남", "버럭", "버럭눈"], MORE = ["사랑", "윙크", "하트보내기", "축하나팔", "콧노래", "번뜩", "궁금", "냠냠", "영차", "어질어질", "머쓱", "당황", "감동", "안도", "반가움", "결심", "신남", "비밀지킴"];
  const any = L => L[Math.floor(Math.random() * L.length)], at = (kid, face) => { const i = MORE.indexOf(face); return `--c:${i < 0 ? Math.max(0, FACE.indexOf(face)) : i};--r:${Math.max(0, KID.indexOf(kid))}${i < 0 ? "" : ";--n:18;background-image:url(play/faces2.webp)"}`; };
  P.any = any; P.KID = KID; P.FACE = FACE; P.at = at; P.kid = "dia"; /* kid: 아래 말풍선에서 말하는 캐릭터 */
  P.face = (kid, face, cls = "") => `<i class="fc ${cls}" style="${at(kid, face)}" aria-hidden="true"></i>`; ["", "2"].forEach(n => { new Image().src = `play/faces${n}.webp`; });
  /* 온몸 자세: play/pose-<묶음>-<캐릭터>.webp 한 장에 가로로 자세 넷(두 장씩 까딱까딱). all 은 모든 게임이 같이 쓰고, 나머지는 게임마다 하나씩 */
  const POSE = {all:  ["쌍엄지", "하트안기", "트로피받기", "박수", "쌍브이", "부채춤", "난타치기", "안아드리기", "양손인사", "화이팅", "폴짝", "마음전하기", "깜짝", "걱정", "땀닦기", "마음흐림", "감동눈물", "수줍어요", "미안해요", "마감시간"], docs:  ["결재도장", "서류나르기", "컴퓨터업무", "커피나르기", "아이디어", "업무도구함", "퍼즐맞추기", "체크하기"], spot:  ["사진찍어주기", "생각하기", "큰글씨로보기", "정답", "쉿", "셀카찍기", "그림그리기", "위쪽안내"], doze:  ["회의메모", "확성기", "장구치기", "텀블러쓰기", "커피내리기", "기타배우기", "노래교실", "강의하기"], pass:  ["체크하기", "결재도장", "신청서쓰기", "전화상담", "회원증보이기", "택배배달", "말_확인했어요", "정답"], lunch:  ["맛있게냠냠", "급식나누기", "도시락배달", "요리교실", "붕어빵", "팥빙수", "수박", "군고구마"], dodge:  ["퇴근길", "여행가방", "버스나들이", "자전거타기", "전화상담", "택배배달", "운전하기", "영화보기"]};
  P.POSE = POSE; P.poseAt = (kid, name, set, small) => { const s = POSE.all.includes(name) ? "all" : set, i = POSE[s].indexOf(name), rows = Math.ceil(POSE[s].length / 4); return { u: `play/pose-${s}-${kid}${small ? "-s" : ""}.webp`, c: i % 4 * 2, y: (i >> 2) / (rows - 1) * 100, z: rows * 100 }; };
  P.pose = (kid, name, cls = "", small = true) => { const p = P.poseAt(kid, name, "all", small); return `<i class="ps ${cls}" style="background-image:url(${p.u});--pc:${p.c};--py:${p.y}%;--pz:${p.z}%" aria-hidden="true"></i>`; };
  /* 화면 아래 캐릭터의 표정을 바꾼다. 잠깐 뒤에 웃는 얼굴로 돌아온다 */
  let rest = 0; const wear = f => document.querySelectorAll("[data-mas]").forEach(e => { e.style.cssText = at(e.dataset.mas || P.kid, f); });
  P.mood = (face, ms = 1500) => { clearTimeout(rest); wear(face); document.querySelectorAll("[data-mas]").forEach(e => { e.classList.remove("hop"); void e.offsetWidth; e.classList.add("hop"); }); rest = setTimeout(() => wear(P.calm || "미소"), ms); };
  /* 판 바깥(play-crowd.js)에 알리기: hit 맞음(n 연속), miss 틀림, sec 남은 초, boss 소리치기 … */
  P.tell = (k, d) => P.crowd ? P.crowd(k, d) : undefined; P.hit = (n = 0, o) => P.tell("hit", { n, ...o });
  /* 판(여러 개면 모두 감싸는 네모)이 .stage 안에서 어디인지: [왼쪽, 위, 오른쪽, 아래] */
  P.box = (...L) => { const s = $(".stage").getBoundingClientRect(), r = L.map(e => e.getBoundingClientRect()); return [Math.min(...r.map(b => b.left)) - s.left, Math.min(...r.map(b => b.top)) - s.top, Math.max(...r.map(b => b.right)) - s.left, Math.max(...r.map(b => b.bottom)) - s.top]; };
  /* 판 위에 잠깐 나왔다 사라지는 것들 */
  const layer = () => { const s = $(".stage"); let l = s.querySelector(".fx"); if (!l) { l = document.createElement("div"); l.className = "fx"; l.setAttribute("aria-hidden", "true"); s.append(l); } return l; };
  const put = (html, ms, max = 6) => { const l = layer(), d = document.createElement("div"); d.innerHTML = html; const e = d.firstElementChild; l.append(e); while (l.childElementCount > max) l.firstElementChild.remove(); setTimeout(() => e.remove(), ms); return e; };
  /* x, y: 판(.stage) 안의 자리. ok: 동그라미 또는 엑스. text: 말풍선, face: 얼굴 */
  P.mark = (x, y, ok) => put(`<i class="${ok ? "yes" : "nope"}" style="left:${x}px;top:${y}px"></i>`, 620);
  P.say = (x, y, text, face, { kid = any(KID), bad = false } = {}) => {
    const s = $(".stage"), e = put(`<div class="pop${bad ? " bad" : ""}">${face ? P.face(kid, face) : ""}<b>${text}</b></div>`, 900, 5); /* face 가 없으면 말풍선만 */
    const half = Math.max(face ? 34 : 0, e.lastElementChild.offsetWidth / 2) + 5, w = s.clientWidth; e.style.left = Math.max(half, Math.min(w - half, x)) + "px"; e.style.top = Math.max(face ? 86 : 46, Math.min(s.clientHeight - 6, y)) + "px"; return e; /* 화면 밖으로 나가지 않게 */
  };
  P.plus = (x, y, text) => put(`<b class="plus" style="left:${x}px;top:${y}px">${text}</b>`, 700, 8); /* 떠오르는 점수 */
  const HIT = ["딩동댕!", "좋아!", "나이스!", "최고야!", "바로 그거!"], GLAD = P.GLAD = ["웃음", "별눈", "의기양양", "배꼽웃음", "윙크", "신남", "사랑", "하트보내기", "반가움", "축하나팔"], SORRY = P.SORRY = ["턱빠짐", "삐침", "눈물폭포", "썩소", "당황", "머쓱", "어질어질"];
  /* 맞았을 때와 틀렸을 때: 표시 하나, 얼굴 하나, 말 한마디 */
  P.good = (x, y, text, loud = true) => { P.mark(x, y, true); P.mood(any(GLAD)); if (loud) P.say(x, y - 14, text || any(HIT), any(GLAD)); };
  /* 판 위에는 작은 엑스만 남긴다(그림을 가리거나 누르기를 막지 않게). 놀라는 것은 판 바깥 응원단과 아래 얼굴. text: 응원단이 할 말 */
  P.bad = (x, y, text) => { P.tell("miss", text); P.mark(x, y, false); P.mood(any(SORRY)); };
  /* 시간이 얼마 안 남으면 코니가 아래에서 불쑥 나와 재촉한다(코니로 놀 때는 루). 숫자는 남은 초 */
  const LINE = { 20: ["서둘러요, 서둘러!!", "어서 어서!!", "힘내요, 힘!!"], 15: ["어서 어서!!", "눈 크게 뜨고!!"], 30: ["벌써 반 왔어요!!", "더 쌓아요, 더!!"], 12: ["어서 찾아요!!", "조금 남았어요!!"], 10: ["빨리 빨리!!", "조금만 더!!", "할 수 있어요!!"], 5: ["으아아, 힘내요!!", "끝까지 화이팅!!", "아자아자!!"] };
  let boss = null, told = new Set(), prev = 1e9; const hush = () => { if (boss) boss.remove(); boss = null; delete document.body.dataset.boss; };
  P.boss = (text, ms = 1700) => {
    if (P.tell("boss", { text, ms })) { P.sound("boss"); return null; } /* 양옆이 넓으면 응원단이 확성기로 소리친다 */ if (boss) boss.remove(); const who = P.kid === "koni" ? "ru" : "koni", b = document.createElement("div"); b.className = "boss"; b.style.setProperty("--h", ($(".mas") || b).offsetHeight + "px"); document.body.dataset.boss = who; b.setAttribute("aria-hidden", "true"); b.innerHTML = `${P.face(who, any(["버럭", "버럭눈", "화남"]))}<b>${text}</b>`; document.body.append(b); boss = b; P.sound("boss"); setTimeout(() => { b.remove(); if (boss === b) hush(); }, ms); return b;
  };
  P.hurry = (sec, when = [20, 10, 5]) => { /* 남은 초가 늘 때(새 그림)는 다시 재촉할 수 있게 */ /* 틀려서 몇 초가 한꺼번에 깎여도 그 초를 지났으면 재촉한다 */ const k = when.filter(w => sec > 0 && sec <= w && prev > w && !told.has(w)).pop(); prev = sec; document.body.classList.toggle("panic", sec > 0 && sec <= 10); P.tell("sec", sec); if (k) { when.forEach(w => { if (w >= k) told.add(w); }); P.boss(any(LINE[k])); } };
  P.fine = (left, ms) => Math.max(0, Math.min(ms, left - 1000)); /* 틀려서 깎는 시간. 그 한 번으로 판이 끝나 버리지 않게 1초는 남긴다 */
  P.calmDown = () => { told = new Set(); prev = 1e9; document.body.classList.remove("panic"); hush(); P.tell("calm"); };

  /* 덮개 화면 */
  let cover = null;
  P.uncover = () => { if (cover) cover.remove(); cover = null; };
  /* hold: 이만큼(ms) 지나야 단추가 눌린다. 끝나는 순간 누르던 손이 결과를 넘기지 않게 */
  P.cover = (html, on = {}, cls = "", hold = 0) => {
    P.uncover(); hush(); cover = document.createElement("section"); cover.className = "cover " + cls; cover.innerHTML = `<div class="in">${html}</div>`;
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
    rec(): 기록을 따로 남길 때의 이름(한 그림만 연습하기). 이때는 순위에 올리지 않는다
  */
  P.flow = game => {
    let state = "ready", cancel = null, back = false; /* back: 멈췄다가 이어서 셋을 세는 중 */
    const ask = new URLSearchParams(location.search).get("lv"), saved = P.read("lv." + game.id), rec = () => game.rec && game.rec() || game.id; let lv = [ask, saved].find(k => Object.keys(P.LEVELS).includes(k)) || "normal", played = lv; /* lv: 고른 난이도(다음 판), played: 지금 하는 판의 난이도 */
    const row = () => `<div class="lv" role="group" aria-label="난이도">${Object.entries(P.LEVELS).map(([k, t]) => `<button type="button" data-do="lv" data-lv="${k}" aria-pressed="${k === lv}">${t}</button>`).join("")}</div>`;
    const how = () => game.how(lv).map(h => `<li>${h}</li>`).join(""), mine = () => { const b = P.best(rec(), lv); return b === null ? `${P.LEVELS[lv]} 난이도는 처음이에요` : `${P.LEVELS[lv]} 최고 <b>${P.n(b)}점</b>`; };
    /* 난이도를 고르면 설명과 내 최고(시작 화면), 단추 글(끝 화면)만 바꾼다 */
    const level = b => {
      lv = b.dataset.lv; P.write("lv." + game.id, lv); cover.querySelectorAll("[data-lv]").forEach(x => x.setAttribute("aria-pressed", x === b)); const h = cover.querySelector(".how"), m = cover.querySelector(".mine"), g = cover.querySelector("[data-do=go]");
      if (h) h.innerHTML = how(); if (m) m.innerHTML = mine(); if (state === "end") g.textContent = lv === played ? "한 판 더" : `${P.LEVELS[lv]}으로 한 판`;
    };
    /* 시작 화면의 세 얼굴: 가운데가 크고 양옆이 빼꼼 */
    const cast = g => { const F = ["메롱", "별눈", "웃음", "의기양양", "윙크", "신남", "사랑", "하트보내기", "축하나팔", "콧노래", "반가움", "궁금", "결심", "냠냠"].sort(() => Math.random() - .5), [a, b, c] = F, k = g.kids || ["dia", "koni", "ru"]; /* 판마다 다른 얼굴 */ return `<div class="cast">${P.face(k[0], a)}${P.face(k[1], b, "mid")}${P.face(k[2], c)}</div>`; };
    const ready = () => {
      state = "ready";
      const art = window.ART && ART[game.id] && matchMedia("(min-width:960px) and (min-height:600px)").matches ? `<div class="art" aria-hidden="true"><svg viewBox="0 0 340 230">${ART[game.id][1]}</svg></div>` : "";
      P.calmDown(); P.cover(`${art}${cast(game)}<h1>${game.title}</h1>${row()}<ul class="how" aria-live="polite">${how()}</ul><p class="mine">${mine()}</p><div class="acts"><button class="btn primary" type="button" data-do="go">시작하기</button><a class="btn" href="play.html">다른 게임 고르기</a></div>${P.soundButton()}`, { go: begin, lv: level, snd: P.soundToggle }, art ? "first" : ""); P.tell("ready");
    };
    const begin = () => { if (state === "count" || state === "play") return; state = "count"; back = false; played = lv; P.calmDown(); document.querySelectorAll(".fx").forEach(l => l.replaceChildren()); P.tell("count"); game.prepare && game.prepare(lv); cancel = P.count(() => { state = "play"; P.tell("play"); game.start(); }); };
    const pause = why => {
      if (state !== "play") return; state = "pause"; game.pause(); P.tell("pause");
      P.cover(`<div class="cast one">${P.face(P.kid, why === "quit" ? any(["눈물폭포", "감동", "당황"]) : any(["궁금", "안도", "냠냠"]), "mid")}</div><h1>${why === "quit" ? "그만할까요?" : "잠깐 멈췄어요"}</h1><p>${why === "quit" ? "지금 그만하면 이번 판 점수는 남지 않아요." : "셋을 세고 다시 시작할게요."}</p><div class="acts"><button class="btn primary" type="button" data-do="on">이어서 하기</button><button class="btn" type="button" data-do="off">그만하기</button></div>`, { on: resume, off: () => { if (state !== "pause") return; game.stop(); ready(); } });
    };
    const resume = () => { if (state !== "pause") return; state = "count"; back = true; cancel = P.count(() => { state = "play"; P.tell("play"); game.resume(); }); };
    /* say: 결과 화면의 말풍선, mood: 그 얼굴 */
    const end = ({ score, title, lines = [], bad = false, copy, mood, say }) => {
      if (state !== "play") return; state = "end"; P.calmDown(); const r = P.record(rec(), score, played), L = P.LEVELS[played], zero = score <= 0, best = !bad && r.up && r.before !== null; /* 첫판은 신기록으로 치지 않는다 */
      P.sound(bad ? "end" : "win");
      const news = r.before === null ? `${L} 첫 기록이에요!` : r.up ? `${L} 최고보다 ${P.n(score - r.before)}점 올랐어요!` : score === r.before ? `${L} 최고 점수와 같아요!` : `${L} 최고까지 ${P.n(r.before - score)}점 남았어요`;
      const face = mood || (bad || zero ? any(["눈물폭포", "영혼가출", "어질어질", "머쓱"]) : best ? any(["별눈", "축하나팔", "사랑"]) : any(["의기양양", "웃음", "배꼽웃음", "윙크", "신남", "하트보내기"])), line = say || (zero ? any(["괜찮아, 다시 해 보자!", "몸 풀었으니까 이제 시작!", "한 판 더 하자, 응?"]) : bad ? any(["괜찮아, 한 번 더!", "아깝다! 또 하자!", "다음엔 될 거야!"]) : best ? any(["신기록이야!!", "우와, 최고야!!", "너무 잘했어!!"]) : r.before === null ? any(["첫판인데 잘했어!", "우와, 처음 맞아?", "좋아, 한 판 더!"]) : any(["잘했어!", "오늘도 화이팅!", "신기록까지 조금 남았어!", "멋지다! 한 판 더?"]));
      const body = bad || zero ? any(["마음흐림", "감동눈물", "화이팅", "걱정"]) : best ? any(["트로피받기", "하트안기", "안아드리기"]) : any(["쌍엄지", "쌍브이", "박수", "양손인사", "폴짝", "부채춤"]); /* 키 큰 화면은 온몸, 낮은 화면은 얼굴(play.css) */
      P.cover(`<div class="cast one">${P.face(P.kid, face, "mid")}${P.pose(P.kid, body)}<b class="talk">${line}</b></div><h1>${title}</h1><p class="big">${P.n(score)}</p><p><b>${news}</b></p>${lines.map(l => `<p>${l}</p>`).join("")}<div class="extra"></div>${row()}<div class="acts"><button class="btn primary" type="button" data-do="go">한 판 더</button><div class="two"><button class="btn" type="button" data-do="copy">결과 복사</button><a class="btn" href="play.html">다른 게임</a></div></div>`,
        { go: begin, lv: level, copy: b => P.copy(`쉬는 시간 게임, ${game.title}(${L})\n${copy || `${P.n(score)}점`}\n${P.link}`, b) }, bad ? "bad" : best ? "best" : "", 900);
      P.tell("end", { cover, bad: bad || zero, best });
      if (P.after && rec() === game.id) P.after({ id: game.id, title: game.title, lv: played, level: L, score, box: cover.querySelector(".extra") }); /* 순위에 올리기(play-rank.js) */
    };
    $("#quit").addEventListener("click", () => pause("quit"));
    document.addEventListener("visibilitychange", () => { if (!document.hidden) return; if (state === "play") pause("away"); else if (state === "count") { if (cancel) cancel(); if (back) { state = "play"; pause("away"); } else ready(); } });
    addEventListener("keydown", e => { if (e.key === "Escape") pause("quit"); });
    wear("미소"); ready(); return { ready, end, pause, mine: () => { const m = cover && cover.querySelector(".mine"); if (m) m.innerHTML = mine(); }, kids: () => game.kids || KID, get state() { return state; }, get level() { return state === "ready" ? lv : played; } };
  };
  return P;
})();
