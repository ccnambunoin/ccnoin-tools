/*
  업무도구함 찾기. 붙여 쓰거나, 오타가 나거나, 한/영을 잘못 눌러도 찾는다.
  TB.search(도구들, 찾는 말) → 잘 맞는 순서대로 도구들
  도구마다 더 잘 찾히게 하려면 tools.js 의 keywords(찾을 때 쓸 말)에 낱말을 더하면 된다.
*/
(() => {
"use strict";
if (!globalThis.TB) return;
const squash = s => s.toLowerCase().replace(/\s/g, "");
const wordsOf = s => s.toLowerCase().replace(/[?!.,~‘’“”"'()]+/g, " ").split(/\s+/).filter(Boolean);
/* 말하듯 쓴 글에서 뜻이 없는 낱말과 끝의 조사는 덜어 낸다 */
const STOP = /^(하고|싶은데|싶어|싶어요|해야|해야해|하는데|하는|하기|하려면|어떻게|좀|도구|것|거|수|있어|있나요|해줘|주세요|찍어야|하는거)$/;
const stem = w => w.replace(/(에서|에게|으로|이랑|하고|까지|부터|에|을|를|은|는|이|가|로|의|도|만|요)$/, "") || w;

/* 글자를 자음·모음으로 풀기 */
const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const JUNG = ["ㅏ","ㅐ","ㅑ","ㅒ","ㅓ","ㅔ","ㅕ","ㅖ","ㅗ","ㅗㅏ","ㅗㅐ","ㅗㅣ","ㅛ","ㅜ","ㅜㅓ","ㅜㅔ","ㅜㅣ","ㅠ","ㅡ","ㅡㅣ","ㅣ"];
const JONG = ["","ㄱ","ㄲ","ㄱㅅ","ㄴ","ㄴㅈ","ㄴㅎ","ㄷ","ㄹ","ㄹㄱ","ㄹㅁ","ㄹㅂ","ㄹㅅ","ㄹㅌ","ㄹㅍ","ㄹㅎ","ㅁ","ㅂ","ㅂㅅ","ㅅ","ㅆ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
const jamo = s => [...s].map(c => { const k = c.charCodeAt(0) - 0xAC00; return k < 0 || k > 11171 ? c : CHO[k / 588 | 0] + JUNG[k % 588 / 28 | 0] + JONG[k % 28]; }).join("");
/* 자판에서 한글과 영어 자리 */
const KEY = Object.fromEntries([..."ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔㅁㄴㅇㄹㅎㅗㅓㅏㅣㅋㅌㅊㅍㅠㅜㅡ"].map((c, i) => ["qwertyuiopasdfghjklzxcvbnm"[i], c]).concat([["Q","ㅃ"],["W","ㅉ"],["E","ㄸ"],["R","ㄲ"],["T","ㅆ"],["O","ㅒ"],["P","ㅖ"]]));
const YEK = Object.fromEntries(Object.entries(KEY).map(([a, b]) => [b, a]));

/* 두 말이 몇 글자나 다른지. max를 넘으면 그만 센다 */
function off(a, b, max) {
  let p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(p[j] + 1, n[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1]));
    if (Math.min(...n) > max) return 9; p = n;
  }
  return p[b.length];
}

/* 도구마다 찾을 거리를 한 번만 만들어 둔다 */
const made = new WeakMap();
function idx(t) {
  if (made.has(t)) return made.get(t);
  const title = t.task || t.name, all = [title, t.name, t.cat, t.cat2, t.keywords, t.desc, ...(t.badges || []).map(b => b.t), ...(t.links || []).map(l => l.label)].filter(Boolean);
  const words = [...new Set(wordsOf(all.join(" ").replace(/[·,]/g, " ")))].filter(w => w.length > 1);
  const x = { label: squash(title + "|" + t.name), kw: squash([t.keywords, t.cat, t.cat2, ...(t.links || []).map(l => l.label)].join("|")), hay: squash(all.join(" ")), j: words.map(jamo), cho: words.map(w => [...w].map(c => jamo(c)[0]).join("")) };
  made.set(t, x); return x;
}

/* 붙여 쓴 말을 두 글자 이상 조각으로 덮어 본다. 제목에서 맞으면 더 쳐 준다 */
function cover(w, x) {
  let i = 0, n = 0;
  while (i < w.length) {
    let L = 0; for (let k = w.length - i; k >= 2; k--) if (x.hay.includes(w.slice(i, i + k)) && !/^[a-z]{2}$/.test(w.slice(i, i + k))) { L = k; break; }
    if (L) { const p = w.slice(i, i + L); n += L * (x.label.includes(p) ? 1.3 : x.kw.includes(p) ? 1 : .55); i += L; } else i++;
  }
  return n / w.length;
}
/* 뒤쪽 '번호'만 보고 번호 안내판이 걸리면 안 되는 말 */
const ONE = /^(비밀|전화|휴대폰|주민|계좌|차량)번호$/;
function wordPts(w, x) {
  if (ONE.test(w)) return x.hay.includes(w) ? 1 : 0;
  const c = cover(w, x); if (c >= .5 || w.length < 2) return c;
  const q = jamo(w), max = q.length >= 8 ? 2 : 1; if (q.length < 4) return c;
  let best = 9;
  /* 두 글자 말은 오타를 봐주면 엉뚱한 것이 걸리기 쉬워서, 첫 글자의 자음·모음이 같을 때만 */
  for (const h of x.j) if (w.length > 2 || h.slice(0, 2) === q.slice(0, 2)) for (const s of h.length > q.length + 1 ? [h.slice(0, q.length), h.slice(0, q.length + 1)] : [h]) best = Math.min(best, off(q, s, max));
  return best <= max ? Math.max(c, .85 - best * .15) : c;
}

/* 흔한 말(만들기·뽑기)은 약하게, 드문 말은 세게. 아무 도구에도 없는 말은 셈에서 뺀다 */
function look(pool, s) {
  let ws = wordsOf(s); if (ws.length > 1 && ws.every(w => w.length < 2)) ws = [ws.join("")];
  ws = ws.filter(w => !STOP.test(w)).map(w => w.length > 2 ? stem(w) : w); if (!ws.length) return [];
  /* 그 말이 통째로 들어 있는 도구가 있으면, 일부만 닮은 도구는 약하게 */
  const sc = ws.map(w => { const c = pool.map(t => wordPts(w, idx(t))), whole = pool.map(t => idx(t).hay.includes(w)); return whole.some(Boolean) ? c.map((x, i) => whole[i] ? x : x * .5) : c; });
  const wt = sc.map((c, i) => { const hit = c.filter(x => x >= .5).length; return hit ? Math.log(1 + pool.length / hit) * Math.min(ws[i].length, 4) : 0; }), all = wt.reduce((a, b) => a + b, 0);
  if (!all) {
    const w = sc.map(c => Math.max(...c)), m = Math.max(...w); if (m < .34) return [];
    const c = sc[w.indexOf(m)]; return pool.map((t, i) => [t, c[i]]).filter(x => x[1] >= m * .8).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  }
  const r = pool.map((t, i) => [t, wt.reduce((n, w, k) => n + w * (sc[k][i] >= .34 ? sc[k][i] : 0), 0) / all]).filter(x => x[1] >= .3).sort((a, b) => b[1] - a[1]);
  return r.filter(x => x[1] >= r[0][1] * .45).map(x => x[0]);
}
const byJamo = (pool, k) => pool.map(t => [t, Math.max(0, ...idx(t).j.map(h => k.startsWith(h) ? h.length : h.startsWith(k) ? k.length : 0)) + (jamo(idx(t).label).includes(k) ? 5 : 0)]).filter(x => x[1] > 3).sort((a, b) => b[1] - a[1]).map(x => x[0]);

TB.search = (pool, text) => {
  const s = String(text ?? "").trim(); if (!s) return pool;
  if (/^[ㄱ-ㅎㅏ-ㅣ\s]+$/.test(s)) {                       /* ㅅㅈ(첫소리만) 또는 ㅔㅇㄹ(pdf를 한글 자판으로) */
    const k = squash(s), cho = pool.filter(t => idx(t).cho.some(c => c.startsWith(k))), mid = cho.length || k.length < 2 ? cho : pool.filter(t => idx(t).cho.some(c => c.includes(k))); if (mid.length) return mid;
    const en = [...k].map(c => YEK[c] || c).join("").toLowerCase(); return k.length > 1 ? pool.filter(t => idx(t).hay.includes(en)) : [];
  }
  if (/^[a-zA-Z\s]+$/.test(s) && s.length > 3 && !pool.some(t => idx(t).hay.includes(squash(s)))) {   /* tkwls(사진을 영어 자판으로) */
    const r = byJamo(pool, [...s.replace(/\s/g, "")].map(c => KEY[c] || KEY[c.toLowerCase()] || c).join("")); if (r.length) return r;
  }
  const r = look(pool, s.toLowerCase()); if (r.length) return r;
  const q = jamo(squash(s)); return pool.filter(t => idx(t).j.some(h => h.startsWith(q)));   /* 아직 치는 중인 글자 */
};
})();
