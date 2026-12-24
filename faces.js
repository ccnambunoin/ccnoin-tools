/*
  가리기 도구(mask.html)의 얼굴 찾기와 가리는 모양 그리기. 사진은 이 기기 안에서만 다룹니다.
  얼굴 찾는 프로그램: YuNet(OpenCV, MIT), 돌리는 프로그램: ONNX Runtime Web(MIT). 고치면 mask.html 의 faces.js?v= 숫자를 하나 올립니다.
*/
(() => {
  const { canvas, pen, shrink } = KIT;
  /* ── 얼굴 찾기 ── */
  const ORT = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/", MODEL = "https://huggingface.co/opencv/face_detection_yunet/resolve/3cc26e7f1014a5ee5d74a42acee58bafc9d0a310/face_detection_yunet_2023mar.onnx";
  let boot, ort, net;
  const url = async (u, sum, type) => URL.createObjectURL(new Blob([await (await fetch(u, { integrity: sum })).arrayBuffer()], { type }));
  const start = () => boot ||= (async () => {
    /* 받은 프로그램이 원래 것과 다르면(integrity) 쓰지 않는다 */
    const [lib, js, wasm, model] = await Promise.all([url(ORT + "ort.wasm.min.mjs", "sha384-Vo83xJ0b4xRW+799QzqOViZ2AdoasAnbfsI9UCyxkEGv/8dtIqcHTZ4EJOlDMcfc", "text/javascript"), url(ORT + "ort-wasm-simd-threaded.mjs", "sha384-L9olMNCg9w3FaNhr+m7EAeeiUpM5zy2Nlh6APnoogtFXjsL4ZZZRXlYhSVJc1r3j", "text/javascript"),
      fetch(ORT + "ort-wasm-simd-threaded.wasm", { integrity: "sha384-bQJgW/bZhNOlc9KU45Zu0dyd0EFfNpkOZjfHyH/90dkZQSBBGkFTsAJaabSyYA4Z" }).then(r => r.arrayBuffer()), fetch(MODEL, { integrity: "sha256-jyOD5N08+7RVPqhxgQf8BCMhDclk+fQoBgSATtJVL6Q=" }).then(r => r.arrayBuffer())]);
    ort = await import(lib); ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = { mjs: js }; ort.env.wasm.wasmBinary = wasm; net = await ort.InferenceSession.create(model, { executionProviders: ["wasm"] });
  })().catch(e => { boot = null; throw e; });
  const N = 640; let box, bg;
  async function look(im, sx, sy, size, th) {
    if (!box) { box = canvas(N, N); bg = box.getContext("2d", { willReadFrequently: true }); }
    bg.fillStyle = "#000"; bg.fillRect(0, 0, N, N); const k = N / size, w = Math.min(size, im.width - sx), h = Math.min(size, im.height - sy); bg.drawImage(im, sx, sy, w, h, 0, 0, w * k, h * k);
    const d = bg.getImageData(0, 0, N, N).data, f = new Float32Array(3 * N * N), A = N * N; for (let i = 0; i < A; i++) { f[i] = d[i * 4 + 2]; f[i + A] = d[i * 4 + 1]; f[i + 2 * A] = d[i * 4]; }
    const r = await net.run({ [net.inputNames[0]]: new ort.Tensor("float32", f, [1, 3, N, N]) }), o = [];
    for (const s of [8, 16, 32]) { const n = N / s, cl = r["cls_" + s].data, ob = r["obj_" + s].data, bb = r["bbox_" + s].data, kp = r["kps_" + s].data;
      for (let i = 0; i < n * n; i++) { const p = Math.sqrt(Math.max(0, cl[i]) * Math.max(0, ob[i])); if (p < th) continue; const c = i % n, q = i / n | 0, W = Math.exp(bb[i * 4 + 2]) * s / k, H = Math.exp(bb[i * 4 + 3]) * s / k, x = (c + bb[i * 4]) * s / k + sx, y = (q + bb[i * 4 + 1]) * s / k + sy;
        o.push({ x, y, w: W, h: H, s: p, a: Math.atan2(kp[i * 10 + 3] - kp[i * 10 + 1], kp[i * 10 + 2] - kp[i * 10]) }); } }
    return o;
  }
  function merge(l) { l.sort((a, b) => b.s - a.s); const k = []; for (const a of l) if (k.every(b => { const w = Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2), h = Math.min(a.y + a.h / 2, b.y + b.h / 2) - Math.max(a.y - a.h / 2, b.y - b.h / 2); if (w <= 0 || h <= 0) return true; const i = w * h, s = a.w * a.h, t = b.w * b.h; return i / Math.min(s, t) < .55 && i / (s + t - i) < .35; })) k.push(a); return k; }
  /* 사진 전체를 보고, 작은 얼굴을 위해 조각으로도 나눠 본다. 돌려주는 값은 가운데(x,y)와 크기 */
  async function find(bmp, careful) {
    await start(); const q = Math.min(1, 4096 / Math.max(bmp.width, bmp.height)), im = q < 1 ? shrink(bmp, 0, 0, bmp.width, bmp.height, bmp.width * q, bmp.height * q) : bmp, W = im.width, H = im.height, L = Math.max(W, H), th = careful ? .42 : .6, all = await look(im, 0, 0, L, th);
    for (const z of careful ? [L / 2, L / 4, L / 6] : [L / 2, L / 4]) { if (z < 400) break; const st = z * .75, nx = Math.max(1, Math.ceil((W - z) / st) + 1), ny = Math.max(1, Math.ceil((H - z) / st) + 1);
      for (let j = 0; j < ny; j++) { for (let i = 0; i < nx; i++) { const x = nx < 2 ? 0 : i * (W - z) / (nx - 1), y = ny < 2 ? 0 : j * (H - z) / (ny - 1); all.push(...(await look(im, x, y, z, th)).filter(b => (x < 2 || b.x - b.w / 2 > x + 3) && (y < 2 || b.y - b.h / 2 > y + 3) && (x + z > W - 2 || b.x + b.w / 2 < x + z - 3) && (y + z > H - 2 || b.y + b.h / 2 < y + z - 3))); } await KIT.rest(); } }
    return merge(all).map(b => ({ x: b.x / q, y: (b.y - b.h * .06) / q, w: b.w / q, h: b.h / q, a: Math.abs(b.a) < 1.2 ? b.a : 0, auto: true, on: true })).sort((a, b) => a.x - b.x);
  }

  /* ── 스티커: 반지름 1인 자리에 그린다 ── */
  const INK = "#24451f", TAU = Math.PI * 2;
  const disc = (g, r, f, x = 0, y = 0) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = f; g.fill(); if (g.lineWidth) g.stroke(); };
  const smile = (g, k = 1, y = 0, cheek = "#f0997a") => { g.save(); g.translate(0, y); g.scale(k, k); g.fillStyle = cheek; for (const x of [-.5, .5]) { g.beginPath(); g.ellipse(x, .17, .14, .09, 0, 0, TAU); g.fill(); } g.lineWidth = .075; g.strokeStyle = INK; for (const x of [-.32, .32]) { g.beginPath(); g.arc(x, -.06, .12, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); } g.beginPath(); g.arc(0, .1, .27, Math.PI * .14, Math.PI * .86); g.stroke(); g.restore(); };
  const STICK = {
    smile: ["웃는 얼굴", g => { disc(g, .97, "#f7d04f"); smile(g, 1.05); }],
    flower: ["꽃", g => { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU - Math.PI / 2; disc(g, .42, "#f3b7a5", Math.cos(a) * .66, Math.sin(a) * .66); } disc(g, .68, "#fdf0c4"); smile(g, .74); }],
    sun: ["해", g => { g.beginPath(); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, r = i % 2 ? .82 : 1.12; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = "#e9842c"; g.fill(); g.stroke(); disc(g, .8, "#f9d25a"); smile(g, .86); }],
    sprout: ["새싹", g => { g.save(); g.lineWidth = .06; g.fillStyle = "#75b453"; g.beginPath(); g.moveTo(0, -.8); g.quadraticCurveTo(.04, -1.1, 0, -1.18); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -1.1); g.quadraticCurveTo(s * .16, -1.5, s * .56, -1.36); g.quadraticCurveTo(s * .4, -1.02, 0, -1.1); g.fill(); g.stroke(); } g.restore(); disc(g, .95, "#cfe59a"); smile(g, 1.02); }],
    bear: ["곰", g => { for (const s of [-1, 1]) { disc(g, .32, "#c99763", s * .66, -.68); g.save(); g.lineWidth = 0; g.beginPath(); g.arc(s * .66, -.68, .16, 0, TAU); g.fillStyle = "#f0d3ae"; g.fill(); g.restore(); } disc(g, .95, "#d9ab78"); g.beginPath(); g.ellipse(0, .34, .42, .32, 0, 0, TAU); g.fillStyle = "#f6e3c6"; g.fill(); g.fillStyle = INK; for (const x of [-.36, .36]) { g.beginPath(); g.arc(x, -.1, .085, 0, TAU); g.fill(); } g.beginPath(); g.ellipse(0, .2, .12, .085, 0, 0, TAU); g.fill(); g.save(); g.lineWidth = .06; g.beginPath(); g.arc(0, .28, .18, Math.PI * .15, Math.PI * .85); g.stroke(); g.restore(); }],
    cat: ["고양이", g => { g.fillStyle = "#f2efe4"; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * .9, -.35); g.lineTo(s * .78, -1.16); g.lineTo(s * .2, -.86); g.closePath(); g.fill(); g.stroke(); } disc(g, .95, "#f2efe4"); g.save(); g.lineWidth = .05; for (const s of [-1, 1]) for (const d of [-.05, .13]) { g.beginPath(); g.moveTo(s * .55, .2 + d); g.lineTo(s * .86, .15 + d * 1.6); g.stroke(); } g.restore(); g.fillStyle = "#e88f7a"; g.beginPath(); g.moveTo(-.08, .1); g.lineTo(.08, .1); g.lineTo(0, .2); g.closePath(); g.fill(); g.fillStyle = INK; for (const x of [-.36, .36]) { g.beginPath(); g.arc(x, -.06, .09, 0, TAU); g.fill(); } g.save(); g.lineWidth = .055; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * .11, .25, .11, 0, Math.PI); g.stroke(); } g.restore(); }],
    heart: ["하트", g => { g.save(); g.translate(0, -.04); g.scale(1.22, 1.22); g.beginPath(); g.moveTo(0, .95); g.bezierCurveTo(-1.5, .02, -.92, -1.12, 0, -.52); g.bezierCurveTo(.92, -1.12, 1.5, .02, 0, .95); g.fillStyle = "#e8674f"; g.fill(); g.stroke(); g.restore(); smile(g, .84, -.05, "#ffb9a4"); }],
    star: ["별", g => { g.save(); g.lineJoin = "round"; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, r = i % 2 ? .86 : 1.38; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = "#f7d04f"; g.fill(); g.stroke(); g.restore(); smile(g, .86); }],
  };
  const KEYS = Object.keys(STICK);

  /* ── 가리기 ── */
  const cells = (power, a, b) => Math.round(a + (b - a) * (power - 1) / 9);
  /* 아주 작게 줄였다가 키운다. 눈·코·입 정보가 남지 않아 되살릴 수 없다 */
  function mush(cv, x, y, w, h, n) { const m = Math.max(w, h), a = Math.max(2, Math.round(n * w / m)), b = Math.max(2, Math.round(n * h / m)); let t = shrink(cv, x, y, w, h, a, b); while (t.width < w && t.width < 1400) { const c = canvas(t.width * 2, t.height * 2); pen(c).drawImage(t, 0, 0, c.width, c.height); t = c; } return t; }
  const zone = (r, s, k) => { const f = r.man ? 1 : s.cover / 100; return { x: r.x * k, y: r.y * k, rx: r.w * f / 2 * k, ry: r.h * f / 2 * k, a: s.tilt || s.shape === "round" ? r.a || 0 : 0, inner: r.man ? .5 : Math.min(.96, 1.04 / f) }; };
  function cover(cv, r, s, k, i, mine) {
    const g = pen(cv), z = zone(r, s, k), R = Math.hypot(z.rx, z.ry) * 1.05, x0 = Math.max(0, Math.floor(z.x - R)), y0 = Math.max(0, Math.floor(z.y - R)), w = Math.min(cv.width, Math.ceil(z.x + R)) - x0, h = Math.min(cv.height, Math.ceil(z.y + R)) - y0; if (w < 2 || h < 2) return;
    const span = 2 * Math.max(z.rx, z.ry), L = canvas(w, h), q = pen(L), n = v => Math.max(2, v * Math.max(w, h) / span), round = s.shape === "round";
    const path = (c, m = 1) => { c.beginPath(); if (round) c.ellipse(0, 0, z.rx * m, z.ry * m, 0, 0, TAU); else c.roundRect(-z.rx * m, -z.ry * m, z.rx * 2 * m, z.ry * 2 * m, Math.min(z.rx, z.ry) * .14); };
    const soft = (power, edge) => {
      q.drawImage(mush(cv, x0, y0, w, h, n(cells(power, 9, 3))), 0, 0, w, h);
      const M = canvas(w, h), m = pen(M), t = Math.max(z.inner, 1 - edge * .006); m.translate(z.x - x0, z.y - y0); m.rotate(z.a);   /* 가장자리만 옅어지고 얼굴 자리는 늘 꽉 찬다 */
      if (round) { m.scale(z.rx, z.ry); const d = m.createRadialGradient(0, 0, Math.min(.985, t), 0, 0, 1); d.addColorStop(0, "#000"); d.addColorStop(.5, "rgb(0 0 0/.6)"); d.addColorStop(1, "transparent"); m.fillStyle = d; m.beginPath(); m.arc(0, 0, 1, 0, TAU); m.fill(); }
      else { m.fillStyle = "#000"; const steps = edge ? 14 : 1; for (let j = 0; j < steps; j++) { const v = steps < 2 ? 1 : 1 - (1 - Math.min(.99, t)) * j / (steps - 1); m.globalAlpha = j === steps - 1 ? 1 : .16; path(m, v); m.fill(); } }
      q.globalCompositeOperation = "destination-in"; q.drawImage(M, 0, 0); q.globalCompositeOperation = "source-over"; g.drawImage(L, x0, y0);
    };
    const grid = dots => {
      const c = Math.max(2, span / cells(s.power, 10, 4)), nx = Math.ceil(z.rx * 2 / c), ny = Math.ceil(z.ry * 2 / c), T = shrink(cv, Math.max(0, z.x - z.rx), Math.max(0, z.y - z.ry), Math.min(cv.width - Math.max(0, z.x - z.rx), z.rx * 2), Math.min(cv.height - Math.max(0, z.y - z.ry), z.ry * 2), nx, ny), d = T.getContext("2d").getImageData(0, 0, T.width, T.height).data;
      let a = [0, 0, 0]; for (let j = 0; j < d.length; j += 4) for (let e = 0; e < 3; e++) a[e] += d[j + e] / (d.length / 4);
      g.save(); g.translate(z.x, z.y); if (dots) { path(g); g.clip(); g.fillStyle = `rgb(${a.map(Math.round)})`; g.fill(); }
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const X = (x + .5) * c - nx * c / 2, Y = (y + .5) * c - ny * c / 2; if (round && !dots && (X / (z.rx + c * .35)) ** 2 + (Y / (z.ry + c * .35)) ** 2 > 1) continue; const p = (y * T.width + x) * 4; g.fillStyle = `rgb(${d[p]} ${d[p + 1]} ${d[p + 2]})`; if (dots) { g.beginPath(); g.arc(X, Y, c * .46, 0, TAU); g.fill(); } else g.fillRect(X - c / 2 - .3, Y - c / 2 - .3, c + .6, c + .6); }
      g.restore();
    };
    if (s.kind === "soft") return soft(s.power, s.soft);
    if (s.kind === "mosaic") return grid(false); if (s.kind === "dots") return grid(true);
    if (s.kind === "solid") { g.save(); g.translate(z.x, z.y); g.rotate(z.a); path(g); g.fillStyle = s.color; g.fill(); return g.restore(); }
    soft(10, 30);
    if (s.kind === "draw") { /* 살색만 남기고 웃는 표정을 그려 넣는다 */
      const c = shrink(cv, Math.max(0, z.x - r.w * k * .3), Math.max(0, z.y - r.h * k * .25), r.w * k * .6, r.h * k * .6, 1, 1).getContext("2d").getImageData(0, 0, 1, 1).data; g.save(); g.translate(z.x, z.y); g.rotate(z.a); const fx = r.man ? z.rx * .8 : r.w * k * .56, fy = r.man ? z.ry * .8 : r.h * k * .56; g.scale(fx, fy);
      const d = g.createRadialGradient(0, 0, .45, 0, 0, 1.12), rgb = [c[0], c[1], c[2]].map((v, j) => Math.min(255, Math.round(v * [1.1, 1.05, 1][j] + 12))).join(" "); d.addColorStop(0, `rgb(${rgb})`); d.addColorStop(1, `rgb(${rgb}/0)`); g.fillStyle = d; g.beginPath(); g.arc(0, 0, 1.12, 0, TAU); g.fill();
      g.lineCap = "round"; g.lineWidth = .07; g.strokeStyle = (c[0] + c[1] + c[2]) / 3 > 95 ? "rgb(70 38 26/.85)" : "rgb(255 240 225/.85)"; for (const x of [-.38, .38]) { g.beginPath(); g.arc(x, -.08, .14, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); } g.beginPath(); g.arc(0, .16, .3, Math.PI * .16, Math.PI * .84); g.stroke(); return g.restore(); }
    /* 스티커 */
    let pick = s.pick; if (s.mix) pick = KEYS[(i * 3 + 1) % KEYS.length]; const m = r.man ? Math.min(Math.max(z.rx, z.ry), Math.min(z.rx, z.ry) * 1.5) : Math.max(r.w, r.h) * k / 2 * s.cover / 100 * .92; g.save(); g.translate(z.x, z.y); if (s.tilt) g.rotate(r.a || 0);
    if (pick === "mine" && mine) { const f = 2 * m / Math.min(mine.width, mine.height) * 1.05; g.drawImage(mine, -mine.width * f / 2, -mine.height * f / 2, mine.width * f, mine.height * f); }
    else if (pick === "emoji") { g.font = `${m * 1.95}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = INK; const t = [...new Intl.Segmenter("ko", { granularity: "grapheme" }).segment(s.emoji || "😊")][0].segment, b = g.measureText(t); g.fillText(t, (b.actualBoundingBoxLeft - b.actualBoundingBoxRight) / 2, (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2); }
    else { g.scale(m, m); g.lineCap = g.lineJoin = "round"; g.lineWidth = .06; g.strokeStyle = INK; (STICK[pick] || STICK.smile)[1](g); }
    g.restore();
  }
  window.FACES = { find, cover, zone, STICK };
})();
