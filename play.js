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
  /* 2026년 12월 26일에 난이도를 한 단계씩 다시 내렸다: 예전 쉬움은 지금의 보통, 예전 보통은 지금의 어려움. 피하기는 버틴 시간으로, 도장은 새 서류로, 도시락은 멀리서 오게 바뀌어 새로 시작한다 */
  /* 끝낸 표시는 따로 적는다(v3). v 를 3으로 바꾸면 브라우저에 남아 있던 옛 화면이 새 기록을 다시 옮겨 버린다 */
  if (read("v3") !== true) {
    const more = (a, b) => !a ? b : !b ? a : (Number(b.best) || 0) > (Number(a.best) || 0) ? b : a;
    for (const g of ["docs", "spot", "doze", "spotOne"]) { const e = read(g + ".easy"), n = read(g), h = more(n, read(g + ".hard")); [g, g + ".easy", g + ".hard"].forEach(drop); if (e) write(g, e); if (h) write(g + ".hard", h); }
    ["dodge", "pass", "lunch"].forEach(g => [g, g + ".easy", g + ".hard"].forEach(drop)); write("v3", true);
  }
  /* 2026년 12월 28일: 퇴근길은 집에서 끝나지 않고 훨씬 빨라졌고, 도시락 탑은 한 번만 떨어뜨려도 끝난다. 둘 다 새로 시작한다 */
  if (read("v4") !== true) { ["dodge", "lunch"].forEach(g => [g, g + ".easy", g + ".hard"].forEach(drop)); ["easy", "normal", "hard"].forEach(l => drop("lunchTop." + l)); write("v4", true); }
  /* 같은 날: 한 판이 짧아져서(퇴근길만 그대로) 예전 점수와 견줄 수 없다. 모두 새로 시작하고, 없어진 게임의 기록도 지운다 */
  if (read("v5") !== true) { ["docs", "spot", "doze", "pass", "lunch", "bung", "bus", "box", "bite"].forEach(g => [g, g + ".easy", g + ".hard"].forEach(drop)); ["easy", "normal", "hard"].forEach(l => drop("lunchTop." + l)); write("v5", true); }
  P.read = read; P.write = write; P.n = v => Math.round(v).toLocaleString("ko-KR");
  /* 난이도: 최고 점수는 난이도마다 따로 남긴다. 보통은 난이도 없이 게임 이름 그대로 */
  /* 오래 버티기 게임은 점수 대신 버틴 시간(0.1초 단위)을 적는다 */
  P.TIMED = ["dodge"]; P.show = (id, v) => P.TIMED.includes(id) ? v >= 600 ? `${Math.floor(v / 600)}분 ${(v % 600 / 10).toFixed(1)}초` : (v / 10).toFixed(1) + "초" : P.n(v); P.unit = (id, v) => P.TIMED.includes(id) ? P.show(id, v) : P.n(v) + "점"; P.levels = id => P.TIMED.includes(id) ? ["normal"] : ["easy", "normal", "hard"];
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

  /* 소리(play-sound.js): 사무실이라 처음 한 번은 물어보고, 그다음부터는 고른 대로 */
  const SN = window.SND, snd = () => !!read("sound"); P.sound = (k, n) => { if (SN) SN.play(k, n); }; if (SN) SN.set(snd());

  /* 캐릭터 얼굴: play/faces.webp(웃긴 얼굴 14가지)와 play/faces2.webp(귀여운 얼굴 18가지). 세로로 디아·코니·루 */
  const KID = ["dia", "koni", "ru"], FACE = ["웃음", "미소", "의기양양", "별눈", "메롱", "배꼽웃음", "턱빠짐", "영혼가출", "눈물폭포", "삐침", "썩소", "화남", "버럭", "버럭눈"], MORE = ["사랑", "윙크", "하트보내기", "축하나팔", "콧노래", "번뜩", "궁금", "냠냠", "영차", "어질어질", "머쓱", "당황", "감동", "안도", "반가움", "결심", "신남", "비밀지킴"];
  const any = L => L[Math.floor(Math.random() * L.length)], at = (kid, face) => { const i = MORE.indexOf(face); return `--c:${i < 0 ? Math.max(0, FACE.indexOf(face)) : i};--r:${Math.max(0, KID.indexOf(kid))}${i < 0 ? "" : ";--n:18;background-image:url(play/faces2.webp?v=6)"}`; };
  /* 배틀 한판(play-battle.html): 게임이 그 화면 안의 틀에서 열리면 문제 번호, 시작, 끝을 바깥이 정한다. 기록과 순위에는 남기지 않는다 */
  const duel = P.duel = (() => { try { return window.parent !== window && /[?&]battle\b/.test(location.search) && window.parent.BATTLE || null; } catch { return null; } })();
  if (duel) { const s = document.createElement("script"); s.src = "play-rival.js?v=6"; document.head.append(s); const e = document.createElement("script"); e.src = "play-emo.js?v=2"; document.head.append(e); } /* 상대방 화면 */
  /* 내 그림판만 작게 줄여 상대에게 보낼 그림으로. 판이 그림판이 아닌 게임은 PLAY.mini({w, h, draw})로 따로 그린다. 그리는 데 오래 걸리는 기기는 네 번에 한 번, 그래도 버거우면 여덟 번에 한 번만 */
  let film = null, wk = null, heavy = 0, skip = 0, last0 = "", busy0 = 0; const MIME = "image/jpeg", got = u => { last0 = u; busy0 = 0; };
  /* 그림판을 글자로 바꾸는 일은 옆 일꾼(play-shot.js)이 한다. 그래픽 칩을 기다리는 시간이 게임 화면을 붙잡지 않는다. 일꾼을 못 쓰는 기기는 전처럼 */
  const crew = () => { if (wk === null) try { if (!window.OffscreenCanvas) throw 0; wk = new Worker("play-shot.js?v=1"); wk.onmessage = e => { if (e.data) got(e.data); else { wk = false; busy0 = 0; } }; wk.onerror = () => { wk = false; busy0 = 0; }; } catch { wk = false; } return wk; };
  P.shot = big => {
    if (!duel || heavy > 8 || document.hidden) return ""; const sendNow = last0; last0 = ""; const t0 = performance.now(); if (busy0 && t0 - busy0 < 3000 || skip-- > 0) return sendNow; const m = P.mini && P.mini(), st = $(".stage"), b = m ? [0, 0, m.w, m.h] : P.board && P.board(); if (!b) return sendNow; const w = b[2] - b[0], h = b[3] - b[1]; if (!(w > 20 && h > 20)) return sendNow;
    const S = big ? 300 : 176, k = Math.min(S / w, S / h), W = Math.round(w * k), H = Math.round(h * k), far = !m && crew(); if (!film || film.far !== !!far) { film = far ? new OffscreenCanvas(W, H) : document.createElement("canvas"); film.far = !!far; film.g = film.getContext("2d", m ? { willReadFrequently: true } : undefined); /* 따로 그리는 그림은 그래픽 칩을 거치지 않는다 */ }
    if (film.width !== W || film.height !== H) { film.width = W; film.height = H; } const g = film.g; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#fff3dc"; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = "medium";
    try { if (m) { g.scale(k, k); m.draw(g); } else { const s = st.getBoundingClientRect(); st.querySelectorAll("canvas").forEach(c => { const r = c.getBoundingClientRect(); if (r.width > 20 && c.width) g.drawImage(c, (r.left - s.left - b[0]) * k, (r.top - s.top - b[1]) * k, r.width * k, r.height * k); }); } busy0 = t0;
      if (far) { const p = film.transferToImageBitmap(); wk.postMessage({ p, t: MIME }, [p]); } else film.toBlob(f => { if (!f) { busy0 = 0; return; } const R = new FileReader(); R.onload = () => got(String(R.result)); R.onerror = () => { busy0 = 0; }; R.readAsDataURL(f); }, MIME, .42); } catch { heavy = 9; return ""; }
    const ms = P.shotMs = performance.now() - t0; if (ms > 16) { heavy = Math.min(8, heavy + 1); skip = heavy > 3 ? 7 : 3; } else if (heavy) heavy = Math.max(0, heavy - .5); return sendNow;
  };
  P.seed = () => duel ? duel.seed >>> 0 : (Math.random() * 4294967296) >>> 0;
  P.rnd = () => { if (!duel) return Math.random; let a = duel.seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  P.any = any; P.KID = KID; P.FACE = FACE; P.MOREF = MORE; P.at = at; P.kid = "dia"; /* kid: 아래 말풍선에서 말하는 캐릭터 */
  P.face = (kid, face, cls = "") => `<i class="fc ${cls}" style="${at(kid, face)}" aria-hidden="true"></i>`; ["", "2"].forEach(n => { new Image().src = `play/faces${n}.webp?v=6`; });
  /* 온몸 자세: play/pose-<묶음>-<캐릭터>.webp 한 장에 가로로 자세 넷(두 장씩 까딱까딱), 세로로 여러 줄. all 은 모든 게임이 같이 쓰고, 나머지는 게임마다 하나씩 */
  const POSE = {all:  ["쌍엄지", "하트안기", "트로피받기", "박수", "쌍브이", "부채춤", "난타치기", "안아드리기", "양손인사", "화이팅", "폴짝", "마음전하기", "깜짝", "걱정", "땀닦기", "마음흐림", "감동눈물", "수줍어요", "미안해요", "마감시간"], spot:  ["사진찍어주기", "생각하기", "큰글씨로보기", "정답", "쉿", "셀카찍기", "그림그리기", "위쪽안내", "벽화그리기", "작품전시", "꽃꽂이", "도예교실"], doze:  ["회의메모", "확성기", "장구치기", "텀블러쓰기", "커피내리기", "기타배우기", "노래교실", "강의하기", "사회보기", "옆구리체조", "훌라후프", "책읽기"], pass:  ["체크하기", "결재도장", "신청서쓰기", "전화상담", "회원증보이기", "택배배달", "말_확인했어요", "정답", "접수창구", "묻고답하기", "상담기록", "안전점검"], lunch:  ["맛있게냠냠", "급식나누기", "도시락배달", "요리교실", "붕어빵", "팥빙수", "수박", "군고구마", "채소썰기", "도시락전하기", "반찬나눔", "김장나눔"], dodge:  ["퇴근길", "여행가방", "버스나들이", "자전거타기", "전화상담", "택배배달", "운전하기", "영화보기", "파크골프", "달리기", "물놀이", "노르딕걷기"]};
  P.POSE = POSE; P.poseAt = (kid, name, set, small) => { const s = POSE.all.includes(name) ? "all" : { bung: "lunch", bus: "dodge", box: "pass" }[set] || set, i = POSE[s].indexOf(name), rows = Math.ceil(POSE[s].length / 4); return { u: `play/pose-${s}-${kid}${small ? "-s" : ""}.webp?v=6`, c: i % 4 * 2, y: (i >> 2) / (rows - 1) * 100, z: rows * 100 }; };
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
  const LINE = { 10: ["어서어서!!", "빨리빨리!!", "조금만 더!!", "10초 남았다!!"] };
  let boss = null, told = new Set(), prev = 1e9; const hush = () => { if (boss) boss.remove(); boss = null; delete document.body.dataset.boss; };
  P.boss = (text, ms = 1700) => {
    if (P.tell("boss", { text, ms })) { P.sound("boss"); return null; } /* 양옆이 넓으면 응원단이 확성기로 소리친다 */ if (boss) boss.remove(); const who = P.kid === "koni" ? "ru" : "koni", b = document.createElement("div"); b.className = "boss"; b.style.setProperty("--h", ($(".mas") || b).offsetHeight + "px"); document.body.dataset.boss = who; b.setAttribute("aria-hidden", "true"); b.innerHTML = `${P.face(who, any(["버럭", "버럭눈", "화남"]))}<b>${text}</b>`; document.body.append(b); boss = b; P.sound("boss"); setTimeout(() => { b.remove(); if (boss === b) hush(); }, ms); return b;
  };
  P.hurry = (sec, when = [10]) => { /* 남은 초가 늘 때(새 그림)는 다시 재촉할 수 있게 */ /* 틀려서 몇 초가 한꺼번에 깎여도 그 초를 지났으면 재촉한다 */ const k = when.filter(w => sec > 0 && sec <= w && prev > w && !told.has(w)).pop(); prev = sec; document.body.classList.toggle("panic", sec > 0 && sec <= 10); if (SN) SN.heat(1 - sec / (P.total || 60), sec > 0 && sec <= 10); P.tell("sec", sec); if (k) { when.forEach(w => { if (w >= k) told.add(w); }); if (P.nag) P.nag(); else P.boss(any(LINE[k])); } }; /* P.nag: 코니가 이미 화면에 있는 게임(몰래 한 입)은 따로 알린다 */
  /* 실수로 시간이 줄었을 때: 위쪽 시계가 빨갛게 움찔, 그 자리에 -2초 */
  P.ouch = () => { const e = $("#time"); if (e && e.animate) e.animate(matchMedia("(prefers-reduced-motion:reduce)").matches ? [{ color: "#d6341f" }, { color: "#d6341f" }] : [{ scale: 1.22, color: "#d6341f" }, { scale: 1.22, color: "#d6341f", offset: .35 }, { scale: 1 }], { duration: 620, easing: "ease-out" }); };
  P.cut = (x, y, sec) => { if (sec < 1) return ""; const s = `-${Math.round(sec)}초`; P.plus(x, y, s); P.ouch(); return s; };
  /* 시간을 벌어 주는 시계(붕어빵, 송영차, 졸지 마, 도장 쾅, 도시락 탑). clock: 캔버스에 그리기, CLOCK: 글 화면에 넣는 그림, more: +5초 */
  P.clock = (g, x, y, r) => { const L = "#4a2c17", c = (a, b, q, f) => { g.beginPath(); g.arc(x + a * r, y + b * r, q * r, 0, Math.PI * 2); g.fillStyle = f; g.fill(); g.stroke(); }; g.save(); g.strokeStyle = L; g.lineWidth = Math.max(2, r * .17); g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(x - r * .55, y + r * .7); g.lineTo(x - r * .8, y + r * 1.05); g.moveTo(x + r * .55, y + r * .7); g.lineTo(x + r * .8, y + r * 1.05); g.stroke(); c(-.62, -.78, .34, "#ffd23f"); c(.62, -.78, .34, "#ffd23f"); c(0, 0, .92, "#2fae62"); c(0, 0, .64, "#fff"); g.beginPath(); g.moveTo(x, y - r * .4); g.lineTo(x, y); g.lineTo(x + r * .3, y + r * .14); g.stroke(); g.restore(); };
  P.CLOCK = '<svg viewBox="-13 -13 26 26" aria-hidden="true"><g stroke="#4a2c17" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M-6 8l-3 3.6M6 8l3 3.6"/><circle cx="-6.6" cy="-8" r="3.6" fill="#ffd23f"/><circle cx="6.6" cy="-8" r="3.6" fill="#ffd23f"/><circle r="9.8" fill="#2fae62"/><circle r="6.8" fill="#fff"/><path d="M0-4.2V0l3.2 1.5" fill="none"/></g></svg>';
  P.more = (x, y, sec) => { P.plus(x, y, `+${sec}초`); P.sound("green"); const e = $("#time"); if (e && e.animate) e.animate(matchMedia("(prefers-reduced-motion:reduce)").matches ? [{ color: "#1f7a3d" }, { color: "#1f7a3d" }] : [{ scale: 1.35, color: "#1f7a3d" }, { scale: 1.35, color: "#1f7a3d", offset: .4 }, { scale: 1 }], { duration: 800, easing: "ease-out" }); };
  P.fine = (left, ms) => Math.max(0, Math.min(ms, left - 1000)); /* 틀려서 깎는 시간. 그 한 번으로 판이 끝나 버리지 않게 1초는 남긴다 */
  P.calmDown = keep => { if (SN) keep ? SN.heat(0) : SN.stop(); /* keep: 노래는 그대로 두고 다시 천천히 */ told = new Set(); prev = 1e9; document.body.classList.remove("panic"); hush(); P.tell("calm"); };

  /* 덮개 화면 */
  let cover = null;
  P.uncover = () => { if (cover) cover.remove(); cover = null; };
  /* hold: 이만큼(ms) 지나야 단추가 눌린다. 끝나는 순간 누르던 손이 결과를 넘기지 않게 */
  P.cover = (html, on = {}, cls = "", hold = 0) => {
    P.uncover(); hush(); cover = document.createElement("section"); cover.className = "cover " + cls; cover.innerHTML = `<div class="in">${html}</div>`;
    let from = performance.now() + hold; const most = from + 1600; cover.addEventListener("click", e => { if (performance.now() < from) { e.preventDefault(); return; } const b = e.target.closest("[data-do]"); if (!b) return; const f = on[b.dataset.do]; if (f) f(b); });
    document.body.append(cover); if (hold) { const it = cover, more = () => { const t = performance.now(); if (t < from) from = Math.min(most, Math.max(from, t + 450)); }, free = () => { const d = from - performance.now(); if (d > 0) setTimeout(free, d); else it.classList.remove("hold"); }; it.classList.add("hold"); free();
      /* 게임하던 손이 아직 두드리고 있으면 조금 더 기다린다(길어야 1.6초 더). 누르고 있는 글쇠는 뗄 때까지 치지 않는다 */
      it.addEventListener("pointerdown", more); it.addEventListener("keydown", e => { if (e.target.closest && e.target.closest("input") || e.key !== " " && e.key !== "Enter") return; if (e.repeat || performance.now() < from) { e.preventDefault(); more(); } }); } const b = cover.querySelector(".primary"); if (b) b.focus({ preventScroll: true }); return cover;
  };
  const SPK = v => `<svg viewBox="0 0 32 28" width="26" height="23" aria-hidden="true"><path d="M3 10h6l8-7v22l-8-7H3z" fill="currentColor"/>${v ? '<path d="M21 9q4 5 0 10M25 5q7 9 0 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>' : '<path d="M4 25L28 3" stroke="#fffdf6" stroke-width="8"/><path d="M4 25L28 3" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>'}</svg>`;
  /* ── 전체 화면 ── 창 테두리와 주소창을 걷는다. 배틀에서는 게임 틀이 아니라 바깥 화면째 키워 채팅과 상대 화면이 그대로 남는다. 안 되는 기기(아이폰)에는 단추가 없다 */
  const FD = (() => { try { if (parent !== window && parent.document) return parent.document; } catch {} return document; })(), FS = v => `<svg viewBox="0 0 28 28" width="23" height="23" aria-hidden="true"><path d="${v ? "M10 3v7H3M18 3v7h7M10 25v-7H3M18 25v-7h7" : "M3 10V3h7M18 3h7v7M25 18v7h-7M10 25H3v-7"}" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  P.full = { can: !!(FD.fullscreenEnabled && FD.documentElement.requestFullscreen), get on() { return !!FD.fullscreenElement; }, toggle() { const r = P.full.on ? FD.exitFullscreen() : FD.documentElement.requestFullscreen({ navigationUI: "hide" }); if (r && r.catch) r.catch(() => {}); } };
  P.fullShow = () => { const v = P.full.on, t = v ? "전체 화면 끄기" : "전체 화면"; document.querySelectorAll("[data-fs]").forEach(b => { b.hidden = !P.full.can; if (b.classList.contains("fs")) { b.innerHTML = FS(v); b.setAttribute("aria-label", t); b.title = t; } else b.textContent = t; }); };
  if (P.full.can) { FD.addEventListener("fullscreenchange", P.fullShow); addEventListener("pagehide", () => FD.removeEventListener("fullscreenchange", P.fullShow));
    document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-fs]"); if (b) { P.full.toggle(); b.blur(); } });
    /* Esc 는 전체 화면만 끈다. 하던 판이 끝나 버리지 않게 */ addEventListener("keydown", e => { if (e.key === "Escape" && P.full.on) { e.preventDefault(); e.stopImmediatePropagation(); P.full.toggle(); } }, true); }
  P.soundButton = () => `<button class="snd" type="button" data-do="snd">${snd() ? "소리 끄기" : "소리 켜기"}</button>`;
  P.setSound = v => { write("sound", v); if (SN) SN.set(v); document.querySelectorAll("[data-do=snd]").forEach(b => { b.textContent = v ? "소리 끄기" : "소리 켜기"; }); document.querySelectorAll(".spk:not(.fs)").forEach(b => { b.innerHTML = SPK(v); b.setAttribute("aria-label", v ? "소리 끄기" : "소리 켜기"); }); };
  P.soundToggle = () => { const v = !snd(); P.setSound(v); if (v) P.sound("good"); };
  /* 3, 2, 1. 돌려주는 함수를 부르면 취소된다 */
  P.count = done => {
    let n = 3, id; const note = P.note || "", show = () => { if (!n) { P.uncover(); P.sound("go"); done(); return; } P.cover(`<b aria-live="assertive">${n}</b>${note ? `<p class="yell">${note}</p>` : ""}`, {}, "count"); P.sound("count"); n--; id = setTimeout(show, 600); };
    show(); return () => clearTimeout(id);
  };
  P.copy = async (text, b, label = "결과 복사") => {
    let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch {
      const t = document.createElement("textarea"); t.value = text; t.style.cssText = "position:fixed;opacity:0"; document.body.append(t); t.select(); try { ok = document.execCommand("copy"); } catch { /* 아래에서 알린다 */ } t.remove();
    }
    b.textContent = ok ? "복사했어요" : "복사가 안 돼요"; setTimeout(() => { if (b.isConnected) b.textContent = label; }, 1800);
  };
  /* 직원에게 건네는 말. 아침, 점심, 퇴근 무렵, 금요일에는 그때 어울리는 말이 섞인다. 방금 한 말은 또 하지 않는다 */
  const CHEER = ["오늘의 퀘스트: 무사 퇴근!", "전화 응대 완료! 경험치 +100", "서류 보스 격파!", "물 한 잔! 체력 +10", "어르신 미소에 힘 충전!", "반려? 목숨 하나 더 있다!", "간식 발견! 체력 풀충전!", "방송길86 커피 장착 완료!", "할 일 하나 클리어!", "레벨 업까지 조금 남았다!", "옆자리 선생님과 파티 결성!", "행사 준비 스테이지 클리어!", "칼퇴 스킬 충전 중!", "기지개 발동! 방어력 +5", "오늘 폼 좋다! 신기록 각!", "콤보 가자! 손 풀었지?", "한 판 더! 이번엔 된다!", "오늘의 MVP 등장!", "친절 포인트 적립 완료!", "쉬는 시간 버프 발동!", "집중력 회복! 다시 출격!", "오늘도 클리어! 고생했다!"];
  let told0 = ""; const AGAIN = ["한 판 더! 이번엔 된다!", "물 한 잔! 체력 +10", "반려? 목숨 하나 더 있다!", "기지개 발동! 방어력 +5", "손 풀었으니 다시 출격!"]; /* 멈췄거나 진 판에서는 축하하는 말을 하지 않는다 */ P.cheer = (max = 99, low = false) => { if (low) { const m = any(AGAIN.filter(t => t !== told0)); told0 = m; return m; } const d = new Date(), h = d.getHours(), w = d.getDay(), L = CHEER.filter(t => !AGAIN.includes(t)), X = h < 10 ? ["출근 성공! 출석 보너스 +100"] : h >= 11 && h < 13 ? ["점심시간! 체력 회복 찬스!"] : h >= 13 && h < 15 ? ["졸음 몬스터 출현! 기지개 발동!"] : h >= 17 ? ["퇴근까지 마지막 스테이지!", "오늘 하루 클리어! 고생했다!"] : []; if (w === 1) X.push("월요일 출근 성공! 보너스 +500"); if (w === 5) X.push("금요일 도착! 다음 맵은 주말!"); const ok = A => A.filter(t => t !== told0 && t.length <= max), now = ok(X), all = ok(L), m = any(now.length && Math.random() < .35 ? now : all.length ? all : L); told0 = m; return m; };
  P.link = "https://ccnambunoin.github.io/ccnoin-tools/play.html";

  /*
    한 판의 흐름: ready → count → play ⇄ pause → end
    game = { id, title, how(난이도), face, prepare(난이도), start(), pause(), resume(), stop() }
    rec(): 기록을 따로 남길 때의 이름(한 그림만 연습하기). 이때는 순위에 올리지 않는다. board 가 참이면 그래도 올린다(카트: 어느 맵이든 같은 순위)
  */
  /* 어느 화면에서든 한 번에: 게임 고르기, 업무도구함 첫 화면 */
  const LINKS = `<a class="btn" href="play.html">게임 고르기</a><a class="btn" href="index.html">홈으로</a>`, NAV = `<div class="two">${LINKS}</div>`;
  P.flow = game => {
    let state = "ready", cancel = null, back = false; /* back: 멈췄다가 이어서 셋을 세는 중 */
    const ask = new URLSearchParams(location.search).get("lv"), saved = P.read("lv." + game.id), rec = () => game.rec && game.rec() || game.id; const solo = P.TIMED.includes(game.id); let lv = solo ? "normal" : [duel && duel.lv, ask, saved].find(k => Object.keys(P.LEVELS).includes(k)) || "normal", played = lv; /* lv: 고른 난이도(다음 판), played: 지금 하는 판의 난이도 */
    const N = v => P.show(game.id, v), L_ = k => solo ? "" : P.LEVELS[k] + " ";
    const row = () => solo ? "" : `<div class="lv" role="group" aria-label="난이도">${Object.entries(P.LEVELS).map(([k, t]) => `<button type="button" data-do="lv" data-lv="${k}" aria-pressed="${k === lv}">${t}</button>`).join("")}</div>`;
    const how = () => game.how(lv).map(h => `<li>${h}</li>`).join(""), mine = () => { const b = P.best(rec(), lv); return b === null ? `${solo ? "오늘이" : P.LEVELS[lv] + "은"} 첫 도전!` : `${solo ? "내 " : L_(lv)}최고 <b>${P.unit(game.id, b)}</b>`; }, king = () => P.king ? P.king(lv) : "", crown = () => { const k = cover && cover.querySelector(".king"); if (k) k.outerHTML = king(); }; /* king: 제목 오른쪽 아래 1등 이름표(play-rank.js) */
    /* 난이도를 고르면 설명과 내 최고(시작 화면), 단추 글(끝 화면)만 바꾼다 */
    const level = b => {
      lv = b.dataset.lv; P.write("lv." + game.id, lv); if (P.ranks) P.ranks(lv); crown(); cover.querySelectorAll("[data-lv]").forEach(x => x.setAttribute("aria-pressed", x === b)); const h = cover.querySelector(".how"), m = cover.querySelector(".mine"), g = cover.querySelector("[data-do=go]");
      if (h) h.innerHTML = how(); if (m) m.innerHTML = mine(); if (state === "end") g.textContent = lv === played ? "한 판 더" : `${P.LEVELS[lv]}으로 한 판`;
    };
    /* 시작 화면의 세 얼굴: 가운데가 크고 양옆이 빼꼼 */
    const cast = g => { const F = ["메롱", "별눈", "웃음", "의기양양", "윙크", "신남", "사랑", "하트보내기", "축하나팔", "콧노래", "반가움", "궁금", "결심", "냠냠"].sort(() => Math.random() - .5), [a, b, c] = F, k = g.kids || ["dia", "koni", "ru"]; /* 판마다 다른 얼굴 */ return `<div class="cast">${P.face(k[0], a)}${P.face(k[1], b, "mid")}${P.face(k[2], c)}</div>`; };
    /* 배틀: 지금 점수를 바깥에 알리고, 끝나면 다른 사람을 기다린다 */
    let told = 0; const now = () => { const g = window.GAME && window.GAME.game; return g ? Math.max(0, Math.round(solo ? g.tenths : g.score) || 0) : 0; };
    const bye = `<div class="acts out"><button class="btn" type="button" data-do="out">나가기</button></div>`; let away = 0;
    const meet = () => { state = "ready"; P.calmDown(); P.cover(`${cast(game)}<div class="ttl"><h1>${game.title}</h1></div>${solo ? "" : `<p class="lvl">${duel.cup || P.LEVELS[lv]}</p>`}<ul class="how">${how()}</ul><p class="wait" role="status">선수 입장 중!</p>${bye}`, { out: () => duel.quit() }); P.tell("ready"); if (P.ranks) P.ranks(lv); };
    const over = ({ score, title, lines = [], bad = false, mood, say }) => {
      if (state === "end") return; state = "end"; clearInterval(told); P.calmDown(); P.sound(bad ? "end" : "win"); const v = Math.max(0, Math.round(score) || 0);
      P.cover(`<div class="cast one">${P.face(P.kid, mood || any(bad ? ["머쓱", "눈물폭포", "어질어질"] : ["별눈", "의기양양", "신남"]), "mid")}${P.pose(P.kid, any(bad ? ["걱정", "화이팅"] : ["쌍엄지", "쌍브이", "양손인사"]))}<b class="talk">${say || any(bad ? ["아깝다!", "다음 판이 있다!"] : ["나 좀 했다?", "이 정도면 1등?"])}</b></div><h1>${title}</h1><p class="big${solo ? " sec" : ""}">${N(v)}</p>${lines.slice(0, 1).map(l => `<p>${l}</p>`).join("")}<p class="wait" role="status">다른 선수 기다리는 중!</p>${bye}`, { out: () => duel.quit() }, bad ? "bad" : "", 700);
      P.tell("end", { cover, bad, best: false }); if (P.ranks) P.ranks(played, cover); if (P.watch) P.watch(cover); duel.done(v);
    };
    if (duel) { P.go = () => { if (state === "ready") begin(); }; P.halt = title => { if (state === "count") { if (cancel) cancel(); over({ score: 0, title, bad: true }); } else if (state === "play") { const v = now(); game.pause(); over({ score: v, title }); } }; }
    const ready = () => {
      if (duel) { meet(); return; }
      state = "ready";
      const art = window.ART && ART[game.id] && matchMedia("(min-width:960px) and (min-height:600px)").matches ? `<div class="art"><div class="shot" aria-hidden="true"><svg viewBox="0 0 340 230">${ART[game.id][1]}</svg></div><div class="rk5"></div></div>` : "";
      P.calmDown(); P.cover(`${art}${cast(game)}<div class="ttl"><h1>${game.title}</h1>${king()}</div>${row()}<ul class="how" aria-live="polite">${how()}</ul><p class="mine">${mine()}</p><div class="acts">${read("sound") === null && SN ? `<button class="btn primary" type="button" data-do="loud">소리 켜고 시작</button><button class="btn" type="button" data-do="mute">조용히 시작</button>` : `<button class="btn primary" type="button" data-do="go">시작하기</button>`}${NAV}</div>${read("sound") === null && SN ? "" : `<div class="opt">${P.soundButton()}${P.full.can ? `<button class="snd" type="button" data-fs>${P.full.on ? "전체 화면 끄기" : "전체 화면"}</button>` : ""}</div>`}`, { go: begin, lv: level, snd: P.soundToggle, loud: () => { P.setSound(true); begin(); }, mute: () => { P.setSound(false); begin(); } }, art ? "first" : ""); P.tell("ready"); if (P.ranks) P.ranks(lv, cover);
    };
    const begin = () => { if (state === "count" || state === "play") return; state = "count"; back = false; played = lv; if (P.ranks) P.ranks(played); /* 멈춤, 끝 화면의 온몸 그림을 미리 받아 둔다. 키 큰 화면에서만 쓴다(play.css 의 .cast .ps) */ if (matchMedia("(min-height:760px)").matches) { const i = P.early = new Image(); i.src = P.poseAt(P.kid, "양손인사", "all", true).u; i.decode().catch(() => {}); } P.calmDown(); document.querySelectorAll(".fx").forEach(l => l.replaceChildren()); P.tell("count"); game.prepare && game.prepare(lv); P.note = ""; cancel = P.count(() => { state = "play"; if (SN) SN.music(game.id); P.tell("play"); game.start(); if (duel) told = setInterval(() => { if (state === "play") duel.score(now()); }, 250); }); };
    const pause = why => {
      if (duel) { if (why === "quit") duel.quit(); return; } /* 배틀은 멈출 수 없다 */
      if (state !== "play") return; state = "pause"; if (SN) SN.hush(); game.pause(); P.tell("pause");
      P.cover(`<div class="cast one rest">${P.face(P.kid, why === "quit" ? any(["눈물폭포", "감동", "당황"]) : any(["궁금", "안도", "냠냠"]), "mid")}${P.pose(P.kid, why === "quit" ? any(["감동눈물", "걱정"]) : any(["양손인사", "화이팅"]))}</div><h1>${why === "quit" ? "그만할래?" : "일시 정지!"}</h1><p>${why === "quit" ? "이번 판 점수는 사라진다!" : "3, 2, 1 세고 다시 출발!"}</p><p class="yell">${P.cheer(99, true)}</p><div class="acts"><button class="btn primary" type="button" data-do="on">이어서 하기</button><button class="btn" type="button" data-do="off">그만하기</button>${NAV}</div>`, { on: resume, off: () => { if (state !== "pause") return; if (SN) SN.stop(); game.stop(); ready(); } });
    };
    const resume = () => { if (state !== "pause") return; state = "count"; back = true; cancel = P.count(() => { state = "play"; if (SN) SN.again(); P.tell("play"); game.resume(); }); };
    /* say: 결과 화면의 말풍선, mood: 그 얼굴 */
    const end = ({ score, title, lines = [], bad = false, copy, mood, say, yell }) => {
      if (state !== "play") return; if (duel) { over({ score, title, lines, bad, mood, say }); return; } state = "end"; P.calmDown(); if (game.board && rec() !== game.id) P.record(game.id, score, played); const r = P.record(rec(), score, played), L = P.LEVELS[played], zero = score <= 0, best = !bad && r.up && r.before !== null; /* 첫판은 신기록으로 치지 않는다 */
      P.sound(bad ? "end" : "win");
      const M = solo ? "내" : L, news = !score && !solo ? "몸 풀기 끝! 이제 진짜 한 판!" : r.before === null ? `${solo ? "내" : L} 첫 기록 달성!` : r.up ? `${M} 최고보다 ${solo ? N(score - r.before) + " 더 버텼다!" : P.n(score - r.before) + "점 올랐다!"}` : score === r.before ? `${M} 최고 기록이랑 동점!` : `${M} 최고까지 ${P.unit(game.id, r.before - score)} 남았다!`;
      const face = mood || (bad || zero ? any(["눈물폭포", "영혼가출", "어질어질", "머쓱"]) : best ? any(["별눈", "축하나팔", "사랑"]) : any(["의기양양", "웃음", "배꼽웃음", "윙크", "신남", "하트보내기"])), line = say || (zero ? any(["괜찮아, 다시 해 보자!", "몸 풀었으니까 이제 시작!", "한 판 더 하자, 응?"]) : bad ? any(["괜찮아, 한 번 더!", "아깝다! 또 하자!", "다음엔 될 거야!"]) : best ? any(["신기록이야!!", "우와, 최고야!!", "너무 잘했어!!"]) : r.before === null ? any(["첫판인데 잘했어!", "우와, 처음 맞아?", "좋아, 한 판 더!"]) : any(["잘했어!", "오늘도 화이팅!", "다음엔 신기록 가자!", "멋지다! 한 판 더?"]));
      const body = bad || zero ? any(["마음흐림", "감동눈물", "화이팅", "걱정"]) : best ? any(["트로피받기", "하트안기", "안아드리기"]) : any(["쌍엄지", "쌍브이", "박수", "양손인사", "폴짝", "부채춤"]); /* 키 큰 화면은 온몸, 낮은 화면은 얼굴(play.css) */
      P.cover(`<div class="cast one">${P.face(P.kid, face, "mid")}${P.pose(P.kid, body)}<b class="talk">${line}</b></div><h1>${title}</h1><p class="big${solo ? " sec" : ""}">${N(score)}</p><p><b>${news}</b></p>${lines.map(l => `<p>${l}</p>`).join("")}<p class="yell">${yell || P.cheer(99, bad || !score)}</p><div class="extra"></div>${row()}<div class="acts"><button class="btn primary" type="button" data-do="go">한 판 더</button><div class="three"><button class="btn" type="button" data-do="copy">결과 복사</button>${LINKS}</div></div>`,
        { go: begin, lv: level, copy: b => P.copy(`쉬는 시간 게임, ${game.title}${solo ? "" : `(${L})`}\n${copy || P.unit(game.id, score)}\n${P.link}`, b) }, bad ? "bad" : best ? "best" : "", 900);
      P.tell("end", { cover, bad: bad || zero, best }); if (P.ranks) P.ranks(played, cover);
      if (P.after && (game.board || rec() === game.id)) P.after({ id: game.id, title: game.title, lv: played, level: L, score, box: cover.querySelector(".extra") }); /* 순위에 올리기(play-rank.js) */
    };
    /* 위쪽 띠의 소리 단추. M 자를 눌러도 된다 */
    const q = $("#quit"), spk = document.createElement("button"), pair = document.createElement("div"); pair.className = "lft"; q.before(pair); pair.append(q); if (SN) { spk.type = "button"; spk.className = "spk"; pair.append(spk); P.setSound === undefined || (spk.innerHTML = SPK(snd()), spk.setAttribute("aria-label", snd() ? "소리 끄기" : "소리 켜기")); spk.addEventListener("click", () => { P.soundToggle(); spk.blur(); }); addEventListener("keydown", e => { if ((e.code === "KeyM" || e.key === "m" || e.key === "M" || e.key === "ㅡ") && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && !(e.target.closest && e.target.closest("input"))) P.soundToggle(); }); }
    if (P.full.can) { const f = document.createElement("button"); f.type = "button"; f.className = "spk fs"; f.dataset.fs = ""; pair.append(f); P.fullShow(); }
    q.addEventListener("click", () => pause("quit")); document.addEventListener("contextmenu", e => { if (state === "play") e.preventDefault(); });
    /* 다른 앱에 다녀오거나 하면 브라우저가 그림판을 비웠다가 돌려주는 때가 있다. 돌려받으면 그림을 전부 다시 그린다(그냥 두면 판이 텅 빈 채로 시간만 간다) */
    let mend = 0; document.addEventListener("contextrestored", () => { clearTimeout(mend); mend = setTimeout(() => { if (P.redraw) P.redraw(); dispatchEvent(new Event("resize")); }, 60); }, true);
    document.addEventListener("visibilitychange", () => { if (duel) { if (SN && state === "play") document.hidden ? SN.hush() : SN.again(); /* 끝까지 버티는 게임을 숨겨 놓고 자리를 비우면 모두가 기다리게 된다 */ clearTimeout(away); if ((solo || game.away) && document.hidden && (state === "play" || state === "count")) away = setTimeout(() => P.halt("자리 비움!"), 15000); return; } if (!document.hidden) return; if (state === "play") pause("away"); else if (state === "count") { if (cancel) cancel(); if (back) { state = "play"; pause("away"); } else ready(); } });
    addEventListener("keydown", e => { if (e.key === "Escape") pause("quit"); });
    P.renew = () => { const m = cover && cover.querySelector(".mine"); if (m) m.innerHTML = mine(); crown(); }; wear("미소"); ready(); return { ready, end, pause, mine: P.renew, how() { const h = cover && cover.querySelector(".how"); if (h) h.innerHTML = how(); }, kids: () => game.kids || KID, get state() { return state; }, get level() { return state === "ready" ? lv : played; } };
  };
  return P;
})();
