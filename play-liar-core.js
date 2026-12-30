/*
  라이어를 찾아라!의 규칙과 낱말. 차례는 play-party-core.js 가 맞춘다.
  한 명만 낱말을 모른다. 한마디씩 두 번 적고, 이야기하고, 투표한다. 걸린 라이어는 낱말을 맞히면 역전한다.
  쉬움: 라이어도 주제를 안다. 보통: 라이어는 주제도 모른다. 어려움: 라이어가 비슷한 낱말을 받아서 자기가 라이어인 줄 모른다.
*/
(root => {
  const { Party, make, mix, int } = root.PARTY;
  /* 비슷한 낱말끼리 짝. 어려움에서는 라이어가 짝을 받는다 */
  const T = [
    ["점심 메뉴", "막국수 냉면/닭갈비 제육볶음/김치찌개 된장찌개/짜장면 짬뽕/돈가스 생선가스/비빔밥 볶음밥/김밥 주먹밥/떡볶이 라볶이/칼국수 수제비/순대국 돼지국밥/삼계탕 갈비탕/라면 우동/초밥 회덮밥/부대찌개 순두부찌개/카레 하이라이스/햄버거 샌드위치/쌀국수 잔치국수/감자탕 해장국/보쌈 족발/파스타 피자/만두 찐빵/샤부샤부 어묵탕/죽 누룽지/샐러드 월남쌈/콩국수 비빔국수"],
    ["사무실 물건", "볼펜 샤프/스테이플러 펀치/포스트잇 스티커/가위 칼/계산기 리모컨/키보드 마우스/모니터 노트북/프린터 복사기/정수기 커피머신/달력 다이어리/명함 명찰/서류철 서류봉투/테이프 풀/형광펜 네임펜/의자 방석/책상 회의_탁자/전화기 휴대폰/화이트보드 게시판/슬리퍼 구두/선풍기 에어컨/가습기 공기청정기/멀티탭 충전기/휴지 물티슈/텀블러 종이컵/도장 인주"],
    ["간식", "붕어빵 호떡/아이스크림 팥빙수/초콜릿 사탕/커피 녹차/식혜 수정과/군고구마 군밤/핫도그 떡꼬치/도넛 꽈배기/케이크 마카롱/젤리 껌/귤 오렌지/수박 참외/딸기 체리/바나나 파인애플/떡 약과/요구르트 우유/콜라 사이다/어묵 소시지/팝콘 뻥튀기/와플 크레이프/쿠키 크래커/감자칩 고구마칩/푸딩 양갱/육포 오징어/옥수수 감자"],
    ["춘천 명소", "소양강댐 의암댐/공지천 의암호/삼악산 봉의산/대룡산 금병산/소양2교 춘천대교/춘천역 남춘천역/강촌역 백양리역/청평사 구곡폭포/애니메이션박물관 토이로봇관/육림고개 닭갈비골목/중앙시장 풍물시장/강원대학교 한림대학교/레고랜드 육림랜드/삼악산_케이블카 소양강_스카이워크/남이섬 제이드가든/춘천시청 강원도청/국립춘천박물관 춘천인형극장"],
    ["동물", "강아지 고양이/사자 호랑이/토끼 다람쥐/곰 판다/말 얼룩말/소 염소/돼지 멧돼지/닭 오리/참새 비둘기/독수리 부엉이/펭귄 물개/고래 상어/거북이 달팽이/개구리 두꺼비/뱀 도마뱀/악어 하마/코끼리 코뿔소/기린 타조/원숭이 고릴라/여우 늑대/사슴 고라니/양 알파카/문어 오징어/나비 잠자리/벌 모기/햄스터 고슴도치"],
    ["집 안 물건", "소파 침대/냉장고 김치냉장고/세탁기 건조기/밥솥 전자레인지/프라이팬 냄비/숟가락 포크/베개 이불/빗자루 청소기/커튼 블라인드/비누 샴푸/칫솔 치약/수건 걸레/우산 우비/화분 꽃병/텔레비전 라디오/옷걸이 빨래집게/신발장 옷장/거울 창문"],
    ["놀이와 운동", "축구 족구/농구 배구/탁구 배드민턴/볼링 당구/등산 산책/스키 썰매/노래방 오락실/영화 연극/소풍 캠핑/줄넘기 훌라후프/요가 체조/줄다리기 씨름/가위바위보 묵찌빠/숨바꼭질 보물찾기/그네 시소/바둑 장기/놀이공원 동물원/윷놀이 제기차기"],
    ["탈것과 길", "버스 지하철/택시 자가용/기차 비행기/자전거 킥보드/구급차 소방차/배 잠수함/케이블카 스키장_리프트/엘리베이터 에스컬레이터/신호등 횡단보도/주차장 휴게소/버스정류장 기차역/다리 터널/내비게이션 지도/트럭 경운기/유모차 마트_카트/열기구 낙하산/고속도로 골목길/오토바이 스쿠터"],
    ["직장인 하루", "출근 퇴근/점심시간 쉬는_시간/회의 교육/야근 당직/월급날 보너스/연차 반차/지각 조퇴/결재 보고/회식 야유회/전화_받기 민원_상담/복사 스캔/이메일 메신저/월요일 금요일/휴가 출장/커피_타임 간식_타임/청소 분리수거/명함_교환 악수/신입사원 실습생/칼퇴 불금/자리_이동 대청소/사진_찍기 행사_준비/주간회의 아침_조회/서류_정리 자료_찾기/승진 표창/프린터_고장 인터넷_끊김"]
  ].map(([t, s]) => [t, s.split("/").map(p => p.split(" ").map(w => w.replace(/_/g, " ")))]);
  /* 얼른 고르는 한마디. 무엇에나 붙을 만한 말만 */
  const CHIP = ["없으면 허전하다", "은근히 비싸다", "크기가 문제다", "하나로는 모자라다", "손이 많이 간다", "월요일에 어울린다", "금요일에 더 좋다", "춘천이 최고다", "냄새가 난다", "소리가 난다", "혼자는 별로다", "기다려야 한다", "어릴 때 생각난다", "겨울에 생각난다", "여름에 딱이다", "비 오는 날 딱이다", "사진 찍고 싶다", "더 말하면 들킨다", "말하자면 길다", "본 사람은 안다", "보기보다 무겁다", "월급날 생각난다", "몰래 하면 더 좋다", "두 번은 좀 그렇다", "첫눈에 반했다", "욕심내면 탈 난다", "줄 서도 괜찮다", "자꾸 눈이 간다", "식으면 서운하다", "이름이 반이다", "집에 두고 싶다", "사람 따라 다르다", "밤에 더 생각난다", "옆자리도 좋아한다", "자세히 봐야 안다", "아침엔 좀 힘들다"];
  const MS = { card: 6000, one: 30000, two: 30000, talk: 35000, vote: 14000, open: 7200, guess: 14000, end: 8000 }, WORDS = 3, MORE = 165000, CUT = 10; /* 낱말은 둘. 빨리 끝나면(MORE 안에) 셋까지. CUT: 한마디 글자 수 */
  const flat = s => String(s).normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  class Liar extends Party {
    constructor(o) { super(o); this.KINDS = ["card", "one", "two", "talk", "vote", "open", "guess", "end", "over"]; this.st = { hit: 0, lie: 0, safe: 0, back: 0 }; }
    get fool() { return this.lv === "hard"; }
    get liar() { return this.P[this.d.L]; }
    topic(d = this.d) { return T[d.T][0]; }
    word(d = this.d) { return T[d.T][1][d.W][d.s]; }
    twin(d = this.d) { return T[d.T][1][d.W][1 - d.s]; }
    /* 이 사람이 받은 낱말. 없으면 빈 글자(라이어) */
    given(i, d = this.d) { return i !== d.L ? this.word(d) : this.fool ? this.twin(d) : ""; }
    knows(i = this.me.i) { return i === this.d.L && !this.fool; }
    /* 걸린 라이어가 고를 여덟 장. 기기마다 똑같다 */
    cards(d = this.d) { const r = make(this.seed ^ d.r * 7919 ^ 0x77), w = this.word(d), no = this.fool ? this.twin(d) : "", [, L] = T[d.T], all = mix(L.flat().filter(x => x !== w && x !== no), r).slice(0, this.fool ? 7 : 6); if (!this.fool) all.push(this.twin(d)); return mix([w, ...all], r); }
    deal(r) { const g = make(this.seed ^ (r + 1) * 104729), order = mix(T.map((_, i) => i), make(this.seed)), t = order[r % T.length], W = Math.floor(g() * T[t][1].length), s = g() < .5 ? 0 : 1, H = this.here; return { r, T: t, W, s, L: H[Math.floor(g() * H.length)].i }; }
    fit(k, d) { if (k === "over") return true; const L = (a, b, c) => Array.isArray(a) && a.length === this.N && a.every(v => b === "s" ? typeof v === "string" && v.length <= 30 : int(v, b, c)); return int(d.r, 0, 9) && int(d.T, 0, T.length - 1) && int(d.W, 0, T[d.T][1].length - 1) && int(d.s, 0, 1) && int(d.L, 0, this.N - 1) && (!d.A || L(d.A, "s")) && (!d.B || L(d.B, "s")) && (!d.V || L(d.V, -1, this.N - 1)) && (!d.g || L(d.g, 0, 999)) && (!["two", "talk", "vote", "open", "guess"].includes(k) || !!d.A) && (!["talk", "vote", "open", "guess"].includes(k) || !!d.B) && (!["open", "guess", "end"].includes(k) || k === "end" && d.run || !!d.V) && (k !== "end" || !!d.g && int(d.G, -1, 7)) && (d.m === undefined || int(d.m, -1, this.N - 1)); }
    /* 낼 수 있는 것인가 */
    ok(i, v) { const k = this.k; if (this.P[i].gone) return false; if (k === "card" || k === "end") return v === 1; if (k === "one" || k === "two") return typeof v === "string" && flat(v).length > 0 && [...v].length <= CUT; if (k === "talk") return Array.isArray(v) && v.length === 2 && int(v[0], -1, this.N - 1) && v[0] !== i && int(v[1], 0, 1); if (k === "vote") return int(v, 0, this.N - 1) && v !== i; if (k === "guess") return i === this.d.L && int(v, 0, 7) && !this.IN.has(i); return false; }
    /* 한마디를 내기 전에 살핀다. 까닭을 돌려준다(word: 낱말을 그대로 썼다, old: 벌써 나온 말) */
    check(s) { const f = flat(s), w = flat(this.given(this.me.i)); if (!f) return "empty"; if (w && (w.length > 1 ? f.includes(w) || w.includes(f) && f.length > 1 : String(s).trim().split(/\s+/).some(x => x[0] === w && /^[은는이가을를도만랑과와]?$/.test(x.slice(1))))) return "word"; /* 한 글자 낱말은 그 말을 따로 썼을 때만 막는다("소"인데 "소리가 난다"는 된다) */ if ([...(this.d.A || []), ...this.IN.values()].some((x, i) => typeof x === "string" && flat(x) === f && !(this.IN.get(this.me.i) === x))) return "old"; return ""; }
    done() { const k = this.k, H = this.here; return k === "talk" ? H.every(p => this.IN.has(p.i) && this.IN.get(p.i)[1]) : k === "guess" ? this.IN.has(this.d.L) || this.liar.gone : k === "open" ? false : k === "vote" ? H.every(p => this.IN.has(p.i) || this.d.V[p.i] >= 0 && this.t - this.from > 6000) /* 따질 때 가리킨 사람이 있으면 그게 표다. 바꿀 틈만 주고 넘어간다 */ : this.all(); }
    texts() { return this.P.map(p => { const v = this.IN.get(p.i); return typeof v === "string" ? v : ""; }); }
    step() {
      const d = this.d, k = this.k, H = this.here; if (H.length < 2) { this.move("over", 1, {}); return; } const base = { r: d.r, T: d.T, W: d.W, s: d.s, L: d.L, A: d.A, B: d.B, V: d.V, m: d.m, x: d.x };
      if (k && k !== "end" && k !== "over" && this.liar.gone) { this.settle({ ...base, run: 1 }, -1); return; } /* 라이어가 나가 버렸다 */
      if (!k) this.move("card", MS.card, this.deal(0)); else if (k === "card") this.move("one", MS.one, base); else if (k === "one") this.move("two", MS.two, { ...base, A: this.texts() }); else if (k === "two") this.move("talk", MS.talk + Math.max(0, H.length - 4) * 2500, { ...base, B: this.texts() });
      else if (k === "talk") this.move("vote", MS.vote, { ...base, V: this.P.map(p => { const v = this.IN.get(p.i); return v ? v[0] : -1; }) }); /* 이야기할 때 가리킨 사람이 그대로 표가 된다. 바꿀 수 있다 */
      else if (k === "vote") { const V = this.P.map(p => p.gone ? -1 : this.IN.has(p.i) ? this.IN.get(p.i) : d.V[p.i]), n = this.P.map((_, i) => V.filter(v => v === i).length), top = Math.max(...n), most = n.filter(c => c === top).length === 1 && top > 0 ? n.indexOf(top) : -1; this.move("open", MS.open, { ...base, V, m: most, x: most === d.L ? 1 : 0 }); }
      else if (k === "open" && d.x) this.move("guess", MS.guess, base); else if (k === "open") this.settle(base, -1); else if (k === "guess") this.settle(base, this.IN.has(d.L) ? this.IN.get(d.L) : -1);
      else if (k === "end") { if (H.length > 2 && d.r + 1 < WORDS && (d.r < 1 || this.t - this.t0 < MORE)) this.move("card", MS.card, this.deal(d.r + 1)); else this.move("over", 1, {}); }
    }
    /* 점수. 라이어를 맞게 찍음 100, 라이어가 걸리면 시민 모두 50, 안 걸린 라이어 200, 걸렸지만 낱말을 맞힘 150(어려움은 짝이 바로 답이라 50) */
    get back() { return this.fool ? 50 : 150; }
    settle(d, G) { const back = G >= 0 && this.cards(d)[G] === this.word(d), g = this.P.map((p, i) => p.gone ? 0 : i === d.L ? d.run ? 0 : !d.x ? 200 : back ? this.back : 0 : (d.V && !d.run && d.V[i] === d.L ? 100 : 0) + (d.x || d.run ? 50 : 0)); this.P.forEach((p, i) => { p.pt += g[i]; }); this.move("end", MS.end, { ...d, G, w: back ? 1 : 0, g }); }
    enter(keep) { const d = this.d, i = this.me.i; if (this.k === "end" && !keep) { /* 시상대의 칭호 */ if (!d.run && d.V) this.P.forEach((p, j) => { if (j === d.L) { if (!d.x) p.safe = (p.safe || 0) + 1; else if (d.w) p.turned = 1; } else if (d.V[j] === d.L) p.hits = (p.hits || 0) + 1; else if (d.V[j] >= 0) p.wide = (p.wide || 0) + 1; if (j === d.m && j !== d.L) p.poor = (p.poor || 0) + 1; }); if (d.L === i) { this.st.lie++; if (!d.x) this.st.safe++; if (d.w) this.st.back++; } else if (d.V && d.V[i] === d.L) this.st.hit++; } }
  }
  root.LIAR = { Liar, T, CHIP, MS, CUT, flat };
})(typeof window !== "undefined" ? window : globalThis);
