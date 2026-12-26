/* 도장 쾅, 반려 휙(서류에서 이상한 곳 찾기): 화면과 상관없는 규칙.
   서류는 모두 지어낸 것이다. 짜임새(품목표, 한글 금액, 붙임, 결재 칸)만 보통 쓰는 서류를 닮았다. 실제 문서의 글, 이름, 금액, 가게는 넣지 않는다. */
(root => {
  const TIME = 90, KID = ["dia", "koni", "ru"], NAME = { dia: "디아", koni: "코니", ru: "루" }, WD = ["월", "화", "수", "목", "금", "토", "일"], YEAR = new Date().getFullYear(), LAST = [31, new Date(YEAR, 2, 0).getDate(), 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  /* 확인할 것. 난이도마다 가짓수가 다르고, 한 판 동안 늘거나 바뀌지 않는다 */
  const LOOK = { blank: "빈칸", date: "이상한 날짜", clip: "빠진 붙임", stain: "커피 자국", calc: "틀린 계산", han: "안 맞는 한글 금액", dup: "두 번 적은 물건", priv: "안 가린 전화번호" };
  /* rows: 품목 수(0이면 금액 한 줄), loss: 틀리면 깎이는 점수, late: 틀리면 줄어드는 시간(초) */
  const LEVELS = {
    easy: { look: ["blank", "date", "clip", "stain"], rows: 0, loss: 20, late: 1 },
    normal: { look: ["blank", "date", "clip", "stain", "calc", "han"], rows: 2, loss: 25, late: 2 },
    hard: { look: ["blank", "date", "clip", "stain", "calc", "han", "dup", "priv"], rows: 3, loss: 30, late: 3 }
  };
  /* names: [제목, 어울리는 품목, 쓰는 달]. 품목과 달이 제목과 따로 놀면 멀쩡한 서류도 이상해 보인다 */
  const KIND = {
    pay: { title: "지출결의서", what: "제목", when: "지출일", clip: "영수증", table: true, names: [["탕비실 간식", "과자 귤 원두 종이컵 녹차"], ["사무용품", "복사지 볼펜 가위 건전지 테이프 메모지"], ["행사 풍선", "풍선 테이프 색종이 가위 리본"], ["겨울 손난로", "손난로 장갑 담요 녹차", [12, 1, 2]], ["회의 다과", "과자 귤 떡 음료 종이컵"], ["화분 새 식구", "화분 흙 꽃모종 물뿌리개"], ["모두의 커피", "원두 종이컵 우유 시럽"]] },
    buy: { title: "구입품의서", what: "제목", when: "구입일", clip: "견적서", table: true, names: [["복사지 구입", "복사지 볼펜 메모지 테이프"], ["바람개비 만들기", "색종이 수수깡 가위 테이프"], ["송편 만들기", "쌀가루 콩 참기름 솔잎", [9, 10]], ["사무실 청소", "걸레 고무장갑 쓰레기봉투 물티슈"], ["사진 전시회", "액자 테이프 메모지 리본"], ["봄맞이 화단", "꽃모종 흙 화분 물뿌리개", [3, 4, 5]]] },
    trip: { title: "출장신청서", what: "출장지", span: true, clip: "일정표", cost: "출장비", names: [["옆 동네 견학"], ["바닷가 답사"], ["김장 배우기", "", [11, 12]], ["나들이 답사", "", [4, 5, 6, 9, 10]], ["전시회 구경"], ["이웃 기관 방문"]] },
    rest: { title: "휴가신청서", what: "사유", span: true, names: [["고양이랑 약속"], ["이불이 안 놔줘요"], ["벚꽃이 불러서", "", [4]], ["드라마 몰아보기"], ["바다 보러 갑니다"], ["제 생일이에요!"], ["김치 담그는 날", "", [11, 12]], ["늦잠 자려고요"], ["그냥 쉬고 싶어요"]] },
    learn: { title: "교육신청서", what: "교육", when: "교육일", clip: "안내문", cost: "참가비", names: [["안 졸고 회의하기"], ["글씨 예쁘게 쓰기"], ["전화 잘 받는 법"], ["표 만들기 첫걸음"], ["심폐소생술"], ["사진 잘 찍는 법"]] }
  };
  /* 품목과 단가(천 원) */
  const GOODS = { 복사지: 5, 볼펜: 1, 가위: 2, 건전지: 3, 종이컵: 2, 원두: 9, 귤: 7, 과자: 3, 녹차: 4, 풍선: 1, 테이프: 2, 리본: 2, 물티슈: 4, 손난로: 1, 장갑: 3, 담요: 9, 메모지: 2, 색종이: 1, 수수깡: 2, 떡: 6, 음료: 2, 우유: 3, 시럽: 5, 화분: 6, 흙: 4, 꽃모종: 2, 물뿌리개: 5, 쌀가루: 6, 콩: 4, 참기름: 8, 솔잎: 2, 걸레: 2, 고무장갑: 3, 쓰레기봉투: 4, 액자: 7 };
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const won = n => String(n).replace(/\B(?=(\d{3})+$)/g, ",");
  /* 32000 → 삼만이천, 15000 → 일만오천(금액을 적을 때는 '일'을 빼지 않는다) */
  const han = n => { const D = ["", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"], U = ["", "십", "백", "천"], four = v => { let s = ""; for (let i = 3; i >= 0; i--) { const d = Math.floor(v / 10 ** i) % 10; if (d) s += D[d] + U[i]; } return s; }, m = Math.floor(n / 10000), r = n % 10000; return (m ? four(m) + "만" : "") + four(r); };
  const day = (d, wd) => `${d[0]}월 ${d[1]}일${wd ? `(${WD[d[2]]})` : ""}`, stay = (kind, n) => kind === "rest" ? `${n + 1}일` : n ? `${n}박 ${n + 1}일` : "하루", total = d => d.items ? d.items.reduce((a, r) => a + r.a, 0) : d.sum;

  class Game {
    constructor(seed, level = "normal") { this.level = LEVELS[level] ? level : "normal"; this.lv = LEVELS[this.level]; this.rnd = rng(seed); this.score = 0; this.streak = 0; this.best = 0; this.right = 0; this.wrong = 0; this.pens = 0; this.n = 0; this.row = 0; this.was = []; this.doc = this.deal(); }
    any(L) { return L[Math.floor(this.rnd() * L.length)]; }
    int(a, b) { return a + Math.floor(this.rnd() * (b - a + 1)); }
    /* 멀쩡한 서류 한 장 */
    fine(kind) {
      const K = KIND[kind], lv = this.lv, hard = this.level === "hard", d = { kind, title: K.title, kid: this.any(KID), sign: true, stain: false, blank: "", err: null }; let T; do T = this.any(K.names); while (this.was.includes(T[0])); d.what = T[0]; this.was = [...this.was, d.what].slice(-5);
      const nights = K.span ? this.int(0, kind === "rest" ? 3 : hard ? 2 : 1) : 0; let m, a, w; do { m = T[2] ? this.any(T[2]) : this.int(1, 12); a = this.int(1, LAST[m - 1] - nights); w = (new Date(YEAR, m - 1, a).getDay() + 6) % 7; } while (w + nights > 4); /* 올해 달력대로, 주말은 끼지 않게 */ d.from = [m, a, w]; if (K.span) { d.to = [m, a + nights, w + nights]; d.wd = hard; d.stay = lv.rows ? stay(kind, nights) : ""; }
      if (K.table && lv.rows) { const L = T[1].split(" "); d.items = Array.from({ length: lv.rows }, () => { const n = L.splice(Math.floor(this.rnd() * L.length), 1)[0], p = GOODS[n], q = this.int(2, p > 5 ? 4 : hard ? 7 : 5); return { n, q, p: p * 1000, a: p * q * 1000 }; }); }
      else if (K.table) d.sum = this.int(5, 60) * 1000; else if (K.cost) { if (lv.rows && kind === "learn") { d.men = this.int(2, hard ? 7 : 5); d.each = this.int(2, 9) * 1000; d.sum = d.men * d.each; } else if (lv.rows) { d.bus = (this.int(4, 25) + nights * 30) * 1000; d.meal = (nights + 1) * this.int(8, 10) * 1000; d.sum = d.bus + d.meal; } else d.sum = (this.int(8, 30) + nights * 35) * 1000; }
      if (d.items) d.sum = total(d); if (d.sum && lv.rows) d.han = han(d.sum); if (K.clip) { d.clip = K.clip; d.need = lv.rows && kind === "pay" ? this.int(1, 3) : 1; d.got = d.need; }
      if (kind === "rest") d.mate = NAME[this.any(KID.filter(k => k !== d.kid))];
      if (hard && !d.items) d.call = this.rnd() < .6 ? "010-****-5678" : ""; return d;
    }
    /* 한 군데만 망가뜨린다. 망가뜨릴 수 없는 서류면 false */
    spoil(d, what) {
      const hard = this.level === "hard", easy = this.level === "easy", put = (at, why) => { d.err = { what, at, why }; return true; };
      if (what === "blank") { const at = this.any(["sign", "sign", "when", ...(d.sum ? ["sum"] : [])]); if (at === "sign") d.sign = false; else d.blank = at; if (at === "sum") d.han = d.han ? "" : d.han; return put(at, { sign: "서명이 비었어요", when: "날짜가 비었어요", sum: "금액이 비었어요" }[at]); }
      if (what === "stain") { d.stain = true; return put("stain", "커피를 쏟았어요"); }
      if (what === "clip") { if (!d.clip) return false; d.got = d.need === 1 ? 0 : this.rnd() < .5 && !hard ? 0 : d.need - 1; return put("clip", d.got ? `${d.clip}이 ${d.got}장뿐이에요` : `${d.clip}${/[문증]$/.test(d.clip) ? "이" : "가"} 안 붙었어요`); }
      if (what === "date") {
        if (d.to) {
          const n = d.to[1] - d.from[1], way = this.any([...(n ? ["back", "back"] : []), ...(d.stay ? ["stay", "stay"] : []), ...(d.wd && n ? ["week", "week"] : [])]); if (!way) return false;
          if (way === "back") { [d.from, d.to] = [d.to, d.from]; return put("when", "끝나는 날이 더 빨라요"); }
          if (way === "stay") { const k = n === 0 ? 1 : n === 3 ? 2 : n + this.any([-1, 1]), ok = d.stay; d.stay = stay(d.kind, k); return put("stay", `${ok === "하루" ? "하루짜리예요" : ok + "이에요"}`); }
          const e = d.to[2]; d.to = [d.to[0], d.to[1], this.any([0, 1, 2, 3, 4].filter(x => x !== e && x !== d.from[2]))]; return put("when", `${d.from[1]}일이 ${WD[d.from[2]]}요일이면 ${d.to[1]}일은 ${WD[e]}요일`);
        }
        d.from = this.any(easy ? [[2, 30], [2, 31], [13, 2], [5, 35], [14, 9], [8, 40]] : [[2, 30], [2, 30], [4, 31], [6, 31], [9, 31], [11, 31]]); return put("when", d.from[0] > 12 ? `${d.from[0]}월은 없어요` : `${d.from[0]}월은 ${LAST[d.from[0] - 1]}일까지예요`);
      }
      if (what === "calc") {
        if (!d.han) return false; const off = v => { if (hard) { const s = v / 1000, t = s % 10, u = Math.floor(s / 10) % 10; if (u && t && t !== u && this.rnd() < .5) return v + (t * 10 + u - u * 10 - t) * 1000; return v + this.any([-1, 1, 2]) * 1000; } const step = Math.max(3000, Math.round(v * .3 / 1000) * 1000); return v > step && this.rnd() < .5 ? v - step : v + step; };
        if (d.items && this.rnd() < .5) { const i = this.int(0, d.items.length - 1), r = d.items[i], ok = r.a; r.a = r.p * (r.q + (r.q > 2 && this.rnd() < .5 ? -1 : hard ? 1 : 2)); d.sum = total(d); d.han = han(d.sum); return put("row" + i, `${won(r.p)} × ${r.q} = ${won(ok)}이에요`); }
        const ok = d.sum; let v = 0; do v = off(ok); while (v <= 0 || v === ok); d.sum = v; d.han = han(v); return put("sum", d.men ? `${won(d.each)} × ${d.men} = ${won(ok)}이에요` : `더하면 ${won(ok)}원이에요`);
      }
      if (what === "han") { if (!d.han) return false; const s = d.sum / 1000; let v = 0, k = 0; do v = hard ? this.any([s + 1, s - 1, s + 10, Number(String(s).split("").reverse().join(""))]) : this.any([s * 10, s + 10, s + 20, s > 14 ? s - 10 : s + 30]); while ((v < 1 || v === s || v > 999) && ++k < 50); d.han = han(v * 1000); return v !== s && put("han", `숫자로는 ${won(d.sum)}원이에요`); }
      if (what === "dup") { if (!d.items) return false; const a = this.int(0, 1), b = 2; d.items[b] = { ...d.items[a] }; d.sum = total(d); d.han = han(d.sum); return put("row" + b, `${d.items[a].n}, 두 번 적혔어요`); }
      if (what === "priv") { if (d.items) return false; d.call = "010-0234-5678"; return put("call", "전화번호는 가려야 해요"); }
      return false;
    }
    deal() {
      /* 결재와 반려가 반반. 같은 답이 네 번 넘게 이어지지 않게. 볼 것은 골고루 나오게 돌려 쓴다 */
      let pass = this.rnd() < .5; if (this.row >= 3) pass = false; if (this.row <= -3) pass = true; const kinds = Object.keys(KIND); let d;
      if (pass) { do d = this.fine(this.any(kinds)); while (d.kind === this.kind && this.rnd() < .7); }
      else { if (!this.bag || !this.bag.length) this.bag = this.lv.look.map(k => [this.rnd(), k]).sort((a, b) => a[0] - b[0]).map(a => a[1]); const w = this.bag.pop(); let k = 0; do d = this.fine(this.any(kinds)); while (!this.spoil(d, w) && ++k < 200); }
      this.kind = d.kind; d.pass = !d.err; this.row = d.pass ? Math.max(1, this.row + 1) : Math.min(-1, this.row - 1); d.no = ++this.n; return d;
    }
    /* pass: 결재했는지. at: 이상한 곳을 직접 짚었으면 그 자리 → 빨간펜 덤 */
    judge(pass, at) {
      const d = this.doc, ok = pass === d.pass, pen = ok && !pass && !!at && at === d.err.at; let got = 0;
      if (ok) { this.streak++; this.best = Math.max(this.best, this.streak); this.right++; if (pen) this.pens++; got = 20 + 2 * Math.min(this.streak - 1, 10) + (pen ? 10 : 0); this.score += got; } else { this.streak = 0; this.wrong++; this.score = Math.max(0, this.score - this.lv.loss); }
      this.doc = this.deal(); return { ok, got, pen, doc: d, streak: this.streak, err: d.err };
    }
  }
  root.PASS = { TIME, LEVELS, LOOK, KID, NAME, KIND, GOODS, WD, LAST, won, han, day, stay, Game };
})(typeof window !== "undefined" ? window : globalThis);
