/* 택배 뜯어라!: 상자에서 나오는 물건. [이름, 한마디, 그림(64x64), 소리]. any 아무 상자나, rare 황금 상자, tiny 커다란 상자와 상자 속 상자(큰 상자에 아주 작은 것 하나). 차례를 바꾸면 모은 물건이 뒤바뀌니 새 물건은 각 묶음의 끝에 넣는다 */
window.LOOT = (() => {
  const dot = (d, w = 5) => `<path d="${d}" stroke-width="${w}"/>`;
  const any = [
    ["어묵 꼬치", "국물은 어디 갔어?", `<path d="M32 61V5" stroke-width="4"/><path d="M13 14q9-7 19 0t19 0v12q-9 7-19 0t-19 0z" fill="#ecc079"/><path d="M13 34q9-7 19 0t19 0v12q-9 7-19 0t-19 0z" fill="#dfa856"/>`],
    ["짝짝이 양말", "왜 한 짝씩이야?", `<path d="M7 8h17v24l10 9q4 8-4 11-7 2-12-4L7 39z" fill="#ff8fb0"/><path d="M7 17h17"/><path d="M37 12h17v24l5 9q3 8-6 10-7 1-11-5l-5-9z" fill="#63b6e8"/><g fill="#fff" stroke-width="2"><circle cx="45" cy="25" r="3.4"/><circle cx="48" cy="38" r="3.4"/></g>`],
    ["효자손", "아, 시원하다!", `<path d="M9 57L40 24" stroke-width="10"/><path d="M9 57L40 24" stroke="#e0b070" stroke-width="4.5"/><path d="M33 29q-6-9-1-17 3-2 5 1l2 6 1-13q4-4 7 0l0 13 6-10q5-1 6 4l-5 11 5-1q4 2 1 6-7 9-17 8-7-2-10-8z" fill="#efc88c"/>`],
    ["오리 튜브", "사무실에 웬 튜브?", `<path d="M13 44q-3-13 4-20a11 11 0 1 1 15 6q-4 4-4 10z" fill="#ffd23f"/><ellipse cx="34" cy="47" rx="27" ry="13" fill="#ffd23f"/><ellipse cx="36" cy="44" rx="13" ry="5" fill="#cfeaf6"/><path d="M12 20L3 23l8 6z" fill="#ff8a3c"/>${dot("M21 18v.1")}`],
    ["왕만두 쿠션", "먹는 거 아니야!", `<path d="M4 45Q5 20 32 15q27 5 28 30-13 10-28 10T4 45z" fill="#fff6e6"/><path d="M17 26q3 5 0 9M25 21q3 6 1 11M39 21q-3 6-1 11M47 26q-3 5 0 9"/>${dot("M25 43v.1M39 43v.1", 4.5)}<path d="M29 47q3 2 6 0"/>`],
    ["참가상", "참가상도 상이다!", `<path d="M20 12H9q0 14 13 16M44 12h11q0 14-13 16" /><path d="M18 8h28v14q0 14-14 16-14-2-14-16z" fill="#d5dce4"/><path d="M32 38v9"/><path d="M16 47h32v11H16z" fill="#b98247"/><path d="M28 17l4-3v14"/>`],
    ["고양이", "야옹! 언제 탔어?", `<path d="M13 10l10 8h18l10-8v26q0 12-19 12T13 36z" fill="#f2a652"/>${dot("M24 28v2M40 28v2", 4.5)}<path d="M28 35q4 4 8 0"/><path d="M9 31l-6-2M9 36H2M55 31l6-2M55 36h7" stroke-width="2"/><path d="M6 44h52v16H6z" fill="#d99a54"/><path d="M17 44q0-5 5-5t5 5M37 44q0-5 5-5t5 5" fill="#f2a652"/>`, "meow"],
    ["접착 메모지", "붙여도 안 줄어!", `<path d="M22 7h34v34H22z" fill="#9bd8a0"/><path d="M15 13h34v34H15z" fill="#ffb7d0"/><path d="M8 19h34v23L31 54H8z" fill="#ffe14d"/><path d="M42 42H31v12z" fill="#fff6c9"/><path d="M15 29h19M15 37h12" stroke-width="2.5"/>`],
    ["빈 상자", "텅! 비었다!", `<path d="M10 25h44v33H10z" fill="#d99a54"/><path d="M10 25L2 14h20l10 11L42 14h20l-8 11z" fill="#eab676"/>${dot("M25 40v.1M39 40v.1")}<path d="M28 50q4-4 8 0"/>`],
    ["수박", "칼 어디 있지?", `<path d="M3 20h58q-1 33-29 34Q4 53 3 20z" fill="#3f9d4f"/><path d="M10 20h44q-2 25-22 26Q12 45 10 20z" fill="#ff5f5f"/>${dot("M23 28v3M34 35v3M43 27v3M32 25v1", 4)}`],
    ["김장 김치", "흰밥 어디 있어?", `<path d="M14 20h36q7 19-1 38H15Q7 39 14 20z" fill="#e8503a"/><path d="M11 9h42v12H11z" fill="#fff"/><path d="M20 33q12 9 24 0M18 45q14 9 28 0" stroke="#ffd9c9" stroke-width="4"/>`],
    ["선인장", "앗, 따가워!", `<path d="M25 35h-5q-6 0-6-7v-5M39 31h5q6 0 6-7v-4" stroke-width="11"/><path d="M25 35h-5q-6 0-6-7v-5M39 31h5q6 0 6-7v-4" stroke="#69b85a" stroke-width="5.5"/><path d="M24 46V16a8 8 0 0 1 16 0v30z" fill="#69b85a"/><path d="M17 45h30l-4 16H21z" fill="#e07b4a"/>${dot("M29 25v.1M36 25v.1", 4)}<path d="M30 31h5"/>`],
    ["두루마리 휴지", "집들이 가자!", `<path d="M44 20v38h13V30q0-9-13-10z" fill="#fff"/><path d="M7 19v29q0 10 19 10t19-10V19z" fill="#fff"/><ellipse cx="26" cy="19" rx="19" ry="10" fill="#fff"/><ellipse cx="26" cy="19" rx="7" ry="3.6" fill="#c9a57a"/>`],
    ["고무장갑", "설거지 당첨!", `<path d="M17 59V38L6 28q-2-6 4-6l9 6V11q4-5 7 0v12h2V7q4-5 7 0v16h2V11q4-4 7 1v27l-5 20z" fill="#ff8fb0"/><path d="M17 50h23"/>`],
    ["믹스커피", "커피 백 개! 든든!", `<path d="M6 16l13-4 9 42-13 4z" fill="#ffd23f"/><path d="M45 12l13 4-9 42-13-4z" fill="#ffd23f"/><path d="M25 8h14v46H25z" fill="#ffe14d"/><path d="M25 24h14v14H25z" fill="#8a5a36"/>`, "coffee"],
    ["컵라면", "3분만 기다려!", `<path d="M21 9q4-3 0-7M32 9q4-3 0-7M43 9q4-3 0-7" stroke-width="2.5"/><path d="M9 21h46l-7 39H16z" fill="#fff"/><path d="M11 32h42l-3 14H14z" fill="#e8503a"/><path d="M6 13h52v9H6z" fill="#ffd86b"/>`],
    ["텀블러", "또 텀블러야?!", `<path d="M39 9l4-8"/><path d="M17 18h30l-4 43H21z" fill="#7fd0c0"/><path d="M18.500 33h27l-1.200 13H19.700z" fill="#fff"/><path d="M13 9h38v10H13z" fill="#4a6b8a"/>`],
    ["옆 사무실 택배", "우리 게 아니네?!", `<path d="M7 19h50v40H7z" fill="#b9cbe0"/><path d="M7 19l7-12h36l7 12z" fill="#d5e1ef"/><path d="M23 33q0-8 9-8t9 7q0 5-9 9v3" stroke-width="5"/>${dot("M32 52v.1", 6)}`],
    ["탬버린", "찰찰찰! 흔들어!", `<circle cx="32" cy="32" r="24" fill="#ff7a5c"/><circle cx="32" cy="32" r="16" fill="#fff3d6"/><g fill="#ffd23f"><circle cx="32" cy="8" r="6"/><circle cx="56" cy="32" r="6"/><circle cx="32" cy="56" r="6"/><circle cx="8" cy="32" r="6"/></g><path d="M27 34q5 4 10 0"/>`, "gleam"],
    ["대파", "대파가 왜 나와?", `<path d="M25 44q-1-9 1-16L8 6l22 14 2-18 6 18L57 6 40 28q2 8 0 16z" fill="#5fb457"/><path d="M25 44h15l-2 14H27z" fill="#f7f9e8"/><path d="M29 58l-2 4M33 58v5M37 58l2 4" stroke-width="2.500"/>`],
    ["생선 슬리퍼", "이걸 신으라고?", `<path d="M3 34Q12 15 34 18q9 2 13 9l13-10q-4 15 0 29l-13-9q-5 11-21 13Q8 50 3 34z" fill="#8fb7d6"/><path d="M22 22q14 1 14 12T24 47q-6-4-5-12t3-13z" fill="#3f5f7d"/>${dot("M12 32v.1")}`],
    ["뽁뽁이", "뽁뽁이만 왔다!", `<rect x="7" y="7" width="50" height="50" rx="7" fill="#cdebf8"/><g fill="#fff" stroke-width="2.500"><circle cx="19" cy="19" r="6"/><circle cx="34" cy="19" r="6"/><circle cx="47" cy="22" r="4.500"/><circle cx="19" cy="34" r="6"/><circle cx="34" cy="34" r="6"/><circle cx="47" cy="36" r="4.500"/><circle cx="20" cy="48" r="4.500"/><circle cx="34" cy="48" r="4.500"/></g>`, "bubble"],
    ["목베개", "낮잠 자면 안 돼!", `<path d="M12 11q8-7 13 2-6 13 0 24 7 8 14 0 6-11 0-24 5-9 13-2 14 23 0 39-20 15-40 0-14-16 0-39z" fill="#a98be0"/><path d="M13 30q1 7 5 12" stroke="#d9c9f7"/>`, "snore"],
    ["키보드", "방향키가 없다?!", `<rect x="3" y="17" width="58" height="32" rx="5" fill="#e9eef3"/><g stroke="#7f8fa1">${dot("M11 26h.1M20 26h.1M29 26h.1M38 26h.1M47 26h.1M54 26h.1M14 33h.1M23 33h.1M32 33h.1M41 33h.1M50 33h.1")}<path d="M20 41h24" stroke-width="5"/></g>`],
    ["우산", "꼭 맑은 날 온다!", `<path d="M32 6v46q0 9-8 9t-8-7" stroke-width="4"/><path d="M3 33Q7 8 32 8t29 25q-5-6-10 0-4.500-6-9.500 0-4.500-6-9.500 0-4.500-6-9.500 0-4.500-6-9.500 0-5-6-10 0z" fill="#4b8fe0"/>`],
    ["닭다리", "상자 말고 이걸 뜯자!", `<path d="M22 40l-9 9q-8-3-9 4 0 5 6 5 0 6 6 5 6-2 4-9l8-7z" fill="#fff"/><path d="M37 5q22 1 23 22 0 17-19 20-10 0-13 4L17 40q5-4 5-14Q22 6 37 5z" fill="#e08a3a"/><path d="M34 14q-5 3-5 10M48 34q5-3 5-8" stroke="#fbd3a0"/>`, "crunch"],
    ["바나나", "나한테 반하나?", `<path d="M14 13q4-4 8 0 0 23 34 27 6 4 1 10Q17 62 11 26z" fill="#ffe14d"/><path d="M14 13l2-9h5l1 9z" fill="#8a6a36"/><path d="M19 27q5 16 24 20" stroke="#c9a51f" stroke-width="2.500"/>`],
    ["귤", "손 노래지겠다!", `<circle cx="24" cy="39" r="19" fill="#ff9d2e"/><circle cx="47" cy="45" r="14" fill="#ffb24a"/><path d="M24 21q5-13 17-10-3 11-17 10z" fill="#69b85a"/>${dot("M46 36v.1", 4)}<path d="M12 36q2-7 8-8" stroke="#ffd9a0"/>`]
  ];
  const rare = [
    ["황금 돼지", "꿀꿀! 복 들어온다!", `<path d="M8 36q0-19 23-19 8 0 14 3l8-5v11q5 4 6 8h3v11h-5q-3 5-8 7v7h-9v-5H28v5h-9v-7Q8 47 8 36z" fill="#ffd23f"/><path d="M25 25h13M8 36q-5-1-5-6"/>${dot("M46 32v.1")}`, "gold"],
    ["왕관", "오늘의 주인공!", `<path d="M9 48L4 16l15 13L32 6l13 23 15-13-5 32z" fill="#ffd23f"/><path d="M9 47h46v11H9z" fill="#ffb02e"/><circle cx="32" cy="37" r="5" fill="#e3301b"/><circle cx="18" cy="40" r="3" fill="#4b8fe0"/><circle cx="46" cy="40" r="3" fill="#4b8fe0"/>`, "crown"],
    ["칼퇴 이용권", "게임에서만 된대!", `<path d="M3 15h58v11a6 6 0 0 0 0 12v11H3V38a6 6 0 0 0 0-12z" fill="#ffe14d"/><path d="M46 17v30" stroke-dasharray="4 6"/><text x="26" y="39" font-size="19" font-weight="700" text-anchor="middle" fill="#c62816" stroke="none" font-family="Malgun Gothic,Apple SD Gothic Neo,sans-serif">칼퇴</text>`, "gold"],
    ["황금 붕어빵", "옆 가게에서 왔다!", `<path d="M3 32q9-19 31-15 9 3 13 10l14-10v30L47 37Q42 49 28 49 11 49 3 32z" fill="#ffd23f"/>${dot("M14 28v.1")}<path d="M25 23q6 9 0 18M35 25q5 7 0 14"/>`, "gold"],
    ["미러볼", "춤추라는 거지?!", `<path d="M32 0v10" stroke-width="4"/><circle cx="32" cy="34" r="24" fill="#b9cdf2"/><g stroke="none"><path d="M24 11h9v11h-9zM43 22h11v11H43zM11 34h10v11H11zM33 45h11v11H33z" fill="#ff8fb0"/><path d="M33 22h10v11H33zM21 34h12v11H21z" fill="#fff3a6"/></g><path d="M10 26h44M9 38h46M14 49h36M32 10v48M21 13q-8 21 0 42M43 13q8 21 0 42" stroke-width="2.200"/>`, "gleam"],
    ["왕 보석", "사탕이었다!", `<path d="M16 9h32l14 18-30 33L2 27z" fill="#8fe0f0"/><path d="M2 27h60M23 27l9 33 9-33-9-18z"/><path d="M12 21l5-6" stroke="#fff" stroke-width="4"/>`, "gleam"]
  ];
  const tiny = [
    ["이쑤시개 하나", "이거 하나 보낸 거야?!", `<path d="M25 42L41 22" stroke-width="7"/><path d="M25 42L41 22" stroke="#ecca92" stroke-width="2.600"/>`],
    ["클립 하나", "상자가 더 비싸겠다!", `<path d="M27 38l12-13q4-4 7-1t-1 7L30 46q-5 4-9 0t0-9l14-15" stroke="#4f7fb8" stroke-width="3.600"/>`],
    ["콩 한 알", "심으면 나무 되나?", `<path d="M22 32q5-10 15-5 8 6 0 13-6 4-9 1-9 0-6-9z" fill="#8fd06a"/>${dot("M29 32v.1", 3)}`],
    ["건전지 하나", "하나는 모자란데?!", `<path d="M29 17h7v5h-7z" fill="#cfd6de"/><path d="M23 22h19v24H23z" fill="#ffb02e"/><path d="M23 37h19v9H23z" fill="#4a4542"/>`],
    ["볼펜 뚜껑", "볼펜은 어디 갔어?", `<path d="M37 21h6v16"/><path d="M25 19h12v25q-6 5-12 0z" fill="#4b8fe0"/>`],
    ["지우개 반쪽", "반쪽은 누가 썼어?", `<path d="M18 36l15-13 14 9-15 14z" fill="#fff"/><path d="M26 29l14 10-8 7-14-10z" fill="#4b8fe0"/>`]
  ];
  const pools = { any, rare, tiny }, list = [], at = {}; for (const k of ["any", "rare", "tiny"]) at[k] = pools[k].map((x, i) => { list.push({ id: k[0] + i, pool: k, name: x[0], line: x[1], art: x[2], snd: x[3] || "" }); return list.length - 1; });
  const svg = (it, extra = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" ${extra}><g fill="none" stroke="#4a2c17" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">${it.art}</g></svg>`;
  return { list, at, svg };
})();
