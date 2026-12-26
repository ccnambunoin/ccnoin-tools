/* 퇴근길을 사수하라!의 그림판: 2층 사무실 → 카페 방송길86 → 계단 → 1층 로비 → 복지관 앞 → 상가거리(노을에서 밤까지)가 옆으로 지나갑니다.
   규칙(부딪히는 자리, 빠르기, 언제 어디인지)은 play-dodge-core.js 에만 있고 여기서는 그리기만 합니다. */
window.SCENE = (() => {
  const D = DODGE, LN = "#4a2c17", F = '"Jua","Malgun Gothic",sans-serif', T = '"Bagel Fat One","Jua",sans-serif', FL = D.GROUND - 28, TOP = D.TOP; /* FL: 바닥이 시작되는 높이 */
  const pic = src => { const i = new Image(); i.src = src; return i; }, ITEMS = pic("play/items.webp?v=6"), RUN = pic("play/run.webp?v=6"), FACES = pic("play/faces.webp?v=6"), CAFE = pic("play/cafe.webp?v=6");
  /* 그림 한 칸을 오려 흰 테를 둘러 둔다(밤에도 잘 보이게). 한 번 만든 것은 다시 쓴다 */
  const kept = new Map(), sticker = (im, x, y, w, h, r) => {
    const k = im.src + x + "," + y; if (kept.has(k)) return kept.get(k); if (!im.naturalWidth) return null; const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = w + 2 * r; c.height = h + 2 * r;
    for (let a = 0; a < 20; a++) g.drawImage(im, x, y, w, h, r + Math.cos(a / 10 * Math.PI) * r, r + Math.sin(a / 10 * Math.PI) * r, w, h); g.globalCompositeOperation = "source-in"; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "source-over"; g.drawImage(im, x, y, w, h, r, r, w, h); kept.set(k, c); return c;
  };
  const item = i => sticker(ITEMS, i * 128, 0, 128, 128, 7), runner = (kid, f) => sticker(RUN, f * 238, PLAY.KID.indexOf(kid) * 277, 238, 277, 7), face = (kid, f) => sticker(FACES, PLAY.FACE.indexOf(f) * 240, PLAY.KID.indexOf(kid) * 180, 240, 180, 6);
  /* 시간에 따라 바뀌는 하늘: 위, 아래, 먼 산, 가까운 산 */
  const SKY = [[0, "#8fd6f7", "#fff0c4", "#a9cf9a", "#86b979"], [46, "#ffc46b", "#fff0b0", "#c9b277", "#a2985c"], [78, "#f0709a", "#ffd08a", "#a56a86", "#7b5273"], [112, "#5a4aa0", "#f29ab0", "#5d4b87", "#463a70"], [145, "#1f2a63", "#5b569c", "#333a70", "#262c5a"]];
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
  const AT = D.STAGE.map(s => s.t * D.WALK), ROOM = {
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
      const lit = t > 58; if (see(o - 10, 420)) { box(g, o - 8, 96, 372, FL - 94, [0, 14, 0, 0], "#f1b48b"); g.fillStyle = "rgba(74,44,23,.1)"; for (let y = 112; y < FL; y += 14) g.fillRect(o - 6, y, 368, 1.4); [[70, 150], [170, 150], [270, 150], [270, 268]].forEach(([x, y]) => box(g, o + x, y, 62, 52, 5, lit ? "#ffe682" : "#dff1f7")); box(g, o + 48, 214, 206, 34, 8, "#fff"); say(g, "춘천남부노인복지관", o + 151, 238, 19, "#3f7d2f", T); g.fillStyle = "#e98a63"; g.beginPath(); g.moveTo(o - 8, 318); g.lineTo(o + 122, 318); g.lineTo(o + 106, 338); g.lineTo(o - 8, 338); g.fill(); g.lineWidth = 2.5; g.strokeStyle = LN; g.stroke(); }
      if (see(o + 380, 90)) tree(g, o + 420, t); if (see(o + 450, 130)) { line(g, 6, LN, o + 512, FL, o + 512, FL - 120); box(g, o + 456, FL - 146, 112, 32, 6, "#75b453"); say(g, "상가거리", o + 503, FL - 124, 18, "#fff"); line(g, 4, "#fff", o + 546, FL - 137, o + 555, FL - 130, o + 546, FL - 123); box(g, o + 462, FL - 104, 98, 28, 6, "#fff"); say(g, "잘 가요, 내일 봐요!", o + 511, FL - 85, 11.5, LN); }
      if (see(o + 570, 110)) { box(g, o + 576, FL - 36, 84, 9, 4, "#c98f58"); box(g, o + 576, FL - 62, 84, 14, 4, "#c98f58"); g.fillStyle = LN; [584, 646].forEach(x => g.fillRect(o + x, FL - 28, 6, 28)); } if (see(o + 640, 110)) tree(g, o + 690, t);
    },
    /* o부터 to까지: 가게는 반쪽만 나오지 않게 통째로 */
    street(g, a, b, see, t, now, o, to) {
      const lit = t > 72; rep(a - LEN, b, LEN, o + 14, (x, i) => { if (x < o) return; const k = x; for (const s of SHOP) { if (see(x - 8, s[1] + 16) && x + s[1] + 8 < to) shop(g, x, s, lit); x += s[1] + 10; } [[96, 0], [430, 1]].forEach(([d, j]) => { const n = i * 2 + j; if (see(k + d, 210) && k + d + 200 < to) flag(g, k + d, 268 + j * 14, 196, CHEER[n % CHEER.length], ["#d6341f", "#2f7fb5", "#1f7a45", "#8a4fc0"][n % 4], Math.sin(now / 700 + d) * 2.5); }); });
    },
    far(g, a, b, see, t, now, o) {
      rep(a - 560, b, 560, o + 10, (x, i) => { if (x < o || !see(x - 10, 600)) return; flat(g, x + 10, 150, 232, "#cfd8ea", `${101 + i % 5}동`); house(g, x + 176, "#f6a58c", "#8a4b6d"); flat(g, x + 300, 128, 200, "#e7dcc0", `${103 + i % 5}동`); stop(g, x + 462); tree(g, x + 520, t); flag(g, x + 162, 252, 136, CHEER[(i + 3) % CHEER.length], "#d6341f", Math.sin(now / 700 + i) * 2.5); });
    }
  };
  const CHEER = ["오늘도 수고했어요!", "선생님 최고!", "집에 가면 푹 쉬어요", "내일도 같이 힘내요", "맛있는 저녁 드세요", "덕분에 든든해요", "이제 진짜 퇴근!", "섬기는 손, 고마워요"];
  const SHOP = [["닭갈비", 104, 118, "#f6a58c", "#d6341f"], ["꽃집", 78, 96, "#f7d6e4", "#d9578a"], ["막국수", 112, 134, "#f4e2b0", "#b0702c"], ["빵집", 84, 104, "#fbe0b8", "#c9762b"], ["문구점", 98, 126, "#c4e3f2", "#2f7fb5"], ["감자빵", 92, 100, "#e7dcc0", "#7d8f3a"], ["약국", 76, 112, "#d9f0dc", "#2a9355"]], LEN = SHOP.reduce((s, a) => s + a[1] + 10, 0);
  const shop = (g, x, [name, w, h, c, awn], lit) => {
    const y = FL - h; box(g, x, y, w, h + 3, [8, 8, 0, 0], c); for (let i = 0, n = Math.floor((w - 12) / 26); i < n; i++) box(g, x + (w - n * 26) / 2 + i * 26 + 4, y + 12, 18, 18, 3, lit ? "#ffe682" : "#eaf6fb", 2);
    box(g, x + 6, y + h - 74, w - 12, 20, 6, "#fffdf6"); say(g, name, x + w / 2, y + h - 58.5, 15, awn);
    const k = 6, s = (w + 8) / k; for (let i = 0; i < k; i++) { g.beginPath(); g.roundRect(x - 4 + i * s, y + h - 52, s, 14, [0, 0, s / 2, s / 2]); g.fillStyle = i % 2 ? "#fffdf6" : awn; g.fill(); g.lineWidth = 2; g.strokeStyle = LN; g.stroke(); }
    box(g, x + 10, y + h - 34, w * .42, 26, 4, lit ? "#ffe682" : "#dff1f7", 2); box(g, x + w - 34, y + h - 36, 22, 38, [5, 5, 0, 0], "#8d5a35", 2);
  };
  const tree = (g, x, t) => { box(g, x - 7, FL - 62, 14, 62, 3, "#8d5a35"); const c = t > 100 ? ["#3d6b58", "#4b7d63"] : t > 60 ? ["#7e9a45", "#99b257"] : ["#5fa35a", "#75b453"]; ball(g, x - 22, FL - 74, 25, c[0]); ball(g, x + 24, FL - 78, 24, c[0]); ball(g, x, FL - 102, 34, c[1]); };
  const flat = (g, x, w, h, c, no) => { box(g, x, FL - h, w, h, [6, 6, 0, 0], c); say(g, no, x + w / 2, FL - h + 24, 18, LN, T); for (let r = 0; r < Math.floor((h - 44) / 34); r++) for (let i = 0; i < 4; i++) box(g, x + 12 + i * (w - 20) / 4, FL - h + 36 + r * 34, 20, 21, 3, (r * 7 + i * 5 + w) % 3 ? "#ffe682" : "#66719c", 2); };
  const house = (g, x, c, roofc) => { box(g, x, FL - 74, 104, 74, 2, c); g.beginPath(); g.moveTo(x - 12, FL - 72); g.lineTo(x + 52, FL - 124); g.lineTo(x + 116, FL - 72); g.closePath(); g.fillStyle = roofc; g.fill(); g.lineWidth = 2.5; g.strokeStyle = LN; g.stroke(); box(g, x + 12, FL - 54, 30, 26, 4, "#ffe682", 2); box(g, x + 62, FL - 50, 26, 50, [6, 6, 0, 0], "#8d5a35", 2); };
  const stop = (g, x) => { g.fillStyle = LN; g.fillRect(x - 2.5, FL - 84, 5, 88); box(g, x - 25, FL - 116, 50, 38, 9, "#2f7fb5"); say(g, "버스", x, FL - 91, 15, "#fff"); };
  /* 어두워지면 거리에 그늘을 한 겹, 가로등 불빛 */
  const dusk = (g, a, b, t) => { const dim = Math.max(0, Math.min(.42, (t - 72) / 130)); if (!dim) return; const e = g.createLinearGradient(0, 210, 0, 370); e.addColorStop(0, "rgba(45,28,96,0)"); e.addColorStop(1, `rgba(45,28,96,${dim})`); g.fillStyle = e; g.fillRect(a, 210, b - a, FL - 210); for (let x = Math.floor(a / 236) * 236; x < b + 118; x += 236) { line(g, 4, LN, x + 56, FL, x + 56, FL - 150); ball(g, x + 56, FL - 156, 9, "#fff0a8", 2); const l = g.createRadialGradient(x + 56, FL - 156, 6, x + 56, FL - 156, 74); l.addColorStop(0, "rgba(255,226,120,.5)"); l.addColorStop(1, "rgba(255,226,120,0)"); g.fillStyle = l; g.fillRect(x - 20, FL - 232, 152, 152); } };
  const paving = (g, a, b, t) => floor(g, a, b, t > 112 ? "#b9a6c9" : t > 84 ? "#d9bfc0" : "#f3dfc0", "rgba(74,44,23,.16)", 44);

  /* 하늘, 해, 달, 별, 구름, 산 */
  const heaven = (g, v, t, now, go) => {
    const w = v.x1 - v.x0, s = g.createLinearGradient(0, 40, 0, FL); s.addColorStop(0, sky(t, 1)); s.addColorStop(1, sky(t, 2)); g.fillStyle = s; g.fillRect(v.x0, v.y0, w, v.y1 - v.y0);
    if (t > 104) { g.fillStyle = "#fff"; for (let i = 0; i < 40; i++) { const x = v.x0 + (i * 137.5) % w, y = 60 + (i * 71) % 210; g.globalAlpha = Math.min(1, (t - 104) / 20) * (.45 + .4 * Math.sin(now / 400 + i)); g.beginPath(); g.arc(x, y, 1.1 + i % 3 * .5, 0, 7); g.fill(); } g.globalAlpha = 1; }
    const cx = (v.x0 + v.x1) / 2, sun = 110 + Math.max(0, t - 40) * 5; if (t < 96) { ball(g, cx + 118, sun, 38, "rgba(255,255,255,.35)", 0); ball(g, cx + 118, sun, 28, t < 60 ? "#fff3a6" : "#ff8a5c", 0); } else { const y = Math.max(112, 330 - (t - 96) * 9); ball(g, cx - 122, y, 24, "#fff6cf", 0); ball(g, cx - 130, y - 6, 5, "rgba(74,60,130,.22)", 0); ball(g, cx - 114, y + 8, 7, "rgba(74,60,130,.22)", 0); }
    g.fillStyle = `rgba(255,255,255,${t < 84 ? .72 : .3})`; [[40, 106, 64], [250, 142, 52], [130, 200, 58], [330, 236, 46]].forEach(([x, y, a], i) => { const X = v.x0 + ((x - v.x0 + now / (90 + i * 22) - go * .05) % (w + 160) + w + 160) % (w + 160) - 80; g.beginPath(); g.roundRect(X - a / 2, y, a, 15, 8); g.fill(); g.beginPath(); g.arc(X - a * .08, y + 2, a * .21, 0, 7); g.arc(X + a * .2, y + 4, a * .14, 0, 7); g.fill(); });
    [[3, 300, 86, 190, .08], [4, 348, 62, 128, .16]].forEach(([n, base, h, step, k]) => { g.fillStyle = sky(t, n); g.beginPath(); g.moveTo(v.x0, FL); const o = -((go * k) % step); for (let x = Math.floor(v.x0 / step) * step + o - step; x < v.x1 + step; x += step) { g.lineTo(x, base + h * .55); g.quadraticCurveTo(x + step * .28, base - h * .5, x + step * .5, base); g.quadraticCurveTo(x + step * .72, base + h * .1, x + step, base + h * .55); } g.lineTo(v.x1, FL); g.fill(); });
  };
  /* 위에 있는 서류장(안에서)과 일감 먹구름(밖에서). 물건은 이 아래에서 떨어진다 */
  const BIND = ["#e3301b", "#ffb02e", "#3cb27f", "#4a90e2", "#a36bd6", "#fff6c9"], shelf = (g, a, b, y0) => { g.fillStyle = "#a9743f"; g.fillRect(a, y0, b - a, TOP - y0); for (let y = TOP - 9, r = 0; y > y0 - 60; y -= 52, r++) { g.fillStyle = "#7d5128"; g.fillRect(a, y - 43, b - a, 43); for (let x = Math.floor(a / 17) * 17, i; x < b; x += 17) { i = Math.abs(Math.round(x / 17) * 7 + r * 5); if (i % 11 === 3) { box(g, x, y - 22, 33, 22, 2, "#f0c47c", 1.8); x += 17; continue; } const h = 28 + i % 4 * 3; box(g, x + 1, y - h, 14, h, 2, BIND[i % 6], 1.8); g.fillStyle = "rgba(255,255,255,.8)"; g.fillRect(x + 4.5, y - h + 6, 7, 9); } g.fillStyle = "#c98f58"; g.fillRect(a, y - 1, b - a, 9); g.fillStyle = LN; g.fillRect(a, y - 2, b - a, 2); g.fillRect(a, y + 7, b - a, 2); } };
  const cloud = (g, v, now) => { const w = v.x1 - v.x0; for (const [c, d, r] of [["#40385f", 0, 30], ["#5a5080", -9, 27]]) { g.fillStyle = c; g.beginPath(); g.rect(v.x0, v.y0 - 80, w, TOP + 58 + d - v.y0); for (let x = Math.floor(v.x0 / 34) * 34, i = 0; x < v.x1 + 34; x += 34, i++) { const y = TOP - 26 + d + Math.sin(now / 300 + i * 1.7) * 2.5; g.moveTo(x + r, y); g.arc(x, y, r - i % 3 * 3, 0, 7); } g.fill(); } };

  /* 보이는 범위 v = {x0, x1, y0, y1}(판 좌표). t: 게임 시간(초). W: 달리는 폭. 지금 나오는 곳이 가운데를 지날 때 이름이 바뀐다 */
  const edge = (i, W) => AT[i] + W / 2, back = (g, v, t, now, W) => {
    const go = t * D.WALK, a = v.x0 + go, b = v.x1 + go, see = (x, w) => x < b + 4 && x + w > a - 4, OUT = edge(4, W);
    if (b > OUT) heaven(g, v, t, now, go); g.save(); g.translate(-go, 0);
    /* 바깥은 길과 어스름을 한 번에 깔고, 상가거리는 밤이 되어도 이어진다 */
    if (b > OUT) { const A = Math.max(a, OUT); ROOM.front(g, A, b, see, t, now, OUT); ROOM.street(g, A, b, see, t, now, edge(5, W), edge(7, W)); ROOM.far(g, A, b, see, t, now, edge(7, W)); dusk(g, A, b, t); paving(g, A, b + 1, t); }
    for (let i = 0; i < 4; i++) { const from = i ? edge(i, W) : -1e9, A = Math.max(a, from), B = Math.min(b, edge(i + 1, W)); if (A >= B) continue; g.save(); g.beginPath(); g.rect(A - (A > a ? 0 : 4), v.y0 - 4, B - A + (B < b ? 0 : 8), v.y1 - v.y0 + 70); g.clip(); ROOM[D.STAGE[i].id](g, A, B + 1, see, t, now, from); g.restore(); }
    [[1, "2층 카페", "#d9ecdf"], [2, "계단", "#bfe0dc"], [3, "1층", "#ffe3c4"], [4, "나가는 곳", "#c9ecf9"]].forEach(([i, s, c]) => { const x = edge(i, W); if (see(x - 60, 120)) { door(g, x, s, c, i === 4 ? 92 : 74); } });
    g.restore();
  };
  const roof = (g, v, t, now, W) => {
    const go = t * D.WALK, OUT = edge(4, W) - go; if (OUT > v.x0) { g.save(); g.beginPath(); g.rect(v.x0 - 2, v.y0 - 4, Math.min(OUT, v.x1) - v.x0 + 4, TOP - v.y0 + 6); g.clip(); g.translate(-go, 0); shelf(g, v.x0 + go, Math.min(OUT, v.x1) + go, v.y0); g.restore(); }
    if (OUT < v.x1) { const q = Math.min(1, (v.x1 - OUT) / 200); g.save(); if (OUT > v.x0) { g.beginPath(); g.rect(OUT, v.y0 - 4, v.x1 - OUT + 4, 400); g.clip(); } g.translate(0, -60 * (1 - q)); cloud(g, v, now); g.restore(); }
  };
  /* 위에서 내다보며 말하는 얼굴과 말풍선. big: 소리 지르는 중 */
  const boss = (g, x, W, kid, f, text, big, now) => {
    const s = big ? 108 : 84, im = face(kid, f), y = big ? 25 : 23, j = big ? Math.sin(now / 18) * 1.8 : 0; if (im) { g.save(); g.translate(x + j, y); g.rotate(big ? Math.sin(now / 40) * .07 : 0); g.drawImage(im, -s / 2, -s * .39, s, s * im.height / im.width); g.restore(); }
    if (!text) return; g.font = `${big ? 21 : 16}px ${big ? T : F}`; const w = g.measureText(text).width + 22, h = big ? 33 : 27, right = x < W / 2, X = right ? x + s * .36 : x - s * .36 - w, Y = 21 - h / 2 + 2; g.beginPath(); g.moveTo(right ? X + 4 : X + w - 4, Y + h * .36); g.lineTo(right ? X - 8 : X + w + 8, Y + h * .55); g.lineTo(right ? X + 4 : X + w - 4, Y + h * .74); g.closePath(); g.lineWidth = 5; g.lineJoin = "round"; g.strokeStyle = LN; g.stroke(); box(g, X, Y, w, h, 13, big ? "#e3301b" : "#fff"); g.fillStyle = big ? "#e3301b" : "#fff"; g.beginPath(); g.moveTo(right ? X + 5 : X + w - 5, Y + h * .36); g.lineTo(right ? X - 8 : X + w + 8, Y + h * .55); g.lineTo(right ? X + 5 : X + w - 5, Y + h * .74); g.fill(); g.fillStyle = big ? "#fff" : LN; g.textAlign = "center"; g.fillText(text, X + w / 2, Y + h * (big ? .72 : .7));
  };
  /* 넓은 화면에서 움직일 수 있는 데까지만 밝게, 양옆은 기둥 바깥으로 */
  const sides = (g, v, W) => { if (v.x0 > -6) return; g.fillStyle = "rgba(58,28,60,.3)"; g.fillRect(v.x0, v.y0, -v.x0 - 12, v.y1 - v.y0); g.fillRect(W + 12, v.y0, v.x1 - W - 12, v.y1 - v.y0); [-14, W].forEach(x => { box(g, x, v.y0 - 6, 14, v.y1 - v.y0 + 12, 0, "#fff3cf"); g.fillStyle = "#e98a63"; for (let y = v.y0; y < v.y1; y += 44) g.fillRect(x + 1.5, y, 11, 20); }); };
  const bang = (g, x, y, r, text) => { g.save(); g.translate(x, y); g.rotate(-.12); for (const [k, c] of [[1.16, LN], [1, "#ffd23f"], [.7, "#fff"]]) { g.beginPath(); for (let i = 0; i < 22; i++) { const a = i / 11 * Math.PI, q = (i % 2 ? .66 : 1 + (i % 4 ? .1 : 0)) * r * k; g.lineTo(Math.cos(a) * q * 1.25, Math.sin(a) * q); } g.closePath(); g.fillStyle = c; g.fill(); } g.font = `${r * .78}px ${T}`; g.textAlign = "center"; g.lineWidth = 7; g.lineJoin = "round"; g.strokeStyle = LN; g.strokeText(text, 0, r * .28); g.fillStyle = "#e3301b"; g.fillText(text, 0, r * .28); g.restore(); };
  /* 야근 경보: 판 둘레가 붉게 깜빡이고 위쪽에 빨간 등이 돈다 */
  const alarm = (g, v, W, now) => { const q = .5 + .5 * Math.sin(now / 110), e = g.createLinearGradient(0, TOP, 0, TOP + 170); e.addColorStop(0, `rgba(227,48,27,${.22 + .2 * q})`); e.addColorStop(1, "rgba(227,48,27,0)"); g.fillStyle = e; g.fillRect(Math.max(v.x0, -12), TOP, Math.min(v.x1, W + 12) - Math.max(v.x0, -12), 170); [26, W - 26].forEach((x, i) => { box(g, x - 13, TOP + 1, 26, 7, 2, "#5b6b78", 2); g.beginPath(); g.arc(x, TOP + 8, 11, 0, Math.PI); g.closePath(); g.fillStyle = (Math.floor(now / 200) + i) % 2 ? "#ff5a3c" : "#ffd23f"; g.fill(); g.lineWidth = 2.5; g.strokeStyle = LN; g.stroke(); }); };
  /* 그림판에 쓰는 글자들(글씨체를 미리 받으려고) */
  const words = [...Object.values(ROOM), back].map(String).concat(CHEER, SHOP.map(s => s[0]), "버스").join(""), titles = "오늘할일고마워요카페방송길86층우리복지관소식안내수고한하루춘천남부노인1234567890동";
  return { words, titles, LN, F, T, FL, item, runner, face, box, back, roof, boss, sides, bang, alarm, pics: [ITEMS, RUN, FACES, CAFE] };
})();
