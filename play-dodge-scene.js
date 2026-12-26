/* 금요일 5시 59분의 그림판: 하늘(오후→노을→밤), 가게 거리, 사무실 창문과 재촉하는 얼굴, 스티커처럼 흰 테를 두른 그림들.
   규칙(부딪히는 자리, 빠르기)은 play-dodge-core.js 에만 있고 여기서는 그리기만 합니다. */
window.SCENE = (() => {
  const D = DODGE, LN = "#4a2c17", F = '"Jua","Malgun Gothic",sans-serif', T = '"Bagel Fat One","Jua",sans-serif', WALK = D.GROUND - 28, FAST = 95, END = FAST * (D.MAX - D.GOAL) + 285;
  const pic = src => { const i = new Image(); i.src = src; return i; }, ITEMS = pic("play/items.webp"), RUN = pic("play/run.webp"), FACES = pic("play/faces.webp");
  /* 그림 한 칸을 오려 흰 테를 둘러 둔다(밤에도 잘 보이게). 한 번 만든 것은 다시 쓴다 */
  const kept = new Map(), sticker = (im, x, y, w, h, r) => {
    const k = im.src + x + "," + y; if (kept.has(k)) return kept.get(k); if (!im.naturalWidth) return null; const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = w + 2 * r; c.height = h + 2 * r;
    for (let a = 0; a < 20; a++) g.drawImage(im, x, y, w, h, r + Math.cos(a / 10 * Math.PI) * r, r + Math.sin(a / 10 * Math.PI) * r, w, h); g.globalCompositeOperation = "source-in"; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "source-over"; g.drawImage(im, x, y, w, h, r, r, w, h); kept.set(k, c); return c;
  };
  const item = i => sticker(ITEMS, i * 128, 0, 128, 128, 7), runner = (kid, f) => sticker(RUN, f * 238, PLAY.KID.indexOf(kid) * 277, 238, 277, 7), face = (kid, f) => sticker(FACES, PLAY.FACE.indexOf(f) * 240, PLAY.KID.indexOf(kid) * 180, 240, 180, 6);
  /* 시간에 따라 바뀌는 색 */
  const SKY = [[0, "#8fd6f7", "#fff0c4", "#a9cf9a", "#86b979"], [38, "#ffc46b", "#fff0b0", "#c9b277", "#a2985c"], [60, "#f0709a", "#ffd08a", "#a56a86", "#7b5273"], [84, "#5a4aa0", "#f29ab0", "#5d4b87", "#463a70"], [108, "#1f2a63", "#5b569c", "#333a70", "#262c5a"]];
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), blend = (a, b, q) => { const A = rgb(a), B = rgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * q))})`; };
  const sky = (t, n) => { let i = 0; while (i < SKY.length - 2 && t > SKY[i + 1][0]) i++; const a = SKY[i], b = SKY[i + 1]; return blend(a[n], b[n], Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0])))); };
  const SHOP = [["닭갈비", 104, 118, "#f6a58c", "#d6341f"], ["꽃집", 78, 96, "#f7d6e4", "#d9578a"], ["막국수", 112, 134, "#f4e2b0", "#b0702c"], ["빵집", 84, 104, "#fbe0b8", "#c9762b"], ["문구점", 98, 126, "#c4e3f2", "#2f7fb5"], ["감자빵", 92, 100, "#e7dcc0", "#7d8f3a"], ["약국", 76, 112, "#d9f0dc", "#2a9355"]], LEN = SHOP.reduce((s, a) => s + a[1] + 10, 0);
  const box = (g, x, y, w, h, r, fill, lw = 2.5) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = LN; g.stroke(); } };
  const shop = (g, x, [name, w, h, wall, awn], lit) => {
    const y = WALK - h; box(g, x, y, w, h + 3, [8, 8, 0, 0], wall); for (let i = 0, n = Math.floor((w - 12) / 26); i < n; i++) box(g, x + (w - n * 26) / 2 + i * 26 + 4, y + 12, 18, 18, 3, lit ? "#ffe682" : "#eaf6fb", 2);
    box(g, x + 6, y + h - 74, w - 12, 20, 6, "#fffdf6"); g.fillStyle = awn; g.font = `15px ${F}`; g.textAlign = "center"; g.fillText(name, x + w / 2, y + h - 58.5);
    const k = 6, s = (w + 8) / k; for (let i = 0; i < k; i++) { g.beginPath(); g.roundRect(x - 4 + i * s, y + h - 52, s, 14, [0, 0, s / 2, s / 2]); g.fillStyle = i % 2 ? "#fffdf6" : awn; g.fill(); g.lineWidth = 2; g.strokeStyle = LN; g.stroke(); }
    box(g, x + 10, y + h - 34, w * .42, 26, 4, lit ? "#ffe682" : "#dff1f7", 2); box(g, x + w - 34, y + h - 36, 22, 38, [5, 5, 0, 0], "#8d5a35", 2);
  };
  const stop = (g, x) => { g.fillStyle = LN; g.fillRect(x - 2.5, WALK - 84, 5, 88); box(g, x - 25, WALK - 116, 50, 38, 9, "#2f7fb5"); g.fillStyle = "#fff"; g.font = `15px ${F}`; g.textAlign = "center"; g.fillText("버스", x, WALK - 91); };
  const bus = (g, x) => { box(g, x, WALK - 82, 190, 76, [16, 16, 8, 8], "#ffd23f"); for (let i = 0; i < 4; i++) box(g, x + 12 + i * 36, WALK - 70, 29, 28, 5, "#fff6c9", 2); box(g, x + 156, WALK - 70, 24, 58, 5, "#fff6c9", 2); g.fillStyle = "#d6341f"; g.fillRect(x + 1.5, WALK - 32, 152, 8); g.fillStyle = LN; g.font = `14px ${F}`; g.textAlign = "center"; g.fillText("집으로", x + 78, WALK - 11); [36, 142].forEach(a => { g.beginPath(); g.arc(x + a, WALK - 4, 13, 0, 7); g.fillStyle = LN; g.fill(); g.beginPath(); g.arc(x + a, WALK - 4, 5, 0, 7); g.fillStyle = "#fff"; g.fill(); }); };
  /* 보이는 범위 v = {x0, x1, y0, y1}(판 좌표). t: 게임 시간(초) */
  const back = (g, v, t, now) => {
    const w = v.x1 - v.x0, go = Math.max(0, t - D.GOAL) * FAST, lit = t > 46, s = g.createLinearGradient(0, 40, 0, WALK); s.addColorStop(0, sky(t, 1)); s.addColorStop(1, sky(t, 2)); g.fillStyle = s; g.fillRect(v.x0, v.y0, w, v.y1 - v.y0);
    if (t > 78) { g.fillStyle = "#fff"; for (let i = 0; i < 40; i++) { const x = v.x0 + (i * 137.5) % w, y = 60 + (i * 71) % 210; g.globalAlpha = Math.min(1, (t - 78) / 14) * (.45 + .4 * Math.sin(now / 400 + i)); g.beginPath(); g.arc(x, y, 1.1 + i % 3 * .5, 0, 7); g.fill(); } g.globalAlpha = 1; }
    const sun = 120 + t * 4.4; if (t < 72) { g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.arc(286, sun, 38, 0, 7); g.fill(); g.fillStyle = t < 38 ? "#fff3a6" : "#ff8a5c"; g.beginPath(); g.arc(286, sun, 28, 0, 7); g.fill(); } else { const y = Math.max(104, 330 - (t - 72) * 9); g.fillStyle = "#fff6cf"; g.beginPath(); g.arc(74, y, 24, 0, 7); g.fill(); g.fillStyle = "rgba(74,60,130,.22)"; g.beginPath(); g.arc(66, y - 6, 5, 0, 7); g.arc(82, y + 8, 7, 0, 7); g.fill(); }
    g.fillStyle = `rgba(255,255,255,${t < 60 ? .72 : .3})`; [[40, 96, 64], [250, 132, 52], [130, 190, 58], [330, 232, 46]].forEach(([x, y, a], i) => { const X = v.x0 + ((x - v.x0 + now / (90 + i * 22) - go * .05) % (w + 160) + w + 160) % (w + 160) - 80; g.beginPath(); g.roundRect(X - a / 2, y, a, 15, 8); g.fill(); g.beginPath(); g.arc(X - a * .08, y + 2, a * .21, 0, 7); g.arc(X + a * .2, y + 4, a * .14, 0, 7); g.fill(); });
    /* 산 두 겹: 멀리 있을수록 천천히 지나간다 */
    [[3, 300, 86, 190, .08], [4, 348, 62, 128, .16]].forEach(([n, base, h, step, k]) => { g.fillStyle = sky(t, n); g.beginPath(); g.moveTo(v.x0, WALK); const o = -((go * k) % step); for (let x = Math.floor(v.x0 / step) * step + o - step; x < v.x1 + step; x += step) { g.lineTo(x, base + h * .55); g.quadraticCurveTo(x + step * .28, base - h * .5, x + step * .5, base); g.quadraticCurveTo(x + step * .72, base + h * .1, x + step, base + h * .55); } g.lineTo(v.x1, WALK); g.fill(); });
    /* 가게 거리 */
    const from = v.x0 + go, first = Math.floor(from / LEN) * LEN; for (let b = first; b < from + w; b += LEN) { let x = b; for (const s of SHOP) { const X = x - go; if (X < v.x1 + 10 && X + s[1] > v.x0 - 10 && x < END - 60) shop(g, X, s, lit); x += s[1] + 10; } }
    const sx = END - go; if (sx < v.x1 + 60) stop(g, sx); if (t > 116.5) { const q = Math.min(1, (t - 116.5) / 2.8), e = 1 - (1 - q) ** 3; bus(g, v.x1 + 20 + (88 - v.x1 - 20) * e); }
    /* 어두워지면 거리에 그늘을 한 겹 */
    const dim = Math.max(0, Math.min(.42, (t - 40) / 150)); if (dim) { const e = g.createLinearGradient(0, 250, 0, 370); e.addColorStop(0, "rgba(45,28,96,0)"); e.addColorStop(1, `rgba(45,28,96,${dim})`); g.fillStyle = e; g.fillRect(v.x0, 250, w, WALK - 250); if (lit) for (let x = v.x0 - (go + v.x0) % 118 - 118; x < v.x1 + 118; x += 118) { const l = g.createRadialGradient(x + 56, WALK - 18, 4, x + 56, WALK - 18, 48); l.addColorStop(0, "rgba(255,226,120,.5)"); l.addColorStop(1, "rgba(255,226,120,0)"); g.fillStyle = l; g.fillRect(x, WALK - 66, 112, 66); } }
    /* 보도 */
    g.fillStyle = t > 78 ? "#b9a6c9" : "#f3dfc0"; g.fillRect(v.x0, WALK, w, v.y1 - WALK + 2); g.fillStyle = LN; g.fillRect(v.x0, WALK - 1, w, 2.5); g.fillStyle = "rgba(74,44,23,.16)"; for (let x = v.x0 - ((v.x0 + go) % 44 + 44) % 44; x < v.x1; x += 44) { g.beginPath(); g.moveTo(x + 12, WALK + 2); g.lineTo(x + 14.5, WALK + 2); g.lineTo(x + 2, D.H + 4); g.lineTo(x - 1, D.H + 4); g.fill(); } g.fillRect(v.x0, WALK + 24, w, 2);
  };
  /* 위: 사무실 창문(6시까지), 그 뒤에는 쫓아오는 먹구름. 물건은 이 아래에서 떨어진다 */
  const roof = (g, v, t, now) => {
    const go = Math.max(0, t - D.GOAL) * FAST, w = v.x1 - v.x0; if (go < w + 40) {
      g.save(); g.translate(-go, 0); g.fillStyle = "#e98a63"; g.fillRect(v.x0, v.y0, w, D.TOP - 7 - v.y0); g.fillStyle = "rgba(74,44,23,.13)"; for (let y = D.TOP - 16, i = 0; y > v.y0 - 10; y -= 10, i++) { g.fillRect(v.x0, y, w, 1.4); for (let x = Math.floor(v.x0 / 24) * 24 + i % 2 * 12; x < v.x1; x += 24) g.fillRect(x, y - 10, 1.4, 10); }
      for (let y = 4; y > v.y0 - 34; y -= 50) for (let x = Math.floor(v.x0 / 60) * 60 + 9; x < v.x1; x += 60) { box(g, x, y, 42, 29, 5, t > 46 ? "#ffe682" : "#dff1f7", 2.5); g.fillStyle = LN; g.fillRect(x + 20, y, 2, 29); }
      g.fillStyle = "#fff3cf"; g.fillRect(v.x0, D.TOP - 8, w, 8); g.fillStyle = LN; g.fillRect(v.x0, D.TOP - 9, w, 2.2); g.fillRect(v.x0, D.TOP - 1, w, 2.4); g.restore();
    }
    if (go > 0) { const q = Math.min(1, go / 160); g.save(); g.translate(0, -70 * (1 - q)); for (const [c, d, r] of [["#40385f", 0, 30], ["#5a5080", -9, 27]]) { g.fillStyle = c; g.beginPath(); g.rect(v.x0, v.y0 - 80, w, D.TOP + 58 + d - v.y0); for (let x = Math.floor(v.x0 / 34) * 34, i = 0; x < v.x1 + 34; x += 34, i++) { const y = D.TOP - 26 + d + Math.sin(now / 300 + i * 1.7) * 2.5; g.moveTo(x + r, y); g.arc(x, y, r - i % 3 * 3, 0, 7); } g.fill(); } g.restore(); }
  };
  /* 창밖으로 몸을 내민 얼굴과 말풍선. big: 소리 지르는 중 */
  const boss = (g, v, x, kid, f, text, big, now) => {
    const s = big ? 108 : 84, im = face(kid, f), y = big ? 25 : 23, j = big ? Math.sin(now / 18) * 1.8 : 0; if (im) { g.save(); g.translate(x + j, y); g.rotate(big ? Math.sin(now / 40) * .07 : 0); g.drawImage(im, -s / 2, -s * .39, s, s * im.height / im.width); g.restore(); }
    if (!text) return; g.font = `${big ? 21 : 16}px ${big ? T : F}`; const w = g.measureText(text).width + 22, h = big ? 33 : 27, right = x < D.W / 2, X = right ? x + s * .36 : x - s * .36 - w, Y = 21 - h / 2 + 2; g.beginPath(); g.moveTo(right ? X + 4 : X + w - 4, Y + h * .36); g.lineTo(right ? X - 8 : X + w + 8, Y + h * .55); g.lineTo(right ? X + 4 : X + w - 4, Y + h * .74); g.closePath(); g.lineWidth = 5; g.lineJoin = "round"; g.strokeStyle = LN; g.stroke(); box(g, X, Y, w, h, 13, big ? "#e3301b" : "#fff"); g.fillStyle = big ? "#e3301b" : "#fff"; g.beginPath(); g.moveTo(right ? X + 5 : X + w - 5, Y + h * .36); g.lineTo(right ? X - 8 : X + w + 8, Y + h * .55); g.lineTo(right ? X + 5 : X + w - 5, Y + h * .74); g.fill(); g.fillStyle = big ? "#fff" : LN; g.textAlign = "center"; g.fillText(text, X + w / 2, Y + h * (big ? .72 : .7));
  };
  /* 넓은 화면에서 움직일 수 있는 데까지만 밝게, 양옆은 기둥 바깥으로 */
  const sides = (g, v) => { if (v.x0 > -6) return; g.fillStyle = "rgba(58,28,60,.34)"; g.fillRect(v.x0, v.y0, -v.x0 - 12, v.y1 - v.y0); g.fillRect(D.W + 12, v.y0, v.x1 - D.W - 12, v.y1 - v.y0); [-14, D.W].forEach(x => { box(g, x, v.y0 - 6, 14, v.y1 - v.y0 + 12, 0, "#fff3cf"); g.fillStyle = "#e98a63"; for (let y = v.y0; y < v.y1; y += 44) g.fillRect(x + 1.5, y, 11, 20); }); };
  const bang = (g, x, y, r, text) => { g.save(); g.translate(x, y); g.rotate(-.12); for (const [k, c] of [[1.16, LN], [1, "#ffd23f"], [.7, "#fff"]]) { g.beginPath(); for (let i = 0; i < 22; i++) { const a = i / 11 * Math.PI, q = (i % 2 ? .66 : 1 + (i % 4 ? .1 : 0)) * r * k; g.lineTo(Math.cos(a) * q * 1.25, Math.sin(a) * q); } g.closePath(); g.fillStyle = c; g.fill(); } g.font = `${r * .78}px ${T}`; g.textAlign = "center"; g.lineWidth = 7; g.lineJoin = "round"; g.strokeStyle = LN; g.strokeText(text, 0, r * .28); g.fillStyle = "#e3301b"; g.fillText(text, 0, r * .28); g.restore(); };
  return { LN, F, T, FAST, WALK, item, runner, face, box, back, roof, boss, sides, bang, pics: [ITEMS, RUN, FACES] };
})();
