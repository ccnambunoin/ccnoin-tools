/*
  쉬는 시간 게임의 소리: 효과음, 게임마다 다른 배경 노래, 마지막 사이렌.
  소리 파일을 받지 않고 그 자리에서 만들어 냅니다(모두 직접 지은 가락이라 저작권 걱정이 없어요).
  노래는 천천히 시작해서 시간이 줄수록 빨라집니다: SND.heat(0~1, 사이렌).
*/
window.SND = (() => {
  let ac = null, out = null, fx = null, mus = null, noise = null, on = false, song = null;
  const S = {}, TAU = Math.PI * 2;

  /* 소리가 나가는 길: 효과음과 노래를 따로 모아 한꺼번에 눌러 준다(여러 소리가 겹쳐도 찢어지지 않게) */
  const wire = c => {
    ac = c; out = c.createDynamicsCompressor(); out.threshold.value = -14; out.knee.value = 14; out.ratio.value = 6; out.attack.value = .003; out.release.value = .16; const g = c.createGain(); g.gain.value = .82; out.connect(g).connect(c.destination);
    fx = c.createGain(); fx.gain.value = .9; fx.connect(out); mus = c.createGain(); mus.gain.value = .34; mus.connect(out);
    noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = noise.getChannelData(0); let s = 7; for (let i = 0; i < d.length; i++) { s = s * 16807 % 2147483647; d[i] = s / 1073741823.5 - 1; } return c;
  };
  const ready = () => { if (!on || !ac && navigator.userActivation && !navigator.userActivation.hasBeenActive) return false; /* 아직 아무것도 안 눌렀으면 소리를 못 낸다 */ try { if (!ac) wire(new (window.AudioContext || window.webkitAudioContext)()); if (ac.state !== "running" && ac.resume) ac.resume(); return true; } catch { return false; } };
  S._wire = wire; /* 시험용: 소리를 파일로 뽑아 살필 때 */

  /* ── 악기 ── */
  const env = (g, t, vol, len, at = .004) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + len); };
  /* 음 하나. f1: 미끄러져 갈 높이, lp: 이보다 높은 소리는 줄인다 */
  const tone = ({ f, f1, t = ac.currentTime, len = .2, vol = .2, type = "sine", lp = 0, at, to = fx, bend = len }) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + bend); env(g, t, vol, len, at); let n = o; if (lp) { const q = ac.createBiquadFilter(); q.type = "lowpass"; q.frequency.value = lp; o.connect(q); n = q; } n.connect(g).connect(to); o.start(t); o.stop(t + len + .02); };
  /* 바람, 종이, 심벌처럼 음이 없는 소리 */
  const hiss = ({ t = ac.currentTime, len = .1, vol = .2, type = "bandpass", f = 2000, f1, q = 1, at = .002, to = fx }) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, t); if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + len); b.Q.value = q; env(g, t, vol, len, at); s.connect(b).connect(g).connect(to); s.start(t, Math.random() * .7); s.stop(t + len + .02); };
  const wood = (f, t, vol = .3, len = .3, to = fx) => { tone({ f, t, len, vol, to }); tone({ f: f * 3.93, t, len: len * .22, vol: vol * .3, to }); }; /* 실로폰 */
  const bell = (f, t, vol = .2, len = .6, to = fx) => { tone({ f, t, len, vol, to }); tone({ f: f * 2.76, t, len: len * .5, vol: vol * .32, to }); tone({ f: f * 5.4, t, len: len * .2, vol: vol * .14, to }); };
  const pluck = (f, t, vol = .22, len = .2, to = fx) => { tone({ f, t, len, vol, type: "triangle", lp: 2200, to }); tone({ f: f * 2, t, len: len * .5, vol: vol * .18, to }); };
  const thud = (t, vol = .5, f = 150, len = .16, to = fx) => tone({ f, f1: 46, t, len, vol, bend: len * .7, to });
  const clap = (t, vol = .16, to = fx) => { hiss({ t, len: .02, vol, f: 1500, to }); hiss({ t: t + .018, len: .11, vol, f: 1700, to }); };
  const hz = m => 440 * 2 ** ((m - 69) / 12);

  /* ── 효과음 ── n: 연속 몇 번째인지(높아질수록 신난다) */
  const UP = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  const FX = {
    /* 두루 쓰는 것 */
    tick: t => wood(1180, t, .16, .07), count: t => { wood(660, t, .3, .16); }, go: t => { [72, 76, 79, 84].forEach((m, i) => wood(hz(m), t + i * .05, .26, .3)); clap(t + .15, .2); },
    good: (t, n = 0) => { const k = UP[Math.min(UP.length - 1, Math.max(0, n - 1))]; wood(hz(76 + k), t, .27, .24); wood(hz(81 + k), t + .065, .27, .34); },
    bad: t => { tone({ f: 232, f1: 148, t, len: .26, vol: .15, type: "sawtooth", lp: 900 }); tone({ f: 174, f1: 104, t: t + .1, len: .3, vol: .14, type: "sawtooth", lp: 700 }); },
    win: t => { [[72, 0], [76, .1], [79, .2], [84, .3], [79, .44], [84, .54]].forEach(([m, a], i) => { bell(hz(m), t + a, .17, i > 4 ? .95 : .34); pluck(hz(m - 12), t + a, .16, .2); }); [60, 64, 67].forEach(m => tone({ f: hz(m), t: t + .54, len: .9, vol: .07, type: "triangle" })); hiss({ t: t + .54, len: .7, vol: .05, type: "highpass", f: 6000 }); },
    end: t => { [[67, 0], [64, .16], [60, .32], [55, .5]].forEach(([m, a]) => pluck(hz(m), t + a, .24, .36)); },
    boss: t => { [0, .1, .2].forEach((a, i) => tone({ f: 392 - i * 34, f1: 330 - i * 34, t: t + a, len: .1, vol: .12, type: "square", lp: 1500 })); hiss({ t, len: .3, vol: .04, f: 1200, q: 3 }); }, /* 확성기 */
    pop: t => tone({ f: 420, f1: 980, t, len: .09, vol: .22 }), rule: t => { bell(hz(83), t, .2, .3); bell(hz(88), t + .12, .2, .5); },
    /* 결재해주세요!, 도장 쾅 */
    stamp: t => { thud(t, .62, 176, .15); hiss({ t, len: .05, vol: .3, type: "lowpass", f: 1400 }); hiss({ t: t + .05, len: .09, vol: .06, f: 3800, q: .8 }); },
    /* 결재해주세요!: 도장 폭풍, 큰 묶음 도장, 황금 서류, 급한 서류 */
    storm: t => { hiss({ t, len: .34, vol: .2, f: 420, f1: 5200, q: 1.2, at: .2 }); [0, .09, .18].forEach((a, i) => thud(t + a, .34 + i * .08, 150 + i * 26, .1)); [72, 76, 79, 84, 88].forEach((m, i) => bell(hz(m), t + .24 + i * .045, .19, .5)); clap(t + .3, .22); thud(t + .3, .6, 190, .22); },
    bigstamp: t => { hiss({ t, len: .05, vol: .16, f: 900, f1: 2600, q: 1.4, at: .03 }); thud(t + .05, .85, 200, .26); hiss({ t: t + .05, len: .08, vol: .42, type: "lowpass", f: 1500 }); thud(t + .17, .26, 120, .14); [79, 84, 91].forEach((m, i) => bell(hz(m), t + .1 + i * .05, .12, .4)); },
    gold: t => { [88, 91, 95, 100, 103].forEach((m, i) => bell(hz(m), t + i * .055, .15 - i * .012, .5)); hiss({ t: t + .05, len: .3, vol: .05, type: "highpass", f: 6200, at: .08 }); },
    rush: t => { [0, .13, .26].forEach((a, i) => { tone({ f: i % 2 ? 988 : 784, t: t + a, len: .1, vol: .13, type: "square", lp: 2400 }); wood(i % 2 ? 1320 : 1046, t + a, .14, .09); }); hiss({ t: t + .4, len: .07, vol: .16, f: 2300, q: 1.2 }); },
    paper: t => { hiss({ t, len: .13, vol: .16, f: 2600, f1: 5400, q: .7, at: .03 }); hiss({ t: t + .07, len: .06, vol: .08, type: "highpass", f: 5200 }); },
    swish: t => { hiss({ t, len: .24, vol: .24, f: 900, f1: 4600, q: 1.4, at: .07 }); }, /* 반려한 서류가 휙 */
    pen: t => [0, .07, .13].forEach((a, i) => hiss({ t: t + a, len: .06, vol: .15, f: 3000 + i * 500, q: 2.5, at: .012 })),
    /* 퇴근길 */
    near: t => { hiss({ t, len: .16, vol: .17, f: 1500, f1: 520, q: 2, at: .03 }); }, coffee: t => { bell(hz(79), t, .15, .3); bell(hz(84), t + .07, .15, .3); bell(hz(91), t + .14, .13, .55); }, guard: t => { tone({ f: 620, f1: 180, t, len: .3, vol: .2, type: "triangle" }); hiss({ t, len: .22, vol: .22, type: "highpass", f: 2600 }); },
    hurt: t => { thud(t, .7, 210, .24); hiss({ t, len: .2, vol: .3, type: "lowpass", f: 1800 }); tone({ f: 330, f1: 82, t: t + .12, len: .5, vol: .15, type: "sawtooth", lp: 900 }); }, ring: t => [0, .62].forEach(b => { for (let i = 0; i < 10; i++) tone({ f: i % 2 ? 1046 : 1318, t: t + b + i * .045, len: .05, vol: .07, type: "square", lp: 2800 }); }), /* 따르릉, 따르릉 */ horn: t => [0, .17].forEach(a => { tone({ f: 415, t: t + a, len: .11, vol: .06, type: "square", lp: 1300 }); tone({ f: 523, t: t + a, len: .11, vol: .05, type: "square", lp: 1300 }); }), door: t => { bell(hz(76), t, .18, .4); bell(hz(72), t + .17, .18, .6); }, /* 다음 곳으로 */
    /* 퇴근길 마무리: 계단 톡, 샤워 쏴아, 캔 치익 딱, 캬 */
    step: t => { wood(210, t, .3, .08); hiss({ t, len: .03, vol: .07, type: "lowpass", f: 1200 }); }, shower: t => { hiss({ t, len: 1.7, vol: .16, type: "highpass", f: 2600, at: .2 }); hiss({ t, len: 1.7, vol: .1, f: 900, q: .8, at: .25 }); [.3, .52, .8, 1.02, 1.3].forEach((a, i) => tone({ f: 520 + (i * 210) % 500, f1: 900 + (i * 210) % 500, t: t + a, len: .07, vol: .12 })); },
    can: t => { hiss({ t, len: .05, vol: .3, f: 3000, q: 2 }); tone({ f: 1500, f1: 700, t, len: .04, vol: .2, type: "square", lp: 3000 }); hiss({ t: t + .05, len: .55, vol: .26, type: "highpass", f: 3800, at: .02 }); wood(520, t + .3, .34, .08); [.36, .44, .53].forEach((a, i) => tone({ f: 500 + i * 160, f1: 900 + i * 160, t: t + a, len: .05, vol: .1 })); }, ahh: t => { hiss({ t, len: .5, vol: .17, f: 1500, f1: 700, q: 1.3, at: .05 }); tone({ f: 330, f1: 240, t, len: .45, vol: .1, type: "triangle", at: .04 }); [84, 88, 91].forEach((m, i) => bell(hz(m), t + .16 + i * .06, .12, .4)); },
    /* 틀린그림찾기 */
    find: (t, n = 0) => { const k = UP[Math.min(6, Math.max(0, n - 1))]; [79, 84, 91].forEach((m, i) => bell(hz(m + k), t + i * .055, .13, .36)); },
    /* 졸지 마! */
    wake: (t, n = 0) => { const k = UP[Math.min(8, Math.max(0, n - 1))]; tone({ f: 300, f1: 1050, t, len: .12, vol: .2, type: "triangle" }); bell(hz(81 + k), t + .06, .16, .28); }, yawn: t => tone({ f: 250, f1: 168, t, len: .5, vol: .045, type: "triangle", at: .16 }), snore: t => { hiss({ t, len: .36, vol: .045, f: 260, q: 5, at: .16 }); }, bust: t => { [0, .13].forEach(a => tone({ f: 196, f1: 176, t: t + a, len: .11, vol: .16, type: "square", lp: 900 })); },
    /* 붕어빵 나왔습니다!: 반죽 치이익, 틀 철컥, 탈 때 푸쉬익 */
    sizzle: t => { hiss({ t, len: .42, vol: .17, type: "highpass", f: 4200, f1: 2600, at: .03 }); [.03, .11, .17, .26].forEach((a, i) => hiss({ t: t + a, len: .03, vol: .13, f: 3600 + (i * 830) % 1900, q: 5 })); },
    clack: t => { hiss({ t, len: .03, vol: .24, f: 2900, q: 2 }); tone({ f: 640, f1: 420, t, len: .07, vol: .14, type: "square", lp: 2400 }); hiss({ t: t + .07, len: .04, vol: .2, f: 1900, q: 2 }); thud(t + .07, .34, 190, .11); },
    fizz: t => { hiss({ t, len: .5, vol: .2, f: 2600, f1: 620, q: .8, at: .05 }); tone({ f: 300, f1: 92, t: t + .06, len: .36, vol: .14, type: "sawtooth", lp: 700 }); },
    /* 송영차 나갑니다!: 부릉, 야옹, 신호 띵동 */
    vroom: t => { [0, .05, .1, .15, .2].forEach((a, i) => tone({ f: 88 + i * 15, f1: 100 + i * 17, t: t + a, len: .065, vol: .2 - i * .022, type: "sawtooth", lp: 720 + i * 130 })); hiss({ t: t + .02, len: .24, vol: .08, type: "lowpass", f: 900, at: .04 }); },
    meow: t => { tone({ f: 620, f1: 900, t, len: .13, vol: .13, type: "sawtooth", lp: 1900, at: .03 }); tone({ f: 900, f1: 500, t: t + .1, len: .26, vol: .14, type: "sawtooth", lp: 1700, at: .03 }); },
    green: (t) => { bell(hz(84), t, .18, .34); bell(hz(79), t + .13, .18, .55); },
    /* 냠, 바삭, 꿀꺽, 삐걱 */
    munch: (t, n = 0) => { const k = (n % 2) * 40; tone({ f: 250 + k, f1: 150 + k, t, len: .07, vol: .2, type: "triangle" }); hiss({ t: t + .02, len: .05, vol: .09, type: "lowpass", f: 1300 }); },
    crunch: (t, n = 0) => { [0, .028, .06].forEach((a, i) => hiss({ t: t + a, len: .034, vol: .24 - i * .05, f: 3400 + (n % 3) * 500 - i * 700, q: 1.3 })); tone({ f: 210, f1: 120, t, len: .06, vol: .14, type: "triangle" }); },
    heart: t => { thud(t, .5, 92, .13); thud(t + .17, .36, 78, .13); }, roll: t => { for (let i = 0; i < 12; i++) hiss({ t: t + i * .05, len: .04, vol: .05 + i * .006, f: 1700, q: .8 }); }, /* 두근두근, 두구두구 */
    gulp: t => { tone({ f: 210, f1: 460, t, len: .08, vol: .22 }); tone({ f: 420, f1: 170, t: t + .09, len: .12, vol: .24 }); },
    creak: t => { [0, .05, .1, .15].forEach((a, i) => tone({ f: 300 + i * 46, f1: 340 + i * 46, t: t + a, len: .055, vol: .09, type: "sawtooth", lp: 1500 })); },
    /* 택배 뜯어라!: 글쇠마다 다른 음(누르는 대로 가락이 된다), 테이프 북, 쾅, 뽁, 손이 꼬였다 */
    tap: (t, n = 0) => { const f = hz(72 + [0, 4, 7, 12][n % 4]); wood(f, t, .3, .2); tone({ f, t, len: .09, vol: .07, type: "square", lp: 2600 }); },
    rip: (t, n = 0) => { for (let i = 0; i < 7; i++) hiss({ t: t + i * .017, len: .028, vol: .24 - i * .018, f: 1500 + i * 620 + (n % 3) * 240, q: 1.5 }); tone({ f: 180, f1: 520, t, len: .12, vol: .1, type: "sawtooth", lp: 1600 }); thud(t + .1, .34, 190, .1); },
    wham: t => { thud(t, .9, 210, .24); hiss({ t, len: .09, vol: .4, type: "lowpass", f: 1500 }); tone({ f: 96, f1: 240, t: t + .05, len: .12, vol: .2, type: "triangle" }); tone({ f: 240, f1: 120, t: t + .16, len: .12, vol: .12, type: "triangle" }); },
    bubble: (t, n = 0) => { const f = 520 + (n * 170) % 430; tone({ f, f1: f * 1.9, t, len: .045, vol: .24 }); hiss({ t: t + .006, len: .016, vol: .2, f: 3000, q: 1.6 }); },
    tangle: t => { [[0, 330, 190], [.09, 200, 300], [.18, 290, 130]].forEach(([a, f, f1]) => tone({ f, f1, t: t + a, len: .1, vol: .17, type: "triangle" })); hiss({ t, len: .05, vol: .12, f: 1200, q: 2 }); },
    /* 도시락 탑 */
    drop: t => { wood(240, t, .4, .12); thud(t, .3, 130, .1); }, fit: (t, n = 0) => { const k = UP[Math.min(UP.length - 1, Math.max(0, n - 1))]; wood(300, t, .3, .1); [0, 4, 7].forEach((m, i) => bell(hz(74 + k + m), t + .02 + i * .03, .11, .32)); }, slice: t => { hiss({ t, len: .1, vol: .2, f: 5200, f1: 2200, q: 1.2 }); wood(210, t + .02, .32, .12); },
    crash: t => { for (let i = 0; i < 9; i++) { const a = i * .075 + (i % 3) * .013; wood(170 + (i * 97) % 260, t + a, .32 - i * .02, .14); hiss({ t: t + a, len: .07, vol: .13, f: 900 + (i * 523) % 2400, q: 1 }); } thud(t + .62, .6, 130, .3); },
    /* 도시락 탑: 찰떡 타임, 바람, 국물, 왕 도시락, 황금 도시락, 새 풍경 */
    mochi: (t, n = 0) => { const k = UP[Math.min(UP.length - 1, Math.max(0, n - 1))]; tone({ f: hz(55 + k), f1: hz(67 + k), t, len: .13, vol: .26, type: "triangle" }); tone({ f: hz(79 + k), f1: hz(74 + k), t: t + .07, len: .1, vol: .14 }); thud(t, .34, 150, .09); },
    gust: t => { hiss({ t, len: .75, vol: .2, f: 480, f1: 1500, q: 2.4, at: .24 }); hiss({ t: t + .3, len: .6, vol: .13, f: 1300, f1: 560, q: 3, at: .16 }); },
    slosh: t => { [[0, 300, 520], [.13, 460, 260], [.27, 280, 480]].forEach(([a, f, f1]) => { tone({ f, f1, t: t + a, len: .13, vol: .16, at: .02 }); hiss({ t: t + a, len: .11, vol: .08, type: "lowpass", f: 900, at: .02 }); }); },
    crown: t => { [[67, 0], [67, .11], [72, .22]].forEach(([m, a], i) => { [0, 4, 7].forEach(c => tone({ f: hz(m + c), t: t + a, len: i > 1 ? .42 : .09, vol: .07, type: "sawtooth", lp: 2000, at: .01 })); thud(t + a, .26, 120, .1); }); },
    gleam: t => { [84, 88, 91, 96].forEach((m, i) => bell(hz(m), t + i * .05, .12, .4)); hiss({ t: t + .1, len: .35, vol: .04, type: "highpass", f: 7000, at: .08 }); },
    up: t => { tone({ f: 260, f1: 1040, t, len: .32, vol: .16, type: "triangle", at: .03 }); hiss({ t, len: .34, vol: .12, f: 700, f1: 4200, q: 1.2, at: .1 }); [79, 84].forEach((m, i) => bell(hz(m), t + .28 + i * .08, .13, .34)); },
    /* 졸지 마!: 각성 타임, 각성 끝, 간식 왔다, 접시, 전등 */
    jolt: t => { hiss({ t, len: .3, vol: .13, f: 600, f1: 4600, q: 1.4, at: .16 }); tone({ f: 200, f1: 1250, t, len: .28, vol: .15, type: "sawtooth", lp: 2300, at: .05 }); [76, 79, 83, 88].forEach((m, i) => bell(hz(m), t + .26 + i * .05, .16, .42)); thud(t + .26, .4, 170, .14); },
    sigh: t => { tone({ f: 540, f1: 190, t, len: .55, vol: .14, type: "triangle", at: .05 }); hiss({ t: t + .03, len: .55, vol: .09, f: 1500, f1: 420, q: 1.4, at: .14 }); },
    dingdong: t => { bell(hz(88), t, .24, .55); bell(hz(84), t + .26, .24, .8); },
    clink: t => { tone({ f: 2350, t, len: .05, vol: .12 }); bell(hz(96), t + .012, .1, .2); hiss({ t, len: .02, vol: .12, f: 4600, q: 2 }); },
    click: t => { hiss({ t, len: .022, vol: .32, f: 2500, q: 2 }); tone({ f: 900, f1: 420, t, len: .035, vol: .2, type: "square", lp: 2600 }); hiss({ t: t + .06, len: .025, vol: .24, f: 1500, q: 2 }); },
    /* 도장 쾅: 도장에 불붙음, 쪽지 와르르 */
    ignite: t => { hiss({ t, len: .42, vol: .2, f: 380, f1: 3200, q: .8, at: .14 }); tone({ f: 130, f1: 520, t, len: .34, vol: .13, type: "sawtooth", lp: 1500, at: .08 }); [.3, .37, .45, .54].forEach((a, i) => hiss({ t: t + a, len: .035, vol: .13, f: 2400 + (i * 910) % 1700, q: 5 })); [72, 76, 79, 84].forEach((m, i) => bell(hz(m), t + .3 + i * .06, .17, .4)); },
    flurry: t => { [0, .07, .13, .2, .26, .34].forEach((a, i) => hiss({ t: t + a, len: .09, vol: .15 - i * .012, f: 2300 + (i * 770) % 1900, f1: 4800, q: .8, at: .02 })); thud(t + .4, .3, 210, .09); },
    /* 틀린그림: 찰칵, 매의 눈, 반짝, 돋보기, 새 기록 */
    shutter: t => { hiss({ t, len: .018, vol: .34, f: 3400, q: 1.6 }); tone({ f: 1300, f1: 500, t, len: .03, vol: .16, type: "square", lp: 3200 }); hiss({ t: t + .055, len: .03, vol: .3, f: 1900, q: 1.8 }); thud(t + .055, .22, 210, .07); [0, .03, .06, .09, .12, .15].forEach((a, i) => tone({ f: 900 + i * 90, f1: 760 + i * 90, t: t + .13 + a, len: .02, vol: .05, type: "sawtooth", lp: 2600 })); },
    hawk: t => { tone({ f: 420, f1: 1760, t, len: .2, vol: .13, type: "sawtooth", lp: 2600, at: .03 }); hiss({ t, len: .22, vol: .1, f: 900, f1: 5200, q: 1.4, at: .1 }); [79, 84, 88].forEach((m, i) => bell(hz(m), t + .19 + i * .045, .16, .5)); [67, 72].forEach(m => tone({ f: hz(m), t: t + .19, len: .3, vol: .07, type: "sawtooth", lp: 1800, at: .01 })); thud(t + .19, .3, 130, .12); },
    shine: t => { [96, 91, 88, 93, 86, 89, 84].forEach((m, i) => bell(hz(m), t + i * .05, .11, .36)); hiss({ t, len: .42, vol: .05, type: "highpass", f: 6500, at: .06 }); bell(hz(79), t + .36, .13, .5); },
    hint: t => { tone({ f: 380, f1: 760, t, len: .16, vol: .15, type: "triangle", at: .03 }); [83, 86, 90].forEach((m, i) => bell(hz(m), t + .12 + i * .09, .12, .36)); },
    rec: t => { [0, .13].forEach(a => { tone({ f: 1660, t: t + a, len: .06, vol: .14, type: "square", lp: 3000 }); }); hiss({ t: t + .3, len: .2, vol: .09, f: 1200, f1: 3800, q: 2, at: .06 }); },
  };
  S.names = Object.keys(FX);
  /* 노래에 묻히는 작은 소리는 키운다 */
  const LOUD = { tick: 3, count: 2, pop: 3, pen: 2.6, paper: 2.6, swish: 2.2, near: 3, snore: 7, yawn: 2, stamp: 2, drop: 1.6, guard: 2, bust: 1.7, bad: 1.8, boss: 1.6, slice: 1.4, coffee: 1.4, crash: .85, sizzle: 1.8, clack: 1.7, fizz: 1.7, vroom: 1.5, meow: 1.8, green: 1.2, munch: 2.6, crunch: 2.4, gulp: 1.7, creak: 2.4, tap: 1.5, rip: 1.6, wham: 1.1, bubble: 1.9, tangle: 1.8, storm: .95, bigstamp: 1.2, gold: 1.5, rush: 1.3, mochi: 1.3, gust: 2.2, slosh: 2, crown: 1.4, gleam: 1.5, up: 1.5, jolt: 1.3, sigh: 1.7, dingdong: 1.3, clink: 1.8, click: 2.2, ignite: 1.4, flurry: 1.8, shutter: 1.8, hawk: 1.3, shine: 1.6, hint: 1.6, rec: 1.7 };
  S.play = (kind, n) => { if (on && kind === "stamp" && navigator.vibrate) try { navigator.vibrate(18); } catch { /* 진동이 없는 기기 */ } if (!FX[kind] || !ready()) return; const all = fx; try { fx = ac.createGain(); fx.gain.value = LOUD[kind] || 1; fx.connect(all); FX[kind](ac.currentTime + .004, n); } catch { /* 소리가 안 나도 게임은 된다 */ } fx = all; };

  /* ── 노래 ── 한 줄이 네 마디, 한 마디가 16분음표 열여섯 개. 숫자는 계이름(1=도, 8=높은 도, a=높은 미), 0은 쉼.
     처음부터 북이 쿵짝쿵짝, 저음은 한 옥타브씩 통통 튄다. 가락은 a a b a b 차례로 돈다 */
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], FORM = "aabab";
  const TUNE = {
    docs: { bpm: [130, 172], key: 60, lead: "wood", ch: [1, 5, 6, 4], a: ["5003005080050030", "7005007090070050", "80060080a0080060", "8060405060704000"], b: ["a0a080a050508000", "9090709050507000", "a0a080a060608000", "8080605040506080"] },
    dodge: { bpm: [142, 200], key: 57, min: true, lead: "reed", ch: [1, 6, 3, 7], a: ["1030501080503010", "6080608010806050", "3050703050705030", "7090704020407000"], b: ["8080a08050708000", "a0a08060a0a09080", "7070503070a09070", "9090704090907050"] },
    spot: { bpm: [122, 156], key: 62, min: true, lead: "pluck", ch: [1, 1, 6, 7], swing: .1, a: ["1001003050040030", "1001003050800070", "60060080a0080060", "7007009070504020"], b: ["8008007050070080", "8008009080a09080", "a00a009080060080", "9009007040709000"] },
    doze: { bpm: [124, 164], key: 65, lead: "bell", ch: [1, 4, 1, 5], a: ["3050305080503050", "4060406080604060", "3050805030508050", "2050702090705000"], b: ["8080500080805000", "8080600080806000", "a0908050a0908050", "9070502070809000"] },
    pass: { bpm: [134, 174], key: 55, lead: "wood", march: true, ch: [1, 5, 6, 4], a: ["1000101050003010", "5000505070005020", "6000606080006030", "4060806040506070"], b: ["8000808050803050", "9000909070905070", "a000a0a080a06080", "8060406040608000"] },
    lunch: { bpm: [128, 170], key: 62, lead: "pluck", ch: [1, 6, 4, 5], a: ["5050305080503000", "6060306080603000", "4060806040608000", "5070905070507000"], b: ["a080a08050809000", "a080a08060809000", "8060806040608000", "9070907050708090"] },
    bung: { bpm: [126, 168], key: 60, lead: "wood", swing: .16, ch: [1, 4, 5, 1], a: ["5060508050305000", "6080608060406000", "7090705070907050", "8050305080008000"], b: ["a080a0a080806000", "a0908060a0908000", "9070909070705000", "8090a09080808000"] },
    bus: { bpm: [128, 172], key: 57, lead: "reed", ch: [1, 5, 4, 5], a: ["1010503010105030", "2020705020207050", "4040806040408060", "5050907050709000"], b: ["8000505080005050", "9000505090005050", "a000808080006060", "9080706050505000"] },
    kart: { bpm: [148, 198], key: 62, lead: "reed", ch: [1, 4, 6, 5], a: ["1030503080805030", "4060406080906080", "6080608030608060", "5070907050709000"], b: ["a080a0a080508000", "a080a0a080608000", "8060808060308060", "9070905070809000"] },
    box: { bpm: [138, 188], key: 60, lead: "pluck", ch: [1, 6, 4, 5], a: ["5080505030508050", "6080606030608060", "4060804040608060", "5070905070709000"], b: ["a080a0a080508080", "a080a0a080608080", "8060808060406080", "9070905070809070"] }
  };
  S.tunes = Object.keys(TUNE);
  const deg = (T, d) => { const s = T.min ? MIN : MAJ, i = d - 1; return T.key + s[(i % 7 + 7) % 7] + 12 * Math.floor(i / 7); };
  /* q: 급한 정도 0~1. 0.35부터 잘게 쪼갠 심벌, 0.55부터 반짝이는 가락, 0.85부터 반음 두 개 위로 */
  const bar = (T, t, n, d, q) => { /* n: 노래가 시작되고 몇 번째 8분음표인지, d: 그 길이(초) */
    const i = n % 8, m = Math.floor(n / 8), up = q > .85 ? 2 : 0, c = T.ch[m % 4], line = T[FORM[Math.floor(m / 4) % 5]][m % 4], end = m % 4 === 3, h = d / 2, off = h * (1 + (T.swing || 0));
    const inst = { wood, pluck, bell, reed: (f, a, vol, len, to) => tone({ f, t: a, len, vol: vol * .42, type: "square", lp: 1900 + 1500 * q, to }) }[T.lead];
    /* 가락: 또렷한 소리 하나에 얇은 네모 소리를 겹쳐 앞으로 나오게 */
    [0, 1].forEach(k => { const x = line[i * 2 + k], v = x === "a" ? 10 : +x; if (!v) return; const f = hz(deg(T, v) + 12 + up), at = t + k * off; inst(f, at, .3, d * 1.15, mus); tone({ f, t: at, len: d * .7, vol: .05, type: "square", lp: 2400, to: mus }); if (q > .55) tone({ f: f * 2, t: at, len: d * .7, vol: .05, type: "triangle", to: mus }); });
    /* 저음: 낮게, 높게, 낮게, 높게. 마디 끝에서는 다음 화음으로 미끄러진다 */
    const root = deg(T, c) - 12 + up - (deg(T, c) > T.key + 8 ? 12 : 0), low = i === 7 ? root + 7 : i % 2 ? root + 12 : root; tone({ f: hz(low), t, len: d * .82, vol: .36, type: "triangle", lp: 760, to: mus }); tone({ f: hz(low), t, len: d * .5, vol: .07, type: "sawtooth", lp: 900, to: mus });
    /* 엇박 화음: 짧게 톡 */
    if (i % 2) [c, c + 2, c + 4].forEach(k => tone({ f: hz(deg(T, k) + (deg(T, k) > T.key + 9 ? 0 : 12) + up), t, len: d * .55, vol: .05, type: "sawtooth", lp: 1700 + 900 * q, to: mus }));
    if (q > .45) [0, 1].forEach(k => { const a = [c, c + 2, c + 4, c + 7][(i * 2 + k) % 4]; tone({ f: hz(deg(T, a) + 24 + up), t: t + k * h, len: h * .8, vol: .022, type: "triangle", to: mus }); });
    /* 북: 네 박 쿵, 둘째 넷째 박에 짝, 엇박 심벌. 네 마디 끝에는 두구두구 */
    if (i % 2 === 0) thud(t, .58, 138, .15, mus); if (i % 4 === 2) { hiss({ t, len: .12, vol: .24, f: 1750, q: .7, to: mus }); hiss({ t: t + .012, len: .07, vol: .12, f: 2600, q: .8, to: mus }); } hiss({ t, len: i % 2 ? .06 : .025, vol: i % 2 ? .09 : .04, type: "highpass", f: 7000, to: mus });
    if (q > .35 || T.march) hiss({ t: t + h, len: .022, vol: .045, type: "highpass", f: 7800, to: mus }); if (end && i > 5) [0, h].forEach((a, k) => { hiss({ t: t + a, len: .06, vol: .15 + .03 * k, f: 1900, q: .7, to: mus }); tone({ f: 230 - (i - 6) * 40 - k * 20, f1: 90, t: t + a, len: .09, vol: .2, to: mus }); }); if (m % 4 === 0 && i === 0) hiss({ t, len: .5, vol: .085, type: "highpass", f: 5200, to: mus });
  };
  /* 삐뽀삐뽀. 노래에 묻히지 않되 귀가 아프지 않게 작고 둥글게 */
  const siren = (t, n, d) => { if (n % 2) return; const f = n % 4 ? 720 : 960; tone({ f, t, len: d * 2 * .98, vol: .095, type: "triangle", lp: 2100, at: .03, to: mus }); tone({ f: f * 1.005, t, len: d * 2 * .98, vol: .05, type: "sawtooth", lp: 1300, at: .03, to: mus }); };
  const step = s => 60 / (s.T.bpm[0] + (s.T.bpm[1] - s.T.bpm[0]) * s.q ** 1.25) / 2;
  S._bar = (id, t, n, q, wail) => { const s = { T: TUNE[id], q }, d = step(s); bar(s.T, t, n, d, q); if (wail) siren(t, n, d); return d; };
  const beat = () => { const s = song; if (!s || s.off || !on || !ac) return; try { if (s.at < ac.currentTime) s.at = ac.currentTime + .05; while (s.at < ac.currentTime + .22) { const d = step(s); bar(s.T, s.at, s.n, d, s.q); if (s.wail) siren(s.at, s.n, d); s.at += d; s.n++; } } catch { /* 소리가 안 나도 게임은 된다 */ } };
  setInterval(beat, 60);
  /* 노래: 틀기, 잠깐 멈추기, 이어서, 끄기 */
  S.music = id => { if (!TUNE[id]) return; song = { T: TUNE[id], q: 0, n: 0, at: 0, wail: false, off: false }; if (ready()) { mus.gain.cancelScheduledValues(ac.currentTime); mus.gain.setValueAtTime(.34, ac.currentTime); beat(); } };
  S.hush = () => { if (song) song.off = true; if (ac && mus) { mus.gain.cancelScheduledValues(ac.currentTime); mus.gain.setTargetAtTime(0, ac.currentTime, .05); } };
  S.again = () => { if (!song) return; song.off = false; if (ready()) { mus.gain.cancelScheduledValues(ac.currentTime); mus.gain.setTargetAtTime(.34, ac.currentTime + .02, .04); beat(); } };
  S.stop = () => { S.hush(); song = null; };
  S.heat = (q, wail = false) => { if (!song) return; song.q = Math.max(0, Math.min(1, q)); song.wail = wail; };
  S.set = v => { on = !!v; if (!on) { if (ac && mus) mus.gain.setTargetAtTime(0, ac.currentTime, .03); } else if (song && !song.off) S.again(); else ready(); };
  Object.defineProperty(S, "on", { get: () => on }); Object.defineProperty(S, "song", { get: () => song });
  return S;
})();
