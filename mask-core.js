/*
  가리기 도구(mask.html)의 계산: 이름·연락처를 찾고, 고른 모양으로 바꿉니다. 화면과 상관없는 함수만 있습니다.
  고치면 mask.html 의 mask-core.js?v= 숫자를 하나 올립니다.
*/
(root => {
  const tidy = v => String(v ?? "").replace(/\s+/g, " ").trim();
  const SUR2 = "남궁|황보|제갈|사공|선우|서문|독고|동방";
  const SUR = "김이박최정강조윤장임한오서신권황안송류유전홍고문양손배백허남심노하곽성차주우구민진지엄채원천방공현함변염여추도소석선설마길연위표명기반라왕금옥육인맹제모탁국어은편용";
  const CHO = [..."ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"];
  const CIRCLE = { GA: [..."가나다라마바사아자차카타파하"], AZ: [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"] };
  const TITLE = "어르신|할머님|할아버님|할머니|할아버지|선생님|님|씨|이용자|대상자|참여자|클라이언트|회원|보호자|복지사|생활지원사|팀장|과장|대리|부장|관장";
  const LINES = "하늘 바다 나무 구름 노을 이슬 새벽 들꽃 햇살 바람 별님 은하 단비 보람 가람 누리 마루 소망 기쁨 온유 다솜 미리 한별 아람 여울 솔잎 봄빛 달빛 초롱 고운".split(" ");
  const FSUR = [..."김이박최정강조윤장임한오서신권"];

  /* 끝소리에 맞게 은/는, 이/가 를 고친다 */
  const DIGIT = { 0: 1, 1: 8, 2: 0, 3: 1, 4: 0, 5: 0, 6: 1, 7: 8, 8: 8, 9: 0 };
  const tail = w => { const c = w.at(-1) || ""; if (/[가-힣]/.test(c)) return (c.charCodeAt(0) - 0xac00) % 28; if (c in DIGIT) return DIGIT[c]; return /[LMNR]/i.test(c) ? (/[LR]/i.test(c) ? 8 : 1) : /[A-Z]/i.test(c) ? 0 : -1; };
  const PAIR = [["은", "는"], ["이", "가"], ["을", "를"], ["과", "와"], ["으로", "로"], ["이랑", "랑"], ["이나", "나"], ["이라고", "라고"], ["이며", "며"]];
  function josa(word, rest) {
    const t = tail(word); if (t < 0) return rest;
    for (const [a, b] of PAIR) for (const j of [a, b]) if (rest.startsWith(j) && !/^[가-힣]/.test(rest.slice(j.length))) { const has = a === "으로" ? t !== 0 && t !== 8 : t !== 0; return (has ? a : b) + rest.slice(j.length); }
    return rest;
  }

  /* 같은 사람은 언제나 같은 이름으로 바뀌게 순서를 기억한다 */
  function people(real = []) {
    const seen = new Map(), used = new Set(real); let f = 0;
    const get = (key, make) => { if (!seen.has(key)) seen.set(key, make(seen.size)); return seen.get(key); };
    return { no: key => get("n" + key, () => { let n = 0; for (const k of seen.keys()) if (k[0] === "n") n++; return n; }),
      fake: key => get("f" + key, () => { for (;;) { const i = f++, n = FSUR[(i * 7 + (i / 30 | 0)) % FSUR.length] + LINES[(i * 11 + 3) % LINES.length] + (i >= 450 ? i - 449 : ""); if (!used.has(n)) { used.add(n); return n; } } }) };
  }
  const order = (n, how) => how === "가" ? CIRCLE.GA[n % 14] + (n >= 14 ? Math.floor(n / 14) + 1 : "") : how === "A" ? CIRCLE.AZ[n % 26] + (n >= 26 ? Math.floor(n / 26) + 1 : "") : String(n + 1);

  /* o: { style, ch, word, num, title } */
  function maskName(raw, o, ppl, key) {
    const s = tidy(raw); if (!s) return s; const c = o.ch;
    const m = s.match(/^([가-힣](?: ?[가-힣]){1,4})(?![가-힣])(.*)$/), n = m ? m[1].replace(/ /g, "") : s, rest = m ? m[2] : "", id = key ?? n;
    if (o.style === "keep") return s; if (o.style === "del") return ""; if (o.style === "all") return c.repeat(m ? n.length : 3);
    if (o.style === "alias") return (o.word ? o.word + (/^[A-Z]$/.test(o.num) || o.num === "가" ? " " : " ") : "") + order(ppl.no(id), o.num);
    if (o.style === "fake") return ppl.fake(id);
    if (!m) { const p = s.split(" ")[0]; return p.slice(0, 1) + c.repeat(Math.max(2, Math.min(3, s.length - 1))); }
    const L = n.length > 3 && new RegExp("^(" + SUR2 + ")").test(n) ? 2 : 1, x = scrub(rest);
    if (o.style === "last") return n.slice(0, L) + c.repeat(n.length - L) + x;
    if (o.style === "sur") return n.slice(0, L) + (o.title ? " " + o.title : "") + x;
    if (o.style === "given") return c.repeat(L) + n.slice(L) + x;
    if (o.style === "cho") return [...n].map(h => CHO[Math.floor((h.charCodeAt(0) - 0xac00) / 588)]).join("") + x;
    return (n.length < 3 ? n[0] + c : n[0] + c.repeat(n.length - 2) + n.at(-1)) + x;   /* mid */
    function scrub(t) { return t.replace(/\d{3,}/g, d => c.repeat(d.length)); }
  }
  const dig = (s, keep, c) => { let i = 0; const n = (s.match(/\d/g) || []).length; return s.replace(/\d/g, d => keep(i++, n) ? d : c); };
  function maskPhone(raw, how, c) {
    const s = tidy(raw), n = s.replace(/\D/g, ""); if (!n) return s; if (how === "keep") return s; if (how === "del") return ""; if (how === "all") return dig(s, () => 0, c);
    if (how === "four") return c.repeat(4) + "-" + n.slice(-4);
    return how === "back" ? dig(s, (i, k) => i < k - 4, c) : dig(s, (i, k) => i >= k - 4 || i < (n.startsWith("02") ? 2 : n.length <= 8 ? 0 : 3), c);
  }
  function parseBirth(raw) {
    const s = tidy(raw); let m = s.match(/(19|20)(\d{2})\s*[-./년]\s*(\d{1,2})(?:\s*[-./월]\s*(\d{1,2}))?/); if (m) return { y: +(m[1] + m[2]) };
    m = s.replace(/\D/g, ""); if (/^(19|20)\d{6}$/.test(m)) return { y: +m.slice(0, 4) }; if (/^\d{6}$/.test(m) && +m.slice(2, 4) >= 1 && +m.slice(2, 4) <= 12) { const y = +m.slice(0, 2); return { y: y > new Date().getFullYear() % 100 ? 1900 + y : 2000 + y }; }
    m = s.match(/^(\d{2})[-./]\d{1,2}[-./]\d{1,2}/); if (m) return { y: +m[1] > new Date().getFullYear() % 100 ? 1900 + +m[1] : 2000 + +m[1] };
    m = s.match(/^(19|20)\d{2}(?=년?$)/); return m ? { y: +m[0] } : null;
  }
  function maskBirth(raw, how, c) {
    const s = tidy(raw); if (!s || how === "keep") return s; if (how === "del") return ""; const b = parseBirth(s); if (how === "all" || !b) return dig(s, () => 0, c).replace(/^[^\d]*$/, x => x);
    if (how === "age") return Math.floor((new Date().getFullYear() - b.y) / 10) * 10 + "대"; if (how === "ten") return Math.floor(b.y / 10) * 10 + "년대생"; return b.y + "년생";
  }
  const maskRrn = (raw, how, c) => { const s = tidy(raw); if (!s || how === "keep") return s; if (how === "del") return ""; return dig(s, i => how === "sex" ? i < 7 : how === "front" ? i < 6 : 0, c); };
  function maskAddr(raw, how, c) {
    const s = tidy(raw); if (!s || how === "keep") return s; if (how === "del") return ""; if (how === "all") return c.repeat(5);
    const w = s.replace(/[(),]/g, " $& ").split(/\s+/).filter(Boolean), si = w.findLastIndex((x, i) => i < 4 && /^[가-힣]+(특별자치도|특별자치시|광역시|특별시|도|시|군|구)$/.test(x)), head = w.slice(0, si + 1);
    const dong = w.slice(si + 1).find(x => /^[가-힣]+\d*(읍|면|동|가|리)$/.test(x)), road = w.slice(si + 1).findIndex(x => /^[가-힣\d.]+(로|길)$|^[가-힣]+(로|길)\d+/.test(x));
    if (how === "si") return head.join(" ") || c.repeat(5);
    if (how === "road" && road >= 0) return [...head, ...w.slice(si + 1, si + 1 + road).filter(x => /(읍|면|동|리)$/.test(x) && !/\d/.test(x)), w[si + 1 + road].replace(/((?:로|길)(?:\d+번?길)?)\d.*$/, "$1"), c + c].join(" ");
    const out = [...head, dong && dong.replace(/\d+(?=동$)/, m => m)].filter(Boolean).join(" "); return (out ? out + " " : "") + c + c;
  }
  const maskMail = (raw, how, c) => { const s = tidy(raw); if (!s || how === "keep") return s; if (how === "del") return ""; return how === "all" ? c.repeat(5) : s.replace(/([\w.+-]{1,2})[\w.+-]*@/g, (_, a) => a + c.repeat(3) + "@"); };
  const maskNum = (raw, how, c) => { const s = tidy(raw); if (!s || how === "keep") return s; if (how === "del") return ""; return dig(s, (i, n) => how === "four" && i >= n - 4, c); };
  const maskAge = (raw, how) => { const s = tidy(raw), n = parseInt(s.replace(/\D/g, "")); if (how === "keep" || !Number.isFinite(n)) return how === "del" ? "" : s; if (how === "del") return ""; return Math.floor(n / 10) * 10 + "대"; };
  const maskAny = (raw, how, c) => { const s = tidy(raw); if (!s || how === "keep") return s; if (how === "del") return ""; if (how === "all") return c.repeat(Math.min(6, s.length)); return s.length < 3 ? s[0] + c : s[0] + c.repeat(Math.min(8, s.length - 2)) + s.at(-1); };

  /* ── 글에서 찾기 ── */
  const RX = [
    ["rrn", /(?<!\d)\d{6}\s?[-–]\s?[1-8](?:\d{6}|[*○●xX]{6})(?!\d)|(?<!\d)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[1-4]\d{6}(?!\d)/g],
    ["mail", /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g],
    ["card", /(?<!\d)\d{4}[- ]\d{4}[- ]\d{4}[- ]\d{4}(?!\d)/g],
    ["phone", /(?<![\d-])(?:01[016789][-. )]?\d{3,4}[-. ]?\d{4}|\(?0(?:2|[3-6]\d|70|50\d)\)?[-. ]?\d{3,4}[-. ]\d{4})(?![\d-])/g],
    ["acct", /(?<=(?:은행|농협|신협|우체국|새마을금고|뱅크|계좌(?:번호)?)[^\d\n]{0,12})\d[\d-]{8,18}\d/g],
    ["birth", /(?<![\d.])(?:19[1-9]\d|200\d|201\d)\s?(?:[-./]\s?\d{1,2}\s?[-./]\s?\d{1,2}\.?|년\s?\d{1,2}월\s?\d{1,2}일)(?=\s?(?:생|\)|,|출생))|(?<=(?:생년월일|출생일?|생일)[^\d\n]{0,6})\d{2,4}\s?[-./년]\s?\d{1,2}\s?[-./월]\s?\d{1,2}일?|(?<=생년월일[^\d\n]{0,6})\d{6,8}(?!\d)/g],
    ["addr", /(?:[가-힣]+(?:특별자치도|광역시|특별시|도)\s)?(?:[가-힣]+(?:시|군|구)\s){0,2}(?:[가-힣]+(?:읍|면)\s)?(?:[가-힣]+\d*(?:로|길)(?:\s?\d+번?길)?\s?\d+(?:-\d+)?(?:번지)?|[가-힣]+\d?(?:동|리)\s\d+(?:-\d+)?번지?)(?!\d|\s?(?:명|회|시간|분|개|원|년|월|일|주|차|호선|%))(?:[,\s]+(?:[가-힣A-Za-z]+(?:아파트|빌라|맨션|주택|오피스텔|타운)\s?)?(?:\d+동\s?)?\d+호)?(?:\s?\([가-힣\d]+동[^)]{0,20}\))?|[가-힣A-Za-z\d]+(?:아파트|빌라)\s?(?:\d+동\s?)?\d+호/g],
    ["car", /(?<![\d가-힣])\d{2,3}[가-힣]\s?\d{4}(?!\d)/g],
  ];
  const STOP = new Set("이용 이용자 고령 신청 신청자 신규 정기 주민 남자 여자 여성 남성 전체 지역 우리 모든 참여 독거 여러 최고령 노인 이번 지난 오전 오후 주간 조리 안내 해당 기존 전담 담당 서비스 우수 장애 신체 정서 고립 전국 지원 기관 이외 이후 이전 전화 방문 안부 선배 선정 배우자 조손 저소득 일반 장기 임시 노인복지 사회 생활 전임 신임 고객 유관 주임 원장 강사 도우미 한분 한글 하루 소외 위기 남은 어떤 이런 그런 저런 여기 거기 모두 각자 이웃 오늘 내일 어제 이미 아직 매우 정말 조금 많은 도시락 반찬 식사 고령자 이용객 조리사 영양사 주민들 남성분 여성분 한부모 이웃집 지역내 신규자 도우미 전체적 이용하 참여하 안내문 이동식 이상의 이하의 장기요 주거지 고객님 유가족 임직원 여러분 선생님 신청인 도우미".split(" ").concat(TITLE.split("|")));
  const nameRx = `(?:${SUR2})[가-힣]{1,2}|[${SUR}][가-힣]{2}`;
  function guessNames(text) {
    const out = new Set(), add = n => { if (n && !STOP.has(n) && !/(은|는|을|를|의|에|과|와|도|한|할|된|인|들|적|분|및)$/.test(n.length > 3 ? n : "")) out.add(n); };
    for (const m of text.matchAll(new RegExp(`(?<![가-힣])(${nameRx})(?=\\s?(?:${TITLE})(?![가-힣]*(?:복지관|센터)))`, "g"))) add(m[1]);
    for (const m of text.matchAll(new RegExp(`(?:성\\s?명|이\\s?름|성함|대상자|이용자|참여자|보호자|신청인|신청자|상담자|작성자|담당자|수급자)\\s?(?:명)?\\s?[:：|]\\s?((?:${SUR2})?[가-힣]{2,4})(?![가-힣])`, "g"))) if ([...SUR].includes(m[1][0])) add(m[1]);
    for (const m of text.matchAll(new RegExp(`(?<![가-힣])(${nameRx})(?=\\s?\\((?:남|여|만\\s?\\d|\\d{2}세|\\d{2}[,.\\s)]|19\\d\\d|가명))`, "g"))) add(m[1]);
    return [...out];
  }
  const ex = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  /* names: 가릴 이름들. 겹치지 않는 조각 [{ i, end, kind, raw, title }] 을 앞에서부터 돌려준다 */
  function find(text, names = []) {
    const hit = [], put = (i, raw, kind, more) => { if (raw.length && !hit.some(h => i < h.end && i + raw.length > h.i)) hit.push({ i, end: i + raw.length, kind, raw, ...more }); };
    for (const [k, rx] of RX) for (const m of text.matchAll(rx)) { const lead = m[0].match(/^\s*/)[0].length, raw = m[0].trim(); put(m.index + lead, raw, k); }
    const list = [...new Set(names.map(tidy).filter(n => n.length > 1))].sort((a, b) => b.length - a.length);
    for (const n of list) {
      const loose = /^[가-힣]+$/.test(n) ? [...n].join("\\s?") : ex(n), two = n.length === 2;   /* 두 글자 이름은 낱말 속에서 잘못 걸리지 않게 앞뒤를 본다 */
      for (const m of text.matchAll(new RegExp((two ? "(?<![가-힣])" : "") + loose + (two ? `(?=$|[^가-힣]|${TITLE}|(?:은|는|이|가|을|를|과|와|의|에게|도)(?![가-힣]))` : ""), "g"))) { const t = text.slice(m.index + m[0].length).match(new RegExp(`^\\s?(?:${TITLE})`)); put(m.index, m[0], "name", { name: n, title: t ? t[0] : "" }); }
      if (/^[가-힣]{3}$/.test(n)) for (const m of text.matchAll(new RegExp(`(?<![가-힣])${n.slice(1)}(?=이(?![가-힣])|이[는가를도]|\\s?(?:님|씨|어르신|할머니|할아버지)(?![가-힣]*복지관))`, "g"))) { const t = text.slice(m.index + 2).match(new RegExp(`^\\s?(?:${TITLE})`)); put(m.index, m[0], "name", { name: n, title: t ? t[0] : "", short: true }); }
    }
    return hit.sort((a, b) => a.i - b.i);
  }
  const STAFF = "담당자";   /* 직원 이름은 어르신 번호와 섞이지 않게 따로 센다 */
  const DEF = { phone: "mid", rrn: "front", birth: "year", addr: "dong", mail: "part", acct: "all", card: "all", car: "all", age: "ten", id: "any", any: "mid" };
  function maskKind(kind, raw, how, c) {
    how ||= DEF[kind];
    return kind === "phone" ? maskPhone(raw, how, c) : kind === "rrn" ? maskRrn(raw, how, c) : kind === "birth" ? maskBirth(raw, how, c) : kind === "addr" ? maskAddr(raw, how, c) : kind === "mail" ? maskMail(raw, how, c) : kind === "acct" || kind === "card" ? maskNum(raw, how, c) : kind === "car" ? maskAny(raw, how === "four" ? "mid" : how, c) : kind === "age" ? maskAge(raw, how) : maskAny(raw, how, c);
  }
  /* 글 전체를 바꾼 조각들: [{ t, raw, kind }]. kind 가 없으면 원래 글 */
  function maskText(text, { names = [], name, how = {}, ch = "○", off = new Set(), ppl, keyOf = n => n, staff }) {
    ppl ||= people(names); const out = []; let at = 0; const plain = s => { if (s) out.push({ t: s }); };
    for (const h of find(text, names)) {
      if (h.i < at) continue; plain(text.slice(at, h.i)); at = h.end;
      if (off.has(h.kind) || off.has(h.name || h.raw) || (h.kind === "name" ? name.style === "keep" : how[h.kind] === "keep")) { out.push({ t: h.raw, raw: h.name || h.raw, kind: h.kind, off: true }); continue; }
      let t;
      if (h.kind !== "name") { t = maskKind(h.kind, h.raw, how[h.kind], ch); if (h.kind === "birth" && /생$/.test(t)) { const m = text.slice(at).match(/^\s?생/); if (m) at += m[0].length; } }
      else {
        const mine = staff?.has(h.name), who = mine ? staff.ppl : ppl, o = { ...name, ch, ...(mine ? { word: STAFF } : {}) }; if (o.style === "sur" && h.title) o.title = "";
        t = h.short && !["alias", "fake", "sur"].includes(o.style) ? (o.style === "cho" ? maskName(h.name, o, ppl).slice(1) : o.style === "given" ? h.raw : ch.repeat(2)) : maskName(h.name, o, who, mine ? h.name : keyOf(h.name)); if (h.short && o.style === "mid") t = ch + h.raw.at(-1);
        if (o.style === "alias" && h.title) at += h.title.length;   /* ‘참여자 1 어르신’처럼 겹치지 않게 */
        if (["alias", "fake", "sur"].includes(o.style)) { let rest = text.slice(at, at + 6); if (h.short && rest[0] === "이" && /^이[는가를도]?/.test(rest) && !/^이(?![가-힣])/.test(rest)) { at++; rest = text.slice(at, at + 6); } const r = josa(t, rest); if (r !== rest) { let n = rest.length - (() => { let k = 0; while (k < Math.min(rest.length, r.length) && rest.at(-1 - k) === r.at(-1 - k)) k++; return k; })(); out.push({ t, raw: h.name, kind: "name" }); plain(r.slice(0, r.length - (rest.length - n))); at += n; continue; } }
      }
      out.push({ t, raw: h.name || h.raw, kind: h.kind });
    }
    plain(text.slice(at));
    if (["alias", "fake", "sur"].includes(name.style)) out.forEach((x, i) => { /* ‘김영희 님(010…)과’처럼 괄호 뒤에 붙은 조사 */
      if (x.kind !== "name" || x.off || out[i + 1]?.kind || out[i + 1]?.t[0] !== "(") return; for (let j = i + 1; j < Math.min(out.length, i + 6); j++) { const p = out[j], c = p.kind ? -1 : p.t.indexOf(")"); if (c >= 0) { p.t = p.t.slice(0, c + 1) + josa(x.t, p.t.slice(c + 1)); return; } } });
    return out;
  }

  /* ── 표(엑셀) ── */
  const HEAD = [["rrn", /주민(등록)?번호|외국인등록/], ["birth", /생년월일|생일|출생/], ["phone", /전화|연락처|휴대|핸드폰|폰번호|^h\.?p\.?$/i], ["mail", /메일|e-?mail/i], ["acct", /계좌/], ["card", /카드번호/], ["addr", /주소|거주지|사는\s?곳/], ["age", /^(만\s?)?(나이|연령)/], ["car", /차량번호/], ["id", /(이용자|회원|관리|등록|접수|수급자)\s?번호|아이디|^id$/i], ["name", /성\s?명|이\s?름|성함|(이용자|참여자|대상자|신청자|신청인|회원|보호자|어르신|수급자|봉사자|후원자)\s?명?$/], ["staff", /담당|복지사|작성자|강사|생활지원사/], ["care", /장애|질환|질병|병명|건강|종교|수급|투약|복용|소득|등급/], ["memo", /비고|특이|내용|메모|사유|의견|상담/]];
  const ratio = (v, f) => v.length ? v.filter(f).length / v.length : 0;
  const isName = s => new RegExp(`^(?:${SUR2})?[${SUR}]?[가-힣]{1,3}$`).test(s.replace(/ /g, "")) && [...SUR].includes(s[0]) && s.replace(/ /g, "").length >= 2 && s.replace(/ /g, "").length <= 4 && !STOP.has(s);
  function analyze(rows) {
    const T = rows.map(r => r.map(tidy)), kindOf = h => { const t = h.replace(/\s/g, ""); return t && t.length < 16 ? HEAD.find(([, r]) => r.test(t))?.[0] : undefined; };
    let hdr = -1, best = 0; T.slice(0, 25).forEach((r, i) => { const full = r.filter(Boolean).length, n = r.filter(kindOf).length; if (full > 1 && n > best) { best = n; hdr = i; } });
    const w = Math.max(0, ...T.map(r => r.length)), cols = [];
    for (let c = 0; c < w; c++) {
      const all = T.slice(hdr + 1).map(r => r[c]).filter(Boolean), v = all.slice(0, 400), head = hdr >= 0 ? T[hdr][c] || "" : ""; if (!v.length && !head) continue;
      let k = kindOf(head), why = k ? "제목" : "";
      const look = ratio(v, s => /^\d{6}\s?-?\s?[1-8]\d{6}$/.test(s)) > .5 ? "rrn" : ratio(v, s => /^\(?0\d{1,2}\)?[-. ]?\d{3,4}[-. ]?\d{4}$/.test(s)) > .5 ? "phone" : ratio(v, s => /^[\w.+-]+@[\w-]+\./.test(s)) > .5 ? "mail" : ratio(v, s => /[가-힣](시|군|구|동|읍|면|로|길)(\s|\d|$)/.test(s) && /\d/.test(s) && s.length > 8) > .5 ? "addr" : "";
      if (look && look !== k) { k = look; why = "내용"; } else if (!k && v.length > 1 && ratio(v, s => /^(19[1-9]\d|200\d)[-./]?\s?\d{1,2}[-./]?\s?\d{1,2}\.?$/.test(s)) > .7) { k = "birth"; why = "내용"; } else if (!k && v.length > 2 && new Set(v).size / v.length > .6 && ratio(v, isName) > .85) { k = "name"; why = "내용"; }
      cols.push({ c, head: head || `${c + 1}번째 칸`, kind: k || "etc", why, sample: v[0] || "" });
    }
    return { hdr, cols };
  }
  /* how: 칸마다 { 칸번호: 방법 }. scan: 다른 칸에 적힌 이름과 연락처도 가릴지 */
  function maskTable(rows, a, how, { name, ch = "○", scan = true, textHow = {} }) {
    const T = rows.map(r => r.map(tidy)), nameCols = a.cols.filter(c => c.kind === "name" || c.kind === "staff"), main = a.cols.find(c => c.kind === "name"), tell = a.cols.find(c => c.kind === "birth") || a.cols.find(c => c.kind === "rrn") || a.cols.find(c => c.kind === "phone"), real = new Set(), staff = new Set();
    for (let i = a.hdr + 1; i < T.length; i++) for (const c of nameCols) if (how[c.c] !== "keep") { const m = T[i][c.c]?.match(/^[가-힣](?: ?[가-힣]){1,4}(?![가-힣])/); if (m) { const n = m[0].replace(/ /g, ""); real.add(n); if (c.kind === "staff") staff.add(n); } }
    for (let i = a.hdr + 1; i < T.length; i++) if (main) staff.delete((T[i][main.c] || "").replace(/ /g, "")); staff.ppl = people([...real]);
    const ppl = people([...real]), first = new Map(), names = [...real]; let count = 0;
    const key = (i, c, n) => c === main && tell ? n + "|" + (T[i][tell.c] || "").replace(/\D/g, "") : null;
    const keyOf = n => first.get(n) ?? n, text = s => maskText(s, { names, name, how: textHow, ch, ppl, keyOf, staff }).map(x => x.t).join("");
    if (main) for (let i = a.hdr + 1; i < T.length; i++) { const n = (T[i][main.c] || "").replace(/ /g, ""); if (n && !first.has(n)) first.set(n, key(i, main, n) ?? n); }
    const out = T.map((r, i) => r.map((v, ci) => {
      const col = a.cols.find(c => c.c === ci); if (!v || !col || i === a.hdr) return v; const h = how[ci] || "keep"; let n;
      if (h === "del") return ""; if (i < a.hdr) n = scan ? text(v) : v;
      else if (h === "keep" || h === "scan") n = scan || h === "scan" ? (col.kind === "etc" || col.kind === "memo" || col.kind === "care" ? text(v) : v) : v;
      else if (col.kind === "name" || col.kind === "staff") { const nm = v.replace(/ /g, ""), s = staff.has(nm); n = maskName(v, { ...name, style: h, ch, ...(s ? { word: STAFF, title: "선생님" } : {}) }, s ? staff.ppl : ppl, s ? nm : col === main ? key(i, col, nm) : keyOf(nm)); }
      else n = maskKind({ staff: "name", care: "any", memo: "any", etc: "any" }[col.kind] || col.kind, v, h, ch);
      if (n !== v) count++; return n;
    }));
    return { rows: out, count };
  }
  const api = { tidy, josa, people, maskName, maskKind, maskText, guessNames, find, analyze, maskTable, DEF };
  if (typeof module !== "undefined") module.exports = api; else root.MASK = api;
})(globalThis);
