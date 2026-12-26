/*
  판 바깥에서 벌어지는 일: 온몸으로 움직이는 응원단, 흘러가는 배경, 쌓이는 서류, 남은 초 큰 숫자.
  게임의 규칙이나 점수에는 손대지 않습니다. 게임(play.js)이 PLAY.tell 로 알려 주는 일에 반응만 합니다.
  자리: 양옆이 넓으면 양옆에(side), 아래가 남으면 아래에(floor), 도시락은 탑 옆 두 구석에(corner), 자리가 없는 휴대폰은 맨 아래 안내줄 오른쪽에 작게 하나만(bar).
  휴대폰을 눕히면 나오지 않습니다(off).
  그림: play/squad-캐릭터.webp 한 장에 가로 8장, 세로 12가지 동작. play/pose-묶음-캐릭터.webp 는 자세 하나에 두 장(play.js 의 POSE). 휴대폰은 작은 그림(-s)을 씁니다.
  누가 응원하러 나올지는 판마다 다시 뽑습니다.
*/
(() => {
  const P = window.PLAY, stage = document.querySelector(".stage"), id = (document.body.className.match(/\bg-(\w+)/) || [])[1]; if (!stage) return;
  const any = P.any, still = matchMedia("(prefers-reduced-motion:reduce)").matches, WIDE = "(min-width:1100px) and (min-height:560px)";
  /* 동작: [줄, 한 바퀴 ms, 그림 창을 옮긴 만큼 되돌리기(%)] */
  const M = { groove: [0, 900, 0], cheer: [1, 620, 0], jump: [2, 760, 0], hooray: [3, 520, 0], dance: [4, 900, 0], oops: [5, 420, 0], sad: [6, 700, 0], tease: [7, 480, 0], run: [8, 480, 0], yell: [9, 440, 12.5], panic: [10, 360, 0], doze: [11, 1700, 4.55] };

  /* ── 게임마다 다른 것 ── slow: 한참 못 맞히고 있을 때. pile: 서류가 쌓이는 자리. pose: 그 게임에만 나오는 자세와 하는 말, nice: 맞혔을 때도 나오는 자세 */
  const G = {
    docs: { pile: { r: "결재 끝" }, fly: "plane", idle: ["7이랑 3!", "5랑 5도 돼!", "셋을 묶어도 돼!", "구석도 봐 봐!", "1, 2, 7도 10이야!", "세로로도 봐 봐!"], hit: ["쾅!", "시원하다!", "좋았어!", "최고!", "또 하자, 또!"], miss: ["10이 아니야~", "다시 더해 보자!", "괜찮아, 괜찮아!"], slow: ["세로로도 봐 봐!", "9 옆에 1 없어?", "천천히 봐도 돼!"], nice: ["결재도장", "커피나르기"], pose: { 결재도장: "도장은 나한테 맡겨!", 서류나르기: "영차, 영차!", 컴퓨터업무: "타닥타닥…", 커피나르기: "커피 왔어요~", 아이디어: "앗, 나 찾은 것 같아!", 업무도구함: "필요한 거 있어?", 퍼즐맞추기: "짝을 찾아 줘!", 체크하기: "하나씩, 하나씩!" } },
    spot: { fly: "lens", idle: ["모서리부터 볼까?", "색깔이 바뀌었나?", "개수를 세어 봐!", "위쪽도 봐 봐!", "하나씩 천천히!"], hit: ["찾았다!", "거기였구나!", "눈이 참 좋네!", "우와, 대단해!"], miss: ["앗, 거긴 똑같아!", "그 옆인가?", "괜찮아, 또 찾자!"], slow: ["양쪽을 번갈아 봐!", "작은 것도 봐 봐!", "힘내, 곧 보일 거야!"], nice: ["정답", "사진찍어주기"], pose: { 사진찍어주기: "하나, 둘, 셋, 찰칵!", 생각하기: "어디가 바뀌었지…", 큰글씨로보기: "크게 보면 보여!", 정답: "잘하고 있어!", 쉿: "쉿, 집중 집중!", 셀카찍기: "나도 찍을래!", 그림그리기: "사실 내가 고쳐 그렸지~", 위쪽안내: "위에도 봤어?" } },
    doze: { fly: "pillow", idle: ["누가 졸고 있나~?", "하품은 봐주자!", "저기 눈 감긴다!", "다 같이 힘내요!"], hit: ["깼다!", "좋은 아침!", "번쩍!", "기지개 쭉~!"], miss: ["앗, 깨어 있었네!", "미안, 미안~", "저 친구는 안 잤대!"], slow: ["저기 졸고 있어!", "콕 눌러서 깨워 줘!"], nice: ["장구치기", "기타배우기"], pose: { 회의메모: "받아 적는 중!", 확성기: "일어나세요~!", 장구치기: "덩기덕 쿵더러러!", 텀블러쓰기: "물 마시고 힘내!", 커피내리기: "커피 내리는 중!", 기타배우기: "잠 깨는 노래 간다!", 노래교실: "라라라~♪", 강의하기: "여기 보세요~!" } },
    pass: { pile: { l: "반려함", r: "통과함" }, fly: "mail", idle: ["규칙 먼저 보자!", "차근차근 하면 돼!", "오늘 서류 많다~"], hit: ["쾅!", "깔끔해!", "좋았어!", "다음 서류!"], miss: ["규칙을 다시 볼까?", "앗, 아깝다!", "괜찮아, 다음 거!"], slow: ["천천히 봐도 돼!", "규칙 한 번 더 보자!"], nice: ["결재도장", "정답", "말_확인했어요"], pose: { 체크하기: "규칙 확인!", 결재도장: "나도 찍고 싶다!", 신청서쓰기: "나도 하나 쓸래!", 전화상담: "네~ 서류 왔어요!", 회원증보이기: "짜잔!", 택배배달: "서류 배달이요!", 말_확인했어요: "꼼꼼하게 봤어!", 정답: "맞아, 맞아!" } },
    lunch: { top: true, idle: ["조심조심…", "살살 놓아 봐!", "나 계란말이 좋아해!", "하나 더 올리자!"], hit: ["딱 맞았어!", "예쁘다!", "솜씨 좋은데?"], miss: ["아까워라!", "내 소시지…", "괜찮아, 또 올리자!"], slow: ["하나, 둘, 셋!", "겁내지 말고 콕!"], sky: ["우와, 높다!", "구름이다!", "만세!"], space: ["여기 우주야?!", "별이다, 별!", "달에도 배달 가자!"], nice: ["맛있게냠냠", "요리교실"], pose: { 맛있게냠냠: "한 입만 먹을게!", 급식나누기: "많이 드세요~", 도시락배달: "배달 갈 준비 끝!", 요리교실: "계란 하나 추가!", 붕어빵: "후식은 붕어빵!", 팥빙수: "앗, 시원해!", 수박: "수박도 넣을까?", 군고구마: "고구마 먹을 사람~?" } },
    dodge: { top: true, idle: ["달려, 달려!", "거의 다 왔어!", "버스 잡아 놓을게!", "조금만 더 힘내!"], hit: ["휴~!", "잘 피했어!", "멋지다!"], miss: ["괜찮아, 달려!", "앗, 조심!"], slow: [], nice: ["자전거타기", "여행가방"], pose: { 퇴근길: "가자, 집으로!", 여행가방: "신난다, 주말이다!", 버스나들이: "버스 여기 있어!", 자전거타기: "따르릉~!", 전화상담: "지금 퇴근해요~", 택배배달: "나도 곧 갈게!", 운전하기: "내가 태워 줄게!", 영화보기: "영화 보러 가자!" } }
  }[id]; if (!G) return;
  const SAY = { start: ["시작! 화이팅!", "가자, 가자!", "아자아자!", "할 수 있어!"], idle: ["잘하고 있어!", "좋아, 좋아!", "화이팅!!", "옳지, 그렇게!", "우리가 응원할게!", "오늘 최고야!", "힘내라, 힘!"], run: { 3: ["오, 좋은데?", "그렇지!"], 5: ["신난다!!", "불붙었다!!"], 8: ["멈추지 마!!", "최고 최고!!"], 12: ["너무 잘해!!"], 16: ["우와아아!!"], 20: ["스무 번 연속!!"] }, last: ["조금만 더!", "힘내, 힘내!", "끝까지 가자!", "할 수 있어!!"], poke: ["간지러워!", "헤헤!", "왜~?", "나도 좋아해!", "또 눌러 줘!"], air: ["별이다!", "반짝!", "여기 말고 저기!"], peek: ["까꿍!", "잘돼 가?", "화이팅!", "나도 보러 왔어!", "응원하러 왔지!"] };
  /* 모든 게임이 같이 쓰는 자세 */
  const POSE = { hit: ["쌍엄지", "하트안기", "박수", "쌍브이", "부채춤", "안아드리기", "양손인사", "화이팅", "폴짝", "마음전하기"], wow: ["트로피받기", "난타치기", "부채춤", "하트안기", "안아드리기"], miss: ["깜짝", "걱정", "땀닦기", "마음흐림", "감동눈물", "미안해요"], poke: ["수줍어요", "하트안기", "폴짝", "마음전하기", "쌍브이"] };

  /* ── 배경에 흐르는 그림 ── 게임마다 바탕색과 비슷한 색으로 옅게 */
  const S = (w, h, d, x = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" ${x} stroke-linejoin="round" stroke-linecap="round">${d}</svg>`;
  const TILE = { /* [선, 면, 그림 넷] */
    docs: ["#e6a955", "#fbdba9", ["<path d='M-19-25H11L21-15V25H-19zM-10-6H12M-10 6H12'/>", "<path d='M-9 18V-14a9 9 0 0 1 18 0V14a5 5 0 0 1-10 0V-10' fill='none'/>", "<path d='M-6 6V-8a9 9 0 1 1 12 0V6zM-20 6H20V18H-20z'/>", "<path d='M-22 14L12-20 22-10-12 24-24 26z'/>"]],
    spot: ["#c08b50", "#e4bb84", ["<circle cx='-5' cy='-5' r='15'/><path d='M7 7L21 21'/>", "<path d='M-9-9C-9-24 12-24 11-9 10 0 0 0 0 9M0 20v1' fill='none'/>", "<path d='M0 2V24M-11 2H11L6-8V-18H-6V-8z'/>", "<path d='M-24-14H24V18H-24zM-10-14L-6-22H6L10-14'/><circle r='9' cy='2'/>"]],
    doze: ["#d3c5f7", "#f8f4ff", ["<path d='M-14-16H14L-14 16H14' fill='none'/>", "<path d='M8-20A21 21 0 1 0 18 12 17 17 0 0 1 8-20z'/>", "<path d='M-18-10H10V8A12 12 0 0 1-2 20H-6A12 12 0 0 1-18 8zM10-6H16a7 7 0 0 1 0 14H10'/>", "<path d='M-22-12Q0-20 22-12 16 0 22 14 0 22-22 14-16 0-22-12z'/>"]],
    pass: ["#b5dcf6", "#f4faff", ["<path d='M-6 6V-8a9 9 0 1 1 12 0V6zM-20 6H20V18H-20z'/>", "<path d='M-24-15H24V17H-24zM-24-15L0 5 24-15'/>", "<circle r='18'/><path d='M-8 0L-2 7 9-7' fill='none'/>", "<path d='M-15-15L15 15M15-15L-15 15' fill='none'/>"]]
  }[id];
  const LN = `stroke="#4a2c17" stroke-width="4"`, WING = (x, z) => `<path class="wing" d="M${x} 34q${z * 10}-28 ${z * 30}-24q-4 9 1 12q-7 3-6 10q-9 0-12 7z" fill="#fff"/>`;
  const FLY = {
    plane: S(96, 66, `<path d="M5 36L91 7 62 58 43 41z" fill="#fff"/><path d="M91 7L43 41v18l10-9" fill="#cfe3f5"/>`, LN),
    lens: S(84, 104, `<path d="M52 62L70 92" stroke-width="15"/><path d="M53 64L69 90" stroke="#ffb02e" stroke-width="7"/><circle cx="36" cy="38" r="30" fill="#eaf8ff"/><circle class="eye" cx="36" cy="38" r="10" fill="#4a2c17"/><path d="M17 27q7-9 17-9" fill="none" stroke="#fff"/>`, LN),
    pillow: S(120, 74, `${WING(36, -1)}${WING(84, 1)}<path d="M30 26Q60 14 90 26 82 44 90 62 60 72 30 62 38 44 30 26z" fill="#fff"/><path d="M44 38q16-5 32 0M46 52q14 4 28 0" fill="none" stroke="#c9b8f2"/>`, LN), /* 얼굴을 그리면 조는 사람으로 보인다 */
    mail: S(120, 74, `${WING(34, -1)}${WING(86, 1)}<rect x="28" y="24" width="64" height="42" rx="5" fill="#fff6c9"/><path d="M29 26L60 50 91 26" fill="none"/><path d="M60 57l-4-4q-1-5 4-3 5-2 4 3z" fill="#e3301b" stroke="none"/>`, LN)
  };
  const BALLOON = S(120, 190, `<path d="M60 92L40 186M60 92L80 186M60 92V186" fill="none" stroke-width="3"/><path d="M34 74C6 58 8 8 40 10 58 11 62 34 58 52 55 66 46 76 34 74z" fill="#ffb02e"/><path d="M86 74C114 58 112 8 80 10 62 11 58 34 62 52 65 66 74 76 86 74z" fill="#4b8fe0"/><path d="M60 92C28 84 26 20 60 20S92 84 60 92z" fill="#e3301b"/><path d="M46 40q3-9 10-11" fill="none" stroke="#fff"/>`, LN);
  const el = (cls, html = "", into = null) => { const d = document.createElement("div"); d.className = cls; d.innerHTML = html; if (into) into.append(d); return d; };

  /* ── 자리 만들기 ── */
  const bg = el("bg"), crowd = el("crowd" + (G.top ? " top" : "")); [bg, crowd].forEach(e => e.setAttribute("aria-hidden", "true"));
  if (TILE) {
    const [line, fill, L] = TILE, at = [[48, 46, -14], [158, 74, 12], [66, 158, 10], [176, 184, -12]];
    const t = el("tile", "", bg); t.style.backgroundImage = `url("data:image/svg+xml,${encodeURIComponent(S(220, 220, L.map((d, i) => `<g transform="translate(${at[i][0]} ${at[i][1]}) rotate(${at[i][2]})">${d}</g>`).join(""), `width="220" height="220" fill="${fill}" stroke="${line}" stroke-width="4"`))}")`;
  }
  stage.prepend(bg, ...stage.querySelectorAll(".wall"), crowd); /* 벽에 걸린 것(창, 시계) 앞에 응원단 */
  const big = [el("num l", "", crowd), el("num r", "", crowd)], piles = {};
  for (const s in G.pile || {}) { const e = piles[s] = el("pile " + s, `<div class="heap"></div><b>${G.pile[s]}</b>`, crowd); e.n = 0; }
  const sign = id === "dodge" ? el("sign", "<span>퇴근까지</span><b>60</b>", crowd) : null;
  const A = ["l", "r"].map(side => { const e = el("ac " + side, `<div class="up">${G.top && id === "lunch" ? `<i class="bal">${BALLOON}</i>` : ""}<i class="sp"></i><i class="ps"></i><i class="hel"></i></div><b class="say"></b>`, crowd); return { e, side, box: e.querySelector(".up"), ps: e.querySelector(".ps"), sp: e.querySelector(".sp"), say: e.querySelector(".say"), x: 0, home: 0, m: "", until: 0, talk: 0, kid: null }; });

  const strip = document.querySelector(".mas"), mini = { side: "r", sp: document.createElement("i"), m: "", until: 0, x: 0, home: 0 }; mini.sp.className = "sp mini"; mini.ps = document.createElement("i"); mini.ps.className = "ps mini"; [mini.sp, mini.ps].forEach(e => e.setAttribute("aria-hidden", "true")); mini.box = strip; mini.say = document.createElement("b"); mini.say.className = "say tiny"; mini.say.setAttribute("aria-hidden", "true"); if (strip) strip.append(mini.sp, mini.ps, mini.say); const CHAT = ["docs", "doze", "dodge"].includes(id); /* 안내줄 글이 늘 같은 게임만 혼잣말로 덮는다 */
  let fresh = false, mode = "off", W = 0, H = 0, w = 0, rect = [0, 0, 0, 0], on = false, sec = 99, streak = 0, last = 0, next = 0, beat = 0, level = "", flyAt = 0, peekAt = 0, wasIn = false;
  const now = () => performance.now(), later = (f, ms) => setTimeout(() => { if (on) f(); }, ms), pal = ["#ffd23f", "#e3301b", "#35b48c", "#5a9df0", "#ff8fb0"];
  /* 달리기 게임은 달리는 캐릭터, 지붕에서 소리치는 캐릭터를 뺀 하나만 왼쪽에 선다 */
  let skip = any(P.KID), small = ""; const got = {}; /* got: 다 받은 자세 그림 */
  const cast = () => { const L = id === "dodge" ? [P.KID.find(k => k !== P.kid && k !== (P.kid === "koni" ? "ru" : "koni")), null] : P.KID.filter(k => k !== skip); A.forEach((a, i) => { a.kid = L[i]; a.e.hidden = !L[i]; }); mini.kid = L[1] || L[0]; dress(); }, draw = () => { skip = any(P.KID.filter(k => k !== skip)); }; /* 방금 쉰 캐릭터는 다음 판에 꼭 나온다 */
  const dress = () => { if (mode === "off") return; const s = w > 150 && mode !== "bar" || matchMedia(WIDE).matches ? "" : "-s"; /* 넓은 화면은 끝 화면에서도 큰 그림을 쓰므로 하나만 받는다 */ [...A, mini].forEach(a => { if (!a.kid || (a === mini) !== (mode === "bar")) return; const u = `play/squad-${a.kid}${s}.webp`; if (a.u !== u) { a.u = u; a.sp.style.backgroundImage = `url(${u})`; } small = s; [POSE.hit[0], Object.keys(G.pose)[0]].forEach(n => load(P.poseAt(a.kid, n, id, s).u)); }); }, load = u => { if (got[u] !== undefined) return; got[u] = false; const i = new Image(); i.onload = () => { got[u] = true; }; i.src = u; };

  /* 판의 자리(PLAY.board: [왼쪽, 위, 오른쪽, 아래, 구석 너비])를 보고 어디에 얼마나 크게 설지 정한다 */
  const place = () => {
    if (!P.board || !stage.clientWidth) return; W = stage.clientWidth; H = stage.clientHeight; rect = P.board(); if (rect[2] - rect[0] < 20) return; /* 판이 아직 없다 */ const [L, T, R, B, corner = 0] = rect, side = Math.min(L, W - R), free = id === "docs" ? H - (B - T) - 5 : id === "spot" ? H - (B - T) - 18 : H - B, was = mode, low = innerHeight < 480;
    /* 안내줄 높이가 1~2px 달라져도 자리가 왔다 갔다 하지 않게, 나올 때는 조금 더 넉넉해야 나온다 */ if (side >= (was === "side" ? 98 : 102) && H >= 300) { mode = "side"; w = Math.min(side * (side < 160 ? 1 : 1.14), H * .5 / 1.193, 300); } else if (low) mode = "off"; else if (corner >= 60) { mode = "corner"; w = Math.min(corner * 1.12, 118); } else if (free >= (was === "floor" ? 54 : 72) && !G.top) { mode = "floor"; w = Math.min((free - 2) / 1.125, Math.max(118, Math.min(W * .24, 200))); } else mode = strip ? "bar" : "off";
    document.body.classList.toggle("mini", mode === "bar");
    stage.classList.toggle("low", mode === "floor" && (id === "docs" || id === "spot")); /* 칸으로 나뉜 회의실, 도장 책상은 위로 붙이면 찌부러진다 */ crowd.dataset.mode = mode; crowd.style.setProperty("--w", w.toFixed(1) + "px"); crowd.style.setProperty("--side", side + "px"); crowd.style.setProperty("--foot", ((G.top ? P.foot || 0 : mode === "side" ? 12 : 3) - w * .026).toFixed(1) + "px"); if (mode === "off" || mode === "bar") { dress(); return; }
    const room = side - w, pile = mode === "side" && side > w + 150 ? 128 : 0; for (const s in piles) { piles[s].hidden = !pile; piles[s].style.left = (s === "l" ? L - 134 : R + 14) + "px"; }
    if (sign) { sign.hidden = mode !== "side" || side < 150; sign.style.left = R + side / 2 + "px"; sign.style.top = (P.roof || 0) + 62 + "px"; }
    big[1].hidden = !!sign; big.forEach((b, i) => { b.style.left = (i ? R + side / 2 : L - side / 2) + "px"; });
    A.forEach(a => { const l = a.side === "l", p = piles[a.side] ? pile : 0; a.min = mode !== "side" ? 0 : l ? Math.min(6, room / 2) : R + Math.min(12 + p, room / 2); a.max = mode !== "side" ? 0 : l ? L - w - Math.min(12 + p, room / 2) : W - w - Math.min(6, room / 2); a.home = mode === "side" ? l ? Math.max(a.min, a.max - 26) : Math.min(a.max, a.min + 26) : l ? -w * .06 : W - w * .94; if (!on && !wasIn) { a.x = l ? -w * 1.3 : W + w * .3; } else if (was !== mode || a.x < a.min || a.x > a.max) a.x = a.home; move(a, a.x, 0); });
    dress();
  };
  const move = (a, x, ms) => { a.x = x; a.e.style.transition = ms ? `transform ${ms}ms linear` : "none"; a.e.style.transform = `translateX(${x.toFixed(1)}px)`; };

  /* ── 움직이기 ── */
  const act = (a, m, ms = 0) => { if (a.red > now() && m !== "yell") return; /* 소리치는 동안은 확성기를 놓지 않는다 */ if (ms) a.until = now() + ms; if (a.m === m && m !== "jump") return; if (a.m === "pose" && a.box) a.box.classList.remove("posing"); a.m = m; const [r, t, dx] = M[m], s = a.sp.style; s.setProperty("--r", r); s.setProperty("--t", t + "ms"); s.setProperty("--dx", dx + "%"); if (m === "jump") { s.animation = "none"; void a.sp.offsetWidth; s.animation = ""; } };
  /* 자세를 잠깐 보여 준다. 그림을 아직 못 받았거나 달려가는 중이면 거짓을 돌려주고, 부른 쪽이 원래 동작을 한다 */
  const pose = (a, name, ms) => { const t = now(); if (!a.kid || !a.box || a.red > t || a.m === "run" && t < a.until) return false; const p = P.poseAt(a.kid, name, id, small); if (!got[p.u]) return false; const s = a.ps.style; if (a.pu !== p.u) { a.pu = p.u; s.backgroundImage = `url(${p.u})`; } s.setProperty("--pc", p.c); s.setProperty("--py", p.y + "%"); s.setProperty("--pz", p.z + "%"); a.m = "pose"; a.until = t + ms; a.box.classList.remove("posing"); void a.ps.offsetWidth; a.box.classList.add("posing"); return true; };
  const base = a => sec <= 10 ? a.side === "l" ? sec % 4 < 2 ? "panic" : "yell" : "panic" : streak >= 8 ? "dance" : streak >= 4 ? "cheer" : beat % 3 === (a.side === "l" ? 0 : 1) ? "cheer" : "groove";
  /* 말풍선이 화면 끝이나 판 밑으로 들어가지 않게 옆으로 민다(꼬리는 캐릭터 머리 위에 남는다) */
  const keep = a => { if (mode !== "side") return 0; const b = a.say.offsetWidth / 2 * 1.07, c = a.x + w / 2, l = a.side === "l", lo = (l ? 0 : rect[2]) + 4 + b, hi = (l ? rect[0] : W) - 4 - b; return lo > hi ? (lo + hi) / 2 - c : Math.max(lo, Math.min(hi, c)) - c; };
  const talk = (a, t, cls = "", ms = 1500) => { if (!a || !a.kid || mode === "off" || mode === "bar" && !CHAT && cls !== "gold" && cls !== "poke" || mode === "corner" && !level || a.red > now() && cls !== "red") return; /* 탑이 낮을 때는 말풍선이 오가는 도시락을 가린다 */ if (mode !== "side") A.forEach(b => { if (b !== a) hush(b); }); a.say.textContent = t; a.say.className = (a === mini ? "say tiny on " : "say on ") + cls; a.say.style.setProperty("--mv", keep(a).toFixed(1) + "px"); a.red = cls === "red" ? now() + ms : 0; clearTimeout(a.talk); a.talk = setTimeout(() => hush(a), ms); a.busy = now() + ms; }, hush = a => { a.say.className = a === mini ? "say tiny" : "say"; a.busy = 0; };
  const go = (a, x) => { if (a === mini) return 0; const d = Math.abs(x - a.x); if (d < 12) return 0; const ms = d / .34; act(a, "run", ms); move(a, x, ms); return ms; };
  const live = () => mode === "bar" ? mini.kid ? [mini] : [] : A.filter(a => a.kid), one = () => { const L = live(), F = L.filter(a => !(a.busy > now())); return any(F.length ? F : L); };

  /* 조각 터뜨리기: 판 바깥에서만 */
  const burst = (x, y, n = 6, far = 70) => { if (still || !crowd.animate || mode === "off" || mode === "bar" || crowd.querySelectorAll(".bit").length > 64) return; for (let i = 0; i < n; i++) { const b = document.createElement("i"), a = i / n * 6.28 + Math.random() * .6, r = far * (.55 + Math.random() * .6), up = far * .5; b.className = "bit" + (i % 3 ? "" : " o"); b.style.cssText = `left:${x}px;top:${y}px;background:${pal[i % 5]}`; crowd.append(b); b.animate([{ transform: "translate(-50%,-50%) scale(.4)" }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r - up}px) rotate(${200 * (i % 2 ? 1 : -1)}deg)`, offset: .5, easing: "ease-in" }, { transform: `translate(${Math.cos(a) * r * 1.25}px,${Math.sin(a) * r + far * .9}px) rotate(${420 * (i % 2 ? 1 : -1)}deg) scale(.6)`, opacity: .2 }], { duration: 760 + Math.random() * 340, easing: "ease-out" }).onfinish = () => b.remove(); } };
  const party = () => { if (mode !== "side") { live().forEach(a => burst(a.x + w / 2, H - w * .9, 5, 40)); return; } live().forEach(a => { burst(a.x + w / 2, H - w * 1.1, 16, Math.min(150, w * .7)); }); };
  /* 서류 한 장이 판에서 날아와 쌓인다. 가득 차면 한꺼번에 실어 보낸다 */
  const PAPER = ["#fff", "#fff6c9", "#ffe0d6", "#dff1f7", "#e6f5d8"], stack = (s, red) => {
    const e = piles[s]; if (!e || e.hidden || mode !== "side") return; const heap = e.firstElementChild, y = H - 58 - e.n * 9, x = parseFloat(e.style.left) + 60, i = e.n++;
    const land = () => { const p = document.createElement("i"); p.style.cssText = `margin-left:${(i * 37) % 11 - 5}px;background:${PAPER[i % 5]}`; if (red) p.className = "x"; heap.append(p); };
    if (still || !crowd.animate) land(); else { const f = document.createElement("i"), [L, T, R, B] = rect, x0 = s === "l" ? L : R, y0 = (T + B) / 2; f.className = "sheet"; f.style.cssText = `left:${x0}px;top:${y0}px`; crowd.append(f); f.animate([{ transform: "rotate(-10deg) scale(.7)" }, { transform: `translate(${(x - x0) * .55}px,${Math.min(-60, (y - y0) * .2 - 60)}px) rotate(${s === "l" ? -160 : 160}deg)`, offset: .45 }, { transform: `translate(${x - x0}px,${y - y0}px) rotate(${s === "l" ? -360 : 360}deg) scale(.9)` }], { duration: 430, easing: "ease-in-out" }).onfinish = () => { f.remove(); land(); }; }
    if (e.n >= 18) { e.n = 0; later(() => { const a = A[s === "l" ? 0 : 1]; talk(a, "한 뭉치 끝!"); act(a, "hooray", 1100); heap.classList.add("go"); setTimeout(() => { heap.replaceChildren(); heap.classList.remove("go"); }, 620); }, 520); }
  };

  /* 가끔 지나가는 것: 날아가는 그림, 옆에서 빼꼼 내미는 얼굴, 회의실의 끝없는 말 */
  const fly = () => { if (!FLY[G.fly] || still || mode === "off" || id === "doze" && mode !== "side") return; const f = el("fly " + G.fly, `<div>${FLY[G.fly]}</div>`, bg); f.style.top = 6 + Math.random() * 34 + "%"; f.style.setProperty("--far", W + 260 + "px"); f.addEventListener("animationend", e => { if (e.target === f) f.remove(); }); setTimeout(() => f.remove(), 15000); };
  const peek = () => { const side = Math.min(rect[0], W - rect[2]); if (mode !== "side" || side < 250 || H < 480 || still) return; const l = Math.random() < .5, f = el("peek " + (l ? "l" : "r"), P.face(P.kid, any(["메롱", "별눈", "웃음", "윙크", "신남", "궁금", "반가움", "하트보내기", "축하나팔", "콧노래", "비밀지킴"])) + `<b>${any(SAY.peek)}</b>`, crowd); f.style.top = 5 + Math.random() * 9 + "%"; setTimeout(() => f.remove(), 2600); };
  const BLA = ["에…", "그러니까…", "다시 말해…", "마지막으로…", "한 가지만 더…", "다음은…", "잠시만요…", "음냐…", "하아암…", "음…"]; let bla = 0;
  const blah = () => { if (id !== "doze" || mode !== "side" || still) return; const l = bla % 2, b = el("bla", BLA[bla++ % BLA.length], bg); b.style.cssText = `${l ? "right" : "left"}:${Math.random() * 24 + 14}px;top:${46 + Math.random() * 12}%`; setTimeout(() => b.remove(), 3400); };

  /* 남은 시간이 줄수록 배경도 빨라진다 */
  let rate = 1; const tempo = v => { rate = v; if (bg.getAnimations) bg.getAnimations({ subtree: true }).forEach(a => { a.playbackRate = v; }); };
  const speed = () => sec <= 5 ? 5 : sec <= 10 ? 3.4 : streak >= 5 ? 2 : 1;

  /* ── 0.4초마다 한 번 ── */
  const tick = () => {
    if (!on) return; const t = now(); live().forEach(a => { if (t > a.until) act(a, base(a)); });
    if (mode !== "off") {
      if (t > flyAt) { flyAt = t + 5200 + Math.random() * 4200; fly(); if (id === "doze") later(blah, 1800); }
      if (t > peekAt) { peekAt = t + 11000 + Math.random() * 8000; if (!G.top && t - last < 9000 && sec > 12) peek(); }
      if (t > next && sec > 10) {
        next = t + 3400 + Math.random() * 2600; beat++; const a = one(), slow = G.slow.length && t - last > 7000;
        if (slow) { const d = Math.random() < .25; talk(a, d ? "…쿨쿨" : any(G.slow), "", 1900); if (d || !pose(a, any(["걱정", "화이팅", "양손인사"]), 1900)) act(a, d ? "doze" : "tease", 1900); }
        else { const q = Math.random(), n = any(Object.keys(G.pose)); if (Math.random() < .5 && pose(a, n, 2300)) { talk(a, P.hint && Math.random() < .4 && P.hint() || G.pose[n], "", 1900); } else if (q < .34 && mode === "side" && a.max - a.min > 90) { const ms = go(a, Math.abs(a.x - a.home) > 60 ? a.home : a.min + Math.random() * (a.max - a.min)); later(() => act(a, any(["cheer", "dance", "hooray"]), 1500), ms); } else if (q < .8) { talk(a, P.hint && Math.random() < .45 && P.hint() || any(Math.random() < .6 ? level && G[level] || G.idle : SAY.idle), "", 1700); act(a, any(["cheer", "hooray", "groove"]), 1500); } else act(a, any(["dance", "jump", "tease"]), 1500); }
      }
    }
    setTimeout(tick, 400);
  };

  /* ── 게임이 알려 주는 일 ── 돌려주는 값이 참이면 play.js 는 따로 그리지 않는다 */
  const count = n => { big.forEach(b => { b.textContent = n; b.classList.remove("on"); void b.offsetWidth; if (n) b.classList.add("on"); }); };
  const start = () => { on = true; stage.classList.add("go"); const t = now(); last = t; next = t + 2600; flyAt = t + 1500; peekAt = t + 9000 + Math.random() * 5000; if (!wasIn) { wasIn = true; live().forEach((a, i) => { const ms = mode === "side" ? Math.min(1500, go(a, a.home)) : go(a, a.home); later(() => { a.until = 0; if (!pose(a, any(i ? ["쌍엄지", "박수", "양손인사"] : ["화이팅", "양손인사", "폴짝"]), 1300)) act(a, i || a === mini ? "hooray" : "jump", 900); if (!i) talk(a, any(SAY.start)); }, ms); }); } tempo(speed()); setTimeout(tick, 400); };
  const stop = () => { on = false; stage.classList.remove("go"); };
  P.crowd = (k, d) => {
    if (k === "ready" || k === "count") { if (k === "count" && d === "back") return; stop(); if (k === "ready" || !fresh) draw(); fresh = k === "ready"; wasIn = false; sec = 99; streak = 0; level = ""; crowd.dataset.up = ""; count(""); for (const s in piles) { piles[s].n = 0; piles[s].firstElementChild.replaceChildren(); } stage.style.setProperty("--p", 0); crowd.querySelectorAll(".bit,.sheet,.peek").forEach(e => e.remove()); bg.querySelectorAll(".fly,.bla").forEach(e => e.remove()); [...A, mini].forEach(hush); [...A, mini].forEach(a => { a.until = a.red = 0; act(a, "run"); }); cast(); place(); return; }
    if (k === "play") { place(); start(); return; }
    if (k === "pause") { stop(); return; }
    if (k === "end") { stop(); count(""); if (d && d.cover && matchMedia(WIDE).matches) { const L = P.KID.filter(x => x !== P.kid), m = (d.bad ? ["마음흐림", "감동눈물", "걱정", "화이팅", "안아드리기"] : d.best ? ["트로피받기", "난타치기", "하트안기", "부채춤"] : ["박수", "쌍엄지", "쌍브이", "양손인사", "폴짝"]).sort(() => Math.random() - .5); d.cover.insertAdjacentHTML("afterbegin", `<div class="ova" aria-hidden="true">${L.map((x, i) => P.pose(x, m[i], "", false)).join("")}</div>`); } return; }
    if (k === "sec") { if (d === sec) return; const up = d > sec; sec = d; if (up) count(""); if (rate !== speed()) tempo(speed()); if (!on) return; stage.style.setProperty("--p", Math.max(0, Math.min(1, 1 - sec / (P.total || 60))).toFixed(3)); if (sec <= 5 && sec > 0) count(sec); else if (sec > 5 && big[0].textContent) count(""); if (sec <= 9 && sec > 0 && sec % 3 === 1) { const r = A[1].kid ? A[1] : A[0]; talk(r, any(SAY.last), "bad", 1200); } return; }
    if (k === "clock") { if (sign && sign.t !== d.t) { sign.t = d.t; sign.firstElementChild.textContent = d.s; sign.lastElementChild.textContent = d.t; sign.classList.toggle("hot", !!d.hot); } return; }
    if (k === "calm") { sec = 99; count(""); tempo(1); return; }
    if (k === "cast") { cast(); place(); return; }
    if (k === "up") { if (d === level) return; level = d; crowd.dataset.up = d; if (d && d !== "mid" && on) live().forEach(a => { act(a, "hooray", 1300); }); if (d && on && G[d]) talk(A[0], G[d][0], "", 1700); return; }
    if (!on || mode === "off") return;
    if (k === "boss") { const a = A[0]; if (mode !== "side" || !a.kid || id === "dodge") { live().forEach(b => { b.until = 0; act(b, "panic", d.ms); if (id !== "dodge" && b.e && b.kid === (P.kid === "koni" ? "ru" : "koni")) { hush(b); b.e.classList.add("away"); clearTimeout(b.gone); b.gone = setTimeout(() => b.e.classList.remove("away"), d.ms); } }); return false; } const x = new DOMMatrix(getComputedStyle(a.e).transform).m41; if (x >= a.min && x <= a.max) move(a, x, 0); act(a, "yell", d.ms); talk(a, d.text, "red", d.ms); if (A[1].kid) act(A[1], "oops", d.ms); return true; }
    if (k === "hit") {
      const n = d && d.n || 0, was = streak; streak = n; last = now(); const s = d && d.to || "r"; stack(s, d && d.red); const line = SAY.run[n] && any(SAY.run[n]); live().forEach(a => { const t = now(); if (a.m === "pose" && t < a.until - 200 && !line || a.m === "run" && t < a.until) return; if (Math.random() < (line ? .8 : .45) && pose(a, any(line ? POSE.wow : Math.random() < .3 ? G.nice : POSE.hit), line ? 1700 : 1100)) return; act(a, line ? "hooray" : n >= 5 && sec > 10 ? "dance" : any(["jump", "hooray", "cheer"]), line ? 1300 : 720); });
      if (line) { party(); talk(one(), line, "gold", 1500); } else if (Math.random() < .3 && !A.some(a => a.busy > now())) talk(one(), any(G.hit), "", 950); if ((was >= 5) !== (n >= 5)) tempo(speed()); return;
    }
    if (k === "soft") { streak = 0; const a = one(); if (Math.random() > .5 || !pose(a, any(["깜짝", "땀닦기", "걱정"]), 900)) act(a, "oops", 700); if (Math.random() < .3) talk(a, any(G.miss), "", 1000); return; }
    if (k === "win") { party(); live().forEach(a => { if (!pose(a, any(POSE.wow), 3500)) act(a, "dance", 3500); burst(a.x + w / 2, H * .4, 14, 160); }); talk(one(), d, "gold", 2600); return; }
    if (k === "miss") { const was = streak; streak = 0; const L = live(), a = one(); L.forEach(b => { if (Math.random() < .6 && pose(b, any(POSE.miss), 1250)) return; act(b, b === a ? was >= 5 ? "sad" : any(["tease", "oops"]) : "oops", 1100); }); talk(a, was >= 5 ? any(["앗, 아까워!!", "괜찮아, 다시 가자!"]) : d || any(G.miss), "bad", 1300); if (was >= 5) tempo(speed()); }
  };

  /* 판 바깥을 누르면 별이 튀고 가까운 캐릭터가 대답한다. 누르는 것이 곧 조작인 도시락 게임은 뺀다 */
  if (id !== "lunch") stage.addEventListener("pointerdown", e => {
    if (!on || mode === "off" || e.button > 0 || (id === "dodge" && e.pointerType !== "mouse")) return; const s = stage.getBoundingClientRect(), x = e.clientX - s.left, y = e.clientY - s.top, [L, T, R, B] = rect; if (x > L - 4 && x < R + 4 && y > T - 4 && y < B + 4 || e.target.closest("button,a")) return;
    const near = live().sort((a, b) => Math.abs(a.x + w / 2 - x) - Math.abs(b.x + w / 2 - x))[0], hitKid = near && x > near.x && x < near.x + w && y > H - w * 1.193 - 10; burst(x, y, 8, 54); if (!near) return; P.sound("pop"); if (!hitKid || !pose(near, any(POSE.poke), 1200)) act(near, hitKid ? any(["jump", "oops", "tease"]) : any(["jump", "hooray"]), 900); talk(near, any(hitKid ? SAY.poke : SAY.air), "", 1200);
  });

  [mini.sp, mini.ps].forEach(e => e.addEventListener("pointerdown", () => { if (!on) return; P.sound("pop"); if (!pose(mini, any(POSE.poke), 1200)) act(mini, any(["jump", "oops", "tease"]), 900); talk(mini, any(SAY.poke), "poke", 1300); }));
  /* 바깥을 눌러도 판이 자판 입력(방향키)을 놓치지 않게 */
  document.addEventListener("mousedown", e => { if (on && !e.target.closest("button,a,input,canvas")) e.preventDefault(); });

  if (window.ResizeObserver) new ResizeObserver(() => place()).observe(stage); addEventListener("resize", () => place());
  P.replace = place; /* 판 크기가 바뀌었을 때 게임이 부른다 */
  window.CROWD = { get mode() { return mode; }, get w() { return w; }, get on() { return on; }, actors: A, place, live, pose, load, get small() { return small; } };
})();
