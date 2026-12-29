/*
  사다리타기 화면의 규칙: 누가 걸릴지 고르는 일만 여기서 한다(그림은 pick.js).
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

  /*
    달리기: 들어오는 차례를 먼저 고르게 뽑고, 그 차례대로 들어오게 달린다. 그래서 돌발 상황이 많든 적든 걸릴 가능성은 똑같다.
    돌발 상황(EV): 한 장면은 [말, 자세, 몇 초, 빠르기]. 빠르기 0은 멈춤, 0보다 작으면 뒤로, 1보다 크면 질주. news의 @는 그 사람 이름
  */
  C.EV = {
    boss: { snd: "boss", news: "관장님 호출! @, 뛰다 말고 일하러 간다!", s: [["헉, 관장님 호출?!", "뒤로깜짝", .9, 0], ["네~ 금방 끝나요…", "컴퓨터업무", 1.7, 0]] },
    phone: { snd: "dingdong", news: "@, 하필 지금 전화가 왔다!", s: [["네~ 복지관입니다!", "전화상담", 2, 0]] },
    meal: { snd: "munch", news: "@, 밥 먹더니 잠들었다!", s: [["밥은 먹고 뛰자!", "맛있게냠냠", 1.4, 0], ["배부르다… 쿨쿨", "낮잠베개", 1.7, 0]] },
    paper: { snd: "paper", news: "@, 서류 옮기느라 못 뛴다!", s: [["이것만 옮기고!", "서류나르기", 1.6, 0]] },
    copy: { snd: "clack", news: "@ 앞에서 복사기가 걸렸다!", s: [["한 장만 뽑고!", "복사하기", .8, 0], ["또 걸렸어!!", "머리감싸기", 1.1, 0]] },
    meet: { snd: "door", news: "@, 5분짜리 회의에 잡혔다!", s: [["5분이면 된대~", "화상회의", 1, 0], ["한 시간째인데요…", "식은땀뻘뻘", 1.1, 0]] },
    selfie: { snd: "shutter", news: "@, 뛰다 말고 셀카를?!", s: [["잠깐, 찰칵!", "셀카찍기", 1.4, 0]] },
    hoop: { snd: "mochi", news: "@, 갑자기 훌라후프를 돌린다!", s: [["이건 못 참지!", "훌라후프", 1.7, 0]] },
    dance: { snd: "find", news: "노래가 나오자 @ 춤춘다!", s: [["이 노래 내 거야!", "춤추기", 1.6, 0]] },
    fish: { snd: "munch", news: "@, 붕어빵 냄새에 멈췄다!", s: [["붕어빵 한 개만!", "붕어빵", 1.5, 0]] },
    pout: { snd: "sigh", news: "@ 삐졌다! 안 뛴단다!", s: [["나 안 해!", "토라져앉기", 1.5, 0]] },
    cold: { snd: "gust", news: "@, 추워서 이불을 둘렀다!", s: [["아이, 추워~", "이불두르기", 1.6, 0]] },
    lost: { snd: "near", news: "@, 거꾸로 가고 있다!", s: [["어? 이 길 아닌가?", "고개갸웃", 1.6, -.7]] },
    purse: { snd: "near", news: "@, 지갑 가지러 되돌아간다!", s: [["앗, 지갑 놓고 왔다!", "뒤로깜짝", 1.5, -.9]] },
    cat: { snd: "snore", news: "@, 자는 강아지 깰까 봐 살금살금!", s: [["쉿, 깰라…", "살금살금", 1.8, .15]] },
    early: { snd: "win", news: "@, 벌써 세리머니를 한다!", s: [["내가 1등이다!!", "두손번쩍환호", 1.1, 0], ["어? 아직이야?", "식은땀뻘뻘", .9, 0]] },
    save: { snd: "bad", news: "@, 저장 안 하고 뛰쳐나왔다!", s: [["저장 안 눌렀다?!", "머리감싸기", 1.3, 0], ["자동 저장 만세!", "방방뛰기", .8, 1.6]] },
    hide: { snd: "pop", news: "@ 숨었다! 근데 다 보인다!", s: [["나 찾지 마…", "눈가리고빼꼼", 1.7, 0]] },
    lift: { snd: "dingdong", news: "@, 엘리베이터 타려다 망했다!", s: [["엘리베이터 타야지~", "두손간청", .9, 0], ["점검 중이래…", "엉엉주저앉기", 1.2, 0]] },
    snack: { fast: true, snd: "vroom", news: "탕비실에 간식 떴다! @ 로켓 발사!", s: [["간식 떴다!!", "방방뛰기", .7, 0], ["내 거 남겨 둬!!", "망토날기", 1.3, 2.6]] },
    five: { fast: true, snd: "vroom", news: "퇴근 5분 전! @ 날아간다!", s: [["퇴근 5분 전!!", "망토날기", 1.4, 2.6]] },
    bike: { fast: true, snd: "vroom", news: "@, 자전거를 탔다! 반칙 아니야?!", s: [["뛰기 귀찮아서~", "자전거타기", 1.6, 2.2]] },
    cafe: { fast: true, snd: "gulp", news: "@, 커피 마시고 돌격!", s: [["커피 한 모금만", "커피휴식", 1, 0], ["카페인 돌격!!", "망토날기", 1.3, 2.7]] }
  };
  C.STEP = .05;
  C.race = n => {
    const order = C.mix(Array.from({ length: n }, (_, i) => i)), gap = Math.min(.55, 6 / n), run = Array(n), slow = Object.keys(C.EV).filter(k => !C.EV[k].fast), fast = Object.keys(C.EV).filter(k => C.EV[k].fast); let bag = [];
    const pull = L => { let i = bag.findIndex(k => L.includes(k)); if (i < 0) { bag = [...bag, ...C.mix([...slow, ...fast, ...fast])]; i = bag.findIndex(k => L.includes(k)); } return bag.splice(i, 1)[0]; }, sec = k => C.EV[k].s.reduce((a, s) => a + s[2], 0);
    const back = k => C.EV[k].s.some(s => s[3] < 0), onward = slow.filter(k => !back(k));
    const one = k => {
      const end = 12.5 + k * gap + C.rnd(100) / 100 * gap * .35, late = k >= n / 2, many = n <= 6 ? 3 : n <= 16 ? 2 : 1 + (C.rnd(3) === 0 ? 1 : 0), ev = []; let from = .9 + C.rnd(100) / 100;
      for (let m = 0; m < many; m++) {
        /* 마지막 장면: 앞쪽으로 들어올 사람은 질주, 뒤쪽 사람은 다 와서 붙잡히는 일이 잦다(차례는 이미 고르게 뽑아 두었다) */
        const last = m === many - 1, key = pull(last && C.rnd(3) ? late ? onward : fast : last ? [...onward, ...fast] : [...slow, ...fast]), d = sec(key), room = (end - .8 - from) / (many - m); if (d > room + (last ? 0 : .6)) continue;
        const at = last && late ? Math.max(from, end - .8 - d - C.rnd(90) / 100) : from + Math.max(0, room - d) * C.rnd(100) / 100; ev.push({ k: key, from: at, till: at + d }); from = at + d + .35;
      }
      /* 달린 거리를 0.05초마다 더해 두고, 들어오는 때 꼭 1이 되게 맞춘다 */
      const a = C.rnd(628) / 100, b = .7 + C.rnd(80) / 100, w = t => { const e = ev.find(e => t >= e.from && t < e.till); if (e) { let u = t - e.from; for (const s of C.EV[e.k].s) { if (u < s[2]) return s[3]; u -= s[2]; } } return 1 + .38 * Math.sin(t * b + a); }, P = [0], bend = Math.exp((C.rnd(2001) / 1000 - 1) * (n > 12 ? .62 : .38)); /* 초반에 앞서는 사람, 막판에 몰아치는 사람 */ let sum = 0; for (let t = 0; t < end; t += C.STEP) { sum += w(t); P.push(Math.max(0, sum)); } P.forEach((v, i) => { P[i] = Math.min(1.5, v / sum) ** bend; }); const cut = P.length - Math.round(.6 / C.STEP), ok = P.every((v, i) => i > cut || v < .955); P.forEach((v, i) => { P[i] = Math.min(1, v); });
      return { rank: k + 1, end, ev, P, ok };
    };
    /* 되돌아가는 장면 때문에 선에 미리 닿아 버리면 다시 짠다 */
    order.forEach((who, k) => { let q = one(k); for (let i = 0; i < 30 && !q.ok; i++) q = one(k); run[who] = q; });
    return { order, run, last: Math.max(...run.map(r => r.end)) };
  };
  C.place = (r, t) => { if (t >= r.end) return 1; const i = Math.max(0, t) / C.STEP, k = Math.floor(i), a = r.P[k], b = r.P[Math.min(r.P.length - 1, k + 1)]; return Math.min(1, a + (b - a) * (i - k)); };
  /* 지금 벌어지는 장면: { k, i(몇 번째), s: [말, 자세, …] } */
  C.scene = (r, t) => { const e = r.ev.find(e => t >= e.from && t < e.till); if (!e) return null; let u = t - e.from, i = 0; for (const s of C.EV[e.k].s) { if (u < s[2]) return { e, k: e.k, i, s }; u -= s[2]; i++; } return null; };

  /* 악어 이빨: 사람 수의 배수로 만들어야 누구에게나 똑같이 돌아간다. 한 입에 스무 개까지만 보이게 여러 마리로 나눈다 */
  C.teeth = n => { let k = n; while (k < 8) k += n; return k; };
  C.mouths = k => { const m = Math.ceil(k / 20); return Array.from({ length: m }, (_, i) => Math.floor(k / m) + (i < k % m ? 1 : 0)); };
  /* 폭탄이 터질 때까지: 1초에서 60초 사이 아무 때나 */
  C.fuse = () => 1 + C.rnd(5901) / 100;
  /* 돌림판: 칸이 적으면 이름을 되풀이해 채운다. 이긴 칸과 멈출 자리(칸 안 0.12~0.88) */
  C.wheel = n => { const reps = n < 4 ? 3 : n < 6 ? 2 : 1, cut = n * reps, hit = C.rnd(cut); return { reps, cut, hit, who: hit % n, in: .12 + C.rnd(77) / 100 }; };
  root.PICK = C; if (typeof module !== "undefined") module.exports = C;
})(typeof window !== "undefined" ? window : globalThis);
