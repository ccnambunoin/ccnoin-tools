/*
  내기 한판의 규칙: 누가 걸릴지 고르는 일만 여기서 한다(그림은 pick.js).
  고르기는 모두 crypto 난수로 해서 사람마다 걸릴 가능성이 똑같다.
*/
(root => {
  const C = {};
  /* 0 … n-1 가운데 하나, 치우침 없이 */
  C.rnd = n => { const lim = Math.floor(4294967296 / n) * n, a = new Uint32Array(1); do root.crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % n; };
  C.any = L => L[C.rnd(L.length)];
  C.mix = L => { const a = [...L]; for (let i = a.length - 1; i > 0; i--) { const j = C.rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /* 걸린 것을 한 명 몫씩 편다: [{t:"커피 사기",n:2}] → ["커피 사기","커피 사기"]. 사람 수를 넘지 않게 */
  C.open = (pay, n) => pay.flatMap(p => Array(Math.max(0, p.n)).fill(p.t)).slice(0, n);
  /* 사람 수만큼의 칸: 걸린 것 + 나머지는 빈칸(통과), 섞어서 */
  C.slots = (list, n) => C.mix([...list, ...Array(Math.max(0, n - list.length)).fill("")]);

  /* 사다리: 줄 사이마다 가로대 서너 개, 옆 칸 가로대와 높이가 겹치지 않게. at[줄][높이] */
  C.ladder = n => {
    const rows = 10 + Math.min(4, n >> 2), at = Array.from({ length: n - 1 }, () => Array(rows).fill(false));
    for (let c = 0; c < n - 1; c++) C.mix(Array.from({ length: rows }, (_, r) => r).filter(r => !c || !at[c - 1][r])).slice(0, 3 + C.rnd(2)).forEach(r => { at[c][r] = true; });
    return { n, rows, at };
  };
  /* 위에서 c번째 줄을 타고 내려가면 지나는 점들 [줄, 높이 0~1] */
  C.trace = (L, c) => { const y = r => (r + 1) / (L.rows + 1), P = [[c, 0]]; for (let r = 0; r < L.rows; r++) { const to = c < L.n - 1 && L.at[c][r] ? c + 1 : c && L.at[c - 1][r] ? c - 1 : c; if (to !== c) { P.push([c, y(r)], [to, y(r)]); c = to; } } P.push([c, 1]); return { end: c, points: P }; };

  /* 달리기: 들어오는 차례를 먼저 뽑고, 그 차례대로 들어오게 달린다. 중간에는 앞서거니 뒤서거니 */
  C.race = n => {
    const order = C.mix(Array.from({ length: n }, (_, i) => i)), gap = Math.min(.5, 3 / n), f = () => (C.rnd(2001) - 1000) / 1000;
    const run = Array(n); order.forEach((who, k) => { run[who] = { rank: k + 1, end: 7.2 + k * gap + C.rnd(100) / 100 * gap * .35, a: [f() * .13, f() * .055, f() * .022] }; });
    return { order, run, last: Math.max(...run.map(r => r.end)) };
  };
  C.place = (r, t) => { const u = Math.min(1, t / r.end); return u + r.a.reduce((s, a, k) => s + a * Math.sin((k + 1) * Math.PI * u), 0) * (1 - u ** 4); }; /* 막판에는 누구나 제 속도로 들어온다 */

  /* 악어 이빨: 사람 수의 배수로 만들어야 누구에게나 똑같이 돌아간다 */
  C.teeth = n => { let k = n; while (k < 8) k += n; return k; };
  /* 폭탄이 터질 때까지(초) */
  C.fuse = n => 9 + Math.min(8, n) + C.rnd(1400) / 100;
  /* 돌림판: 칸이 적으면 이름을 되풀이해 채운다. 이긴 칸과 멈출 자리(칸 안 0.12~0.88) */
  C.wheel = n => { const reps = n < 4 ? 3 : n < 6 ? 2 : 1, cut = n * reps, hit = C.rnd(cut); return { reps, cut, hit, who: hit % n, in: .12 + C.rnd(77) / 100 }; };
  root.PICK = C; if (typeof module !== "undefined") module.exports = C;
})(typeof window !== "undefined" ? window : globalThis);
