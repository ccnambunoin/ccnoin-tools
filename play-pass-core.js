/* 도장 쾅, 반려 휙(서류에서 이상한 곳 찾기): 화면과 상관없는 규칙.
   서류는 모두 지어낸 것이다. 짜임새(품목표, 한글 금액, 붙임, 결재 칸)만 보통 쓰는 서류를 닮았다. 실제 문서의 글, 이름, 금액, 가게는 넣지 않는다.
   내는 쪽(고양이, 눈사람…)과 사유는 마음껏 웃겨도 되지만, 숫자와 날짜는 웃기려고 틀리지 않는다. 틀린 곳은 오직 LOOK 에 적힌 것뿐이다. */
(root => {
  const TIME = 60, LAST10 = 10, CLOCK = [12, 30], MORE = 5, /* CLOCK: 시계 붙은 서류가 나오는 때. 맞히면 MORE 초를 번다 */ KID = ["dia", "koni", "ru"], WD = ["월", "화", "수", "목", "금", "토", "일"], YEAR = new Date().getFullYear(), LAST = [31, new Date(YEAR, 2, 0).getDate(), 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  /* 서류를 내는 쪽. 셋(디아, 코니, 루) 말고는 물건과 동물 */
  const NAME = { dia: "디아", koni: "코니", ru: "루", cat: "고양이", snow: "눈사람", pot: "화분", copy: "복사기", cup: "커피머신", turtle: "거북이", alarm: "알람시계", vac: "로봇청소기", penguin: "펭귄", pen: "볼펜", mon: "월요일" };
  /* 확인할 것. 난이도마다 가짓수가 다르고, 한 판 동안 늘거나 바뀌지 않는다 */
  const LOOK = { blank: "빈칸", date: "이상한 날짜", clip: "빠진 붙임", stain: "커피 자국", calc: "틀린 계산", han: "안 맞는 한글 금액", dup: "두 번 적은 물건", priv: "안 가린 전화번호" };
  /* rows: 품목 수(0이면 금액 한 줄), loss: 틀리면 깎이는 점수, late: 틀리면 줄어드는 시간(초)
     base: 한 장의 점수, step: 이어서 맞힐 때마다 더하기(열 번까지), note: 쪽지 한 장의 점수, all: 쪽지 묶음을 다 맞힌 덤, heat: 이만큼 이어서 맞히면 도장에 불이 붙는다, fire: 불붙은 시간(초), rush: 급행 서류를 두 배로 쳐 주는 시간(초) */
  const LEVELS = {
    easy: { look: ["blank", "date", "clip", "stain"], rows: 0, loss: 20, late: 1, base: 16, step: 2, note: 18, all: 20, heat: 7, fire: 6, rush: 8 },
    normal: { look: ["blank", "date", "clip", "stain", "calc", "han"], rows: 2, loss: 20, late: 2, base: 10, step: 1, note: 12, all: 20, heat: 5, fire: 6, rush: 9 },
    hard: { look: ["blank", "date", "clip", "stain", "calc", "han", "dup", "priv"], rows: 3, loss: 20, late: 3, base: 9, step: 1, note: 10, all: 15, heat: 5, fire: 6, rush: 12 }
  };
  /* 서식. form: table 품목표, trip 날짜와 돈, rest 날짜만, men 사람 수와 돈 */
  const FORM = {
    pay: { form: "table", title: "지출결의서", what: "제목", when: "지출일", clip: "영수증" }, buy: { form: "table", title: "구입품의서", what: "제목", when: "구입일", clip: "견적서" }, want: { form: "table", title: "신청서", what: "사유", when: "받을 날", clip: "사진" },
    trip: { form: "trip", title: "출장신청서", what: "출장지", clip: "일정표", cost: "출장비" }, rest: { form: "rest", title: "휴가신청서", what: "사유" },
    learn: { form: "men", title: "교육신청서", what: "교육", when: "교육일", clip: "안내문", cost: "참가비" }, meet: { form: "men", title: "회의실신청서", what: "회의", when: "회의 날", clip: "참석 명단", cost: "다과비" }
  };
  /* [서식, 쓴 말, 내는 쪽(없으면 셋 중 하나), 품목(품목표) 또는 업무 대행(휴가), 쓰는 달, 제목, 붙임, 뺄 난이도]. 품목과 달이 제목과 따로 놀면 멀쩡한 서류도 이상해 보인다 */
  const NAMES = [
    ["pay", "탕비실 간식", "", "과자 귤 원두 종이컵 녹차"], ["pay", "사무용품", "", "복사지 볼펜 가위 건전지 테이프 메모지"], ["pay", "행사 풍선", "", "풍선 테이프 색종이 가위 리본"], ["pay", "겨울 손난로", "", "손난로 장갑 담요 녹차", [12, 1, 2]], ["pay", "회의 다과", "", "과자 귤 떡 음료 종이컵"], ["pay", "화분 새 식구", "", "화분 흙 꽃모종 물뿌리개"], ["pay", "모두의 커피", "", "원두 종이컵 우유 시럽"],
    ["buy", "복사지 구입", "", "복사지 볼펜 메모지 테이프"], ["buy", "바람개비 만들기", "", "색종이 수수깡 가위 테이프"], ["buy", "송편 만들기", "", "쌀가루 콩 참기름 솔잎", [9, 10]], ["buy", "사무실 청소", "", "걸레 고무장갑 쓰레기봉투 물티슈"], ["buy", "사진 전시회", "", "액자 테이프 메모지 리본"], ["buy", "봄맞이 화단", "", "꽃모종 흙 화분 물뿌리개", [3, 4, 5]],
    ["want", "사냥에 실패했다", "cat", "참치캔 멸치 닭고기 깃털", , "간식신청서", "발도장"], ["want", "상자가 모자라다", "cat", "상자 털실 방울 깃털", , "장난감신청서", "발도장"], ["want", "잎이 축 처졌어요", "pot", "물뿌리개 흙 영양제 화분", , "물주기요청서", "마른 잎"], ["want", "오늘은 안 걸릴게요", "copy", "복사지 잉크 걸레 장갑", , "종이신청서", "구겨진 종이"], ["want", "저도 졸려요", "cup", "원두 물통 우유 시럽", , "원두신청서", "맛 평가서"],
    ["want", "점점 작아져요", "snow", "얼음 부채 양산 얼음팩", [5, 6, 7, 8, 9], "얼음신청서", "옛날 사진"], ["want", "코가 없어졌어요", "snow", "당근 단추 목도리 장갑", [12, 1, 2], "새코신청서", "코 사진"], ["want", "문턱에 걸렸어요", "vac", "건전지 솔 걸레 바퀴", , "구조요청서", "집 지도"], ["want", "뚜껑이 또 없어졌어요", "pen", "뚜껑 잉크 필통 이름표", , "뚜껑신청서", "뚜껑 사진"], ["want", "사무실이 더워요", "penguin", "얼음 고등어 부채 튜브", , "얼음신청서", "남극 사진"], ["want", "토끼를 이기고 싶다", "turtle", "바퀴 헬멧 장갑 신발끈", , "바퀴신청서", "경주 사진"], ["want", "목이 쉬었어요", "alarm", "건전지 꿀 목도리 물통", , "건전지신청서", "늦잠 명단"],
    ["trip", "옆 동네 견학"], ["trip", "바닷가 답사"], ["trip", "김장 배우기", "", "", [11, 12]], ["trip", "나들이 답사", "", "", [4, 5, 6, 9, 10]], ["trip", "이웃 기관 방문"], ["trip", "꿀 찾아 뒷산으로", "koni"], ["trip", "도토리 시장 조사", "dia"], ["trip", "털 깎으러 목장행", "ru"], ["trip", "복도 끝까지", "turtle"], ["trip", "옆집 담장 위", "cat"], ["trip", "시원한 냉동실", "snow"], ["trip", "에어컨 바로 앞", "penguin"], ["trip", "책상 밑 탐사", "vac"], ["trip", "소파 틈새 수색", "pen"], ["trip", "종이 공장 견학", "copy"],
    ["rest", "이불이 안 놔줘요"], ["rest", "벚꽃이 불러서", "", "", [4]], ["rest", "드라마 몰아보기"], ["rest", "제 생일이에요!"], ["rest", "김치 담그는 날", "", "", [11, 12]], ["rest", "그냥 쉬고 싶어요"], ["rest", "녹기 전에 갑니다", "snow", "냉장고", [6, 7, 8]], ["rest", "햇볕 좀 쬘게요", "pot", "가짜 꽃"], ["rest", "종이가 걸렸어요", "copy", "손글씨"], ["rest", "그만 내릴래요", "cup", "주전자"], ["rest", "낮잠이 밀렸다", "cat", "옆집 고양이"], ["rest", "저도 늦잠 잘래요", "alarm", "옆집 닭"], ["rest", "느긋하게 쉴게요", "turtle", "토끼"], ["rest", "양말을 먹었어요", "vac", "빗자루"], ["rest", "수영하고 싶어요", "penguin", "갈매기"], ["rest", "심이 다 닳았어요", "pen", "연필"], ["rest", "다들 저만 미워해요", "mon", "화요일", , , , "hard"],
    ["learn", "안 졸고 회의하기"], ["learn", "글씨 예쁘게 쓰기"], ["learn", "전화 잘 받는 법"], ["learn", "메일 짧게 쓰기"], ["learn", "키보드에 안 눕기", "cat"], ["learn", "종이 안 걸리는 법", "copy"], ["learn", "양말 안 먹는 법", "vac"], ["learn", "상냥하게 깨우기", "alarm"], ["learn", "혼자 물 마시기", "pot"], ["learn", "여름을 나는 법", "snow"], ["learn", "빨리 걷기 첫걸음", "turtle"], ["learn", "제자리에 있기", "pen"], ["learn", "안 미끄러지기", "penguin"],
    ["meet", "또 회의"], ["meet", "회의 줄이기 회의"], ["meet", "회의 준비 회의"], ["meet", "아까 하던 회의"], ["meet", "점심 메뉴 회의"], ["meet", "간식 고르기 회의"], ["meet", "메일로 될 회의"], ["meet", "에어컨 온도 회의"]
  ].map(([k, what, who = "", more = "", months = null, title, clip, not]) => ({ k, what, who, more, months, title: title || FORM[k].title, clip: clip || FORM[k].clip, not }));
  /* 한 줄짜리 쪽지 */
  const NOTES = ["가위 잠깐 빌려 가요", "냉장고 귤은 제 거예요", "에어컨 조금만 줄여요", "오늘 간식은 제가 쏴요", "볼펜이 또 사라졌어요", "점심 메뉴는 아무거나", "우산 주인을 찾습니다", "창문 좀 열게요", "저 오늘 칼퇴합니다", "제 컵이 어디 갔죠?", "택배 제가 받아 뒀어요", "의자가 삐걱거려요", "커피 필터 다 썼어요", "프린터가 삐졌어요", "화분한테 인사했어요", "단체 사진 찍어요", "불 끄고 가세요", "테이프 끝을 못 찾겠어요", "비밀번호 까먹었어요", "귤 한 봉지 두고 가요"];
  /* 품목과 단가(천 원) */
  const GOODS = { 복사지: 5, 볼펜: 1, 가위: 2, 건전지: 3, 종이컵: 2, 원두: 9, 귤: 7, 과자: 3, 녹차: 4, 풍선: 1, 테이프: 2, 리본: 2, 물티슈: 4, 손난로: 1, 장갑: 3, 담요: 9, 메모지: 2, 색종이: 1, 수수깡: 2, 떡: 6, 음료: 2, 우유: 3, 시럽: 5, 화분: 6, 흙: 4, 꽃모종: 2, 물뿌리개: 5, 쌀가루: 6, 콩: 4, 참기름: 8, 솔잎: 2, 걸레: 2, 고무장갑: 3, 쓰레기봉투: 4, 액자: 7,
    참치캔: 3, 멸치: 4, 닭고기: 6, 깃털: 2, 상자: 1, 방울: 1, 털실: 4, 영양제: 5, 잉크: 8, 물통: 3, 얼음: 1, 부채: 2, 양산: 9, 얼음팩: 2, 당근: 1, 단추: 1, 목도리: 7, 솔: 2, 바퀴: 7, 뚜껑: 1, 필통: 5, 이름표: 1, 고등어: 6, 튜브: 8, 헬멧: 9, 신발끈: 2, 꿀: 8 };
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const won = n => String(n).replace(/\B(?=(\d{3})+$)/g, ","), josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 44032; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
  /* 32000 → 삼만이천, 15000 → 일만오천(금액을 적을 때는 '일'을 빼지 않는다) */
  const han = n => { const D = ["", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"], U = ["", "십", "백", "천"], four = v => { let s = ""; for (let i = 3; i >= 0; i--) { const d = Math.floor(v / 10 ** i) % 10; if (d) s += D[d] + U[i]; } return s; }, m = Math.floor(n / 10000), r = n % 10000; return (m ? four(m) + "만" : "") + four(r); };
  const day = (d, wd) => `${d[0]}월 ${d[1]}일${wd ? `(${WD[d[2]]})` : ""}`, stay = (form, n) => form === "rest" ? `${n + 1}일` : n ? `${n}박 ${n + 1}일` : "하루", total = d => d.items ? d.items.reduce((a, r) => a + r.a, 0) : d.sum;

  class Game {
    constructor(seed, level = "normal") {
      this.level = LEVELS[level] ? level : "normal"; this.lv = LEVELS[this.level]; this.rnd = rng(seed); this.score = 0; this.streak = 0; this.best = 0; this.right = 0; this.wrong = 0; this.pens = 0; this.n = 0; this.row = 0; this.bags = {};
      this.heat = 0; this.till = 0; this.fires = 0; this.left = 0; this.clean = false; this.noted = 0; this.quick = 0; this.rushed = 0; this.guests = {}; this.at = 0;
      /* 깜짝 사건: 앞, 가운데, 뒤에 하나씩. 쪽지 묶음과 급행 서류가 적어도 한 번씩, 차례와 때는 판마다 다르다 */
      const E = ["notes", "rush", this.rnd() < .5 ? "notes" : "rush"].map(k => [this.rnd(), k]).sort((a, b) => a[0] - b[0]).map(a => a[1]); this.clocks = [...CLOCK]; this.plan = [[9, 15], [22, 29], [36, 43]].map(([a, b], i) => [a + this.rnd() * (b - a), E[i]]);
      this.open = this.rnd() < .5 ? ["fine", "easy"] : ["easy", "fine"]; /* 처음 두 장: 웃기지만 멀쩡한 것 하나, 한눈에 이상한 것 하나 */ this.doc = this.deal(0);
    }
    any(L) { return L[Math.floor(this.rnd() * L.length)]; }
    int(a, b) { return a + Math.floor(this.rnd() * (b - a + 1)); }
    /* 주머니에서 하나씩 꺼낸다. 다 꺼낼 때까지 같은 것이 다시 나오지 않는다 */
    pull(key, make) { let b = this.bags[key]; if (!b || !b.length) b = this.bags[key] = make().map(v => [this.rnd(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]); return b.pop(); }
    /* 이 판에서 볼 날짜. 올해 달력대로, 주말은 끼지 않게 */
    when(months, nights) { let m, a, w; do { m = months ? this.any(months) : this.int(1, 12); a = this.int(1, LAST[m - 1] - nights); w = (new Date(YEAR, m - 1, a).getDay() + 6) % 7; } while (w + nights > 4); return [m, a, w]; }
    /* 멀쩡한 서류 한 장. lite: 어려움에서도 쉬움처럼 줄 수가 적은 서류(불붙었을 때) */
    fine(form, lite = false, silly = false) {
      const lv = lite ? LEVELS.easy : this.lv, hard = this.level === "hard" && !lite, list = () => NAMES.filter(n => FORM[n.k].form === form && n.not !== this.level); let T; do T = this.pull(form, list); while (silly && !T.who);
      const K = FORM[T.k], d = { kind: T.k, form, title: T.title, who: T.who || this.any(KID), sign: true, stain: false, blank: "", err: null, what: T.what, label: K };
      const span = form === "trip" || form === "rest", nights = span ? this.int(0, form === "rest" ? 3 : hard ? 2 : 1) : 0, f = this.when(T.months, nights); d.from = f; if (span) { d.to = [f[0], f[1] + nights, f[2] + nights]; d.wd = hard; d.stay = lv.rows ? stay(form, nights) : ""; }
      if (form === "table" && lv.rows) { const L = T.more.split(" "); d.items = Array.from({ length: lv.rows }, () => { const n = L.splice(Math.floor(this.rnd() * L.length), 1)[0], p = GOODS[n], q = this.int(2, p > 5 ? 4 : hard ? 7 : 5); return { n, q, p: p * 1000, a: p * q * 1000 }; }); }
      else if (form === "table") d.sum = this.int(5, 60) * 1000; else if (form !== "rest") { if (lv.rows && form === "men") { d.men = this.int(2, hard ? 7 : 5); d.each = this.int(2, 9) * 1000; d.sum = d.men * d.each; } else if (lv.rows) { d.bus = (this.int(4, 25) + nights * 30) * 1000; d.meal = (nights + 1) * this.int(8, 10) * 1000; d.sum = d.bus + d.meal; } else d.sum = (this.int(8, 30) + nights * 35) * 1000; }
      if (d.items) d.sum = total(d); if (d.sum && lv.rows) d.han = han(d.sum); if (form !== "rest") { d.clip = T.clip; d.need = lv.rows && T.k === "pay" ? this.int(1, 3) : 1; d.got = d.need; }
      if (form === "rest") d.mate = T.more || NAME[this.any(KID.filter(k => k !== d.who))];
      if (hard && !d.items) d.call = this.rnd() < .6 ? "010-****-5678" : ""; d.lite = lite; return d;
    }
    /* 한 줄짜리 쪽지: 날짜와 서명만 본다 */
    slip() { const d = { kind: "note", form: "note", note: true, title: "쪽지", what: this.pull("note", () => NOTES), who: this.any(Object.keys(NAME)), sign: true, stain: false, blank: "", err: null, from: this.when(null, 0) }; return d; }
    /* 한 군데만 망가뜨린다. 망가뜨릴 수 없는 서류면 false */
    spoil(d, what) {
      const plain = d.lite || d.note, hard = this.level === "hard" && !plain, easy = this.level === "easy" || plain, put = (at, why) => { d.err = { what, at, why }; return true; };
      if (what === "blank") { const at = this.any(d.note ? ["sign", "sign", "when"] : ["sign", "sign", "when", ...(d.sum ? ["sum"] : [])]); if (at === "sign") d.sign = false; else d.blank = at; if (at === "sum") d.han = d.han ? "" : d.han; return put(at, { sign: "서명이 비었어요", when: "날짜가 비었어요", sum: "금액이 비었어요" }[at]); }
      if (what === "stain") { d.stain = true; return put("stain", "커피를 쏟았어요"); }
      if (what === "clip") { if (!d.clip) return false; d.got = d.need === 1 ? 0 : this.rnd() < .5 && !hard ? 0 : d.need - 1; return put("clip", d.got ? `${josa(d.clip, "이", "가")} ${d.got}장뿐이에요` : `${josa(d.clip, "이", "가")} 안 붙었어요`); }
      if (what === "date") {
        if (d.to) {
          const n = d.to[1] - d.from[1], way = this.any([...(n ? ["back", "back"] : []), ...(d.stay ? ["stay", "stay"] : []), ...(d.wd && n ? ["week", "week"] : [])]); if (!way) return false;
          if (way === "back") { [d.from, d.to] = [d.to, d.from]; return put("when", "끝나는 날이 더 빨라요"); }
          if (way === "stay") { const k = n === 0 ? 1 : n === 3 ? 2 : n + this.any([-1, 1]), ok = d.stay; d.stay = stay(d.form, k); return put("stay", `${ok === "하루" ? "하루짜리예요" : ok + "이에요"}`); }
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
    /* t: 지금까지 흐른 시간(초). 다음에 책상에 놓일 것을 고른다: 막판 쪽지 → 쪽지 묶음 → 불붙은 동안의 짧은 서류 → 깜짝 사건 → 보통 서류 */
    deal(t) {
      this.at = t; let mode = "", rush = 0; const last = t >= TIME - LAST10;
      if (last) mode = this.last ? "note" : "last"; else if (this.left > 0) { mode = "note"; this.left--; } else if (this.till > t) mode = "lite";
      else if (this.plan.length && t >= this.plan[0][0]) { const [, k] = this.plan.shift(); if (t < TIME - LAST10 - 5) { if (k === "notes") { mode = "pack"; this.left = 3; this.clean = true; } else rush = this.lv.rush; } }
      if (last) { this.last = true; this.left = 0; }
      /* 결재와 반려가 반반. 같은 답이 네 번 넘게 이어지지 않게. 볼 것은 골고루 나오게 돌려 쓴다 */
      const first = !mode && !rush && this.open && this.open.shift(); let pass = this.rnd() < .5; if (this.row >= 3) pass = false; if (this.row <= -3) pass = true; if (first) pass = first === "fine"; let d;
      if (mode && mode !== "lite") { d = this.slip(); if (!pass) this.spoil(d, this.pull("nlook", () => ["blank", "blank", "date", "stain"])); d.first = mode === "note" ? "" : mode; }
      else {
        const lite = mode === "lite", form = () => { let f; do f = this.any(["table", "table", "trip", "rest", "men"]); while (f === this.form && this.rnd() < .7); return f; };
        if (pass) d = this.fine(form(), lite, first === "fine"); else { const w = first ? this.any(["stain", "blank"]) : lite ? this.pull("lite", () => LEVELS.easy.look) : this.pull("look", () => this.lv.look); let k = 0; do d = this.fine(form(), lite); while (!this.spoil(d, w) && ++k < 200); }
        this.form = d.form; if (rush) d.rush = rush; else if (!mode && !first && t >= this.clocks[0]) { this.clocks.shift(); d.clock = true; }
      }
      d.pass = !d.err; this.row = d.pass ? Math.max(1, this.row + 1) : Math.min(-1, this.row - 1); d.no = ++this.n; d.at = t; return d;
    }
    /* 불붙은 정도 1~0. 0이면 꺼졌다 */
    fire(t) { return this.till > t ? (this.till - t) / this.lv.fire : 0; }
    /* pass: 결재했는지. at: 이상한 곳을 직접 짚었으면 그 자리 → 빨간펜 덤. t: 지금까지 흐른 시간(초) */
    judge(pass, at, t = 0) {
      const d = this.doc, lv = this.lv, ok = pass === d.pass, pen = ok && !pass && !!at && at === d.err.at, hot = this.till > t, used = t - this.at, r = { ok, got: 0, pen, doc: d, err: d.err, hot: false, fast: false, all: 0, fire: false, loss: 0, late: 0, plus: ok && d.clock ? MORE : 0 };
      if (hot === false) this.till = 0; this.guests[d.who] = (this.guests[d.who] || 0) + 1;
      if (ok) {
        this.streak++; this.best = Math.max(this.best, this.streak); this.right++; if (pen) this.pens++;
        if (d.note) { r.got = lv.note + (pen ? 3 : 0); this.noted++; if (!this.last && this.left === 0 && this.clean) { r.all = lv.all; r.got += lv.all; } }
        else { r.got = lv.base + lv.step * Math.min(this.streak - 1, 10) + (pen ? 10 : 0); if (hot) { r.hot = true; r.got = Math.round(r.got * 1.5); } if (d.rush && used <= d.rush) { r.fast = true; r.got *= 2; this.rushed++; } if (used > .2 && (!this.quick || used < this.quick)) this.quick = used; }
        this.score = Math.min(8800, this.score + r.got); /* 순위판이 받는 끝(9000) 아래. 사람은 4000점도 어렵다 */ if (!hot && !this.last) this.heat = Math.min(lv.heat, this.heat + 1);
        if (this.heat >= lv.heat && !hot && this.left === 0 && t < TIME - LAST10 - 3) { this.heat = 0; this.till = t + lv.fire; this.fires++; r.fire = true; }
      } else { /* 쪽지는 틀려도 점수만 조금. 이어 맞히던 것도, 시간도 그대로 */
        this.wrong++; const was = this.score; if (d.note) { this.clean = false; this.score = Math.max(0, this.score - lv.note); } else { this.streak = 0; this.heat = 0; this.till = 0; r.late = lv.late; this.score = Math.max(0, this.score - lv.loss); } r.loss = was - this.score;
      }
      if (r.plus && this.till > t) this.till -= r.plus; /* 시계를 되감아도 불도장은 그만큼 더 길어지지 않는다 */ this.doc = this.deal(t + r.late - r.plus); r.streak = this.streak; return r;
    }
  }
  root.PASS = { CLOCK, MORE, TIME, LAST10, LEVELS, LOOK, KID, NAME, FORM, NAMES, NOTES, GOODS, WD, LAST, won, han, day, stay, josa, Game };
})(typeof window !== "undefined" ? window : globalThis);
