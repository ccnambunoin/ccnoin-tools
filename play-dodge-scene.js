/* 퇴근길을 사수하라!의 그림판: 2층 사무실 → 계단 → 1층 카페 방송길86 → 1층 퇴근문 → 복지관 앞 → 방송길 상가거리(노을에서 밤까지)가 옆으로 지나갑니다.
   규칙(부딪히는 자리, 빠르기, 언제 어디인지)은 play-dodge-core.js 에만 있고 여기서는 그리기만 합니다. */
window.SCENE = (() => {
  const slow = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false }, still = () => slow.matches; /* 움직임 줄이기를 켠 사람에게는 번쩍임과 흔들림을 뺀다 */
  const D = DODGE, LN = "#4a2c17", F = '"Jua","Malgun Gothic",sans-serif', T = '"Bagel Fat One","Jua",sans-serif', FL = D.GROUND - 28, TOP = D.TOP; /* FL: 바닥이 시작되는 높이 */
  const pic = src => { const i = new Image(); i.src = src; return i; }, ITEMS = pic("play/items.webp?v=6"), ITEMS2 = pic("play/items2.webp?v=1"), RUN = pic("play/run.webp?v=6"), FACES = pic("play/faces.webp?v=6"), CAFE = pic("play/cafe.webp?v=6");
  /* 그림 한 칸을 오려 흰 테를 둘러 둔다(밤에도 잘 보이게). 한 번 만든 것은 다시 쓴다 */
  const kept = new Map(), sticker = (im, x, y, w, h, r) => {
    const k = im.src + x + "," + y; if (kept.has(k)) return kept.get(k); if (!im.naturalWidth) return null; const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = w + 2 * r; c.height = h + 2 * r;
    for (let a = 0; a < 20; a++) g.drawImage(im, x, y, w, h, r + Math.cos(a / 10 * Math.PI) * r, r + Math.sin(a / 10 * Math.PI) * r, w, h); g.globalCompositeOperation = "source-in"; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "source-over"; g.drawImage(im, x, y, w, h, r, r, w, h); kept.set(k, c); return c;
  };
  const item = i => i > 4 ? sticker(ITEMS2, (i - 5) * 128, 0, 128, 128, 7) : sticker(ITEMS, i * 128, 0, 128, 128, 7), /* 0 결재 1 서류 2 전화 3 마감 4 커피 5 긴급 6 알림 7 회의 8 옥수수빵 9 시원한 음료 */ runner = (kid, f) => sticker(RUN, f * 238, PLAY.KID.indexOf(kid) * 277, 238, 277, 7), face = (kid, f) => sticker(FACES, PLAY.FACE.indexOf(f) * 240, PLAY.KID.indexOf(kid) * 180, 240, 180, 6);
  /* 시간에 따라 바뀌는 하늘: 위, 아래, 먼 산, 가까운 산 */
  const SKY = [[0, "#8fd6f7", "#fff0c4", "#a9cf9a", "#86b979"], [46, "#ffc46b", "#fff0b0", "#c9b277", "#a2985c"], [78, "#f0709a", "#ffd08a", "#a56a86", "#7b5273"], [112, "#5a4aa0", "#f29ab0", "#5d4b87", "#463a70"], [128, "#1f2a63", "#5b569c", "#333a70", "#262c5a"], [142, "#1a2050", "#4a468c", "#2f3568", "#262c5a"],
    /* 우주, 하늘나라, 하늘 끝 */ [147, "#0d0b2b", "#2f2867", "#5d5985", "#77739b"], [160, "#0d0b2b", "#2f2867", "#5d5985", "#77739b"], [166, "#8fc8ff", "#fff0d2", "#ffdcea", "#fff6fa"], [178, "#9bd0ff", "#fff0d2", "#ffdcea", "#fff6fa"], [185, "#ffe39a", "#fffbe8", "#fff0c4", "#fffaf0"]];
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), blend = (a, b, q) => { const A = rgb(a), B = rgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * q))})`; };
  const sky = (t, n) => { let i = 0; while (i < SKY.length - 2 && t > SKY[i + 1][0]) i++; const a = SKY[i], b = SKY[i + 1]; return blend(a[n], b[n], Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0])))); };
  const box = (g, x, y, w, h, r, fill, lw = 2.5) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = LN; g.stroke(); } };
  const say = (g, s, x, y, size, c, font = F, al = "center") => { g.font = `${size}px ${font}`; g.textAlign = al; g.fillStyle = c; g.fillText(s, x, y); };
  const line = (g, w, c, ...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.lineWidth = w; g.strokeStyle = c; g.lineCap = "round"; g.lineJoin = "round"; g.stroke(); };
  const ball = (g, x, y, r, c, lw = 2.5) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = LN; g.stroke(); } };

  /* ── 물건들 ── x는 왼쪽 끝, 바닥은 FL */
  const windowed = (g, x, y, w, h, t) => { box(g, x, y, w, h, 8, "#fff"); const s = g.createLinearGradient(0, y, 0, y + h); s.addColorStop(0, sky(t, 1)); s.addColorStop(1, sky(t, 2)); g.fillStyle = s; g.fillRect(x + 7, y + 7, w - 14, h - 14); g.save(); g.beginPath(); g.rect(x + 7, y + 7, w - 14, h - 14); g.clip(); g.fillStyle = sky(t, 3); g.beginPath(); g.ellipse(x + w * .3, y + h - 4, w * .42, h * .3, 0, 0, 7); g.fill(); g.fillStyle = sky(t, 4); g.beginPath(); g.ellipse(x + w * .82, y + h, w * .4, h * .26, 0, 0, 7); g.fill(); g.restore(); g.fillStyle = "#fff"; g.fillRect(x + w / 2 - 3, y + 6, 6, h - 12); box(g, x - 6, y + h - 3, w + 12, 9, 4, "#fff6e2", 2); };
  const plant = (g, x, h = 62, pot = "#e98a63") => { for (const [a, k, c] of [[-.55, .8, "#5fa35a"], [.55, .8, "#5fa35a"], [-.2, 1, "#75b453"], [.25, .95, "#75b453"]]) { g.save(); g.translate(x + 15, FL - 26); g.rotate(a); g.beginPath(); g.ellipse(0, -h * k * .5, 9, h * k * .5, 0, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 2; g.strokeStyle = LN; g.stroke(); g.restore(); } g.beginPath(); g.moveTo(x, FL - 30); g.lineTo(x + 30, FL - 30); g.lineTo(x + 25, FL); g.lineTo(x + 5, FL); g.closePath(); g.fillStyle = pot; g.fill(); g.lineWidth = 2.5; g.strokeStyle = LN; g.stroke(); };
  const desk = (g, x, w, i) => { box(g, x, FL - 64, w, 10, 3, "#d9a066"); box(g, x + 6, FL - 54, 9, 54, 0, "#b97f4a", 2); box(g, x + w - 44, FL - 54, 36, 54, 0, "#c98f58", 2); [0, 1].forEach(k => { box(g, x + w - 40, FL - 49 + k * 25, 28, 20, 3, "#e4b581", 2); g.fillStyle = LN; g.fillRect(x + w - 30, FL - 40 + k * 25, 8, 2.5); }); box(g, x + 18, FL - 106, 50, 34, 5, "#5b6b78"); box(g, x + 22, FL - 102, 42, 26, 3, ["#bfe6ff", "#ffe3a8", "#d8f0c0"][i % 3], 0); g.fillStyle = LN; g.fillRect(x + 40, FL - 72, 6, 8); g.fillStyle = "#fff"; [0, 1, 2].forEach(k => { box(g, x + w - 48 + (k * 5) % 7, FL - 71 - k * 6, 30, 6, 1, ["#fff", "#ffe7a8", "#dff1f7"][k], 1.6); }); box(g, x + 76, FL - 78, 11, 14, 3, "#e3301b", 2); };
  const board = (g, x, y, w, h, title, L, c = "#fff") => { box(g, x, y, w, h, 7, c, 3); say(g, title, x + w / 2, y + 21, 15, "#d6341f", T); L.forEach((s, i) => say(g, s, x + 12, y + 41 + i * 18, 13.5, LN, F, "left")); };
  const cabinet = (g, x, c) => { box(g, x, FL - 132, 62, 132, 5, c); [0, 1, 2].forEach(k => { box(g, x + 6, FL - 125 + k * 41, 50, 35, 4, "rgba(255,255,255,.35)", 2); g.fillStyle = LN; g.fillRect(x + 23, FL - 113 + k * 41, 16, 4); }); box(g, x + 8, FL - 146, 30, 14, 2, "#f0c47c", 2); };
  const sign = (g, x, y, s, c = "#fff", ink = LN, size = 17) => { g.font = `${size}px ${F}`; const w = g.measureText(s).width + 24; box(g, x - w / 2, y, w, size + 13, 8, c); say(g, s, x, y + size + 2, size, ink); };
  /* 다음 곳으로 나가는 문. 벽과 벽이 만나는 자리에 선다 */
  const door = (g, x, s, c, wide = 74) => { box(g, x - wide / 2 - 8, FL - 196, wide + 16, 196, [12, 12, 0, 0], "#8d5a35"); box(g, x - wide / 2, FL - 188, wide, 188, [8, 8, 0, 0], c); g.fillStyle = "rgba(255,255,255,.55)"; g.beginPath(); g.moveTo(x - wide / 2 + 3, FL - 2); g.lineTo(x - wide / 2 + 3, FL - 184); g.lineTo(x + wide / 2 - 16, FL - 170); g.lineTo(x + wide / 2 - 16, FL - 18); g.fill(); sign(g, x, FL - 232, s, "#75b453", "#fff"); };
  /* 가운데 큰 현수막과 벽보: 직원에게 건네는 말 */
  const flag = (g, x, y, w, s, c, sway = 0) => { g.save(); g.translate(x, y); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(w / 2, 7 + sway, w, 0); g.lineTo(w, 32); g.quadraticCurveTo(w / 2, 39 + sway, 0, 32); g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = 2.5; g.strokeStyle = LN; g.stroke(); g.font = `17px ${F}`; g.textAlign = "center"; g.fillStyle = "#fff"; g.fillText(s, w / 2, 25 + sway * .5); g.restore(); };

  /* ── 곳마다 ── 세상 좌표로 a부터 b까지 그린다. see(x, w): 화면에 보이는지. t: 버틴 시간 */
  const wall = (g, a, b, c, low, h = 118) => { g.fillStyle = c; g.fillRect(a, TOP - 10, b - a, FL - TOP + 10); g.fillStyle = low; g.fillRect(a, FL - h, b - a, h); g.fillStyle = "rgba(74,44,23,.35)"; g.fillRect(a, FL - h, b - a, 2); };
  const floor = (g, a, b, c, d, step = 46) => { g.fillStyle = c; g.fillRect(a, FL, b - a, D.H - FL + 60); g.fillStyle = LN; g.fillRect(a, FL - 1, b - a, 2.5); g.fillStyle = d; for (let x = Math.floor(a / step) * step; x < b; x += step) { g.beginPath(); g.moveTo(x + 12, FL + 2); g.lineTo(x + 14.5, FL + 2); g.lineTo(x + 2, D.H + 6); g.lineTo(x - 1, D.H + 6); g.fill(); } g.fillRect(a, FL + 24, b - a, 2); };
  const rep = (a, b, len, from, draw) => { for (let i = Math.floor((a - from) / len), x; (x = from + i * len) < b; i++) draw(x, i); }; /* 되풀이해 놓기 */
  const AT = D.STAGE.map(s => D.way(s.t)), ROOM = {
    office(g, a, b, see, t) {
      wall(g, a, b, "#ffeccb", "#f3d3a0"); const e = AT[1] + 200;
      rep(a - 700, b, 640, 30, (x, i) => { if (see(x, 640)) { if (x + 150 < e) windowed(g, x + 18, 116, 132, 112, t); if (x + 330 < e) board(g, x + 176, 122, 140, 98, "오늘 할 일", [["1. 결재 올리기", "2. 커피 한 잔", "3. 칼퇴하기!"], ["1. 어르신 안부", "2. 사진 정리", "3. 집에 가기!"]][Math.abs(i) % 2]); if (x + 470 < e) windowed(g, x + 344, 116, 132, 112, t); if (x + 610 < e) { box(g, x + 508, 130, 88, 66, 6, "#fff6c9"); say(g, "오늘도", x + 552, 156, 17, "#d6341f", T); say(g, "고마워요!", x + 552, 180, 17, "#d6341f", T); }
        if (x + 160 < e) desk(g, x + 22, 132, i + 3); if (x + 240 < e) cabinet(g, x + 178, "#a9bccb"); if (x + 400 < e) desk(g, x + 262, 132, i + 4); if (x + 470 < e) plant(g, x + 420, 66); if (x + 610 < e) desk(g, x + 474, 132, i + 5); } });
      floor(g, a, b, "#e9c794", "rgba(74,44,23,.14)");
    },
    cafe(g, a, b, see, t, now, o) {
      wall(g, a, b, "#fbf3df", "#f5f1e6", 96); g.fillStyle = "rgba(23,89,47,.13)"; for (let x = Math.floor(a / 24) * 24; x < b; x += 24) g.fillRect(x, FL - 95, 1.5, 95); g.fillRect(a, FL - 64, b - a, 1.5); g.fillRect(a, FL - 32, b - a, 1.5);
      rep(a, b, 112, o + 70, x => { line(g, 2.5, LN, x, TOP - 8, x, 92); g.beginPath(); g.arc(x, 108, 20, Math.PI, 0); g.closePath(); g.fillStyle = "#1f5c3a"; g.fill(); g.lineWidth = 2.5; g.strokeStyle = LN; g.stroke(); ball(g, x, 111, 6, "#ffe682", 2); });
      /* 초록 현수막의 흰 로고, 차림표, 잔이 놓인 선반, 커피 기계 */
      if (see(o + 20, 126)) { box(g, o + 20, 128, 112, 170, 5, "#1f5c3a", 3); if (CAFE.naturalWidth) g.drawImage(CAFE, 260, 14, 214, 326, o + 31, 136, 92, 140); say(g, "어서 오세요", o + 76, 291, 12, "#fff"); }
      if (see(o + 160, 160)) { box(g, o + 160, 134, 154, 122, 8, "#33403a", 3); say(g, "카페 방송길86", o + 237, 158, 17, "#ffe682", T); [["아메리카노", "진하게"], ["카페라떼", "부드럽게"], ["대추차", "따끈하게"]].forEach(([p, q], i) => { say(g, p, o + 174, 184 + i * 24, 14.5, "#fff", F, "left"); say(g, q, o + 302, 184 + i * 24, 13, "#bfe0c8", F, "right"); }); }
      if (see(o + 340, 130)) { [168, 218].forEach((y, r) => { box(g, o + 340, y, 124, 8, 3, "#c98f58"); for (let i = 0; i < 4; i++) { const X = o + 349 + i * 29; box(g, X, y - 22, 19, 22, [2, 2, 5, 5], r ? "#1f5c3a" : "#fff", 2); if (!r) { g.fillStyle = "#1f5c3a"; g.fillRect(X + 6, y - 16, 7, 10); } else { g.fillStyle = "#fff"; g.fillRect(X + 6, y - 16, 7, 10); } } }); }
      if (see(o + 150, 320)) { box(g, o + 156, FL - 86, 300, 86, [6, 6, 0, 0], "#c98f58"); box(g, o + 148, FL - 96, 316, 14, 5, "#8d5a35"); g.fillStyle = "rgba(255,255,255,.18)"; for (let i = 0; i < 9; i++) g.fillRect(o + 172 + i * 32, FL - 78, 14, 70); box(g, o + 190, FL - 154, 92, 58, 8, "#c9d3d8"); box(g, o + 198, FL - 146, 76, 14, 3, "#e3301b", 2); [0, 1].forEach(k => { g.fillStyle = LN; g.fillRect(o + 212 + k * 34, FL - 130, 12, 9); box(g, o + 210 + k * 34, FL - 112, 16, 14, [2, 2, 5, 5], "#fff", 2); }); box(g, o + 306, FL - 128, 44, 32, 5, "#fff6c9"); say(g, "주문", o + 328, FL - 107, 15, LN); const im = item(4); if (im) [372, 412].forEach(k => g.drawImage(im, o + k, FL - 142, 48, 48)); }
      if (see(o + 480, 150)) { sign(g, o + 552, 176, "천천히 마시고 가요", "#fff6c9"); box(g, o + 494, FL - 62, 112, 9, 4, "#8d5a35"); g.fillStyle = LN; g.fillRect(o + 547, FL - 54, 6, 54); [482, 590].forEach(k => { box(g, o + k, FL - 40, 34, 9, 4, "#1f5c3a", 2); g.fillStyle = LN; g.fillRect(o + k + 5, FL - 31, 4, 31); g.fillRect(o + k + 25, FL - 31, 4, 31); }); const im = item(4); if (im) g.drawImage(im, o + 524, FL - 106, 46, 46); }
      floor(g, a, b, "#d9b98c", "rgba(74,44,23,.16)", 38);
    },
    stairs(g, a, b, see, t, now, o) {
      wall(g, a, b, "#dff0ee", "#bfe0dc", 60); if (see(o + 30, 110)) windowed(g, o + 34, 112, 96, 120, t);
      /* 뒤쪽 벽을 따라 1층으로 내려가는 계단 */
      const n = 12, x0 = o + 150, w = 26, y0 = 262, h = (FL - y0) / n; if (see(o + 120, 440)) { g.beginPath(); g.moveTo(o + 118, y0); g.lineTo(x0, y0); for (let i = 0; i < n; i++) { g.lineTo(x0 + i * w, y0 + (i + 1) * h); g.lineTo(x0 + (i + 1) * w, y0 + (i + 1) * h); } g.lineTo(o + 118, FL); g.closePath(); g.fillStyle = "#cdb79a"; g.fill(); g.lineWidth = 2.5; g.strokeStyle = LN; g.stroke(); for (let i = 0; i < n; i++) { g.fillStyle = "#ffd23f"; g.fillRect(x0 + i * w - 1, y0 + (i + 1) * h - 1, w - 2, 4); } line(g, 7, "#8d5a35", o + 118, y0 - 58, x0, y0 - 58, x0 + n * w, FL - 58); for (let i = 0; i < n; i += 2) line(g, 3.5, LN, x0 + i * w + 6, y0 + (i + 1) * h, x0 + i * w + 6, y0 + (i + .2) * h - 56);
        ball(g, o + 190, 150, 31, "#75b453", 3); say(g, "2층", o + 190, 161, 27, "#fff", T); line(g, 8, "#d6341f", o + 244, 176, o + 330, 232); line(g, 8, "#d6341f", o + 304, 236, o + 332, 234, o + 326, 206); ball(g, o + 400, 262, 36, "#e98a63", 3); say(g, "1층", o + 400, 274, 31, "#fff", T); }
      if (see(o + 440, 130)) board(g, o + 448, 122, 112, 84, "계단에서는", ["뛰지 말고", "살금살금!"], "#fff6c9");
      floor(g, a, b, "#c8d8d6", "rgba(74,44,23,.14)");
    },
    lobby(g, a, b, see, t, now, o) {
      wall(g, a, b, "#fff3e0", "#ffd9b8", 84); if (see(o + 24, 170)) { box(g, o + 34, FL - 80, 156, 80, [10, 10, 0, 0], "#75b453"); box(g, o + 26, FL - 90, 172, 14, 5, "#fff6e2"); say(g, "안내", o + 112, FL - 30, 31, "#fff", T); sign(g, o + 112, 150, "어서 오세요", "#ffd23f", LN, 20); plant(g, o + 152, 34, "#fff"); }
      if (see(o + 220, 190)) { box(g, o + 226, 118, 176, 116, 6, "#c98f58", 3); box(g, o + 234, 126, 160, 100, 3, "#e8c9a0", 0); say(g, "우리 복지관 소식", o + 314, 147, 16, LN, T); [["#fff", 242, "작품 전시회"], ["#dff1f7", 320, "탁구 교실"]].forEach(([c, x, s], i) => { g.save(); g.translate(o + x + 34, 188); g.rotate(i ? .04 : -.05); box(g, -34, -30, 68, 60, 3, c, 2); say(g, s, 0, -8, 12.5, LN); g.fillStyle = ["#ffb02e", "#75b453"][i]; g.beginPath(); g.arc(0, 12, 10, 0, 7); g.fill(); g.restore(); }); }
      if (see(o + 220, 200)) { box(g, o + 236, FL - 66, 164, 40, [14, 14, 4, 4], "#5a9df0"); box(g, o + 226, FL - 40, 184, 30, 10, "#7cb4f5"); g.fillStyle = LN; g.fillRect(o + 240, FL - 10, 7, 10); g.fillRect(o + 390, FL - 10, 7, 10); }
      if (see(o + 430, 130)) { plant(g, o + 430, 96); windowed(g, o + 474, 114, 128, 126, t); } if (see(o + 470, 150)) { box(g, o + 492, FL - 104, 84, 104, 6, "#fff"); box(g, o + 500, FL - 96, 68, 46, 4, "#ffe682", 2); say(g, "수고한", o + 534, FL - 76, 15, "#d6341f", T); say(g, "하루!", o + 534, FL - 58, 15, "#d6341f", T); g.fillStyle = "#c9d3d8"; g.fillRect(o + 508, FL - 40, 52, 28); }
      floor(g, a, b, "#f3dcc0", "rgba(74,44,23,.12)");
    },
    /* 바깥 */
    front(g, a, b, see, t, now, o) {
      if (see(o + 34, 620)) center(g, o + 34, t); if (see(o + 644, 100)) tree(g, o + 690, t);
      if (see(o + 728, 130)) { line(g, 6, LN, o + 790, FL, o + 790, FL - 120); box(g, o + 728, FL - 146, 124, 32, 6, "#2f7fb5"); say(g, "방송길 상가", o + 780, FL - 124, 18, "#fff"); line(g, 4, "#fff", o + 830, FL - 137, o + 839, FL - 130, o + 830, FL - 123); box(g, o + 740, FL - 104, 98, 28, 6, "#fff"); say(g, "잘 가요, 내일 봐요!", o + 789, FL - 85, 11.5, LN); }
      if (see(o + 850, 110)) { box(g, o + 868, FL - 36, 84, 9, 4, "#c98f58"); box(g, o + 868, FL - 62, 84, 14, 4, "#c98f58"); g.fillStyle = LN; [876, 938].forEach(x => g.fillRect(o + x, FL - 28, 6, 28)); } if (see(o + 920, 110)) tree(g, o + 968, t);
    },
    /* o부터 to까지: 가게는 반쪽만 나오지 않게 통째로 */
    street(g, a, b, see, t, now, o, to) {
      rep(a - LEN, b, LEN, o + 60, (x, i) => { if (x < o) return; let p = x, n = i * 6; SHOP.forEach((s, k) => { if (see(x - 8, s[1] + 16) && x + s[1] + 8 < to) shop(g, x, s); x += s[1] + 10; if (k % 2) { if (see(p, x - p) && x < to) flag(g, p + 6, 262 + n % 2 * 8, x - p - 24, CHEER[n % CHEER.length], ["#d6341f", "#2f7fb5", "#1f7a45", "#8a4fc0"][n % 4], Math.sin(now / 700 + n) * 2.5); p = x; n++; } }); });
    },
    far(g, a, b, see, t, now, o, to) {
      rep(a - 560, b, 560, o + 10, (x, i) => { if (x < o || x + 560 > to || !see(x - 10, 600)) return; flat(g, x + 10, 150, 232, "#cfd8ea", `${101 + i % 5}동`); house(g, x + 176, "#f6a58c", "#8a4b6d"); flat(g, x + 300, 128, 200, "#e7dcc0", `${103 + i % 5}동`); stop(g, x + 462); tree(g, x + 520, t); flag(g, x + 162, 252, 136, CHEER[(i + 3) % CHEER.length], "#d6341f", Math.sin(now / 700 + i) * 2.5); });
    }
  };
  /* ── 우주 ── */
  const clamp = v => Math.max(0, Math.min(1, v)), T8 = D.STAGE[8].t, T9 = D.STAGE[9].t, T10 = D.STAGE[10].t;
  /* 은빛 로켓. (x, y): 꼬리 가운데. fire: 불꽃 크기 */
  const rocket = (g, x, y, s, turn, fire, now) => {
    g.save(); g.translate(x, y); g.rotate(turn); g.scale(s, s); g.lineJoin = "round";
    if (fire) for (const [k, col] of [[1, "#ff8a3c"], [.66, "#ffd23f"], [.34, "#fff"]]) { const L = 62 * k * fire * (still() ? 1 : 1 + .16 * Math.sin(now / 38 + k * 5)); g.beginPath(); g.moveTo(-17 * k, -2); g.quadraticCurveTo(-15 * k, L * .6, 0, L); g.quadraticCurveTo(15 * k, L * .6, 17 * k, -2); g.closePath(); g.fillStyle = col; g.fill(); }
    const fin = p => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fillStyle = "#6f7d8a"; g.fill(); g.lineWidth = 2.5; g.strokeStyle = LN; g.stroke(); };
    [-1, 1].forEach(m => { fin([m * 20, -52, m * 40, -22, m * 40, 0, m * 20, -4]); fin([m * 18, -146, m * 33, -128, m * 33, -112, m * 20, -116]); });
    const f = g.createLinearGradient(-23, 0, 23, 0); f.addColorStop(0, "#f7fafb"); f.addColorStop(.45, "#e3e9ed"); f.addColorStop(1, "#a5b1bb"); g.beginPath(); g.moveTo(-23, 0); g.lineTo(-23, -128); g.bezierCurveTo(-22, -160, -10, -182, 0, -192); g.bezierCurveTo(10, -182, 22, -160, 23, -128); g.lineTo(23, 0); g.closePath(); g.fillStyle = f; g.fill(); g.lineWidth = 2.8; g.strokeStyle = LN; g.stroke();
    ball(g, 0, -138, 9.5, "#8fd6f7", 2.4); g.fillStyle = "rgba(74,44,23,.25)"; [-112, -26].forEach(v => g.fillRect(-22, v, 44, 2)); ["화", "성", "행"].forEach((c, i) => say(g, c, 0, -86 + i * 25, 22, "#d6341f", T)); g.restore();
  };
  const talkbox = (g, x, y, s, size = 15, line = LN, ink = LN, font = F) => { g.font = `${size}px ${font}`; const w = g.measureText(s).width + size * 1.5, h = size * 1.9; box(g, x - w / 2, y - h / 2, w, h, h / 2.4, "#fff", 2.4); if (line !== LN) { g.strokeStyle = line; g.lineWidth = 4; g.stroke(); } say(g, s, x, y + size * .36, size, ink, font); };
  /* 하늘에 떠 있는 것들: 토성, 화성, 지구, 그리고 가끔 화성으로 떠나는 로켓 */
  const cosmos = (g, v, t, now, go) => {
    const k = clamp((t - T8 + 1.5) / 2.5) * clamp((T9 - 1 - t) / 3); if (!k) return; const w = v.x1 - v.x0, at = (p, q) => v.x0 + w * p - (go - D.way(T8)) * q; g.save(); g.globalAlpha = k;
    { const x = at(.24, .012), y = 142; g.save(); g.translate(x, y); g.rotate(-.35); ball(g, 0, 0, 27, "#f0c47c"); g.fillStyle = "rgba(201,118,43,.35)"; g.fillRect(-25, -6, 50, 5); g.fillRect(-22, 8, 44, 4); g.beginPath(); g.ellipse(0, 2, 47, 11, 0, -.32, Math.PI + .32); g.lineWidth = 7; g.strokeStyle = LN; g.stroke(); g.lineWidth = 3.6; g.strokeStyle = "#ffe6a8"; g.stroke(); g.restore(); }
    { const x = at(.86, .02), y = 128; ball(g, x, y, 21, "#e8683f"); g.fillStyle = "rgba(138,40,20,.35)"; [[-7, -5, 5], [6, 4, 6], [-3, 11, 3]].forEach(([a, b, r]) => { g.beginPath(); g.arc(x + a, y + b, r, 0, 7); g.fill(); }); say(g, "화성", x, y + 40, 15, "#ffd9c4"); }
    { const x = at(.62, .03), y = 306; ball(g, x, y, 50, "#4f9fe8"); g.save(); g.beginPath(); g.arc(x, y, 48.5, 0, 7); g.clip(); g.fillStyle = "#75b453"; [[-26, -18, 24, 15], [18, 4, 20, 26], [-20, 28, 18, 11], [32, -32, 16, 10]].forEach(([a, b, p, q]) => { g.beginPath(); g.ellipse(x + a, y + b, p, q, .4, 0, 7); g.fill(); }); g.fillStyle = "rgba(255,255,255,.75)"; g.beginPath(); g.roundRect(x - 44, y - 8, 46, 7, 4); g.roundRect(x + 2, y + 22, 40, 7, 4); g.fill(); g.restore(); say(g, "지구", x, y - 58, 15, "#d5ecff"); }
    const q = ((t - T8 - 4.5) % 10) / 6.5; if (t > T8 + 4.5 && q < 1) { const x = v.x0 - 80 + (w + 200) * q, y = 380 - 300 * q; rocket(g, x, y, .62, .86, 1, now); if (q > .1 && q < .78) talkbox(g, Math.max(v.x0 + 66, x - 26), y - 58, "화성 갈 사람~?"); }
    g.restore();
  };
  ROOM.space = (g, a, b, see, t, now, o, to) => {
    rep(a - 640, b, 640, o + 176, (x, i) => { if (x < o || x + 600 > to || !see(x - 20, 660)) return;
      /* 달 기지 */ g.beginPath(); g.arc(x + 92, FL, 84, Math.PI, 0); g.closePath(); g.fillStyle = "#cfe6f5"; g.fill(); g.lineWidth = 2.8; g.strokeStyle = LN; g.stroke(); [44, 92, 140].forEach(k => line(g, 2, "rgba(255,255,255,.9)", x + 92, FL - 82, x + k, FL - 2)); box(g, x + 4, FL - 26, 176, 28, 4, "#f6f4ea"); sign(g, x + 92, FL - 74, "달나라 탕비실", "#ffd23f"); { const im = item(4); if (im) g.drawImage(im, x + 70, FL - 48, 44, 44); }
      /* 꽂아 둔 깃발 */ line(g, 4, LN, x + 236, FL, x + 236, FL - 132); flag(g, x + 238, FL - 132, 122, ["칼퇴 만세!", "퇴근은 우주로!"][i & 1], "#d6341f", 0);
      /* 접시 안테나 */ line(g, 5, LN, x + 430, FL, x + 430, FL - 44); line(g, 5, LN, x + 412, FL, x + 430, FL - 30, x + 448, FL); g.save(); g.translate(x + 430, FL - 60); g.rotate(-.6); g.beginPath(); g.arc(0, 0, 36, .1, Math.PI - .1); g.closePath(); g.fillStyle = "#f6f4ea"; g.fill(); g.lineWidth = 2.6; g.stroke(); line(g, 3, LN, 0, 6, 0, -22); ball(g, 0, -24, 5, "#e3301b", 2); g.restore();
      sign(g, x + 540, FL - 92, "지구까지 38만 km", "#fff"); g.fillStyle = LN; g.fillRect(x + 537.5, FL - 62, 5, 62);
      /* 손 흔드는 비행접시 */ { const X = x + 336, Y = 214 + (still() ? 0 : Math.sin(now / 420 + i) * 6); g.beginPath(); g.arc(X, Y - 6, 22, Math.PI, 0); g.closePath(); g.fillStyle = "#c9f0d2"; g.fill(); g.lineWidth = 2.4; g.strokeStyle = LN; g.stroke(); ball(g, X, Y - 12, 9, "#75b453", 2); g.fillStyle = LN; [-3.5, 3.5].forEach(k => { g.beginPath(); g.arc(X + k, Y - 13, 1.8, 0, 7); g.fill(); }); g.beginPath(); g.ellipse(X, Y, 46, 12, 0, 0, 7); g.fillStyle = "#a9bccb"; g.fill(); g.lineWidth = 2.6; g.stroke(); [-26, 0, 26].forEach((k, j) => ball(g, X + k, Y + 1, 4, ["#ffd23f", "#ff8a5c", "#ffd23f"][j], 1.6)); }
    });
  };
  const moon = (g, a, b) => { g.fillStyle = "#d3d1e0"; g.fillRect(a, FL, b - a, D.H - FL + 60); g.fillStyle = LN; g.fillRect(a, FL - 1, b - a, 2.5); for (let i = Math.floor(a / 118) - 1; i * 118 < b + 40; i++) { const x = i * 118; [[24, 13, 25, 5], [86, 31, 17, 4], [58, 47, 30, 5]].forEach(([p, q, r, s]) => { g.beginPath(); g.ellipse(x + p, FL + q, r, s, 0, 0, 7); g.fillStyle = "#aeabc4"; g.fill(); g.beginPath(); g.ellipse(x + p, FL + q + 1.6, r * .82, s * .62, 0, 0, 7); g.fillStyle = "#bfbcd1"; g.fill(); }); } };
  /* 발사대: 앞을 지날 때 로켓이 떠오른다 */
  const pad = (g, x, t, now) => {
    const up = Math.max(0, t - T8 + 2.3), y = FL - 6 - up * up * 78; for (let v = 0; v < 6; v++) line(g, 3, "#c9412c", x - 74, FL - v * 38, x - 44, FL - (v + 1) * 38, x - 74, FL - (v + 1) * 38, x - 44, FL - v * 38); line(g, 5, "#a83224", x - 74, FL, x - 74, FL - 232); line(g, 5, "#a83224", x - 44, FL, x - 44, FL - 232); if (up < .3) line(g, 5, "#a83224", x - 44, FL - 150, x - 22, FL - 150);
    if (up > 0) { g.fillStyle = "rgba(255,255,255,.85)"; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(x + (i - 3) * 24 * Math.min(1, up), FL - 6 - (i % 2) * 8, 10 + 12 * Math.min(1, up), 0, 7); g.fill(); } } if (y > -140) rocket(g, x, y, 1, 0, up > 0 ? Math.min(1.3, .4 + up) : 0, now);
    box(g, x - 96, FL - 8, 176, 11, 3, "#8c96a3"); sign(g, x + 110, FL - 118, "화성행 로켓 타는 곳", "#ffd23f"); g.fillStyle = LN; g.fillRect(x + 107.5, FL - 88, 5, 88);
  };
  /* ── 하늘나라 ── */
  const angel = (g, x, y, s, i, now) => {
    const f = still() ? 0 : Math.sin(now / 130 + i * 2) * .22; g.save(); g.translate(x, y + (still() ? 0 : Math.sin(now / 520 + i * 1.9) * 7)); g.scale(s, s);
    [-1, 1].forEach(m => { g.save(); g.translate(m * 9, 8); g.rotate(m * (-.5 + f)); [[25, -9, 22, 9], [23, 2, 18, 7.5], [19, 11, 13, 6]].forEach(([a, b, p, q]) => { g.beginPath(); g.ellipse(m * a, b, p, q, m * .1, 0, 7); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 2; g.strokeStyle = LN; g.stroke(); }); g.restore(); });
    g.beginPath(); g.moveTo(-9, 6); g.quadraticCurveTo(-20, 34, -17, 44); g.quadraticCurveTo(0, 52, 17, 44); g.quadraticCurveTo(20, 34, 9, 6); g.closePath(); g.fillStyle = ["#fffdf6", "#e3f2ff", "#ffeaf2"][i % 3]; g.fill(); g.lineWidth = 2.2; g.strokeStyle = LN; g.stroke(); [-6, 6].forEach(k => ball(g, k, 49, 4, "#ffdcc2", 1.8));
    const hair = ["#c98a3c", "#6b4a34", "#e8b84a"][i % 3]; for (let k = 0; k < 7; k++) { const a = Math.PI + k / 6 * Math.PI; ball(g, Math.cos(a) * 14, -8 + Math.sin(a) * 13, 6.5, hair, 1.8); } ball(g, 0, -6, 14, "#ffdcc2", 2.2); g.fillStyle = hair; [-7, 0, 7].forEach(k => { g.beginPath(); g.arc(k, -17, 5.4, 0, 7); g.fill(); });
    g.lineWidth = 2; g.strokeStyle = LN; [-5, 5].forEach(k => { g.beginPath(); g.arc(k, -5, 2.6, Math.PI, 0); g.stroke(); }); g.beginPath(); g.arc(0, -2, 3.6, .2, Math.PI - .2); g.stroke(); g.fillStyle = "rgba(240,110,120,.45)"; [-9, 9].forEach(k => { g.beginPath(); g.arc(k, -.5, 2.8, 0, 7); g.fill(); });
    g.beginPath(); g.ellipse(0, -31, 12, 4, 0, 0, 7); g.lineWidth = 5; g.strokeStyle = LN; g.stroke(); g.lineWidth = 2.6; g.strokeStyle = "#ffd23f"; g.stroke();
    if (i % 3 === 0) { line(g, 6.5, LN, 8, 14, 26, 7); line(g, 3.4, "#ffd23f", 8, 14, 26, 7); g.beginPath(); g.moveTo(25, 4); g.lineTo(37, -5); g.lineTo(41, 10); g.lineTo(28, 10); g.closePath(); g.fillStyle = "#ffd23f"; g.fill(); g.lineWidth = 2; g.strokeStyle = LN; g.stroke(); ball(g, 9, 14, 4, "#ffdcc2", 1.8); }
    else if (i % 3 === 1) { g.beginPath(); g.moveTo(-6, 30); g.quadraticCurveTo(-16, 10, -4, 8); g.quadraticCurveTo(6, 8, 10, 14); g.quadraticCurveTo(8, 28, -6, 30); g.closePath(); g.lineWidth = 6; g.strokeStyle = LN; g.stroke(); g.lineWidth = 3; g.strokeStyle = "#ffd23f"; g.stroke(); [-4, 0, 4].forEach(k => line(g, 1.2, LN, k, 11, k - 2, 27)); ball(g, 9, 21, 4, "#ffdcc2", 1.8); }
    else { ball(g, -4, 18, 4.4, "#ffdcc2", 1.8); ball(g, 4, 18, 4.4, "#ffdcc2", 1.8); }
    g.restore();
  };
  const HI = ["어서 와~!", "퇴근 축하해!", "날개 빌려줄까?"], BLESS = ["오늘도 수고했다", "참 잘했다", "이제 푹 쉬어라", "네 덕분에 따뜻했다"];
  const paradise = (g, v, t, now, go) => {
    const k = clamp((t - T9 + 1) / 2.5); if (!k) return; const w = v.x1 - v.x0, cx = (v.x0 + v.x1) / 2, L = clamp((t - T10 + 1) / 3); g.save(); g.globalAlpha = k;
    /* 무지개 */ if (L < 1) { g.globalAlpha = k * (1 - L) * .75; ["#ff9a8a", "#ffc46b", "#fff08a", "#a9dd8a", "#8fc8ff", "#c9a8f0"].forEach((c, i) => { g.beginPath(); g.arc(cx, 400, 246 - i * 12, Math.PI, 0); g.lineWidth = 12.5; g.strokeStyle = c; g.stroke(); }); g.globalAlpha = k; }
    /* 하늘 끝: 얼굴 대신 환한 빛 */
    if (L) { g.save(); g.beginPath(); g.rect(v.x0, TOP - 6, w, FL - TOP); g.clip(); const spin = still() ? 0 : now / 14000; g.fillStyle = `rgba(255,244,184,${.5 * L})`; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832 + spin; g.beginPath(); g.moveTo(cx, 150); g.lineTo(cx + Math.cos(a) * 900, 150 + Math.sin(a) * 900); g.lineTo(cx + Math.cos(a + .19) * 900, 150 + Math.sin(a + .19) * 900); g.closePath(); g.fill(); } const r = g.createRadialGradient(cx, 150, 8, cx, 150, 250); r.addColorStop(0, `rgba(255,255,255,${L})`); r.addColorStop(.3, `rgba(255,252,226,${.9 * L})`); r.addColorStop(1, "rgba(255,244,190,0)"); g.fillStyle = r; g.fillRect(v.x0, TOP - 6, w, FL - TOP); g.restore(); }
    const P = [[.15, L ? 250 : 150], [.5, 222], [.85, L ? 262 : 168]]; P.forEach(([p, y], i) => { if (i === 1 && L) return; angel(g, v.x0 + w * p, y, w < 460 ? 1 : 1.15, i, now); });
    if (!L) { const i = Math.floor((t - T9) / 2.6) % 3; if (t > T9 + 2.4) talkbox(g, Math.max(v.x0 + 62, Math.min(v.x1 - 62, v.x0 + w * P[i][0])), P[i][1] - 52, HI[i]); }
    else { const s = t - T10 - 2.6, q = s % 4.4; if (s > 0 && q < 3.8) { g.globalAlpha = Math.min(1, q / .5, (3.8 - q) / .5); talkbox(g, cx, 150, BLESS[Math.floor(s / 4.4) % BLESS.length], 27, "#e8b84a", "#9a6410", T); } }
    g.restore();
  };
  ROOM.sky = (g, a, b, see, t, now, o) => {
    rep(a - 520, b, 520, o + 150, (x, i) => { if (x < o || !see(x - 30, 560)) return;
      /* 구름 쉼터 */ sign(g, x + 60, FL - 118, ["구름 쉼터", "천사 휴게실"][i & 1], "#fff", "#7a5bb0"); g.fillStyle = "#e8b84a"; g.fillRect(x + 57.5, FL - 88, 5, 90); box(g, x + 112, FL - 40, 96, 12, 6, "#fff"); box(g, x + 112, FL - 70, 96, 20, 10, "#fff"); g.fillStyle = "#e8b84a"; [122, 192].forEach(k => g.fillRect(x + k, FL - 28, 6, 30));
      flag(g, x + 250, 334, 150, ["수고한 당신, 천사!", "하늘도 칼퇴!"][i & 1], "#e89ab8", still() ? 0 : Math.sin(now / 700 + i) * 2.5);
      /* 하프 */ g.beginPath(); g.moveTo(x + 440, FL - 4); g.lineTo(x + 440, FL - 92); g.quadraticCurveTo(x + 452, FL - 112, x + 470, FL - 94); g.quadraticCurveTo(x + 486, FL - 80, x + 500, FL - 88); g.quadraticCurveTo(x + 498, FL - 34, x + 446, FL - 4); g.closePath(); g.lineWidth = 10; g.lineJoin = "round"; g.strokeStyle = LN; g.stroke(); g.lineWidth = 5; g.strokeStyle = "#ffd23f"; g.stroke(); for (let k = 0; k < 5; k++) line(g, 1.4, "#a8741a", x + 450 + k * 9, FL - 92 + k * 3, x + 450 + k * 9, FL - 12 - k * 11);
    });
  };
  const puff = (g, a, b) => { for (const [c, y, r, s] of [["#f3d3e4", 3, 25, 0], ["#ffffff", 9, 25, 22]]) { g.fillStyle = c; g.beginPath(); g.rect(a, FL + y, b - a, D.H - FL + 60); for (let x = Math.floor(a / 44) * 44 - 44 + s; x < b + 44; x += 44) { g.moveTo(x + r, FL + y); g.arc(x, FL + y, r - Math.abs(Math.round(x / 44)) % 3 * 3, 0, 7); } g.fill(); } g.fillStyle = "rgba(240,190,214,.45)"; for (let x = Math.floor(a / 96) * 96; x < b + 40; x += 96) { g.beginPath(); g.ellipse(x + 30, FL + 40, 26, 4, 0, 0, 7); g.ellipse(x + 80, FL + 54, 20, 3.5, 0, 0, 7); g.fill(); } };
  /* 하늘나라 문 */
  const gate = (g, x) => { [-78, 78].forEach(k => { box(g, x + k - 13, FL - 190, 26, 194, 4, "#fffdf6"); [0, 1].forEach(j => { g.fillStyle = "rgba(232,184,74,.5)"; g.fillRect(x + k - 6 + j * 8, FL - 178, 3, 172); }); box(g, x + k - 18, FL - 200, 36, 14, 5, "#ffd23f"); ball(g, x + k, FL - 210, 11, "#ffd23f"); }); g.beginPath(); g.moveTo(x - 66, FL - 186); g.quadraticCurveTo(x, FL - 268, x + 66, FL - 186); g.lineWidth = 13; g.strokeStyle = LN; g.stroke(); g.lineWidth = 8; g.strokeStyle = "#ffd23f"; g.stroke(); [-1, 1].forEach(m => { for (let k = 0; k < 3; k++) line(g, 4, "#e8b84a", x + m * (62 - k * 9), FL - 8, x + m * (62 - k * 9), FL - 168 - k * 8); }); sign(g, x, FL - 250, "하늘나라", "#fff", "#c9762b", 21); };
  const CHEER = ["오늘도 수고했어요!", "선생님 최고!", "집에 가면 푹 쉬어요", "내일도 같이 힘내요", "맛있는 저녁 드세요", "덕분에 든든해요", "이제 진짜 퇴근!", "섬기는 손, 고마워요"];
  /* 복지관 둘레(방송길)에 실제로 있는 가게. 이름만 쓰고 상표 그림이나 고유 색은 쓰지 않는다 */
  const SHOP = [["롯데마트", 148, 128, "#f4e2b0", "#7d8f3a"], ["롯데리아", 104, 112, "#f6a58c", "#2f7fb5"], ["스시원", 88, 102, "#e7dcc0", "#3b6ea5"], ["버거킹", 96, 118, "#c4e3f2", "#c9762b"], ["스타벅스", 106, 124, "#fbe0b8", "#8a4b6d"], ["세븐일레븐", 118, 104, "#f7d6e4", "#b0702c"], ["파리바게뜨", 118, 114, "#d9f0dc", "#d9578a"], ["미분당", 88, 100, "#f4e2b0", "#2a9355"], ["덕수파스타", 118, 118, "#f6c9b0", "#d6341f"], ["컴포즈커피", 118, 106, "#cfd8ea", "#7a5bb0"], ["이디야커피", 118, 122, "#e7dcc0", "#c9762b"], ["배스킨라빈스", 134, 110, "#d9f0dc", "#3b6ea5"]], LEN = SHOP.reduce((s, a) => s + a[1] + 10, 0);
  /* 해가 지면 집집마다 다른 때에 불이 들어온다. 켜질 때 한 번 깜빡인다 */
  const glow = (x, t, from = 70, span = 26) => { const d = t - from - Math.abs(Math.round(x * 7.3)) % span; return d > .5 || d > 0 && Math.floor(d * 12) % 2 === 0; };
  /* 춘천남부노인복지관: 파란 유리벽, 끝이 둥글게 말려 내려오는 은색 지붕, 벽돌 기둥과 오른쪽 바깥 계단 */
  const BRICK = (g, x, y, w, h, c) => { box(g, x, y, w, h, 0, c); g.fillStyle = "rgba(74,44,23,.16)"; for (let v = y + 9; v < y + h - 2; v += 9) g.fillRect(x + 1.5, v, w - 3, 1.4); };
  const center = (g, o, t) => {
    g.save(); g.translate(o, 0); const Y = FL - 84, top = Y - 156, roofIn = () => { g.quadraticCurveTo(210, 160, 396, 150); g.bezierCurveTo(470, 146, 524, 178, 530, 262); };
    BRICK(g, 498, FL - 142, 104, 144, "#c98a5e"); box(g, 494, FL - 148, 112, 10, 2, "#e6d3b8"); box(g, 526, FL - 104, 48, 34, 3, glow(o + 5, t, 62) ? "#ffe682" : "#a9d6f0", 2);
    g.beginPath(); g.moveTo(40, 232); roofIn(); g.lineTo(486, 262); g.lineTo(486, Y); g.lineTo(40, Y); g.closePath(); g.fillStyle = "#e9eef1"; g.fill(); g.lineWidth = 2.5; g.strokeStyle = LN; g.stroke();
    for (let i = 0; i < 9; i++) { const x = 168 + i * 35; box(g, x, 190 - Math.min(10, i * 2), 27, top - 196 + Math.min(10, i * 2), 2, glow(o + x, t, 60, 34) ? "#ffe682" : "#8fc7ea", 2); }
    /* 유리벽: 오른쪽 끝으로 갈수록 칸이 좁아져 둥글게 보인다 */
    const s = g.createLinearGradient(52, 0, 488, 0); s.addColorStop(0, "#6fb0df"); s.addColorStop(.55, "#a9d9f2"); s.addColorStop(.86, "#7dbbe4"); s.addColorStop(1, "#4f8fc4"); box(g, 52, top, 436, 156, [0, 18, 10, 0], s);
    const X = []; for (let x = 52; x < 404; x += 24) X.push(x); X.push(412, 432, 449, 463, 474, 482); for (let i = 0; i < X.length - 1; i++) for (let r = 0; r < 6; r++) { const k = (i * 37 + r * 61 + i * r * 13) % 100; if (k < 42 && glow(o + k * 11 + i, t, 62, 44)) { g.fillStyle = "#ffe682"; g.fillRect(X[i] + 1, top + r * 26 + 1, X[i + 1] - X[i] - 1, 25); } }
    [[252, 24, "#dcb88e"], [302, 17, "#a86c4a"], [348, 17, "#dcb88e"]].forEach(([x, w, k]) => { g.fillStyle = k; g.fillRect(x, top + 1.5, w, 153); });
    g.beginPath(); X.slice(1).forEach(x => { g.moveTo(x, top); g.lineTo(x, Y); }); for (let r = 1; r < 6; r++) { g.moveTo(52, top + r * 26); g.lineTo(487, top + r * 26); } g.lineWidth = 1.5; g.strokeStyle = "rgba(255,255,255,.75)"; g.stroke();
    box(g, 382, top + 14, 26, 104, 3, "#e0608a", 2); say(g, "섬", 395, top + 52, 19, "#fff", T); say(g, "김", 395, top + 92, 19, "#fff", T);
    BRICK(g, 4, 196, 52, FL - 194, "#c98a5e");
    /* 은색 지붕 */
    const r = g.createLinearGradient(0, 112, 0, 260); r.addColorStop(0, "#fbfdfe"); r.addColorStop(1, "#aebac4"); g.beginPath(); g.moveTo(10, 214); g.quadraticCurveTo(200, 122, 396, 112); g.bezierCurveTo(506, 106, 566, 150, 570, 250); g.lineTo(530, 262); g.bezierCurveTo(524, 178, 470, 146, 396, 150); g.quadraticCurveTo(210, 160, 26, 228); g.closePath(); g.fillStyle = r; g.fill(); g.lineWidth = 2.5; g.strokeStyle = LN; g.stroke();
    const B = (p, q) => { const u = 1 - q; return [0, 1].map(i => u * u * u * p[0][i] + 3 * u * u * q * p[1][i] + 3 * u * q * q * p[2][i] + q * q * q * p[3][i]); }; g.beginPath(); for (let i = 1; i < 13; i++) { const q = i / 13, m = B([[396, 112], [506, 106], [566, 150], [570, 250]], q), n = B([[396, 150], [470, 146], [524, 178], [530, 262]], q); g.moveTo(...m); g.lineTo(...n); } g.lineWidth = 1.3; g.strokeStyle = "rgba(74,60,80,.45)"; g.stroke();
    /* 1층 */
    box(g, 52, Y, 448, 86, 0, "#ead7bc"); box(g, 48, Y - 3, 456, 27, 3, "#fff8ea"); say(g, "춘천남부노인복지관", 196, Y + 18, 19, "#3f7d2f", T);
    const on = glow(o, t, 58, 9), pane = on ? "#ffe682" : "#a9d6f0"; [[66, 62], [286, 62]].forEach(([x, w]) => { box(g, x, Y + 34, w, 34, 3, pane, 2); line(g, 1.6, "#fff", x + w / 2, Y + 36, x + w / 2, Y + 66); }); box(g, 146, Y + 30, 122, 56, 3, "#f6fafc", 2); for (let i = 0; i < 4; i++) box(g, 151 + i * 28.5, Y + 35, 26.5, 51, 2, pane, 1.8); [138, 276].forEach(x => box(g, x - 4, Y + 24, 8, 62, 0, "#c98a5e", 2));
    /* 바깥 계단 */
    const n = 9, w = 13, h = 76 / n, x0 = 372; g.beginPath(); g.moveTo(x0, FL); for (let i = 0; i < n; i++) { g.lineTo(x0 + i * w, FL - (i + 1) * h); g.lineTo(x0 + (i + 1) * w, FL - (i + 1) * h); } g.lineTo(x0 + n * w, FL); g.closePath(); g.fillStyle = "#cfc6bb"; g.fill(); g.lineWidth = 2; g.strokeStyle = LN; g.stroke(); line(g, 3.5, "#f4f7f9", x0 + 4, FL - 40, x0 + n * w, FL - 116); line(g, 2, LN, x0 + 4, FL - 8, x0 + 4, FL - 40); line(g, 2, LN, x0 + 58, FL - 40, x0 + 58, FL - 76); line(g, 2, LN, x0 + n * w - 2, FL - 76, x0 + n * w - 2, FL - 114);
    g.restore();
  };
  /* 뒤로 지나가는 차 두 대. 왼쪽에서 와서 앞질러 간다 */
  const CAR = [["관장님 차", "#41527a", 0], ["부장님 차", "#f2f0ea", 1]];
  const ride = (g, v, t, now, c) => {
    if (!c) return; const [name, col, tall] = CAR[c.who], x = v.x0 - 200 + (v.x1 - v.x0 + 420) * c.q, y = FL + 13 + Math.sin(now / 60) * .7, r = tall ? 10 : 0; g.save(); g.translate(x, y);
    if (t > 80) { const l = g.createLinearGradient(170, 0, 330, 0); l.addColorStop(0, "rgba(255,236,150,.55)"); l.addColorStop(1, "rgba(255,236,150,0)"); g.fillStyle = l; g.beginPath(); g.moveTo(168, -30); g.lineTo(330, -44); g.lineTo(330, 6); g.lineTo(168, -18); g.closePath(); g.fill(); }
    g.fillStyle = "rgba(58,28,60,.28)"; g.beginPath(); g.ellipse(88, 1, 92, 6, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(tall ? 18 : 34, -40); g.lineTo(tall ? 26 : 56, -64 - r); g.quadraticCurveTo(tall ? 28 : 60, -68 - r, 66, -68 - r); g.lineTo(108, -68 - r); g.quadraticCurveTo(114, -68 - r, 118, -63 - r); g.lineTo(138, -40); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 2.5; g.strokeStyle = LN; g.stroke();
    const win = t > 80 ? "#ffe9a0" : "#bfe3f5"; [[tall ? 34 : 60, 24], [92, 1]].forEach(([a], i) => { const b = i ? 122 : 86; g.beginPath(); g.moveTo(a + (i ? 0 : tall ? 0 : 4), -61 - r); g.lineTo(i ? 109 : b, -61 - r); g.lineTo(b + (i ? 6 : 0), -42); g.lineTo(a - (i ? 0 : tall ? 5 : 10), -42); g.closePath(); g.fillStyle = win; g.fill(); g.lineWidth = 2; g.stroke(); });
    box(g, 6, -43, 168, 30, [10, 18, 8, 8], col); box(g, 164, -36, 10, 9, 3, "#fff3a6", 2); box(g, 6, -36, 7, 10, 2, "#e3301b", 2); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(16, -38, 140, 3);
    [44, 136].forEach(k => { ball(g, k, -13, 14, "#3a3140"); ball(g, k, -13, 6.5, "#d9dee2", 2); const a = now / 45; line(g, 2, "#3a3140", k - Math.cos(a) * 5, -13 - Math.sin(a) * 5, k + Math.cos(a) * 5, -13 + Math.sin(a) * 5); });
    g.font = `15px ${F}`; const w = g.measureText(name).width + 18; box(g, 88 - w / 2, -100 - r, w, 24, 12, "#fff", 2.2); say(g, name, 88, -83 - r, 15, LN); g.restore();
  };
  const WIN = (g, x, w, h, lit) => { const y = FL - h, n = Math.floor((w - 12) / 26); for (let i = 0; i < n; i++) box(g, x + (w - n * 26) / 2 + i * 26 + 4, y + 12, 18, 18, 3, lit ? "#ffe682" : "#eaf6fb", 2); box(g, x + 10, y + h - 34, w * .42, 26, 4, lit ? "#ffe682" : "#dff1f7", 2); }, SIGN = (g, x, w, h, name, c, lit) => { box(g, x + 6, FL - 74, w - 12, 20, 6, lit ? "#fff6c4" : "#fffdf6"); say(g, name, x + w / 2, FL - 58.5, 15, c); };
  const shop = (g, x, [name, w, h, c, awn]) => {
    box(g, x, FL - h, w, h + 3, [8, 8, 0, 0], c); SIGN(g, x, w, h, name, awn);
    const k = 6, s = (w + 8) / k; for (let i = 0; i < k; i++) { g.beginPath(); g.roundRect(x - 4 + i * s, FL - 52, s, 14, [0, 0, s / 2, s / 2]); g.fillStyle = i % 2 ? "#fffdf6" : awn; g.fill(); g.lineWidth = 2; g.strokeStyle = LN; g.stroke(); }
    WIN(g, x, w, h); box(g, x + w - 34, FL - 36, 22, 38, [5, 5, 0, 0], "#8d5a35", 2);
  };
  /* 불 켜진 가게: 창과 간판은 어스름에 물들지 않고, 앞길까지 환하다 */
  const lamp = (g, x, on) => { line(g, 4, LN, x, FL, x, FL - 150); ball(g, x, FL - 156, 9, on ? "#fff0a8" : "#d9dee2", 2); if (!on) return; const l = g.createRadialGradient(x, FL - 156, 6, x, FL - 156, 74); l.addColorStop(0, "rgba(255,226,120,.5)"); l.addColorStop(1, "rgba(255,226,120,0)"); g.fillStyle = l; g.fillRect(x - 76, FL - 232, 152, 152); };
  const lights = (g, a, b, see, t, o, to, end) => {
    rep(a - LEN, Math.min(b, to), LEN, o + 60, x => { if (x < o) return; SHOP.forEach(([name, w, h, , awn], k) => {
      if (see(x - 14, w + 28) && x + w + 8 < to && glow(x, t)) { WIN(g, x, w, h, true); SIGN(g, x, w, h, name, awn, true); const l = g.createRadialGradient(x + w / 2, FL - 14, 6, x + w / 2, FL - 14, w * .7); l.addColorStop(0, "rgba(255,226,120,.42)"); l.addColorStop(1, "rgba(255,226,120,0)"); g.fillStyle = l; g.fillRect(x - 14, FL - 52, w + 28, 82); }
      x += w + 10; if (k % 2 && see(x - 81, 152) && x < to) lamp(g, x - 5, glow(x, t, 74, 16)); }); });
    rep(a - 560, b, 560, to + 10, x => { if (x < to || x + 560 > end || !see(x, 440)) return; panes(g, x + 10, 150, 232, true); panes(g, x + 300, 128, 200, true); box(g, x + 188, FL - 54, 30, 26, 4, "#ffe682", 2); });
    for (let x = Math.ceil(to / 236) * 236; x < b + 80; x += 236) if (x < end - 120 && see(x - 76, 152)) lamp(g, x, true);
  };
  const tree = (g, x, t) => { box(g, x - 7, FL - 62, 14, 62, 3, "#8d5a35"); const c = t > 100 ? ["#3d6b58", "#4b7d63"] : t > 60 ? ["#7e9a45", "#99b257"] : ["#5fa35a", "#75b453"]; ball(g, x - 22, FL - 74, 25, c[0]); ball(g, x + 24, FL - 78, 24, c[0]); ball(g, x, FL - 102, 34, c[1]); };
  const panes = (g, x, w, h, only) => { for (let r = 0; r < Math.floor((h - 44) / 34); r++) for (let i = 0; i < 4; i++) { const on = (r * 7 + i * 5 + w) % 3; if (on || !only) box(g, x + 12 + i * (w - 20) / 4, FL - h + 36 + r * 34, 20, 21, 3, on ? "#ffe682" : "#66719c", 2); } };
  const flat = (g, x, w, h, c, no) => { box(g, x, FL - h, w, h, [6, 6, 0, 0], c); say(g, no, x + w / 2, FL - h + 24, 18, LN, T); panes(g, x, w, h); };
  const house = (g, x, c, roofc) => { box(g, x, FL - 74, 104, 74, 2, c); g.beginPath(); g.moveTo(x - 12, FL - 72); g.lineTo(x + 52, FL - 124); g.lineTo(x + 116, FL - 72); g.closePath(); g.fillStyle = roofc; g.fill(); g.lineWidth = 2.5; g.strokeStyle = LN; g.stroke(); box(g, x + 12, FL - 54, 30, 26, 4, "#ffe682", 2); box(g, x + 62, FL - 50, 26, 50, [6, 6, 0, 0], "#8d5a35", 2); };
  const stop = (g, x) => { g.fillStyle = LN; g.fillRect(x - 2.5, FL - 84, 5, 88); box(g, x - 25, FL - 116, 50, 38, 9, "#2f7fb5"); say(g, "버스", x, FL - 91, 15, "#fff"); };
  /* 어두워지면 거리에 그늘을 한 겹 */
  const dusk = (g, a, b, t) => { const dim = Math.max(0, Math.min(.42, (t - 72) / 130)); if (!dim) return; const e = g.createLinearGradient(0, 210, 0, 370); e.addColorStop(0, "rgba(45,28,96,0)"); e.addColorStop(1, `rgba(45,28,96,${dim})`); g.fillStyle = e; g.fillRect(a, 210, b - a, FL - 210); };
  const paving = (g, a, b, t) => floor(g, a, b, t > 112 ? "#b9a6c9" : t > 84 ? "#d9bfc0" : "#f3dfc0", "rgba(74,44,23,.16)", 44);

  /* 하늘, 해, 달, 별, 구름, 산 */
  const heaven = (g, v, t, now, go) => {
    const w = v.x1 - v.x0, s = g.createLinearGradient(0, 40, 0, FL); s.addColorStop(0, sky(t, 1)); s.addColorStop(1, sky(t, 2)); g.fillStyle = s; g.fillRect(v.x0, v.y0, w, v.y1 - v.y0);
    if (t > 104 && t < T9 + 2) { g.fillStyle = "#fff"; for (let i = 0; i < 40; i++) { const x = v.x0 + (i * 137.5) % w, y = 60 + (i * 71) % 210; g.globalAlpha = Math.min(1, (t - 104) / 20, (T9 + 2 - t) / 3) * (.45 + .4 * (still() ? .5 : Math.sin(now / 400 + i))); g.beginPath(); g.arc(x, y, 1.1 + i % 3 * .5, 0, 7); g.fill(); } g.globalAlpha = 1; }
    const cx = (v.x0 + v.x1) / 2, sun = 110 + Math.max(0, t - 40) * 5; if (t < 96) { ball(g, cx + 118, sun, 38, "rgba(255,255,255,.35)", 0); ball(g, cx + 118, sun, 28, t < 60 ? "#fff3a6" : "#ff8a5c", 0); } else if (t < T8 + 1) { g.globalAlpha = clamp((T8 + 1 - t) / 2.5); const y = Math.max(112, 330 - (t - 96) * 9); ball(g, cx - 122, y, 24, "#fff6cf", 0); ball(g, cx - 130, y - 6, 5, "rgba(74,60,130,.22)", 0); ball(g, cx - 114, y + 8, 7, "rgba(74,60,130,.22)", 0); g.globalAlpha = 1; } cosmos(g, v, t, now, go);
    g.fillStyle = `rgba(255,255,255,${t < 84 ? .72 : t < T8 - 2 ? .3 : t < T9 - 1 ? 0 : .8 * clamp((t - T9 + 1) / 2)})`; [[40, 106, 64], [250, 142, 52], [130, 200, 58], [330, 236, 46]].forEach(([x, y, a], i) => { const X = v.x0 + ((x - v.x0 + now / (90 + i * 22) - go * .05) % (w + 160) + w + 160) % (w + 160) - 80; g.beginPath(); g.roundRect(X - a / 2, y, a, 15, 8); g.fill(); g.beginPath(); g.arc(X - a * .08, y + 2, a * .21, 0, 7); g.arc(X + a * .2, y + 4, a * .14, 0, 7); g.fill(); });
    [[3, 300, 86, 190, .08], [4, 348, 62, 128, .16]].forEach(([n, base, h, step, k]) => { g.fillStyle = sky(t, n); g.beginPath(); g.moveTo(v.x0, FL); const o = -((go * k) % step); for (let x = Math.floor(v.x0 / step) * step + o - step; x < v.x1 + step; x += step) { g.lineTo(x, base + h * .55); g.quadraticCurveTo(x + step * .28, base - h * .5, x + step * .5, base); g.quadraticCurveTo(x + step * .72, base + h * .1, x + step, base + h * .55); } g.lineTo(v.x1, FL); g.fill(); });
    paradise(g, v, t, now, go);
  };
  /* 위에 있는 서류장(안에서)과 일감 먹구름(밖에서). 물건은 이 아래에서 떨어진다 */
  const BIND = ["#e3301b", "#ffb02e", "#3cb27f", "#4a90e2", "#a36bd6", "#fff6c9"], shelf = (g, a, b, y0) => { g.fillStyle = "#a9743f"; g.fillRect(a, y0, b - a, TOP - y0); for (let y = TOP - 9, r = 0; y > y0 - 60; y -= 52, r++) { g.fillStyle = "#7d5128"; g.fillRect(a, y - 43, b - a, 43); for (let x = Math.floor(a / 17) * 17, i; x < b; x += 17) { i = Math.abs(Math.round(x / 17) * 7 + r * 5); if (i % 11 === 3) { box(g, x, y - 22, 33, 22, 2, "#f0c47c", 1.8); x += 17; continue; } const h = 28 + i % 4 * 3; box(g, x + 1, y - h, 14, h, 2, BIND[i % 6], 1.8); g.fillStyle = "rgba(255,255,255,.8)"; g.fillRect(x + 4.5, y - h + 6, 7, 9); } g.fillStyle = "#c98f58"; g.fillRect(a, y - 1, b - a, 9); g.fillStyle = LN; g.fillRect(a, y - 2, b - a, 2); g.fillRect(a, y + 7, b - a, 2); } };
  const cloud = (g, v, now, t) => { const w = v.x1 - v.x0, q = clamp((t - T9 + 1) / 3); const top = g.createLinearGradient(0, v.y0, 0, TOP); top.addColorStop(0, blend("#5a5080", "#ffdcea", q)); top.addColorStop(1, blend("#5a5080", "#ffffff", q)); for (const [c, d, r] of [[blend("#40385f", "#f0c9dc", q), 0, 30], [top, -9, 27]]) { g.fillStyle = c; g.beginPath(); g.rect(v.x0, v.y0 - 80, w, TOP + 58 + d - v.y0); for (let x = Math.floor(v.x0 / 34) * 34, i = 0; x < v.x1 + 34; x += 34, i++) { const y = TOP - 26 + d + Math.sin(now / 300 + i * 1.7) * 2.5; g.moveTo(x + r, y); g.arc(x, y, r - i % 3 * 3, 0, 7); } g.fill(); } };

  /* 보이는 범위 v = {x0, x1, y0, y1}(판 좌표). t: 게임 시간(초). W: 달리는 폭. 지금 나오는 곳이 가운데를 지날 때 이름이 바뀐다 */
  const edge = (i, W) => AT[i] + W / 2, back = (g, v, t, now, W) => {
    const go = D.way(t), a = v.x0 + go, b = v.x1 + go, see = (x, w) => x < b + 4 && x + w > a - 4, OUT = edge(4, W);
    if (b > OUT) heaven(g, v, t, now, go); g.save(); g.translate(-go, 0);
    /* 바깥은 길과 어스름을 한 번에 깔고, 상가거리는 밤이 되어도 이어진다 */
    const E8 = edge(8, W), E9 = edge(9, W); if (b > OUT && a < E8) { const A = Math.max(a, OUT), B = Math.min(b, E8); g.save(); if (b > E8) { g.beginPath(); g.rect(a - 4, v.y0 - 4, E8 - a + 4, v.y1 - v.y0 + 70); g.clip(); } ROOM.front(g, A, B, see, t, now, OUT); ROOM.street(g, A, B, see, t, now, edge(5, W), edge(7, W)); ROOM.far(g, A, B, see, t, now, edge(7, W), E8); dusk(g, A, B, t); paving(g, A, B + 1, t); lights(g, A, B, see, t, edge(5, W), edge(7, W), E8); g.restore(); }
    if (b > E8 && a < E9) { const A = Math.max(a, E8), B = Math.min(b, E9); ROOM.space(g, A, B, see, t, now, E8, E9); moon(g, A, B + 1); } if (b > E9) { const A = Math.max(a, E9); ROOM.sky(g, A, b, see, t, now, E9); puff(g, A, b + 1); }
    if (see(E8 - 110, 340)) pad(g, E8, t, now); if (see(E9 - 100, 200)) gate(g, E9);
    for (let i = 0; i < 4; i++) { const from = i ? edge(i, W) : -1e9, A = Math.max(a, from), B = Math.min(b, edge(i + 1, W)); if (A >= B) continue; g.save(); g.beginPath(); g.rect(A - (A > a ? 1 : 4), v.y0 - 4, B - A + (B < b ? 2 : 9), v.y1 - v.y0 + 70); g.clip(); ROOM[D.STAGE[i].id](g, A - 1, B + 2, see, t, now, from); g.restore(); }
    [[1, "계단", "#bfe0dc"], [2, "1층 카페", "#d9ecdf"], [3, "1층 로비", "#ffe3c4"], [4, "퇴근문", "#c9ecf9"]].forEach(([i, s, c]) => { const x = edge(i, W); if (see(x - 60, 120)) { door(g, x, s, c, i === 4 ? 92 : 74); } });
    g.restore();
  };
  const roof = (g, v, t, now, W) => {
    const go = D.way(t), OUT = edge(4, W) - go; if (OUT > v.x0) { g.save(); g.beginPath(); g.rect(v.x0 - 2, v.y0 - 4, Math.min(OUT, v.x1) - v.x0 + 4, TOP - v.y0 + 6); g.clip(); g.translate(-go, 0); shelf(g, v.x0 + go, Math.min(OUT, v.x1) + go, v.y0); g.restore(); }
    if (OUT < v.x1) { const q = Math.min(1, (v.x1 - OUT) / 200); g.save(); if (OUT > v.x0) { g.beginPath(); g.rect(OUT, v.y0 - 4, v.x1 - OUT + 4, 400); g.clip(); } g.translate(0, -60 * (1 - q)); cloud(g, v, now, t); g.restore(); }
  };
  /* 위에서 내다보며 말하는 얼굴과 말풍선. big: 소리 지르는 중 */
  const boss = (g, x, W, kid, f, text, big, now) => {
    const s = big ? 108 : 84, im = face(kid, f), y = big ? 25 : 23, j = big && !still() ? Math.sin(now / 18) * 1.8 : 0; if (im) { g.save(); g.translate(x + j, y); g.rotate(big && !still() ? Math.sin(now / 40) * .07 : 0); g.drawImage(im, -s / 2, -s * .39, s, s * im.height / im.width); g.restore(); }
    if (!text) return; g.font = `${big ? 21 : 16}px ${big ? T : F}`; const w = g.measureText(text).width + 22, h = big ? 33 : 27, right = x < W / 2, X = right ? x + s * .36 : x - s * .36 - w, Y = 21 - h / 2 + 2; g.beginPath(); g.moveTo(right ? X + 4 : X + w - 4, Y + h * .36); g.lineTo(right ? X - 8 : X + w + 8, Y + h * .55); g.lineTo(right ? X + 4 : X + w - 4, Y + h * .74); g.closePath(); g.lineWidth = 5; g.lineJoin = "round"; g.strokeStyle = LN; g.stroke(); box(g, X, Y, w, h, 13, big ? "#e3301b" : "#fff"); g.fillStyle = big ? "#e3301b" : "#fff"; g.beginPath(); g.moveTo(right ? X + 5 : X + w - 5, Y + h * .36); g.lineTo(right ? X - 8 : X + w + 8, Y + h * .55); g.lineTo(right ? X + 5 : X + w - 5, Y + h * .74); g.fill(); g.fillStyle = big ? "#fff" : LN; g.textAlign = "center"; g.fillText(text, X + w / 2, Y + h * (big ? .72 : .7));
  };
  /* 넓은 화면에서 움직일 수 있는 데까지만 밝게, 양옆은 기둥 바깥으로 */
  const sides = (g, v, W) => { if (v.x0 > -6) return; g.fillStyle = "rgba(58,28,60,.3)"; g.fillRect(v.x0, v.y0, -v.x0 - 12, v.y1 - v.y0); g.fillRect(W + 12, v.y0, v.x1 - W - 12, v.y1 - v.y0); [-14, W].forEach(x => { box(g, x, v.y0 - 6, 14, v.y1 - v.y0 + 12, 0, "#fff3cf"); g.fillStyle = "#e98a63"; for (let y = v.y0; y < v.y1; y += 44) g.fillRect(x + 1.5, y, 11, 20); }); };
  const bang = (g, x, y, r, text) => { g.save(); g.translate(x, y); g.rotate(-.12); for (const [k, c] of [[1.16, LN], [1, "#ffd23f"], [.7, "#fff"]]) { g.beginPath(); for (let i = 0; i < 22; i++) { const a = i / 11 * Math.PI, q = (i % 2 ? .66 : 1 + (i % 4 ? .1 : 0)) * r * k; g.lineTo(Math.cos(a) * q * 1.25, Math.sin(a) * q); } g.closePath(); g.fillStyle = c; g.fill(); } g.font = `${r * .78}px ${T}`; g.textAlign = "center"; g.lineWidth = 7; g.lineJoin = "round"; g.strokeStyle = LN; g.strokeText(text, 0, r * .28); g.fillStyle = "#e3301b"; g.fillText(text, 0, r * .28); g.restore(); };
  /* 경보: 위쪽이 그 경보의 색으로 깜빡이고 등이 돈다. 가운데에는 속도 다섯 칸 */
  const TINT = { late: "227,48,27", chief: "200,10,30", call: "196,20,120", aroma: "150,92,48", car: "38,110,190", chat: "226,150,0" };
  const alarm = (g, v, W, now, a) => {
    const c = TINT[a.type], hot = a.lv === 5, q = still() ? .5 : .5 + .5 * Math.sin(now / (hot ? 60 : 110)), h = hot ? 330 : 170, e = g.createLinearGradient(0, TOP, 0, TOP + h), x0 = Math.max(v.x0, -12), w = Math.min(v.x1, W + 12) - x0; e.addColorStop(0, `rgba(${c},${.24 + (hot ? .3 : .2) * q})`); e.addColorStop(1, `rgba(${c},0)`); g.fillStyle = e; g.fillRect(x0, TOP, w, h);
    [26, W - 26].forEach((x, i) => { box(g, x - 13, TOP + 1, 26, 7, 2, "#5b6b78", 2); g.beginPath(); g.arc(x, TOP + 8, 11, 0, Math.PI); g.closePath(); g.fillStyle = (Math.floor(now / (hot ? 110 : 200)) + i) % 2 ? "#ff5a3c" : "#ffd23f"; g.fill(); g.lineWidth = 2.5; g.strokeStyle = LN; g.stroke(); });
  };
  const PIP = ["#7dbb4c", "#b5cf3a", "#ffd23f", "#ff9a3c", "#e3301b"], speed = (g, x, y, lv, s = 1) => { for (let i = 0; i < 5; i++) { const X = x + (i - 2) * 20 * s, on = i < lv; g.beginPath(); g.moveTo(X - 7 * s, y - 7 * s); g.lineTo(X + 1 * s, y - 7 * s); g.lineTo(X + 8 * s, y); g.lineTo(X + 1 * s, y + 7 * s); g.lineTo(X - 7 * s, y + 7 * s); g.lineTo(X, y); g.closePath(); g.fillStyle = on ? PIP[i] : "#e7dccb"; g.fill(); g.lineWidth = 2 * s; g.lineJoin = "round"; g.strokeStyle = LN; g.stroke(); } };
  const gauge = (g, W, a, name) => { g.font = `15px ${F}`; const s = `속도 ${a.lv}`, n = g.measureText(s).width, m = g.measureText(name).width, w = n + m + 140, x = W / 2 - w / 2; box(g, x, TOP + 9, w, 27, 13, "#fffdf6", 2.5); g.textAlign = "left"; g.fillStyle = LN; g.fillText(s, x + 12, TOP + 28); speed(g, x + 12 + n + 58, TOP + 22.5, a.lv); g.fillStyle = a.lv > 3 ? "#d6341f" : LN; g.fillText(name, x + n + 127, TOP + 28); };
  /* 커피 향기: 김이 한쪽으로 흘러가고, 그쪽 끝에 커다란 잔이 기다린다 */
  const aroma = (g, W, a, t, now) => {
    const k = Math.max(0, Math.min(1, (t - a.from) / .7, (a.till - t) / .35)), L = a.side < 0, X = L ? 0 : W, d = L ? 1 : -1; if (!k) return; g.save(); g.globalAlpha = k;
    const e = g.createLinearGradient(X, 0, X + d * 120, 0); e.addColorStop(0, "rgba(120,66,28,.6)"); e.addColorStop(.32, "rgba(150,92,48,.3)"); e.addColorStop(1, "rgba(150,92,48,0)"); g.fillStyle = e; g.fillRect(L ? 0 : W - 120, D.GROUND - 190, 120, 200);
    g.lineCap = "round"; for (let i = 0; i < 9; i++) { const q = (now / (1500 - a.lv * 190) + i * .37) % 1, x = X + d * (W * .95 * (1 - q) + 20), y = D.GROUND - 24 - (i * 37) % 118, len = 34 + i % 3 * 12; g.globalAlpha = k * Math.sin(q * Math.PI) * .9; for (const [lw, col] of [[8, "rgba(120,66,28,.35)"], [4.5, "#fff6e6"]]) { g.lineWidth = lw; g.strokeStyle = col; g.beginPath(); for (let s = 0; s <= 10; s++) g.lineTo(x + d * s / 10 * len, y + Math.sin(s / 10 * 6.3 + now / 130 + i) * 5); g.stroke(); } }
    g.globalAlpha = k; const im = item(4), z = 92 + Math.sin(now / 120) * 4; if (im) { g.save(); g.translate(X + d * 14, D.GROUND - 34); g.rotate(d * (.16 + .05 * Math.sin(now / 90))); g.drawImage(im, -z / 2, -z / 2, z, z); g.restore(); } g.restore();
  };
  /* 긴급 서류가 떨어질 자리: 위에서 깜빡이고 아래로 점선 */
  const urgent = (g, x, now) => { const on = still() || Math.floor(now / 90) % 2; g.save(); g.setLineDash([9, 9]); g.lineDashOffset = -now / 12; g.lineWidth = 4; g.strokeStyle = on ? "rgba(227,48,27,.75)" : "rgba(227,48,27,.35)"; g.beginPath(); g.moveTo(x, TOP + 40); g.lineTo(x, D.GROUND); g.stroke(); g.setLineDash([]); g.beginPath(); g.ellipse(x, D.GROUND + 2, 20, 5, 0, 0, 7); g.lineWidth = 3; g.stroke(); g.restore(); };
  /* 그림판에 쓰는 글자들(글씨체를 미리 받으려고) */
  const words = [...Object.values(ROOM), back].map(String).concat(String(center), String(pad), String(cosmos), HI, CHEER, SHOP.map(s => s[0]), CAR.map(s => s[0]), "버스").join(""), titles = BLESS.join("") + "화성행" + "오늘할일고마워요카페방송길86층우리복지관소식안내수고한하루춘천남부노인1234567890동";
  return { still, words, titles, LN, F, T, FL, item, runner, face, box, back, ride, roof, boss, sides, bang, alarm, gauge, speed, aroma, urgent, pics: [ITEMS, ITEMS2, RUN, FACES, CAFE] };
})();
