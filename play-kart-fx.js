/*
  춘천 카트의 아이템 그림과 움직이는 효과: 아이템 여덟 가지, 빙글 도는 유리 상자, 서류 미사일, 조준 표시, 연기와 반짝이.
  모두 한 번만 그려 두고(sheet) 달리는 동안에는 붙이기만 한다. 그림을 놓는 자리는 play-kart-draw.js 가 정한다.
*/
window.KFX = ({ P, rr, ci, word, sheet, LN, TAU, clamp, blend, SC, LK, still }) => {
  const lin = (g, x0, y0, x1, y1, ...c) => { const q = g.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; }, rad = (g, x, y, r, ...c) => { const q = g.createRadialGradient(x - r * .34, y - r * .4, r * .08, x, y, r); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; };
  const at0 = (g, x, y, k, r, fn) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(k, k); fn(g); g.restore(); }, clipd = (g, d, fn) => { g.save(); g.clip(new Path2D(d)); fn(g); g.restore(); }, RAIN = ["#ff6f91", "#ffb347", "#ffe14d", "#7ddc8a", "#5fc4ff", "#b79cff"];
  const twinkle = (g, x, y, r, c = "#ffffff") => P(g, `M${x} ${y - r}Q${x + r * .14} ${y - r * .14} ${x + r} ${y} ${x + r * .14} ${y + r * .14} ${x} ${y + r} ${x - r * .14} ${y + r * .14} ${x - r} ${y} ${x - r * .14} ${y - r * .14} ${x} ${y - r}Z`, c, 0);

  /* ── 아이템 그림 (120 x 120) ── */
  const CUP = "M29 38H91L83.5 105Q82.6 112 76 112H44Q37.4 112 36.5 105Z", STAR = "M60 7Q64 7 66 11L77 36 104 39Q112 41 107 48L87 67 92 95Q93 104 85 100L60 87 35 100Q27 104 28 95L33 67 13 48Q8 41 16 39L43 36 54 11Q56 7 60 7Z";
  const cup = g => {
    P(g, CUP, lin(g, 30, 0, 92, 0, "#ffffff", "#fffaf0", "#e2cfba"), 0); clipd(g, CUP, () => { P(g, "M20 60H100L98 88H22Z", lin(g, 30, 0, 90, 0, "#b4e67a", "#8fce56", "#5f9e3a"), 0); P(g, "M20 60H100V63H20ZM20 85H100V88H20Z", "rgba(255,255,255,.55)", 0); P(g, "M38 40L45 110H51L45 40Z", "rgba(255,255,255,.75)", 0); P(g, "M22 38H98V44H22Z", "rgba(90,50,20,.2)", 0); });
    P(g, CUP, "", 4.4); ci(g, 60, 74, 10, "#fffdf6", 0); P(g, "M54 74Q60 66 67 70 66 80 54 78Z", "#6fb042", 0); rr(g, 22, 25, 76, 15, 7, lin(g, 0, 25, 0, 40, "#a56a3e", "#7a4726", "#5b3118"), 4.4); rr(g, 30, 15, 60, 12, 6, lin(g, 0, 15, 0, 27, "#b97a49", "#7f4a28"), 4.4); P(g, "M36 20H62M29 31H50", "", 3, "rgba(255,240,220,.7)");
  };
  const PEEL = ["M62 30C78 36 84 54 88 70 92 82 102 88 113 91 108 101 92 104 82 96 72 88 68 70 60 54Z", "M58 30C44 36 38 54 34 70 30 82 20 90 8 93 13 104 30 106 40 98 50 88 54 70 60 54Z", "M60 26C48 34 46 58 49 80 50 96 54 106 60 115 67 106 71 96 72 80 74 58 72 34 60 26Z"];
  const ICON = {
    coffee: g => { P(g, "M47 21Q40 14 47 8 52 4 48 0M71 21Q64 14 71 8 76 4 72 0", "", 5, "rgba(255,255,255,.95)"); g.translate(6, 13); g.scale(.9, .9); cup(g); },
    peel: g => { P(g, PEEL[0], lin(g, 60, 30, 110, 100, "#ffe873", "#ffd02e", "#e3a412"), 4.4); P(g, PEEL[1], lin(g, 10, 100, 60, 30, "#f2bb22", "#ffd83f", "#fff08c"), 4.4); P(g, PEEL[2], lin(g, 46, 0, 76, 0, "#fff3a0", "#ffdb47", "#eab11c"), 4.4); P(g, "M56 44Q52 66 56 92", "", 4, "rgba(255,255,255,.75)"); P(g, "M66 50Q68 72 65 94M40 66Q36 80 28 88M82 64Q86 78 94 88", "", 2.6, "rgba(150,96,10,.55)"); P(g, "M53 12H67Q70 12 69 16L67 32H53L51 16Q50 12 53 12Z", lin(g, 52, 0, 70, 0, "#b98150", "#7f4f2c"), 4.4); P(g, "M54 13H66", "", 3, "#4b2d17"); },
    paper: g => { [[-17, "#cfe0f2", -5], [11, "#ffe9a0", 5], [-3, "#ffffff", 0]].forEach(([a, c, d], i) => at0(g, 60 + d, 61, 1, a * Math.PI / 180, () => { P(g, "M-31-45H20L31-34V45H-31Z", lin(g, -31, -45, 31, 45, "#ffffff", c, blend(c, "#8f86b0", 2)), 4.4); if (i > 1) { P(g, "M20-45V-34H31Z", "#d9e3ef", 3.4); P(g, "M-20-24H12M-20-11H20", "", 5, "#a9bbd0"); rr(g, -22, 2, 44, 34, 8, "rgba(227,48,27,.1)", 0); g.lineWidth = 4; g.strokeStyle = "#e3301b"; g.beginPath(); g.roundRect(-22, 2, 44, 34, 8); g.stroke(); word(g, "급!", 0, 20, 26, "#e3301b", "Bagel Fat One"); } })); },
    umb: g => {
      P(g, "M60 58V99C60 112 41 112 41 98", "", 11); P(g, "M60 58V99C60 112 41 112 41 98", "", 4.6, "#f0b04a"); const D = "M60 14C22 16 7 46 7 68 20 57 33 59 42 68 52 57 68 57 78 68 87 59 100 57 113 68 113 46 98 16 60 14Z"; P(g, D, lin(g, 10, 20, 108, 70, "#a9e2ff", "#5cb2f5", "#2f7fd0"), 0);
      clipd(g, D, () => { P(g, "M60 12C44 28 41 48 42 70H78C79 48 76 28 60 12Z", lin(g, 42, 20, 80, 70, "#ffffff", "#f4f9ff", "#c4dcf2"), 0); P(g, "M22 42Q30 26 46 21", "", 6, "rgba(255,255,255,.85)"); }); P(g, "M60 14C44 30 41 48 42 68M60 14C76 30 79 48 78 68", "", 3.4); P(g, D, "", 4.6); P(g, "M60 14V6", "", 6); twinkle(g, 98, 24, 12); twinkle(g, 110, 40, 6);
    },
    meet: g => {
      P(g, "M30 70L40 104Q41 108 45 108H51Q56 108 55 103L48 74Z", lin(g, 30, 70, 56, 108, "#ffe27a", "#f0ad1f"), 4.4); const D = "M20 50L76 20Q82 17 82 24V92Q82 99 76 96L20 68Z"; P(g, D, lin(g, 30, 20, 60, 100, "#ff8a72", "#ea4d38", "#b52c1e"), 0); clipd(g, D, () => { P(g, "M20 52L82 22V34L20 58Z", "rgba(255,255,255,.4)", 0); }); P(g, D, "", 4.6); g.beginPath(); g.ellipse(81, 58, 9, 39, 0, 0, TAU); g.fillStyle = lin(g, 72, 20, 90, 96, "#fff1dc", "#f0c79c"); g.fill(); g.lineWidth = 4.4; g.strokeStyle = LN; g.stroke();
      rr(g, 8, 46, 18, 27, 7, lin(g, 8, 46, 26, 74, "#ffffff", "#d9d2e6"), 4.4); word(g, "회의", 50, 60, 20, "#ffffff"); [["M98 44Q104 58 98 72", 5.4], ["M107 34Q117 58 107 82", 5.4]].forEach(([d, w]) => { P(g, d, "", w + 4.6); P(g, d, "", w, "#ffd23f"); });
    },
    trio: g => { { const q = g.createRadialGradient(60, 52, 6, 60, 52, 58); q.addColorStop(0, "rgba(255,240,150,.95)"); q.addColorStop(1, "rgba(255,240,150,0)"); g.fillStyle = q; g.fillRect(0, 0, 120, 120); } [[31, 48, -.13], [89, 48, .13], [60, 66, 0]].forEach(([x, y, r]) => at0(g, x, y, .6, r, () => { g.translate(-60, -62); cup(g); })); ci(g, 97, 97, 19, rad(g, 97, 97, 19, "#ff9a7d", "#e8412c"), 4.4); word(g, "3잔", 97, 98, 18, "#ffffff", "Bagel Fat One"); },
    gold: g => {
      g.save(); g.translate(60, 58); for (let i = 0; i < 10; i++) { g.rotate(TAU / 10); P(g, "M0 0L-7-52Q0-57 7-52Z", i % 2 ? "rgba(255,238,140,.75)" : "rgba(255,255,255,.55)", 0); } g.restore(); P(g, STAR, rad(g, 56, 52, 56, "#fffbd0", "#ffe04a", "#f7a81c"), 0); clipd(g, STAR, () => { P(g, "M60 0L60 60 14 40ZM60 60L107 46 84 74ZM60 60L88 104 60 88Z", "rgba(255,255,255,.26)", 0); P(g, "M60 60L112 38 100 100 60 88Z", "rgba(196,96,0,.2)", 0); }); P(g, STAR, "", 5); P(g, "M50 26L56 14", "", 5, "#ffffff");
      [48, 72].forEach(x => { ci(g, x, 58, 5.6, LN, 0); ci(g, x - 1.6, 56, 1.9, "#fff", 0); }); P(g, "M51 70Q60 80 69 70", "", 4); g.globalAlpha = .55; ci(g, 40, 68, 5, "#ff8f6a", 0); ci(g, 80, 68, 5, "#ff8f6a", 0); g.globalAlpha = 1; twinkle(g, 14, 20, 13); twinkle(g, 106, 98, 11);
    },
    shot: g => { [[20, 98, .5, -.5, "#ffffff"], [44, 108, .36, .4, "#ffe9a0"], [12, 72, .36, .2, "#dcebfa"]].forEach(([x, y, k, r, c]) => at0(g, x, y, k, r, () => P(g, "M-24-32H24V32H-24Z", c, 8))); at0(g, 63, 57, .84, .72, () => { P(g, "M-15 40C-26 58-14 66-10 74-6 66-4 70 0 82 5 70 7 66 11 74 15 64 25 56 15 40Z", lin(g, 0, 40, 0, 82, "#ffe45c", "#ff9a2e", "#f0502a"), 4.4); bundle(g); }); twinkle(g, 100, 100, 10); }
  };
  /* 둘둘 말아 끈으로 묶은 서류 다발. 위가 앞. 옆모습 */
  const BODY = "M-25-34H25V36Q0 44-25 36Z", bundle = g => {
    [-1, 1].forEach(e => P(g, `M${e * 23} 6L${e * 47} 34 ${e * 45} 48 ${e * 23} 36Z`, lin(g, e * 23, 0, e * 47, 40, "#ffb3a0", "#e8503a"), 4.4)); P(g, BODY, lin(g, -26, 0, 26, 0, "#ffffff", "#fff9ec", "#cbbfd8"), 0);
    clipd(g, BODY, () => { P(g, "M-19-34V40M-8-34V42M4-34V42M14-34V41", "", 2.2, "rgba(120,104,150,.42)"); P(g, "M-30-6H30V9H-30Z", lin(g, -25, 0, 25, 0, "#ff8a72", "#e8412c", "#a92a1c"), 0); P(g, "M-22-34V40", "", 5, "rgba(255,255,255,.8)"); }); P(g, BODY, "", 4.6); P(g, "M-25-6H25M-25 9H25", "", 3.2);
    P(g, "M-25-34Q-24-66 0-76 24-66 25-34 0-26-25-34Z", lin(g, -25, -76, 25, -30, "#ff9d86", "#ea4632", "#b02b1c"), 4.6); P(g, "M-14-40Q-13-57-3-65", "", 5, "rgba(255,255,255,.7)"); ci(g, 0, 1.5, 11, "#fffdf6", 3.6); word(g, "급", 0, 2.5, 14, "#e3301b", "Bagel Fat One");
  };
  const icon = k => sheet("ic" + k, 120, 120, g => { ICON[k](g); });

  /* ── 뒤에서 본 서류 다발: 말린 종이와 날개 넷 ── */
  const roll = () => sheet("fx-roll", 120, 120, g => {
    g.translate(60, 60); for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * TAU / 4 + TAU / 8); P(g, "M-7-30L-3-57H9L7-30Z", lin(g, -7, -50, 9, -30, "#ff9d86", "#d93a27"), 4.4); g.restore(); }
    ci(g, 0, 0, 36, rad(g, 0, 0, 36, "#ffffff", "#fff8ea", "#d5c8dd"), 4.8); g.strokeStyle = "rgba(110,92,140,.75)"; g.lineWidth = 2.6; g.beginPath(); for (let i = 0; i < 70; i++) { const a = i * .32, r = 5 + i * .4; g[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); ci(g, 0, 0, 7, "#ffd23f", 3);
  });
  const leaf = n => sheet("fx-leaf" + n, 52, 66, g => { const c = ["#ffffff", "#fff0b8", "#dcecfb"][n]; P(g, "M5 5H36L47 16V61H5Z", lin(g, 5, 5, 47, 61, "#ffffff", c, blend(c, "#9288b4", 2)), 3.6); P(g, "M36 5V16H47Z", "#cfdae8", 2.8); P(g, "M13 25H38M13 35H34M13 45H38", "", 3.2, n === 1 ? "#d9b25a" : "#a9bbd0"); });

  /* ── 유리 상자: 옆으로 도는 여덟 장면 ── */
  const cube = i => sheet("fx-cube" + i, 132, 132, g => {
    const a = i / 8 * TAU / 4, s = 41, c = Math.cos(.36), n = Math.sin(.36), pt = (x, y, z) => { const X = x * Math.cos(a) + z * Math.sin(a), Z = -x * Math.sin(a) + z * Math.cos(a); return [66 + X * s, 72 - y * s * c + Z * s * n]; };
    const face = (O, U, V, w, fn) => { g.save(); g.transform((U[0] - O[0]) / 100, (U[1] - O[1]) / 100, (V[0] - O[0]) / 100, (V[1] - O[1]) / 100, O[0], O[1]); fn(w); g.restore(); };
    const wall = w => { rr(g, 1, 1, 98, 98, 12, lin(g, 0, 0, 100, 100, ...RAIN), 0); rr(g, 12, 12, 76, 76, 10, "rgba(255,255,250,.93)", 0); word(g, "?", 50, 53, 70, "#ff6f61", "Bagel Fat One", LN); word(g, "?", 50, 53, 70, "#ff6f61", "Bagel Fat One"); g.fillStyle = w < 0 ? "rgba(58,24,96,.26)" : "rgba(255,255,255,.12)"; g.globalAlpha = Math.abs(w); g.beginPath(); g.roundRect(1, 1, 98, 98, 12); g.fill(); g.globalAlpha = 1; P(g, "M16 40Q18 18 40 16", "", 6, "rgba(255,255,255,.9)"); g.lineWidth = 5; g.strokeStyle = LN; g.beginPath(); g.roundRect(1, 1, 98, 98, 12); g.stroke(); };
    /* 옆면 둘: 왼쪽 면은 밝고 오른쪽 면은 그늘 */ [[1, 1, -1, 1, a], [-1, 1, -1, -1, a - TAU / 4]].forEach(([x0, z0, x1, z1, f]) => { const vis = Math.cos(f); if (vis < .04) return; const A = pt(x1, 1, z1), B = pt(x0, 1, z0), C = pt(x1, -1, z1); face(A, B, C, f > 0 ? -Math.min(1, f) : Math.min(1, -f), wall); });
    face(pt(-1, 1, -1), pt(1, 1, -1), pt(-1, 1, 1), 0, () => { rr(g, 1, 1, 98, 98, 12, lin(g, 0, 0, 100, 100, "#ffffff", "#ffe9f2", "#e4dcff"), 0); rr(g, 14, 14, 72, 72, 10, "rgba(255,255,255,.75)", 0); g.lineWidth = 5; g.strokeStyle = LN; g.beginPath(); g.roundRect(1, 1, 98, 98, 12); g.stroke(); });
  }, 1.5);

  /* ── 작은 조각들 ── */
  const ring = c => sheet("fx-ring" + c, 128, 128, g => { const q = g.createRadialGradient(64, 64, 34, 64, 64, 63); q.addColorStop(0, LK.rgba(c, 0)); q.addColorStop(.62, LK.rgba(c, .55)); q.addColorStop(.8, "rgba(255,255,255,.95)"); q.addColorStop(1, LK.rgba(c, 0)); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }, 1);
  const spark = c => sheet("fx-sp" + c, 48, 48, g => { P(g, "M24 3L30 17 45 18.5 34 28.5 37.5 43 24 35.5 10.5 43 14 28.5 3 18.5 18 17Z", lin(g, 8, 4, 40, 44, "#ffffff", c, blend(c, "#b0451a", 2)), 2.6); }, 1);
  const shard = c => sheet("fx-sh" + c, 28, 28, g => { P(g, "M6 3L25 8 21 24 4 21Z", lin(g, 4, 3, 24, 24, "#ffffff", c), 2.2); }, 1);
  const streak = c => sheet("fx-st" + c, 16, 128, g => { const q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, LK.rgba(c, 0)); q.addColorStop(.75, LK.rgba(c, .85)); q.addColorStop(1, LK.rgba(c, 0)); g.fillStyle = q; g.beginPath(); g.moveTo(8, 0); g.quadraticCurveTo(14, 90, 8, 128); g.quadraticCurveTo(2, 90, 8, 0); g.fill(); }, 1);
  /* 카트를 감싸는 비눗방울 방패 */ const bubble = () => sheet("fx-bub", 200, 200, g => { const q = g.createRadialGradient(100, 100, 52, 100, 100, 97); q.addColorStop(0, "rgba(140,215,255,0)"); q.addColorStop(.72, "rgba(130,205,255,.2)"); q.addColorStop(.93, "rgba(120,190,255,.62)"); q.addColorStop(1, "rgba(255,255,255,.1)"); g.fillStyle = q; g.beginPath(); g.arc(100, 100, 97, 0, TAU); g.fill(); P(g, "M34 74Q46 38 82 24", "", 9, "rgba(255,255,255,.85)"); P(g, "M27 96Q27 90 29 86", "", 8, "rgba(255,255,255,.8)"); P(g, "M172 122Q162 156 128 172", "", 5, "rgba(255,255,255,.5)"); }, 1);
  /* 조준 표시: 찾는 중(노랑), 다 붙었다(빨강) */
  const scope = on => sheet("fx-aim" + (on ? 1 : 0), 160, 160, g => { const c = on ? "#ff3d2e" : "#ffe14d"; g.translate(80, 80); for (let i = 0; i < 4; i++) { g.rotate(TAU / 4); g.beginPath(); g.arc(0, 0, 62, .28, TAU / 4 - .28); g.lineWidth = 17; g.strokeStyle = LN; g.stroke(); g.lineWidth = 9; g.strokeStyle = c; g.stroke(); P(g, "M0-40L9-60-9-60Z", c, 4); } });
  const flame = () => sheet("fx-flame", 60, 110, g => { [["M30 108C4 84 6 54 18 34 20 46 26 48 29 38 32 24 27 14 34 2 38 22 56 42 54 68 53 88 42 100 30 108Z", "rgba(255,92,34,.95)", "rgba(255,60,30,.25)"], ["M30 106C12 86 14 62 24 48 26 58 33 56 34 44 42 54 48 66 44 82 41 94 36 102 30 106Z", "#ffc93a", "rgba(255,150,40,.6)"], ["M30 104C20 90 23 74 30 64 38 74 40 90 30 104Z", "#fffdea", "#ffef9a"]].forEach(([d, a, b]) => P(g, d, lin(g, 0, 108, 0, 0, a, b), 0)); });

  /* ── 터지는 것들 ── 카트를 따라가는 것은 p, 길 위에 남는 것은 z 와 x */
  let L = []; const MS = { ring: 460, star: 620, leaf: 1250, puff: 620, shard: 620, glint: 380, drop: 620 }, put = (k, o, t = performance.now()) => { if (still.matches) return; L.push({ k, t, ms: MS[k], z: 0, x: 0, h: 1, r: 1, n: 8, c: "#ffffff", ...o }); if (L.length > 30) L.shift(); };
  const live = t => { if (L.length) L = L.filter(e => t - e.t < e.ms); return L; }, zed = e => e.p ? e.p.z + e.z : e.z, clear = () => { L = []; };
  const show = (g, at, e, t) => {
    const u = (t - e.t) / e.ms; if (u < 0) return; const [x, y, s] = at(zed(e), (e.p ? e.p.x : 0) + e.x, e.h + (e.p ? e.p.up || 0 : 0)), k = s * e.r, out = 1 - (1 - u) * (1 - u); if (k < 3) return; g.globalAlpha = 1;
    if (e.k === "ring") { const r = k * (.5 + 2.6 * out), f = e.flat ? .32 : 1; g.globalAlpha = (1 - u) * .95; g.drawImage(ring(e.c), x - r, y - r * f, r * 2, r * 2 * f); g.globalAlpha = 1; return; }
    for (let i = 0; i < e.n; i++) {
      const a = LK.hash(i * 7 + (e.t | 0)), b = LK.hash(i * 13 + 5 + (e.t | 0)), w = i / e.n * TAU + a;
      if (e.k === "star" || e.k === "shard") { const c = e.c === "rain" ? RAIN[i % 6] : e.c, d = k * (1.1 + b * 1.6) * out, q = k * (.5 + a * .35) * (1 - u * .7), X = x + Math.cos(w) * d, Y = y + Math.sin(w) * d * .8 + k * 1.7 * u * u; g.globalAlpha = Math.min(1, (1 - u) * 2.4); g.save(); g.translate(X, Y); g.rotate(w + u * (a > .5 ? 5 : -5)); g.drawImage(e.k === "star" ? spark(c) : shard(c), -q / 2, -q / 2, q, q); g.restore(); }
      else if (e.k === "leaf") { const d = k * (.7 + b * 2.5) * out, q = k * (.62 + a * .25), sway = Math.sin(u * 9 + i * 2) * .3 * k * u; g.globalAlpha = Math.min(1, (1 - u) * 2.2); g.save(); g.translate(x + Math.cos(w) * d + sway, y + Math.sin(w) * d * .75 - k * .9 * out + k * 2.4 * u * u); g.rotate(w + u * 5 * (a - .5)); g.scale(Math.cos(u * 11 + i * 1.7) * .85 + .15, 1); g.drawImage(leaf(i % 3), -q * .4, -q * .5, q * .8, q); g.restore(); }
      else if (e.k === "puff") { const d = k * (.4 + b * 1.3) * out, q = k * (.55 + a * .6) * (.5 + u); g.globalAlpha = (1 - u) * .9; g.drawImage(LK.puff(e.c), x + Math.cos(w) * d - q, y - Math.abs(Math.sin(w)) * d * .6 - q, q * 2, q * 2); }
      else if (e.k === "drop") { const d = k * (.6 + b * 1.6) * u, q = k * (.16 + a * .16) * (1 - u * .5); g.globalAlpha = Math.min(1, (1 - u) * 2); g.drawImage(LK.puff(e.c), x + Math.cos(w) * d - q, y - k * (2.4 + b * 2) * u * (1 - u) - q, q * 2, q * 2); }
      else if (e.k === "glint") { const d = k * (.4 + b * .7) * out, q = k * (.5 + a * .4) * Math.sin(Math.PI * Math.min(1, u * 1.2)); g.drawImage(LK.glint(), x + Math.cos(w) * d - q / 2, y + Math.sin(w) * d - q / 2, q, q); }
    }
    g.globalAlpha = 1;
  };
  /* 게임에서 일어난 일을 효과로: 내 것과 앞에 보이는 카트 것만 */
  const hit = (e, race, t) => {
    const m = race.me, p = e.p, mine = p === m, far = p.z - m.z; if (still.matches || !mine && (far < -3 || far > 95)) return; const on = (k, o) => put(k, { p, ...o }, t), q = mine ? 1 : .8;
    if (e.k === "bun") { if (mine) on("glint", { n: 3, h: 1.2, z: 1, r: 1.1 }); } else if (e.k === "rb") { if (mine) on("glint", { n: 2, h: .8, z: 1, r: 1.2 }); }
    else if (e.k === "box") { on("shard", { c: "rain", n: 12, h: 1.6, z: 1.4, r: 1.15 * q }); on("ring", { c: "#ffe14d", h: 1.6, z: 1.4, r: .8 * q }); } else if (e.k === "item") { if (mine) on("star", { c: "#ffe14d", n: 7, h: 3, r: .8 }); }
    else if (e.k === "pad" || e.k === "quick" || e.k === "turbo" || e.k === "rail" || e.k === "mill" && e.f) { on("puff", { c: e.k === "pad" && e.g ? "#ffe27a" : "#fff2dc", n: 8, h: .2, z: -.6, r: 1.1 * q }); on("ring", { c: e.k === "pad" ? e.g ? "#ffd400" : "#ff9a2e" : e.n > 1 ? "#ff9a2e" : "#58c8ff", h: .1, flat: 1, r: 1.2 * q }); }
    else if (e.k === "land") on("puff", { c: "#f3e6d2", n: 9, h: .1, r: 1.3 * q }); else if (e.k === "jump" || e.k === "desk") on("puff", { c: "#ffffff", n: 6, h: .1, z: -.8, r: 1 * q });
    else if (e.k === "star") { on("star", { c: "#ffe14d", n: 12, h: 1.8, r: 1.2 * q }); on("ring", { c: "#ffd23f", h: 1.8, r: 1.4 * q }); }
    else if (e.k === "use") { const i = e.item; if (i === "gold") { on("star", { c: "rain", n: 14, h: 1.8, r: 1.3 * q }); on("ring", { c: "#ffd23f", h: 1.8, r: 1.5 * q }); } else if (i === "coffee" || i === "trio") { on("puff", { c: "#ffffff", n: 8, h: 2.6, r: .9 * q }); on("ring", { c: "#ff9a2e", h: .1, flat: 1, r: 1.3 * q }); } else if (i === "umb") on("ring", { c: "#5fc4ff", h: 1.6, r: 1.2 * q }); else if (i === "meet") { on("ring", { c: "#ff6f61", h: 2, r: 1.8 * q }); on("ring", { c: "#ffd23f", h: 2, r: 1.1 * q }); } else if (i === "paper") on("leaf", { n: 7, h: 2, r: .8 * q }); else if (i === "shot") { on("puff", { c: "#ffe9c4", n: 9, h: 1, z: 1.6, r: 1.2 * q }); on("leaf", { n: 5, h: 1.6, z: 1.6, r: .8 * q }); on("ring", { c: "#ff7a5c", h: 1.1, z: 1.6, r: .9 * q }); } }
    else if (e.k === "struck") { on("leaf", { n: 18, h: 1.6, r: 1.25 * q }); on("ring", { c: "#ff7a5c", h: 1.4, r: 1.5 * q }); on("puff", { c: "#fff0dc", n: 8, h: .9, r: 1.3 * q }); } else if (e.k === "fizz") put("leaf", { n: 9, z: e.z, x: e.x, h: .8 }, t); else if (e.k === "paper") on("leaf", { n: 12, h: 2.2, r: 1.1 * q });
    else if (e.k === "spin") { on("star", { c: "#ffe14d", n: 8, h: 1.8, r: 1 * q }); on("puff", { c: e.why === "pool" ? "#bfe6ff" : "#efe2d0", n: 8, h: .2, r: 1.2 * q }); } else if (e.k === "block") { on("ring", { c: "#5fc4ff", h: 1.6, r: 1.6 * q }); on("star", { c: "#9fe6ff", n: 9, h: 1.8, r: .9 * q }); } else if (e.k === "crash" || e.k === "bump") on("star", { c: "#ffffff", n: 5, h: 1, z: 1, x: e.k === "bump" && e.q ? clamp((e.q.x - p.x) / 2, -1, 1) : 0, r: .7 * q });
    else if (e.k === "close") on("glint", { n: 6, h: 1, r: 1.3 }); else if (e.k === "toss") on("star", { c: "#ffe14d", n: 10, h: 1.4, z: 2, r: 1.1 }); else if (e.k === "splash" || e.k === "wet") on("drop", { c: "#8fd4ff", n: 14, h: .3, r: 1.4 * q }); else if (e.k === "finish") { on("star", { c: "rain", n: 14, h: 2, r: 1.3 }); }
  };

  /* ── 날아가는 서류 미사일 ── */
  const fly = (g, at, s, t, z1, a) => {
    const [x, y, m, cut] = at(s.z, s.x, 1.15), r = Math.max(5, 1.05 * m), f = at(s.z, s.x), calm = still.matches; if (f[1] > cut + 6 && f[1] - 2 * m > cut) return; g.globalAlpha = a * .9; g.drawImage(LK.shad(), f[0] - 1.1 * m, f[1] - .26 * m, 2.2 * m, .52 * m);
    if (!calm) for (let i = 6; i > 0; i--) { const z = s.z - i * 1.9; if (z < z1 + 1) continue; const q = at(z, s.x + Math.sin(t / 60 + i) * .06, 1.15 + Math.sin(t / 90 + i * 1.3) * .1), w = q[2] * (.34 + i * .13); g.globalAlpha = a * (1 - i / 7.5) * .8; g.drawImage(LK.puff(i < 3 ? "#ffb45a" : "#efe6f4"), q[0] - w, q[1] - w, w * 2, w * 2); if (i % 2) { const k = q[2] * .55; g.save(); g.translate(q[0] + Math.sin(i * 9 + t / 130) * .9 * q[2], q[1] + Math.cos(i * 5 + t / 170) * .5 * q[2]); g.rotate(t / 160 + i); g.scale(Math.cos(t / 90 + i), 1); g.globalAlpha = a * .95; g.drawImage(leaf(i % 3), -k * .4, -k * .5, k * .8, k); g.restore(); } }
    g.globalAlpha = a; const o = g.globalCompositeOperation; g.globalCompositeOperation = "lighter"; g.drawImage(SC.glow("#ff9a3d"), x - r * 2, y - r * 2, r * 4, r * 4); g.globalCompositeOperation = o; g.save(); g.translate(x, y); g.rotate(calm ? 0 : t / 85); g.drawImage(roll(), -r, -r, r * 2, r * 2); g.restore(); g.globalAlpha = 1;
  };
  /* ── 조준 ── 겨눌 카트가 있으면 그 위에, 없으면 내 앞길에 화살표 */
  const aim = (g, at, eye, t, W, far) => {
    if (!eye.sight) return; const q = eye.mark, calm = still.matches;
    if (!q) { for (let i = 0; i < 5; i++) { const d = 9 + i * 9 + (calm ? 0 : (t / 26) % 9), z = eye.z + d; if (z + 4 > far) break; const a = at(z, eye.x), b = at(z + 3.4, eye.x); if (a[1] > a[3] + 4) continue; const w = 1.15; g.globalAlpha = .9 * clamp((56 - d) / 20, 0, 1); g.beginPath(); g.moveTo(a[0] - w * a[2], a[1]); g.lineTo(b[0], b[1]); g.lineTo(a[0] + w * a[2], a[1]); const c = at(z + 1.4, eye.x); g.lineTo(c[0], c[1]); g.closePath(); g.lineJoin = "round"; g.lineWidth = Math.max(2, .16 * a[2]); g.strokeStyle = LN; g.stroke(); g.fillStyle = "#ffe14d"; g.fill(); } g.globalAlpha = 1; return; }
    const on = eye.lock >= 1, [x, y, m] = at(q.z, q.x, 1.45 + (q.up || 0)), base = clamp(2.05 * m, 26, Math.min(150, W * .3)), r = base * (on ? 1 + (calm ? 0 : .05 * Math.sin(t / 60)) : 1.7 - .7 * eye.lock); g.save(); g.translate(x, y); g.rotate(on || calm ? 0 : (1 - eye.lock) * 2.4); g.globalAlpha = on ? 1 : .55 + .45 * eye.lock; g.drawImage(scope(on), -r, -r, r * 2, r * 2); g.restore(); g.globalAlpha = 1; word(g, on ? "떼면 발사!" : "조준 중", x, Math.max(26, y - r - 15), clamp(base * .34, 17, 28), on ? "#ffe14d" : "#ffffff", "Bagel Fat One", LN);
  };
  /* 달리기 전에 미리 그려 둘 것 */
  const ready = () => [flame, roll, bubble, () => scope(0), () => scope(1), () => leaf(0), () => leaf(1), () => leaf(2), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => () => cube(i)), ...["#ffe14d", "#ff9a2e", "#58c8ff", "#5fc4ff", "#ff7a5c", "#ffd23f"].map(c => () => ring(c)), ...["#ffe14d", "#ffffff", "#9fe6ff", ...RAIN].map(c => () => spark(c)), ...RAIN.map(c => () => shard(c)), ...["#ffffff", "#fff2dc", "#f3e6d2", "#fff0dc", "#ffb45a", "#efe6f4"].map(c => () => LK.puff(c)), () => LK.glint(), () => LK.shad(), () => streak("#ffffff")];
  return { ICON, icon, cube, flame, bubble, streak, ring, leaf, hit, live, zed, show, clear, fly, aim, ready };
};
