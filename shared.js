/*
  업무도구함 공용 부품: 그림, 아이콘, 목록 읽기·검사.
  index.html · idea.html 과 담당자의 꾸미기 화면이 함께 씁니다. 도구를 더하거나 빼는 일은 tools.js 에서 합니다.
*/
(() => {
"use strict";
/* 선 아이콘: Lucide, ISC License, Copyright (c) Lucide Icons and Contributors. 전문은 licenses.txt */
const ICONS = {
  utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  camera:   '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  files:    '<path d="M15 2H8a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7z"/><path d="M15 2v5h5"/><path d="M3 7.6v12.8A1.6 1.6 0 0 0 4.6 22h9.8"/>',
  bot:      '<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>',
  monitor:  '<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/>',
  zap:      '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  shield:   '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/>',
  layers:   '<path d="m12 2 10 5-10 5L2 7l10-5z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/>',
  star:     '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  help:     '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
  ext:      '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  arrow:    '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  plus:     '<path d="M5 12h14"/><path d="M12 5v14"/>',
  x:        '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  grid:     '<rect width="7" height="7" x="3" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="14" rx="1.5"/><rect width="7" height="7" x="3" y="14" rx="1.5"/>',
  table:    '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/>',
  chat:     '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'
};
Object.assign(ICONS, {
  calendar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
  clock:    '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  users:    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  heart:    '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.500 3c-1.760 0-3 .5-4.500 2-1.500-1.500-2.740-2-4.500-2A5.500 5.500 0 0 0 2 8.500c0 2.300 1.500 4 3 5.500l7 7Z"/>',
  book:     '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  check:    '<rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
  calc:     '<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15v3M8 18.500h.01M12 18.500h.01"/>',
  pen:      '<path d="M12 20h9"/><path d="M16.500 3.500a2.100 2.100 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  mail:     '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-10 6.500L2 7"/>',
  horn:     '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.600 16.800a3 3 0 1 1-5.800-1.600"/>',
  gift:     '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.500 8a2.500 2.500 0 0 1 0-5C10 3 11.500 5.500 12 8c.5-2.500 2-5 4.500-5a2.500 2.500 0 0 1 0 5"/>',
  truck:    '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.650a1 1 0 0 0-.22-.62l-3.480-4.350A1 1 0 0 0 17.520 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
  pin:      '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  music:    '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  link:     '<path d="M10 13a5 5 0 0 0 7.540.540l3-3a5 5 0 0 0-7.070-7.070l-1.720 1.710"/><path d="M14 11a5 5 0 0 0-7.540-.540l-3 3a5 5 0 0 0 7.070 7.070l1.710-1.710"/>'
});

/* 도구 그림 (280×186). o 흰 종이 / k 회갈색 / g 연두 / d 진초록 / w 주황(도구가 해 준 일) / fine: 작을 때 숨김 / mv: 손을 올리면 움직임 */
const ART = {
  "char": `
    <rect class="k" x="70" y="24" width="180" height="136" rx="3" transform="rotate(6 160 92)"/>
    <g transform="rotate(-3 131 94)"><rect class="o" x="30" y="18" width="202" height="150" rx="3"/><rect class="g" x="40" y="28" width="182" height="126"/>
    <image class="mv" href="img/char-card.webp" x="66" y="42" width="131" height="112"/></g>`,

  "meal-queue": `
    <path class="k" d="M112 146h36l7 21h-50z"/><path class="l" d="M88 167h84"/>
    <rect class="k" x="30" y="16" width="200" height="132" rx="9"/><rect class="o" x="39" y="25" width="182" height="106" rx="3"/>
    <g class="fine"><rect class="b" x="48" y="33" width="52" height="5" rx="2.5"/><rect class="b" x="192" y="33" width="20" height="5" rx="2.5"/>
    <text class="t" x="124" y="58" font-size="16" text-anchor="middle">지금 입장하실 번호</text><text class="tw" x="155" y="114" font-size="16">번까지</text></g>
    <text class="tw mv n1" x="151" y="114" font-size="62" text-anchor="end" letter-spacing="-2">128</text>
    <text class="tw mv n2" x="151" y="114" font-size="62" text-anchor="end" letter-spacing="-2">129</text>
    <g transform="translate(6 4) rotate(9 235 140)"><path class="o" d="M206 102h58v24a6 6 0 0 0 0 12v36h-58v-36a6 6 0 0 0 0-12z"/>
    <path class="l fine" d="M216 132h38" stroke-dasharray="1 6"/><text class="t fine" x="235" y="121" font-size="15" text-anchor="middle">번호표</text><text class="t" x="235" y="163" font-size="24" text-anchor="middle">131</text></g>`,

  "photo-stamp": `
    <rect class="k" x="66" y="26" width="178" height="130" rx="3" transform="rotate(7 155 91)"/>
    <g transform="rotate(-4 130 94)"><rect class="o" x="32" y="20" width="198" height="146" rx="3"/>
    <clipPath id="ph"><rect x="42" y="30" width="178" height="126"/></clipPath>
    <g clip-path="url(#ph)"><rect x="42" y="30" width="178" height="126" fill="var(--cream)"/><circle cx="116" cy="56" r="13" class="l" style="fill:var(--star)"/>
    <path class="g" d="M30 104c30-34 62-34 92-8 28-24 62-26 110 4v70H30z"/><path class="d" d="M30 122c44-14 88-12 122-2 26 6 48 4 80-6v60H30z"/>
    <path class="l" d="M192 112V88"/><circle class="v" cx="192" cy="80" r="14"/><path class="l" d="M66 108V92"/><circle class="v" cx="66" cy="84" r="11"/></g>
    <rect class="l" x="42" y="30" width="178" height="126"/>
    <g class="mv m-press"><text x="50" y="135" font-size="17" font-weight="700" fill="#ff9d4d">2026.11.18 (수)</text><text class="fine" x="50" y="151" font-size="14" font-weight="700" fill="#ff9d4d">가을 나들이</text></g></g>`,

  "pdf-tool": `
    <g class="mv m-in1"><g transform="rotate(-11 56 62)"><rect class="o" x="24" y="22" width="62" height="80" rx="2"/><rect class="g" x="33" y="32" width="44" height="30"/><path class="l fine" d="m33 58 14-13 11 9 7-6 12 10"/><path class="l" d="M34 74h42M34 86h26"/></g></g>
    <g class="mv m-in2"><g transform="rotate(8 84 122)"><rect class="o" x="54" y="82" width="62" height="80" rx="2"/><path class="l" d="M64 97h42M64 110h42M64 123h42M64 136h24"/></g></g>
    <path class="l" d="M118 62c10-9 18-11 28-9" stroke-dasharray="1 7"/><path class="l" d="M126 130c8 1 14-1 20-5" stroke-dasharray="1 7"/>
    <path class="k" d="M166 40h90v122h-90z"/><path class="o" d="M161 35h90v122h-90z"/><path class="o" d="M156 30h90v122h-90z"/><path class="w" d="M156 30h17v122h-17z"/>
    <text class="t" x="209" y="84" font-size="27" text-anchor="middle">PDF</text><path class="l fine" d="M188 102h42M188 114h42"/><text class="t fine" x="209" y="142" font-size="15" text-anchor="middle">1 / 12</text>`,

  "eval-bot": `
    <g transform="translate(-26 0)"><path class="d" d="M92 14h148a13 13 0 0 1 13 13v14a13 13 0 0 1-13 13h-2l2 13-17-13H92a13 13 0 0 1-13-13V27a13 13 0 0 1 13-13z"/>
    <text class="tp fine" x="166" y="41" font-size="19" text-anchor="middle">교육 몇 시간?</text></g>
    <path class="o" d="M42 74h172a13 13 0 0 1 13 13v68a13 13 0 0 1-13 13H60l-19 13 3-13h-2a13 13 0 0 1-13-13V87a13 13 0 0 1 13-13z"/>
    <g class="fine"><text class="t" x="42" y="113" font-size="27" letter-spacing="-1">16시간 초과</text></g>
    <g class="mv m-press"><rect class="w ns" x="42" y="127" width="108" height="31" rx="5"/><text class="tp" x="96" y="149" font-size="18" text-anchor="middle">근거 47쪽</text></g>`,

  "roster-clean": `
    <rect class="o" x="22" y="20" width="150" height="146" rx="3"/><path class="g" d="M25 20h144a3 3 0 0 1 3 3v23H22V23a3 3 0 0 1 3-3z"/>
    <g class="fine"><path class="d ns" d="M30 30h18v6H30zM67 30h32v6H67zM121 30h40v6h-40z"/></g>
    <path class="l" d="M22 70h150M22 94h150M22 118h150M22 142h150M56 20v146M110 20v146"/>
    <g class="t" font-size="15" text-anchor="middle"><text x="39" y="63.500">12</text><text x="39" y="87.500">13</text><text x="39" y="111.500">14</text><text x="39" y="135.500">15</text><text x="39" y="159.500">16</text></g>
    <path class="b fine" d="M65 55h36v6H65zM65 79h32v6H65zM65 103h36v6H65zM65 127h30v6H65zM65 151h36v6H65zM119 55h44v6h-44zM119 79h44v6h-44zM119 103h44v6h-44zM119 127h44v6h-44zM119 151h44v6h-44z"/>
    <g class="mv m-out"><g transform="rotate(-8 214 92)"><path class="w" d="M156 74h112l-7 7 7 7-7 7 7 7H156z"/><text class="tp fine" x="207" y="94.500" font-size="18" text-anchor="middle">머리글</text></g></g>
    <g class="mv m-out"><g transform="rotate(7 220 134)"><path class="w" d="M186 120h80l-7 7 7 7-7 7 7 7h-80z"/><text class="tp fine" x="221" y="140.500" font-size="18" text-anchor="middle">빈 줄</text></g></g>`
};
/* 함께 쓰는 그림 */
Object.assign(ART, {
  "list": `<rect class="k" x="62" y="22" width="156" height="150" rx="8"/><rect class="o" x="74" y="36" width="132" height="125" rx="2"/><rect class="g" x="113" y="13" width="54" height="22" rx="5"/>
    <circle class="v" cx="95" cy="64" r="9"/><circle class="v" cx="95" cy="98" r="9"/><circle class="v" cx="95" cy="132" r="9"/><path class="b" d="M113 60h42v8h-42zM113 94h36v8h-36zM113 128h42v8h-42z"/>
    <g class="mv"><path class="wl" d="m172 64 7 7 13-15M172 98l7 7 13-15M172 132l7 7 13-15"/></g>`,
  "photo": `<rect class="k" x="70" y="28" width="150" height="116" rx="3" transform="rotate(9 145 86)"/><rect class="o" x="62" y="26" width="150" height="116" rx="3" transform="rotate(3 137 84)"/>
    <g transform="rotate(-5 128 92)"><rect class="o" x="50" y="30" width="156" height="124" rx="3"/><rect x="60" y="40" width="136" height="90" fill="var(--cream)"/><circle cx="164" cy="62" r="11" fill="var(--star)" class="l" style="fill:var(--star)"/>
    <path class="g" d="M60 106c22-34 44-36 66-10 18-20 44-20 70 2v32H60z"/><path class="d" d="M60 120c40-14 90-14 136-4v14H60z"/><rect class="l" x="60" y="40" width="136" height="90"/></g>
    <g class="mv"><path class="w" d="M150 134h84l-7 12 7 12h-84z"/><text class="tp" x="187" y="151.500" font-size="14" text-anchor="middle">10월 24장</text></g>`,
  "doc": `<path class="k" d="M84 26h112v142H84z" transform="rotate(5 140 97)"/><path class="o" d="M70 16h92l30 30v124H70z"/><path class="k" d="M162 16v30h30z"/>
    <path class="g" d="M86 34h52v16H86z"/><path class="l" d="M86 70h88M86 88h88M86 106h60"/><path class="wl" d="M86 132c8-12 14-12 16-2s8 6 14-2 12-4 16 2"/>
    <g class="mv"><g transform="rotate(38 172 104)"><path class="g" d="M163 60h18v62h-18z"/><path class="w" d="M163 48h18v13h-18z"/><path class="o" d="M163 122h18l-9 19z"/></g></g>`,
  "calc": `<rect class="k" x="80" y="12" width="124" height="162" rx="11"/><rect class="o" x="92" y="25" width="100" height="40" rx="3"/><g class="mv"><text class="tw" x="184" y="55" font-size="29" text-anchor="end" letter-spacing="-1">1,248</text></g>
    <g><rect class="o" x="92" y="78" width="27" height="22" rx="4"/><rect class="o" x="128" y="78" width="27" height="22" rx="4"/><rect class="g" x="165" y="78" width="27" height="22" rx="4"/>
    <rect class="o" x="92" y="108" width="27" height="22" rx="4"/><rect class="o" x="128" y="108" width="27" height="22" rx="4"/><rect class="g" x="165" y="108" width="27" height="22" rx="4"/>
    <rect class="o" x="92" y="138" width="63" height="22" rx="4"/><rect class="d" x="165" y="138" width="27" height="22" rx="4"/></g>`,
  "horn": `<path class="k" d="M88 104h32l12 50a5 5 0 0 1-5 6h-19a6 6 0 0 1-6-5z"/><path class="d" d="M58 72h32v40H58a10 10 0 0 1-10-10V82a10 10 0 0 1 10-10z"/><path class="o" d="M90 72c36-4 62-18 84-42v124c-22-24-48-38-84-42z"/><path class="g" d="M174 26a8 8 0 0 1 8 8v116a8 8 0 0 1-16 0V34a8 8 0 0 1 8-8z"/>
    <g class="mv"><path class="wl" d="M202 92h32M198 62l28-16M198 122l28 16"/></g>`,
  "pencil": `<path class="l" d="M52 132c14-46 34-58 42-38s-14 40 6 36 24-38 40-34 2 34 22 30"/>
    <g class="mv"><g transform="rotate(38 190 92)"><path class="g" d="M180 34h20v72h-20z"/><path class="w" d="M180 24h20v13h-20z"/><path class="o" d="M180 106h20l-10 21z"/><path class="l" d="M190 37v69"/></g></g>`,
  "home": `<rect class="o" x="36" y="22" width="208" height="142" rx="8"/><path class="k" d="M44 22h192a8 8 0 0 1 8 8v16H36V30a8 8 0 0 1 8-8z"/><path class="l" d="M49 34h.1M59 34h.1M69 34h.1"/>
    <path class="g" d="M52 60h30a20 20 0 0 1 20 20v16H52zM178 60h30a20 20 0 0 1 20 20v16h-50zM52 112h30a20 20 0 0 1 20 20v16H52zM115 112h30a20 20 0 0 1 20 20v16h-50z"/><g class="mv"><path class="w" d="M115 60h30a20 20 0 0 1 20 20v16h-50z"/></g><path class="k" d="M178 112h30a20 20 0 0 1 20 20v16h-50z"/>`,
  "ask": `<rect class="o" x="36" y="22" width="208" height="142" rx="8"/><path class="k" d="M44 22h192a8 8 0 0 1 8 8v16H36V30a8 8 0 0 1 8-8z"/><path class="l" d="M49 34h.1M59 34h.1M69 34h.1"/><g class="mv"><text class="tw" x="140" y="137" font-size="84" text-anchor="middle">?</text></g>`
});
const PENCIL = `<path class="l" d="M52 132c14-46 34-58 42-38s-14 40 6 36 24-38 40-34 2 34 22 30"/>
    <g transform="rotate(38 190 92)"><path class="g" d="M180 34h20v72h-20z"/><path class="w" d="M180 24h20v13h-20z"/><path class="o" d="M180 106h20l-10 21z"/><path class="l" d="M190 37v69"/></g>`;

/* 일마다 쓰는 그림 */
const hill = (x, y, w, h, c = "g") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="var(--cream)"/><path class="${c} ns" d="M${x} ${y + h * .72}q${w * .26}-${h * .5} ${w * .52}-${h * .06}q${w * .22}-${h * .3} ${w * .48}-${h * .04}V${y + h}H${x}z"/><rect class="l" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
Object.assign(ART, {
  sheet: `<path class="k" d="M82 18h118v150H82z" transform="rotate(5 141 93)"/><path class="o" d="M66 12h118v158H66z"/>
    ${hill(76, 22, 46, 38)}${hill(128, 22, 46, 38, "v")}${hill(76, 72, 46, 38, "v")}${hill(128, 72, 46, 38)}${hill(76, 122, 46, 38)}<rect class="l" x="128" y="122" width="46" height="38" stroke-dasharray="1 6"/>
    <g class="mv m-land"><g transform="rotate(9 190 128)"><rect class="w" x="156" y="100" width="70" height="58" rx="3"/>${hill(163, 107, 56, 44, "v")}</g></g>`,
  shrink: `<rect class="l" x="40" y="18" width="184" height="144" rx="4" stroke-dasharray="2 9"/>
    <g class="mv m-small"><rect class="o" x="40" y="66" width="122" height="96" rx="3"/>${hill(49, 75, 104, 78)}</g>
    <path class="wl" d="M212 32 178 62M200 62h-22V41"/><g class="fine"><path class="w" d="M172 122h72l-7 12 7 12h-72z"/><text class="tp" x="205" y="140" font-size="17" text-anchor="middle">가볍게</text></g>`,
  qr: `<path class="k" d="M88 22h120v146H88z" transform="rotate(5 148 95)"/><path class="o" d="M72 14h128v154H72z"/>
    <path class="d ns" d="M96 34h26v26H96zM150 34h26v26h-26zM96 88h26v26H96zM129 34h7v14h-7zM136 55h7v13h-7zM129 74h14v7h-14zM150 67h13v7h-13zM169 74h7v14h-7zM129 94h7v20h-7zM143 88h13v7h-13zM163 95h13v7h-13zM150 107h20v7h-20zM102 67h14v7h-14zM96 78h7v6h-7z"/><path class="o ns" d="M101 39h16v16h-16zM155 39h16v16h-16zM101 93h16v16h-16z"/><path class="d ns" d="M105 43h8v8h-8zM159 43h8v8h-8zM105 97h8v8h-8z"/>
    <g class="mv m-scan"><path class="wl" style="stroke-width:calc(var(--sw)*1.7)" d="M84 42V24h18M170 24h18v18M188 106v18h-18M102 124H84v-18"/></g><path class="b" d="M96 140h80v8H96z"/>`,
  tag: `<g transform="rotate(9 190 90)"><path class="g" d="M176 6h12l14 48h-12zM216 6h-12l-14 48h12z"/><rect class="k" x="150" y="58" width="92" height="104" rx="8"/></g>
    <path class="g" d="M78 2h15l24 50h-15zM144 2h-15l-24 50h15z"/><rect class="d" x="102" y="46" width="18" height="13" rx="3"/>
    <rect class="o" x="48" y="58" width="126" height="110" rx="9"/><path class="v" d="M48 82V67a9 9 0 0 1 9-9h108a9 9 0 0 1 9 9v15z"/>
    <g class="mv m-press"><rect class="w ns" x="64" y="96" width="94" height="36" rx="5"/><text class="tp" x="111" y="122" font-size="24" text-anchor="middle" letter-spacing="2">이름</text></g><path class="b" d="M80 144h62v8H80z"/>`,
  "bet": `<rect class="o" x="40" y="16" width="168" height="152" rx="5"/><path class="l" d="M66 48v84M104 48v84M142 48v84M180 48v84M66 66h38M142 60h38M104 82h38M66 100h38M142 98h38M104 118h38"/>
    <circle class="v" cx="66" cy="36" r="9"/><circle class="v" cx="142" cy="36" r="9"/><circle class="v" cx="180" cy="36" r="9"/><circle cx="104" cy="36" r="11" class="l" style="fill:var(--star)"/>
    <path class="wl" stroke-width="6" d="M104 48v18H66v34h38v18h38v18"/><path class="b" d="M54 142h24v12H54zM92 142h24v12H92zM168 142h24v12h-24z"/>
    <g class="mv m-press"><g transform="rotate(-5 190 146)"><path class="w" d="M130 130h122l-8 13 8 13H130z"/><text class="tp" x="184" y="150" font-size="19" text-anchor="middle">커피 당첨!</text></g></g>`,
  lots: `<g transform="rotate(-13 96 60)"><rect class="o" x="66" y="26" width="58" height="76" rx="4"/><path class="b" d="M77 40h36v7H77z"/></g><g transform="rotate(16 190 66)"><rect class="o" x="164" y="42" width="52" height="66" rx="4"/><path class="b" d="M173 54h32v7h-32z"/></g>
    <g class="mv m-up"><g transform="rotate(4 144 54)"><rect class="w" x="102" y="14" width="80" height="92" rx="4"/><text class="tp" x="142" y="54" font-size="29" text-anchor="middle">당첨</text></g></g>
    <path class="k" d="M62 94h154l-8 74H70z"/><path class="g" d="M52 80h174v20H52z"/><path class="o" d="m139 110 6.500 13.500 14.500 2-10.500 10.300 2.500 14.700-13-7-13 7 2.500-14.700L118 125.500l14.500-2z"/>`,
  cert: `<rect class="k" x="42" y="26" width="188" height="134" rx="3" transform="rotate(4 136 93)"/><rect class="o" x="34" y="22" width="188" height="136" rx="3"/><rect class="l" x="44" y="32" width="168" height="116" rx="2" style="stroke:var(--leaf)"/>
    <text class="t" x="128" y="76" font-size="32" text-anchor="middle" letter-spacing="14">상장</text><path class="b" d="M66 92h96v8H66zM66 108h84v8H66zM66 124h62v8H66z"/>
    <g class="mv m-press"><path class="w" d="m182 134-12 38 15-7 9 13 7-40zM206 134l14 37-16-5-8 14-8-42z"/><circle class="w" cx="194" cy="122" r="24"/><circle class="o" cx="194" cy="122" r="13"/></g>`
});
/* 있는 그림에서 글자나 표시만 바꾼 것 */
const screen = x => `<path class="k" d="M112 146h36l7 21h-50z"/><path class="l" d="M88 167h84"/><rect class="k" x="30" y="16" width="200" height="132" rx="9"/><rect class="o" x="39" y="25" width="182" height="106" rx="3"/>${x}`;
const clip = x => `<rect class="k" x="62" y="22" width="156" height="150" rx="8"/><rect class="o" x="74" y="36" width="132" height="125" rx="2"/><rect class="g" x="113" y="13" width="54" height="22" rx="5"/>
    <circle class="v" cx="95" cy="64" r="9"/><circle class="v" cx="95" cy="98" r="9"/><circle class="v" cx="95" cy="132" r="9"/><path class="b" d="M113 60h42v8h-42zM113 94h36v8h-36zM113 128h42v8h-42z"/><g class="mv m-press">${x}</g>`;
const calcOf = (s, size = 26) => ART.calc.replace(/font-size="29"/, `font-size="${size}"`).replace("1,248", s);
const photoOf = s => ART.photo.replace("10월 24장", s);
/* 작을 때는 안 읽히는 글 대신 줄로 */
ART["eval-bot"] = ART["eval-bot"].replace("교육 몇 시간?</text>", '교육 몇 시간?</text></g><path class="mo ns" fill="#fff" d="M104 28h122v12H104z"/><g>').replace('<g class="mv m-press">', '<path class="b mo" d="M44 90h146v11H44zM44 108h104v9H44z"/><g class="mv m-press">');
const talkOf = (ask, ans, tag) => ART["eval-bot"].replace("교육 몇 시간?", ask).replace("16시간 초과", ans).replace("근거 47쪽", tag);
Object.assign(ART, {
  timer: screen(`<g class="tw" font-size="58" letter-spacing="-2" text-anchor="middle"><text class="mv n1" x="130" y="93">10:00</text><text class="mv n2" x="130" y="93">09:59</text></g><path class="b" d="M58 108h144v9H58z"/><path class="g ns" d="M58 108h96v9H58z"/>`),
  words: screen(`<text class="t" x="130" y="58" font-size="15" text-anchor="middle">여기 앉으세요</text><g class="mv m-press"><text class="tw" x="130" y="104" font-size="35" text-anchor="middle" letter-spacing="-2">앉으세요</text></g>`),
  today: screen(`<path class="g" d="M42 25h176a3 3 0 0 1 3 3v24H39V28a3 3 0 0 1 3-3z"/><text class="t" x="130" y="46" font-size="17" text-anchor="middle">오늘 일정</text><g class="t" font-size="16"><text x="53" y="77">10시</text><text x="53" y="121">3시</text></g><path class="b" d="M96 66h92v9H96zM96 110h74v9H96z"/><g class="mv m-press"><rect class="w ns" x="46" y="82" width="168" height="21" rx="3"/><text class="tp" x="53" y="98" font-size="16">2시</text><path d="M96 88h84v9H96z" fill="#fff"/></g>`),
  same: clip(`<rect class="wl" x="80" y="48" width="120" height="32" rx="14"/><rect class="wl" x="80" y="116" width="120" height="32" rx="14"/><path class="wl" d="M172 80v36"/>`),
  mask: clip(`<path class="w" d="M110 54h72v20h-72zM110 88h60v20h-60zM110 122h72v20h-72z"/><g class="tp" font-size="19" letter-spacing="2"><text x="118" y="74">＊＊</text><text x="118" y="108">＊</text><text x="118" y="142">＊＊</text></g>`),
  differ: clip(`<path class="wl" style="stroke-width:calc(var(--sw)*1.500)" d="M173 64h20M183 54v20M173 98h20M173 132h20M183 122v20"/>`),
  age: calcOf("만 78세", 25), won: calcOf("백만 원", 26), days: calcOf("D-12"), letters: calcOf("320자"), left: calcOf("68%"), heads: calcOf("152명"),
  jpg: photoOf("JPG로"), rename: photoOf("01·02·03"),
  polish: talkOf("이 말 어색해?", "안내드립니다", "공문 말투로"), promo: talkOf("홍보 글 써 줘", "봄 나들이!", "초안 3개"), easy: talkOf("쉽게 바꿔 줘", "2시에 오세요", "쉬운 말로"), talk: talkOf("(녹음 32분)", "회의 요약", "할 일 4가지"), rules: talkOf("연차 며칠이야?", "15일", "법 제60조"),
  book: `<rect class="k" x="58" y="34" width="166" height="136" rx="8"/><rect class="o" x="50" y="26" width="166" height="136" rx="8"/><path class="g" d="M58 26h150a8 8 0 0 1 8 8v22H50V34a8 8 0 0 1 8-8z"/><path class="l" d="M84 16v20M182 16v20M50 91h166M50 126h166M91 56v106M133 56v106M174 56v106"/><g class="mv m-press"><rect class="w" x="133" y="91" width="41" height="35"/><path d="m145 108 6 7 12-13" fill="none" stroke="#fff"/></g>`,
  dots: `<rect class="o" x="42" y="46" width="196" height="94" rx="14"/><circle class="v" cx="88" cy="93" r="15"/><circle class="g" cx="140" cy="93" r="15"/><circle class="w" cx="192" cy="93" r="15"/>`
});


const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const has = (o, k) => typeof k === "string" && Object.hasOwn(o, k);

/* 그림이 없는 도구: 아이콘을 화면·종이·판때기에 크게 얹은 기본 그림 */
function basicArt(t) {
  const k = [...String(t.id)].reduce((n, c) => n * 31 + c.charCodeAt(0) >>> 0, 7) % 3;
  const base = [
    `<rect class="o" x="42" y="24" width="190" height="138" rx="8"/><path class="k" d="M50 24h174a8 8 0 0 1 8 8v14H42V32a8 8 0 0 1 8-8z"/><path class="l" d="M54 35h.1M64 35h.1M74 35h.1"/><path class="l fine" d="M152 82h58M152 100h58M152 118h34"/>`,
    `<path class="k" d="M88 30h116v138H88z" transform="rotate(6 146 99)"/><path class="o" d="M72 18h98l30 30v122H72z"/><path class="k" d="M170 18v30h30z"/><path class="l fine" d="M90 136h92M90 151h58"/>`,
    `<rect class="o" x="58" y="28" width="160" height="138" rx="6"/><path class="k" d="M112 18h52v22h-52z"/><path class="l fine" d="M154 84h46M154 102h46M154 120h28"/>`
  ][k];
  const [x, y, s] = [[62, 66, 72], [92, 50, 74], [74, 68, 66]][k];
  const mark = has(ICONS, t.icon)
    ? `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 24 24" style="position:static" class="wl">${ICONS[t.icon]}</svg>`
    : `<text x="${x + s / 2}" y="${y + s * .82}" font-size="${s * .8}" text-anchor="middle">${esc(t.icon || "🧰")}</text>`;
  const [cx, cy] = [[137, 105], [131, 106], [138, 104]][k];
  return base + `<g class="mv m-press"><g class="mark" style="--dx:${cx - x - s / 2}px;--dy:${cy - y - s / 2}px">${mark}</g></g>`;
}
let artNo = 0;
/* 그림 안쪽 SVG. clipPath id가 겹치지 않게 번호를 붙임 */
function artOf(t) { const n = "ph" + ++artNo; return (has(ART, t.art) ? ART[t.art] : basicArt(t)).replace('id="ph"', `id="${n}"`).replace("url(#ph)", `url(#${n})`); }

/* 꾸미기 화면의 그림 고르기에 나오는 이름 */
const ART_NAMES = { "meal-queue":"번호 안내판", "photo-stamp":"날짜 찍힌 사진", "pdf-tool":"PDF", "eval-bot":"묻고 답하기", rules:"규정 찾기", "roster-clean":"명부 정리",
  photo:"사진 묶음", sheet:"사진 모음", shrink:"용량 줄이기", jpg:"사진 바꾸기", list:"명단", same:"겹친 것 찾기", differ:"달라진 것", mask:"가리기", doc:"문서 쓰기", polish:"말 다듬기", easy:"쉬운 말", cert:"상장", tag:"이름표", qr:"QR코드",
  calc:"계산기", age:"나이", won:"금액", days:"남은 날", heads:"사람 수", timer:"타이머", words:"큰 글씨", today:"오늘 일정", lots:"추첨", bet:"사다리 타기", char:"캐릭터", book:"예약 달력", horn:"알리기", home:"여러 도구" };
const ICON_NAMES = { calendar:"달력", clock:"시계", users:"사람들", heart:"하트", book:"책", check:"점검표", calc:"계산기", pen:"연필", mail:"편지", horn:"확성기", gift:"선물", truck:"배달차", pin:"장소", music:"음악", utensils:"식사", camera:"사진기", files:"서류", table:"표", chat:"말풍선", bot:"로봇", monitor:"모니터", link:"연결" };
const COLORS = { lime:"연두", leaf:"잎색", mint:"민트", pale:"연한 풀색", moss:"이끼색", stone:"모래색", blush:"살구색", wheat:"밀색" };
const STATUS = { on:"보임", soon:"준비 중", hidden:"숨김" };
const PRIVACY_KEYS = { local:"내 기기에서만", online:"인터넷으로 보냄", ai:"AI로 보냄", check:"확인 전" };
const DEFAULT_REPORTS = ["화면이 안 열려요", "버튼이 안 눌려요", "결과가 이상해요"];
const BIG_MAX = 9;                     /* 보여 줄 도구가 이 수를 넘으면(열 개부터) 위에 카테고리 단추가 생긴다 */
const CAT_MAX = 12;                    /* 한 카테고리에 이보다 많으면 나누라고 알려 준다 */
const LIMIT = { task: 40, name: 30, desc: 300, cat: 12, step: 200, keywords: 300, steps: 15, label: 20, report: 40, href: 1000, tools: 200, cats: 30 };   /* name·report 는 의견함(Code.gs)이 받는 길이와 같게 */

/* ───── 주소 검사: https 이거나 우리 도구함 안의 파일만 ───── */
const SITE_FILE = /^(?:[\w가-힣-]+\/)*[\w가-힣-]+\.html(?:[?#][^\s<>"'\\]*)?$/;
const SHORT = /(^|\.)(bit\.ly|tinyurl\.com|t\.co|goo\.gl|url\.kr|me2\.do|han\.gl|buly\.kr|vo\.la|is\.gd|c11\.kr|abit\.ly|lrl\.kr|zrr\.kr)$/i;
function checkLink(raw) {
  const s = String(raw ?? "").trim(), bad = (why, fix) => ({ ok: false, why, fix });
  if (!s) return bad("주소가 없어요. 도구를 연 화면 맨 위의 주소를 복사해 붙여 넣어 주세요.");
  if (SITE_FILE.test(s)) return { ok: true, site: true, href: s, host: "우리 도구함 안" };
  if (/^([a-z]:[\\/]|\\\\|file:)/i.test(s)) return bad("내 컴퓨터 안의 파일 주소예요. 다른 직원은 열 수 없어요.");
  if (/\s/.test(s)) return bad("주소 가운데에 빈칸이 있어요. 주소만 다시 복사해 주세요.");
  if (/^http:\/\//i.test(s)) return bad("http:// 주소는 안전하지 않아서 쓸 수 없어요. https:// 로 시작해야 해요.", s.replace(/^http:/i, "https:"));
  if (/^[\w가-힣-]+(\.[\w가-힣-]+)+([/?#].*)?$/.test(s)) return bad("주소 앞에 https:// 가 빠졌어요.", "https://" + s);
  let u; try { u = new URL(s); } catch { return bad("주소 모양이 아니에요. https:// 로 시작하는 주소를 넣어 주세요."); }
  if (u.protocol !== "https:") return bad("https:// 로 시작하는 주소만 쓸 수 있어요.");
  if (u.username || u.password) return bad("주소 앞부분에 @ 가 있어요. 보이는 곳과 다른 곳으로 가는 주소라 쓸 수 없어요.");
  if (!u.hostname.includes(".")) return bad("주소 모양이 아니에요. 다시 복사해 주세요.");
  return { ok: true, href: u.href, host: u.hostname };
}

const same = s => String(s ?? "").toLowerCase().replace(/\s/g, "");
const TAKEN = ["전체", "그밖에"];      /* 직원 화면이 이미 쓰는 단추 이름 */
/* 카테고리 이름으로 쓸 수 없는 까닭. 쓸 수 있으면 "" */
function catWhy(name, others = []) {
  const n = String(name ?? "").trim();
  if (!n) return "카테고리 이름을 적어 주세요.";
  if (n.length > LIMIT.cat) return `카테고리 이름은 ${LIMIT.cat}자까지예요.`;
  if (TAKEN.includes(same(n))) return `‘${n}’ 단추가 직원 화면에 이미 있어요. 다른 이름을 적어 주세요.`;
  if (others.some(o => same(o) === same(n))) return `‘${n}’ 카테고리가 이미 있어요. 다른 이름을 적어 주세요.`;
  return "";
}

/* ───── 화면에 쓰기 전에 한 번 거르기: 모양이 틀린 것은 버리고, 위험한 주소는 단추를 없앤다 ───── */
const str = (v, n) => typeof v === "string" ? v.slice(0, n) : "";
const arr = v => Array.isArray(v) ? v : [];
function readList(raw) {
  const cats = Object.create(null), order = []; for (const c of arr(raw?.categories)) { const n = str(c?.name, 40).trim(); if (n && !has(cats, n) && !TAKEN.includes(same(n))) order.push(n), cats[n] = { color: has(COLORS, c.color) ? c.color : "lime", art: has(ART, c.art) ? c.art : "" }; }
  const ids = new Set(), tools = [];
  for (const t of arr(raw?.tools)) {
    if (!t || typeof t !== "object" || !/^[\w-]{1,60}$/.test(t.id) || ids.has(t.id)) continue;
    ids.add(t.id);
    const links = arr(t.links).flatMap(l => { const c = checkLink(l?.href); return c.ok ? [{ label: str(l.label, 40) || "열기", href: c.href, primary: !!l.primary, pin: !!l.pin }] : []; });
    let status = has(STATUS, t.status) ? t.status : "on";
    if (status === "on" && !links.length) status = "soon";          /* 열 곳이 없는 도구는 '준비 중'으로 */
    const steps = arr(t.steps).map(x => str(x, 400)).filter(Boolean), name = str(t.name, 80) || str(t.task, 80) || "이름 없는 도구";
    tools.push({ id: t.id, status, task: str(t.task, 80), name, cat: str(t.cat, 40).trim(), cat2: str(t.cat2, 40).trim(), privacy: has(PRIVACY_KEYS, t.privacy) ? t.privacy : "check",
      art: has(ART, t.art) ? t.art : "", icon: str(t.icon, 20), added: /^\d{4}-\d\d-\d\d$/.test(t.added) ? t.added : "", desc: str(t.desc, 600), keywords: str(t.keywords, 600),
      badges: arr(t.badges).map(b => ({ i: str(b?.i, 20), t: str(b?.t, 60) })), steps: steps.length ? steps : null, links: status === "on" ? links : [],
      reports: arr(t.reports).map(x => str(x, LIMIT.report)).filter(Boolean).slice(0, 3) });
  }
  return { cats, order, tools };   /* order: 카테고리 순서. 숫자로 된 이름(2027)도 적은 순서대로 */
}

/* 깨진 항목을 골라내어 고칠 수 있는 모양으로. 모르는 칸은 그대로 둔다. lost: 읽지 못해 뺀 항목 수 */
function tidy(raw) {
  let lost = 0; const ids = new Set(), obj = x => x && typeof x === "object" && !Array.isArray(x), text = (o, ks) => ks.forEach(k => { if (k in o && typeof o[k] !== "string") { if (o[k] != null) lost++; delete o[k]; } });
  const list = JSON.parse(JSON.stringify({ ...(obj(raw) ? raw : {}), categories: arr(raw?.categories), tools: arr(raw?.tools) }));
  list.categories = list.categories.filter(c => obj(c) && typeof c.name === "string" && c.name.trim() ? true : (lost++, false));
  list.tools = list.tools.filter(t => { if (!obj(t) || typeof t.id !== "string" || !/^[\w-]{1,60}$/.test(t.id) || ids.has(t.id)) { lost++; return false; } ids.add(t.id);
    text(t, ["task", "name", "cat", "cat2", "privacy", "art", "icon", "added", "desc", "keywords"]); if (!has(STATUS, t.status)) t.status = "on";
    if (!Array.isArray(t.links)) t.links = []; t.links = t.links.filter(l => obj(l) ? true : (lost++, false)); t.links.forEach(l => text(l, ["label", "href"]));
    for (const k of ["steps", "reports"]) if (k in t && !Array.isArray(t[k])) delete t[k]; else if (t[k]) t[k] = t[k].filter(x => typeof x === "string");
    return true; });
  return { list, lost };
}

/* ───── 쉬운 말 검사. stop: 고쳐야 저장 / check: 보고 넘어가도 됨 / note: 알아 두기 ───── */
const PRIVATE = /(^|\D)\d{6}\s?[-–]\s?[1-8]\d{0,6}(?!\d)|(^|\D)01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}(?!\d)/;
/* 겉으로 보이지 않게 끼워 넣은 값. 꾸미기 화면에서는 생기지 않고, 누가 파일을 직접 고쳤을 때만 있다 */
const sneaky = o => o && typeof o === "object" ? has(o, "__proto__") || Object.values(o).some(sneaky) : false;
function validate(raw) {
  const out = [], add = (level, msg, o = {}) => out.push({ level, msg, ...o });
  const cats = arr(raw?.categories).filter(Boolean), tools = arr(raw?.tools).filter(Boolean), names = new Set(), seen = { name: {}, task: {}, href: {}, id: {} };
  if (sneaky(raw)) add("stop", "목록 안에 숨겨 넣은 값이 있어요. 이 파일은 쓰지 말고 꾸미기 화면에서 다시 저장해 주세요.");
  if (tools.length > LIMIT.tools || cats.length > LIMIT.cats) add("stop", `도구는 ${LIMIT.tools}개, 카테고리는 ${LIMIT.cats}개까지예요.`);
  for (const c of cats) {
    const n = String(c?.name ?? "").trim();
    if (!n) add("stop", "이름 없는 카테고리가 있어요.", { cat: c?.name });
    else if (names.has(same(n))) add("stop", `‘${n}’ 카테고리가 두 개예요.`, { cat: n });
    else { const why = catWhy(n); if (why) add("stop", why, { cat: n }); if (PRIVATE.test(n)) add("stop", "카테고리 이름에 전화번호처럼 보이는 숫자가 있어요.", { cat: n }); }
    names.add(same(n));
  }
  for (const t of tools) {
    const who = String(t.task || t.name || "새 도구").trim(), at = field => ({ tool: t.id, field, who }), live = t.status !== "hidden";
    if (seen.id[t.id]) add("stop", `‘${who}’의 안쪽 이름표가 다른 도구와 같아요. Claude에게 알려 주세요.`, at("name")); seen.id[t.id] = 1;
    if (!String(t.task ?? "").trim()) add("stop", "할 일 이름이 비어 있어요.", at("task"));
    else { if (t.task.length > LIMIT.task) add("stop", `할 일 이름이 너무 길어요. ${LIMIT.task}자까지예요.`, at("task")); else if (t.task.length > 16) add("check", "할 일 이름이 길어서 휴대폰에서 세 줄이 될 수 있어요. 16자 안쪽이 좋아요.", at("task"));
      if (live && seen.task[same(t.task)]) add("check", `할 일 이름이 ‘${seen.task[same(t.task)]}’ 도구와 같아요. 직원이 헷갈릴 수 있어요.`, at("task")); if (live) seen.task[same(t.task)] = t.name || who; }
    if (!String(t.name ?? "").trim()) add("stop", "도구 이름이 비어 있어요.", at("name"));
    else { if (t.name.length > LIMIT.name) add("stop", `도구 이름이 너무 길어요. ${LIMIT.name}자까지예요.`, at("name"));
      if (seen.name[same(t.name)]) add("stop", "같은 이름의 도구가 이미 있어요. 고장 신고가 섞이니 다르게 지어 주세요.", at("name")); seen.name[same(t.name)] = 1; }
    if (!names.has(same(t.cat)) || !String(t.cat ?? "").trim()) add("stop", "카테고리를 골라 주세요.", at("cat"));
    arr(t.links).forEach((l, i) => {
      const f = i ? "link" + i : "href", c = checkLink(l?.href), empty = !String(l?.href ?? "").trim();
      if (!c.ok) { if (!(empty && t.status !== "on")) add("stop", (i ? `‘${l?.label || "둘째 단추"}’ ` : "") + c.why, { ...at(f), fix: c.fix }); return; }
      if (i && !String(l.label ?? "").trim()) add("stop", "둘째 단추에 이름을 적어 주세요.", at(f));
      if (c.site) return;
      const u = new URL(c.href);
      if (SHORT.test(c.host)) add("check", "줄인 주소라 어디로 가는지 보이지 않아요. 열어 본 뒤 원래 주소를 넣어 주세요.", at(f));
      if (/(^|\.)xn--/.test(c.host)) add("check", "비슷하게 생긴 글자로 만든 주소일 수 있어요. 맞는 곳인지 꼭 열어 보세요.", at(f));
      if (/^[\d.]+$/.test(c.host)) add("check", "숫자로 된 주소예요. 믿을 수 있는 곳인지 확인해 주세요.", at(f));
      if (/[?&#](pw|pass|password|passwd|token|key|apikey|api_key|secret|pwd|access[_-]?token|id_token|auth|auth[_-]?token|session|sessionid|client_secret)=/i.test(c.href)) add("stop", "주소에 비밀번호나 열쇠 같은 값이 들어 있어요. 이 화면은 누구나 볼 수 있어서 넣으면 안 돼요.", at(f));
      if (/^(docs|drive|sheets|forms)\.google\.com$/.test(c.host)) add("check", "구글 문서 주소예요. ‘링크가 있는 누구나’로 공유했다면 복지관 밖 사람도 열 수 있어요.", at(f));
      if (!i && t.privacy === "local") add("check", "밖에 있는 사이트인데 ‘내 기기에서만’으로 되어 있어요. 확실하지 않으면 ‘확인 전’으로 두세요.", at("privacy"));
      if (!i && live) { if (seen.href[u.href]) add("check", `‘${seen.href[u.href]}’ 도구와 같은 주소예요.`, at(f)); seen.href[u.href] = t.name || who; }
    });
    if (String(t.cat2 ?? "").trim() && !names.has(same(t.cat2))) add("stop", "둘째 카테고리가 목록에 없어요. 다시 골라 주세요.", at("cat2"));
    else if (t.cat2 && same(t.cat2) === same(t.cat)) add("stop", "둘째 카테고리가 첫째와 같아요. 다른 것을 고르거나 ‘없음’으로 두세요.", at("cat2"));
    if (!has(STATUS, t.status)) add("stop", "직원에게 보일지 정하지 않았어요.", at("status"));
    for (const [k, w] of [["desc", "설명"], ["keywords", "찾을 때 쓸 말"]]) if (String(t[k] ?? "").length > LIMIT[k]) add("stop", `${w}이 너무 길어요. ${LIMIT[k]}자까지예요.`, at(k));
    if (arr(t.steps).length > LIMIT.steps) add("stop", `사용법은 ${LIMIT.steps}줄까지예요.`, at("steps"));
    if (arr(t.steps).some(x => String(x).length > LIMIT.step)) add("stop", `사용법 한 줄은 ${LIMIT.step}자까지예요. 두 줄로 나눠 주세요.`, at("steps"));
    if (arr(t.reports).length > 3) add("stop", "고장 카드 말은 세 개까지예요.", at("reports"));
    arr(t.links).forEach((l, i) => { if (String(l?.label ?? "").length > LIMIT.label) add("stop", `단추 이름은 ${LIMIT.label}자까지예요.`, at(i ? "link" + i : "href")); });
    if (arr(t.links).length > 3 || arr(t.badges).length > 6) add("stop", "단추나 표시가 너무 많아요.", at("href"));
    if (t.status === "on" && !arr(t.links).length) add("stop", "주소가 없어요. 아직 없으면 ‘준비 중’으로 두세요.", at("href"));
    if (t.status === "on" && !["local", "online", "ai"].includes(t.privacy)) add("check", "개인정보 표시가 ‘확인 전’이에요.", at("privacy"));
    if (PRIVATE.test([t.task, t.name, t.desc, t.keywords, ...arr(t.steps), ...arr(t.reports), ...arr(t.links).map(l => l?.label), ...arr(t.badges).map(b => b?.t)].join("\n"))) add("stop", "휴대폰 번호나 주민등록번호처럼 보이는 숫자가 있어요. 이 화면은 누구나 볼 수 있으니 지워 주세요.", at("desc"));
    if (arr(t.reports).some(x => String(x).length > LIMIT.report)) add("stop", `고장 카드 말은 ${LIMIT.report}자까지예요.`, at("reports"));
  }
  const n = {}; for (const t of tools) if (t.status !== "hidden") for (const c of new Set([same(t.cat), same(t.cat2)].filter(Boolean))) n[c] = (n[c] || 0) + 1;
  const live = tools.filter(t => t.status !== "hidden").length, used = cats.filter(c => n[same(c.name)]), lone = used.filter(c => n[same(c.name)] === 1).map(c => c.name);
  const empty = cats.filter(c => String(c?.name ?? "").trim() && !n[same(c.name)]).map(c => c.name);
  if (empty.length) add("note", `아직 도구가 없는 카테고리: ${empty.join(", ")}. 직원 화면에는 안 보여요.`);
  if (live > BIG_MAX && lone.length) add("note", `도구가 하나뿐인 카테고리: ${lone.join(", ")}. 두 개가 될 때까지 직원 화면에서는 ‘그 밖에’에 모여요.`);
  for (const c of used) if (n[same(c.name)] > CAT_MAX) add("note", `‘${c.name}’에 도구가 ${n[same(c.name)]}개예요. ${CAT_MAX}개가 넘으면 둘로 나누는 것이 찾기 쉬워요.`, { cat: c.name, tip: true });
  if (used.length > 8) add("note", `카테고리가 ${used.length}개예요. 여덟 개가 넘으면 비슷한 것을 합쳐 보세요.`, { tip: true });
  return out;
}

/* ───── 무엇이 바뀌었나 (쉬운 말) ───── */
function changes(a, b) {
  const out = [], A = new Map(arr(a?.tools).map(t => [t.id, t])), B = new Map(arr(b?.tools).map(t => [t.id, t])), J = JSON.stringify;
  const title = t => t.task || t.name || "이름 없는 도구", hrefs = t => arr(t.links).map(l => String(l.href ?? "").trim()).filter(Boolean);
  const ca = arr(a?.categories), cb = arr(b?.categories), na = ca.map(c => c.name), nb = cb.map(c => c.name);
  const ren = new Map(); nb.forEach((n, i) => { if (!na.includes(n) && na[i] !== undefined && !nb.includes(na[i])) ren.set(na[i], n); });   /* 같은 자리에서 이름만 바뀐 카테고리 */
  const now = n => ren.get(n) ?? n;
  for (const [id, t] of B) if (!A.has(id)) out.push({ kind: "더함", text: `${title(t)} (${t.name}, 카테고리 ${[t.cat, t.cat2].filter(Boolean).join(", ")}, 개인정보 ‘${PRIVACY_KEYS[t.privacy] || "확인 전"}’${t.status === "on" ? "" : ", " + (STATUS[t.status] || "상태 없음")})`, links: hrefs(t), tool: id });
  for (const [id, t] of A) if (!B.has(id)) out.push({ kind: "지움", text: `${title(t)} (${t.name})`, links: [], tool: id });
  const F = { task: "할 일 이름", name: "도구 이름", cat: "카테고리", cat2: "둘째 카테고리", desc: "설명", keywords: "찾을 때 쓸 말", added: "넣은 날짜" };
  for (const [id, t] of B) {
    const o = A.get(id); if (!o || J(o) === J(t)) continue;
    const parts = []; const before = hrefs(o), fresh = hrefs(t).filter(h => !before.includes(h));
    for (const k in F) if ((k === "cat" || k === "cat2" ? now(o[k] ?? "") : o[k] ?? "") !== (t[k] ?? "")) parts.push(k === "desc" || k === "keywords" ? F[k] : `${F[k]} ‘${o[k] ?? ""}’ → ‘${t[k] ?? ""}’`);
    if ((o.status || "on") !== (t.status || "on")) parts.push(`${STATUS[o.status || "on"]} → ${STATUS[t.status || "on"]}`);
    if (o.privacy !== t.privacy) parts.push(`개인정보 ‘${PRIVACY_KEYS[o.privacy] || "확인 전"}’ → ‘${PRIVACY_KEYS[t.privacy] || "확인 전"}’`);
    if (o.art !== t.art || o.icon !== t.icon) parts.push("그림");
    if (J(o.links) !== J(t.links)) parts.push(fresh.length ? "주소" : "단추");
    if (J(o.steps ?? []) !== J(t.steps ?? [])) parts.push("사용법"); if (J(o.reports ?? []) !== J(t.reports ?? [])) parts.push("고장 카드 말");
    if (!parts.length && ren.size && J({ ...o, cat: now(o.cat), cat2: now(o.cat2) }) === J({ ...t, cat: t.cat, cat2: t.cat2 })) continue;   /* 카테고리 이름만 따라 바뀐 도구 */
    out.push({ kind: "고침", text: `${title(t)}: ${parts.join(", ") || "그 밖의 내용"}`, links: fresh, tool: id });
  }
  ren.forEach((n, o) => out.push({ kind: "고침", text: `카테고리 이름 ‘${o}’ → ‘${n}’`, links: [] }));
  nb.filter(n => !na.includes(n) && ![...ren.values()].includes(n)).forEach(n => out.push({ kind: "더함", text: `카테고리 ‘${n}’`, links: [] }));
  na.filter(n => !nb.includes(n) && !ren.has(n)).forEach(n => out.push({ kind: "지움", text: `카테고리 ‘${n}’`, links: [] }));
  const keep = (x, y) => J(x.filter(n => y.includes(n))) !== J(y.filter(n => x.includes(n)));
  if (keep(na.map(now), nb)) out.push({ kind: "순서", text: `카테고리: ${nb.join(" · ")}`, links: [] });
  for (const c of cb) { const o = ca.find(o => now(o.name) === c.name), w = o && [(o.art || "") !== (c.art || "") && (c.art ? "그림" : "그림 빠짐"), o.color !== c.color && "색"].filter(Boolean); if (w && w.length) out.push({ kind: "고침", text: `카테고리 ‘${c.name}’: ${w.join(", ")}`, links: [] }); }
  if (keep([...A.keys()], [...B.keys()])) out.push({ kind: "순서", text: `도구: ${[...B.values()].map(title).join(" · ")}`, links: [] });
  return out;
}

/* 내용이 같은지 보는 짧은 확인 번호 (비밀 장치가 아니라 파일이 바뀌지 않았는지 보는 용도) */
function stamp(list) {
  const s = JSON.stringify([arr(list?.categories), arr(list?.tools)]); let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36).toUpperCase().padStart(8, "0").slice(-8);
}
/* tools.js 로 쓸 글. 목록은 순수한 자료(JSON)뿐이고 실행되는 코드가 없다 */
const toFile = list => "/* 업무도구함 목록. 담당자의 꾸미기 화면에서 바꿉니다. 비밀번호나 개인정보는 적지 않습니다(누구나 볼 수 있는 파일). */\nwindow.TOOLBOX =\n"
  + JSON.stringify(list, null, 2).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029") + "\n;\n";
const fromFile = text => JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));

globalThis.TB = { ICONS, ART, PENCIL, ART_NAMES, ICON_NAMES, COLORS, STATUS, PRIVACY_KEYS, DEFAULT_REPORTS, BIG_MAX, CAT_MAX, LIMIT, esc, has, artOf, basicArt, same, catWhy, checkLink, readList, tidy, validate, changes, stamp, toFile, fromFile };
})();
