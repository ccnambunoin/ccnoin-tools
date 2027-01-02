/*
  쉬는 시간 게임의 소리: 효과음, 게임마다 다른 배경 노래, 마지막 사이렌.
  소리 파일을 받지 않고 그 자리에서 만들어 냅니다(모두 직접 지은 가락이라 저작권 걱정이 없어요).
  노래는 천천히 시작해서 시간이 줄수록 빨라집니다: SND.heat(0~1, 사이렌).
*/
window.SND = (() => {
  let ac = null, out = null, end = null, fx = null, mus = null, noise = null, on = false, song = null;
  const SONG = .46; /* 노래 크기. 효과음(.9)보다 작게 */
  let lent = false; const S = {}, TAU = Math.PI * 2;

  /* 소리가 나가는 길: 효과음과 노래를 따로 모아 한꺼번에 눌러 준다(여러 소리가 겹쳐도 찢어지지 않게) */
  const wire = c => {
    ac = c; out = c.createDynamicsCompressor(); out.threshold.value = -14; out.knee.value = 14; out.ratio.value = 6; out.attack.value = .003; out.release.value = .16; end = c.createGain(); end.gain.value = .82; out.connect(end).connect(c.destination);
    fx = c.createGain(); fx.gain.value = .9; fx.connect(out); mus = null; stage();
    noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = noise.getChannelData(0); let s = 7; for (let i = 0; i < d.length; i++) { s = s * 16807 % 2147483647; d[i] = s / 1073741823.5 - 1; } return c;
  };
  /* 노래가 바뀔 때마다 새 길을 놓는다. 미리 적어 둔 앞 노래의 음이 새 노래에 겹치지 않게 */
  const stage = () => { const old = mus; mus = ac.createGain(); mus.gain.value = SONG; mus.connect(out); if (old) { old.gain.cancelScheduledValues(ac.currentTime); old.gain.setTargetAtTime(0, ac.currentTime, .03); setTimeout(() => old.disconnect(), 900); } };
  /* 사람이 화면을 한 번이라도 눌러야 소리를 낼 수 있다. 배틀에서는 게임이 방 화면 안에 들어 있으니, 방에서 누른 것도 누른 것이다 */
  const house = () => { try { return parent !== window && parent.SND && parent.SND._ac ? parent : null; } catch { return null; } };
  const pressed = () => { const u = navigator.userActivation, h = house(); return !u || u.hasBeenActive || !!(h && h.navigator.userActivation && h.navigator.userActivation.hasBeenActive); };
  /* 소리판. 배틀 게임은 방 화면의 것을 같이 쓴다(아이폰은 누른 순간에 만든 소리판만 소리가 난다). 이미 있으면 절대 새로 만들지 않는다(스피커가 없는 컴퓨터에서는 만들 때마다 화면이 몇 초씩 멈춘다) */
  S._ac = () => { if (!on || !ac && !pressed()) return null; try { if (ac && ac.state === "closed") ac = null; if (!ac) { const h = house(), from = h ? h.SND._ac() : null; wire(from || new (window.AudioContext || window.webkitAudioContext)()); lent = !!from; } return ac; } catch { return null; } };
  const ready = () => { if (!S._ac()) return false; try { if (ac.state !== "running" && ac.resume) { const r = ac.resume(); if (r && r.catch) r.catch(() => {}); } return true; } catch { return false; } };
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
    /* 도장 쾅 */
    stamp: t => { thud(t, .62, 176, .15); hiss({ t, len: .05, vol: .3, type: "lowpass", f: 1400 }); hiss({ t: t + .05, len: .09, vol: .06, f: 3800, q: .8 }); },
    /* 택배 폭풍 */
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
    /* 폭탄: 째깍(내가 들고 있을 때는 크게), 펑, 사탕 */
    tock: t => { wood(880, t, .3, .09); hiss({ t, len: .02, vol: .12, f: 3400, q: 2 }); },
    boom: t => { thud(t, 1, 170, .5); thud(t + .03, .6, 90, .6); hiss({ t, len: .55, vol: .5, type: "lowpass", f: 2600, f1: 220 }); hiss({ t, len: .06, vol: .4, f: 3200 }); [0, .07, .13, .22].forEach((a, i) => hiss({ t: t + .22 + a, len: .06, vol: .1, f: 1200 + i * 500, q: 3 })); },
    candy: t => { tone({ f: 300, f1: 1200, t, len: .12, vol: .2 }); [84, 88, 91, 96, 100, 103].forEach((m, i) => bell(hz(m), t + .08 + i * .05, .15, .35)); [.3, .37, .43, .5].forEach((a, i) => wood(1500 + i * 230, t + a, .12, .06)); },
    /* 라이어: 두구두구 */
    drum: t => { for (let i = 0; i < 26; i++) { const a = i * .062; thud(t + a, .12 + i * .012, 190, .07); hiss({ t: t + a, len: .035, vol: .03 + i * .004, f: 1900, q: .8 }); } hiss({ t: t + 1.66, len: .6, vol: .2, type: "highpass", f: 5200 }); thud(t + 1.66, .8, 150, .3); },
    rec: t => { [0, .13].forEach(a => { tone({ f: 1660, t: t + a, len: .06, vol: .14, type: "square", lp: 3000 }); }); hiss({ t: t + .3, len: .2, vol: .09, f: 1200, f1: 3800, q: 2, at: .06 }); },
  };
  S.names = Object.keys(FX);
  /* 노래에 묻히는 작은 소리는 키운다 */
  const LOUD = { tick: 3, count: 2, pop: 3, pen: 2.6, paper: 2.6, swish: 2.2, near: 3, snore: 7, yawn: 2, stamp: 2, drop: 1.6, guard: 2, bust: 1.7, bad: 1.8, boss: 1.6, slice: 1.4, coffee: 1.4, crash: .85, sizzle: 1.8, clack: 1.7, fizz: 1.7, vroom: 1.5, meow: 1.8, green: 1.2, munch: 2.6, crunch: 2.4, gulp: 1.7, creak: 2.4, tap: 1.5, rip: 1.6, wham: 1.1, bubble: 1.9, tangle: 1.8, storm: .95, bigstamp: 1.2, gold: 1.5, rush: 1.3, mochi: 1.3, gust: 2.2, slosh: 2, crown: 1.4, gleam: 1.5, up: 1.5, jolt: 1.3, sigh: 1.7, dingdong: 1.3, clink: 1.8, click: 2.2, ignite: 1.4, flurry: 1.8, shutter: 1.8, hawk: 1.3, shine: 1.6, hint: 1.6, rec: 1.7 };
  S.play = (kind, n) => { if (on && kind === "stamp" && navigator.vibrate) try { navigator.vibrate(18); } catch { /* 진동이 없는 기기 */ } if (!FX[kind] || !ready()) return; const all = fx; try { fx = ac.createGain(); fx.gain.value = LOUD[kind] || 1; fx.connect(all); FX[kind](ac.currentTime + .004, n); } catch { /* 소리가 안 나도 게임은 된다 */ } fx = all; };

  /* ── 노래 ── 게임마다 장르가 다르다. 북, 저음, 화음, 가락 악기를 따로 적는다.
     가락 한 줄 = "화음들|마디|마디…". 한 마디는 16분음표 열여섯 칸(왈츠는 열둘). 1~9 a~f=계이름(8=높은 도, a=높은 미), x y z=낮은 솔 라 시, -=앞 소리를 늘인다, .=쉼.
     k 쿵, s 짝, c 손뼉, h 닫은 심벌, o 연 심벌, r 재즈 심벌, x 나무테, w 째깍, b 솔질, j 방울, f 손가락 튕기기. 숫자는 세기 1~9.
     bs 저음: 1 뿌리, 3 5 6 8 화음 위 음, n 다음 화음으로 다가가는 음. cp 화음을 치는 자리 */
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10];
  const TUNE = {
    /* 택배 뜯어라!: 디스코. 손이 저절로 따라가는 네 박 */
    box: { bpm: [126, 178], key: 60, lead: "horn", wet: .16, k: "9...9...9...9...", c: "....8.......8...", o: "..6...6...6...6.", b: "2.2.2.2.2.2.2.2.", bs: "1..1.58.1..1.58n", cp: "..x..x....x..x..", ci: "gtr", a: "1625|5.53.5.8..5.3.5.|6.65.6.8..6.5.3.|4.42.4.6..4.2.4.|5.57.9.7.5.6.7..", B: "4536|8-.a..8.6..8.a.8|9-.b..9.7..9.b.9|7-.9..7.5..7.9.7|8-.a..8.6.8.a.c.", C: "4455|8.6.8...8.6.8...|8.6.8.a.8.6.4...|9.7.9...9.7.9...|9.7.9.b.9...7..." },
    /* 퇴근길을 사수하라!: 쫓고 쫓기는 서프 록 */
    dodge: { bpm: [148, 202], key: 57, min: 1, harm: 1, lead: "twang", wet: .2, k: "9.......9.......", s: "....9.8.....9...", h: "7.5.7.5.7.5.7.5.", bs: "1.1.1.1.1.1.1.5.", cp: "x.......x..x....", ci: "saw", a: "1165|1.1.3...5.3.1.3.|1.1.3...5.6.5.3.|6.6.8...a.8.6.8.|9.7.5...7.9.7...", B: "4145|8-8.6.8.b.a.8.6.|8-8.5.8.a.9.8.5.|6-6.8.b.a.8.6.4.|7-7.9.7.5.4.2.5.", C: "6711|6.6.6.6.8---6---|7.7.7.7.9---7---|8.8.8.8.a---8---|c.b.a.9.8-------" },
    /* 틀린그림찾기: 보사노바. 눈으로 천천히 훑는 느낌 */
    spot: { bpm: [128, 164], key: 62, sev: 1, soft: 1, lead: "vibe", wet: .2, k: "8.....5.8.....5.", x: "7..7..7...7..7..", b: "4.2.4.2.4.2.4.2.", bs: "1.....5.5.....n.", cp: "x...x.x...x...x.", ci: "gtr", a: "1625|5--3..5.7--5....|8--6..5.6-5.3...|4--2..4.6--8....|7--5..4.5-......", B: "4536|a--8..6.8--a....|9--7..5.7--9....|9--7..5.7--5....|8--6..a.9-8.6...", C: "2511|6.4.6.8.6---....|7.5.7.9.7---....|8.5.8.a.c--a....|8---....3.4.5..." },
    /* 졸지 마!: 오락실 8비트. 자명종처럼 땡땡 */
    doze: { bpm: [134, 178], key: 65, lead: "chip", k: "9.....7.9.......", s: "....8.......8..4", h: "5.3.5.3.5.3.5.3.", bs: "1.8.1.8.1.8.1.8.", bi: "chip", ar: "0120212001202120", a: "1145|8.8.8.8...5.8.a.|8.8.8.8...a.8.5.|6.6.6.6...8.a.8.|7.7.7.7...9.b.9.", B: "6415|a-a.8.6.8.6.8.a.|b-b.8.6.4.6.8.6.|c-c.a.8.a.8.5.8.|b-9.7.9.7.5.6.7.", C: "4511|4.4.6.6.8.8.a.a.|5.5.7.7.9.9.b.b.|8.8.a.a.c.c.a.8.|8.8.8...5.5.5..." },
    /* 도장 쾅, 반려 휙: 쿵짝쿵짝 쿵짜자 쿵짝 트로트. 도장 찍는 박자 */
    pass: { bpm: [130, 172], key: 57, min: 1, harm: 1, lead: "trot", wet: .16, k: "9...8...9...8...", s: "..8...8...88..8.", b: "3.3.3.3.3.3.3.3.", bs: "1...5...1...5...", cp: "..x...x...xx..x.", ci: "org", a: "1151|5--5..6.5.3.1...|1--2..3.5---....|2--2..3.2.1.x...|1---..3.1---....", B: "4151|8--8..6.8---....|a--a..9.8.6.5...|9--9..8.9.6.5...|8---..5.8---....", C: "6455|6.6.6...8.8.6...|6.6.6...8.a.8...|5.5.5...9.9.8...|5--2..3.5---...." },
    /* 도시락 탑: 칼립소. 두드리는 쇠북 소리, 한 칸씩 쌓는 재미 */
    lunch: { bpm: [124, 174], key: 62, lead: "steel", wet: .14, k: "9...9...9...9...", x: "...7..7....7..7.", b: "4343434343434343", bs: "1.....5.1...5.n.", cp: "..x...x...x...x.", ci: "org", a: "1451|8..8..a.8..5....|6..8..a.8..6....|9..9..b.9..7.5..|8..5..3.1.......", B: "4151|8..6..8.b..a..8.|a..8..a.c..a..8.|9..7..9.b..9..7.|8.8.a.8.5---....", C: "6425|6..8..a.a..8..6.|4..6..8.8..6..4.|2..4..6.6..4..2.|5.6.7.8.9---...." },
    /* 붕어빵: 방울 딸랑딸랑 겨울 부기 */
    bung: { bpm: [130, 172], key: 60, sw8: .3, lead: "wood", k: "9.......9.......", s: "....7.......7...", j: "7.4.7.4.7.4.7.4.", bs: "1.3.5.6.8.6.5.3.", cp: "..x...x...x...x.", ci: "piano", a: "1141|5.3.5.3.8---....|5.3.5.6.5---....|6.4.6.4.8---....|5.3.2.3.1---....", B: "5415|9.7.9.7.5---....|8.6.8.6.4---....|5.8.a.8.5.3.5...|7.9.7.5.6.7.9...", C: "4411|8.8.6.6.8.a.8...|8.8.6.6.4.6.8...|a.a.8.8.5.8.a...|8---....5.6.7.8." },
    /* 송영차 나갑니다!: 밴조가 구르는 시골길 */
    bus: { bpm: [136, 178], key: 60, lead: "banjo", k: "9.......9.......", s: "3.6.3.6.3.6.3.6.", b: "1212121212121212", bs: "1.......5.....n.", cp: "....x.......x...", ci: "gtr", a: "1145|1.3.5.3.8.5.3.5.|1.3.5.6.5.3.2.3.|4.6.8.6.4.6.8.6.|5.7.9.7.5.4.2.4.", B: "4151|8-8.a.8.6.8.6.4.|8-8.a.c.a.8.5.3.|9-9.b.9.7.9.7.5.|8.5.3.5.8---....", C: "6455|6..6..8.6..6..8.|4..4..6.8..6..4.|5..5..7.9..7..5.|9.9...9.9...b.9." },
    /* 달려라 춘천 카트: 유로비트 */
    kart: { bpm: [152, 200], key: 62, min: 1, harm: 1, oct: 0, lead: "super", wet: .14, k: "9...9...9...9...", c: "....8.......8...", o: "..7...7...7...7.", bs: "1.881.881.881.88", cp: "x..x..x...x..x..", ci: "saw", a: "6711|a-8.6.8.a-8.a.b.|9-b.9.7.9-7.9.b.|c-a.8.a.c-a.8.5.|8-8.9.a-a.8.7.5.", B: "4735|8.8.b-8.a.8.6-6.|9.9.b-9.9.7.7-7.|a.a.c-a.c.b.7-5.|9-9.7.9.b.9-7-..", C: "6677|6.8.a.8.6.8.a.8.|8.a.d-a.8.a.d-a.|7.9.b.9.7.9.b.9.|9.b.e-b.9.b.e-b." },
    /* 복지관 대소동: 나팔 부는 스카 */
    "kart-home": { bpm: [156, 200], key: 60, lead: "horn", wet: .1, k: "9...9...9...9...", x: "....9.......9...", h: "..7...7...7...7.", bs: "1.3.5.6.8.6.5.n.", cp: "..x...x...x...x.", ci: "gtr", a: "1145|..a.a...8.5.8...|..a.a...8.6.5...|..8.8...6.4.6...|..9.9...7.5.7.9.", B: "4516|b---a-8---6-8...|9---b-9---7-5...|c---a-8---5-8...|a.a.8.8.6.6.8...", C: "4455|8.8...8.8...8.6.|8.8...8.8...a.8.|9.9...9.9...9.7.|9.9.9.9.b.9.7.9." },
    /* 삼악산 내리막: 말 달리듯 다그닥다그닥 */
    "kart-hill": { bpm: [154, 202], key: 57, oct: 0, up: 5, lead: "twang", wet: .2, k: "9.569.569.569.56", s: "....9.......9...", h: "5.5.5.5.5.5.5.5.", bs: "1.111.111.111.55", cp: "x.......x.......", ci: "saw", a: "1415|5--5.8--a.8.6.8.|b--a.8--6.8.6.4.|5--5.8--a.c.a.8.|9---7---9-b-9-7-", B: "6415|a--a.c--a.8.9.a.|b--a.8--6.8.a.b.|c--a.8--5.8.a.c.|b-a-9-7-5-7-9-7-", C: "4565|8.888.6.8---6---|9.999.7.9---7---|a.aaa.8.a---8---|7.777.9---b-9-7-" },
    /* 비 오는 밤: 네온 불빛 신시사이저 */
    "kart-rain": { bpm: [136, 184], key: 57, min: 1, oct: 0, up: 5, lead: "super", wet: .3, k: "9...9...9...9...", s: "....9.......9...", h: "..5...5...5...5.", bs: "1111111111111188", cp: "x...............", ci: "pad", a: "1637|5-..8-..a-..c---|a-..8-..6-..8---|7-..9-..a-..c---|b-..9-..7-..9---", B: "4167|8.8.b.8.a.8.6.8.|8.8.a.8.c.8.5.8.|a.a.d.a.f.d.a.8.|b.b.9.b.e.b.9.7.", C: "6711|6..8..a..c..a...|7..9..b..d..b...|8..a..c..f..c...|a---8---5-------" },
    /* 소양호 뱃길: 물결에 흔들흔들, 손풍금 뱃노래 */
    "kart-boat": { bpm: [148, 194], key: 62, lead: "acc", wet: .16, k: "9.....6.9.......", s: "....8.......8..5", b: "4.34.34.4.34.34.", bs: "1..5..8.1..5..n.", cp: "..x..x....x..x..", ci: "org", a: "1415|5..8..5.6.8.a...|b..a..8.6-..8...|a.8.5..3.5.6.8..|9..7..9.b---....", B: "6451|c--a..8.a--8..6.|b--8..6.8--6..4.|7..9..b.d..b..9.|a..8..5.8---....", C: "4156|6.8.b..8.6.4.6..|5.8.a..8.5.3.5..|7.9.b..9.7.5.7..|8.a.c..a.9.b.9.." },
    /* 김유정역 기찻길: 칙칙폭폭 달리는 밴조 */
    "kart-rail": { bpm: [158, 204], key: 60, lead: "banjo", wet: .1, k: "9...7...9...7...", s: "3.683.683.683.68", x: "............7.7.", bs: "1.1.5.5.1.1.5.n.", cp: "..x...x...x...x.", ci: "gtr", a: "1514|8.a.c.a.8.5.6.8.|7.9.b.9.7.5.7.9.|a.8.5.8.a.c.a.8.|b.a.8.6.8---....", B: "4152|6.8.6.b-a.8.6.8.|5.8.5.a-8.5.3.5.|7.9.7.d-b.9.7.9.|a.9.8.9.b---....", C: "6451|c.c.a.a.8.8.a.c.|b.b.8.8.6.6.8.b.|9.9.b.b.d.d.b.9.|8.5.8.a.c---...." },
    /* 장난감 로봇 나라: 삐빅삐빅 로봇 댄스 */
    "kart-toy": { bpm: [144, 190], key: 65, lead: "chip", wet: .14, k: "9...9...9...9...", c: "....8.......8..5", o: "..6...6...6...6.", w: "5.5.7.5.5.5.7.5.", bs: "1.811.8.1.811.58", cp: "x...x.x...x.x...", ci: "saw", a: "1645|1.1.8.1.5.8..5..|6.6.d.6.a.8..6..|4.4.b.4.8.6..8..|9.7.9.b.d.b.9.7.", B: "4561|b.b..b.a.8.6.8..|9.9..9.b.9.7.9..|c.c..c.a.8.a.c..|8.a.8.5.3.5.8...", C: "2514|6.4.6.8.b.8.6.4.|7.5.7.9.b.9.7.5.|8.5.8.a.c.a.8.5.|b.8.b.d.f.d.b.8." },
    /* 맛있는 춘천: 도마 소리 통통, 배고픈 뽕짝 */
    "kart-food": { bpm: [140, 186], key: 57, min: 1, harm: 1, oct: 0, up: 5, lead: "trot", wet: .16, k: "9...8...9...8...", s: "..7...7...7..77.", x: "7..7..7...7.7...", bs: "1...5...1...5.n.", cp: "..x...x...x...x.", ci: "org", a: "1415|8.8.a.8.5-..8...|b.b.a.8.6-..8...|a.a.c.a.8.5.8.a.|9-.8.7.9.b---...", B: "6371|c-.a..c.d.c.a...|a-.8..a.c.a.8...|b-.9..b.d.b.9...|a.b.a.9.8---....", C: "4155|6.8.b.8.6.8.b.8.|5.8.a.8.5.8.a.8.|7.7.9.9.b.b.9.7.|9.b.9.8.7---...." },
    /* 라이어를 찾아라!: 손가락 딱딱, 살금살금 재즈 */
    liar: { bpm: [112, 150], key: 60, min: 1, harm: 1, sw8: .3, soft: 1, sev: 1, lead: "mute", wet: .24, k: "5.......5.......", r: "7...7.5.7...7.5.", f: "....9.......9...", bs: "1...3...5...6...1...5...3...n...", cp: "......x.......x.", ci: "vibe", a: "1145|1.3.....1.3.5...|6-5.....3.1.....|4.6.....4.6.8...|7-5.....4.2.....", B: "6415|8--6....8.9.a...|8--6....6.5.4...|5--3....5.6.8...|9-7.5-..4.2.7...", C: "1115|1.1.....1.1.....|3.3.....3.4.5...|8.8.....8.7.5...|7---....9---...." },
    /* 저요! 저요!: 두근두근 퀴즈쇼. 손가락 튕기며 걷는 저음과 실로폰 */
    quiz: { bpm: [122, 160], key: 63, sev: 1, lead: "wood", wet: .16, k: "9.....6.9.......", f: "....8.......8...", h: "..5...5...5...5.", w: "5...3...5...3...", bs: "1.1.5.5.6.6.5.n.", cp: "..x..x....x..x..", ci: "org", a: "1645|5.5.6.5.8...5...|8.8.9.8.a...8...|6.6.8.6.b.a.8.6.|7.7.9.7.5.6.7...", B: "4153|6-8.a.8.6.4.6...|5-8.a.8.5.3.5...|b.b.a.9.7.9.b...|a.9.8.7.5---....", C: "6425|8...6...8.a.b.a.|6...4...6.8.a.8.|9...6...9.b.a.9.|b-a-9-8-7---...." },
    /* 내가 그린 기린 그림!: 거리의 화가, 손풍금 왈츠 */
    /* 비치발리볼!: 모래밭에서 두드리는 강철 북. 앞으로 튀어 나가는 칼립소 */
    volley: { bpm: [120, 160], key: 65, lead: "steel", wet: .16, k: "9.....7.9.....7.", s: "....7..5....7...", h: "6.46.46.6.46.46.", c: "............7...", bs: "1..5..8.1..5..n.", cp: "..x..x....x..x..", ci: "gtr", a: "1451|5.58.8a.8.5.3.5.|6.68.8a.8.6.4...|9.97.75.7.9.b.9.|8-..5.3.1.......", B: "4153|a.a8.8a.c.a.8.6.|8.8a.a8.5.3.5...|b.b9.9b.d.b.9.7.|b---a.9.7.5.....", C: "6415|8..8..8.a.8.6...|6..6..6.8.6.4...|5..5..5.8.a.c...|b..b..9.7.9.b..." },
    draw: { bpm: [164, 208], key: 65, len: 6, oct: 0, up: 0, soft: 1, lead: "acc", wet: .12, k: "8...........", b: "....6...6...", bs: "1...........5...........", cp: "....x...x...", ci: "org", a: "11555511|5.6.5.3.5.8.|a---8---5---|4.5.4.2.4.7.|9---7---4---|7.8.7.5.7.9.|b---9---7---|a.9.a.8.5.3.|5-----......", B: "44112511|8---6---8---|b---d---b---|a---8---5---|8-------....|6---4---6---|9---7---5---|8.7.8.a.8.5.|8-------....", C: "66334155|6.7.8.a.8.6.|a---8---6---|5.6.7.9.7.5.|9---7---5---|6---8---b---|a---8---5---|7.5.7.9.7.9.|b---9---7---" }
  };
  /* 노래마다 크기를 재서 비슷하게 맞춘 값 */
  const EVEN = { box: 1.03, dodge: 1.16, spot: 1.05, doze: 1.08, pass: 1.08, lunch: 1.05, bung: 1.1, bus: 1.72, kart: .95, "kart-home": .98, "kart-hill": .83, "kart-rain": 1.08, "kart-boat": 1.19, "kart-rail": 1.07, "kart-toy": .99, "kart-food": 1.06, liar: 1.28, draw: 1.52, volley: 1.05, quiz: 1.1 };
  S.tunes = Object.keys(TUNE);
  const NOTE = c => c === "." || c === "-" || c === undefined ? null : "xyz".includes(c) ? "xyz".indexOf(c) - 2 : parseInt(c, 16);
  /* 마디를 미리 펴 둔다: a a B a C B 차례 */
  const open = T => { if (T.bars) return T; T.vol = EVEN[Object.keys(TUNE).find(k => TUNE[k] === T)] || 1; T.bars = []; for (const c of "aaBaCB") { const [ch, ...m] = T[c].split("|"); m.forEach((l, i) => T.bars.push({ l, c: +ch[i], C: c === "C", i, first: !i, last: i === m.length - 1 })); } return T; };
  const deg = (T, d, c) => { const s = T.min ? MIN : MAJ, i = d - 1, k = (i % 7 + 7) % 7; return T.key + s[k] + (T.harm && c === 5 && k === 6 ? 1 : 0) + 12 * Math.floor(i / 7); };
  /* 길게 끄는 소리: 스르르 켜지고 스르르 꺼진다. vib: 떨림, slide: 아래에서 밀어 올리기 */
  const sing = (f, t, len, vol, type, lp, to, o = {}) => { const s = ac.createOscillator(), g = ac.createGain(), at = o.at || .018; s.type = type; if (o.slide) { s.frequency.setValueAtTime(f * o.slide, t); s.frequency.exponentialRampToValueAtTime(f, t + .06); } else s.frequency.setValueAtTime(f, t); if (o.cents) s.detune.value = o.cents; if (o.vib && len > .26) { const v = ac.createOscillator(), a = ac.createGain(); v.frequency.value = 5.8; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(f * o.vib, t + .22); v.connect(a).connect(s.frequency); v.start(t); v.stop(t + len + .06); } g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + at); g.gain.linearRampToValueAtTime(vol * .72, t + Math.max(at + .01, len * .8)); g.gain.linearRampToValueAtTime(.0001, t + len + .04); let n = s; if (lp) { const q = ac.createBiquadFilter(); q.type = "lowpass"; q.frequency.value = lp; s.connect(q); n = q; } n.connect(g).connect(to); s.start(t); s.stop(t + len + .06); };
  /* 가락 악기. l: 악보에 적힌 길이(초) */
  const LEAD = {
    wood: (f, t, l, v, to) => wood(f, t, v, Math.max(l, .24), to),
    pizz: (f, t, l, v, to) => { pluck(f, t, v * 1.05, .19, to); hiss({ t, len: .014, vol: v * .3, f: 2600, q: 1, to }); },
    horn: (f, t, l, v, to) => { sing(f, t, Math.max(l * .8, .1), v * .42, "sawtooth", 2500, to, { slide: .96, at: .012 }); sing(f / 2, t, Math.max(l * .8, .1), v * .16, "square", 1300, to, { at: .012 }); },
    twang: (f, t, l, v, to) => { tone({ f: f * 1.012, f1: f, bend: .05, t, len: Math.max(l * 1.3, .26), vol: v * .42, type: "sawtooth", lp: 2700, to }); tone({ f, t, len: Math.max(l, .2), vol: v * .4, type: "triangle", to }); },
    super: (f, t, l, v, to) => { [-9, 9].forEach(c => sing(f, t, Math.max(l * .86, .1), v * .29, "sawtooth", 3600, to, { cents: c, at: .008 })); },
    chip: (f, t, l, v, to) => { sing(f, t, Math.max(l * .7, .07), v * .3, "square", 5200, to, { at: .003 }); },
    vibe: (f, t, l, v, to) => { tone({ f, t, len: Math.max(l * 1.6, .55), vol: v * .95, to }); tone({ f: f * 4, t, len: .2, vol: v * .14, to }); },
    steel: (f, t, l, v, to) => { tone({ f: f * 1.02, f1: f, bend: .03, t, len: Math.max(l * 1.2, .34), vol: v * .85, to }); tone({ f: f * 2.01, t, len: .22, vol: v * .36, to }); tone({ f: f * 3.02, t, len: .09, vol: v * .16, to }); },
    banjo: (f, t, l, v, to) => { tone({ f, t, len: .2, vol: v * .5, type: "sawtooth", lp: 2300, to }); tone({ f: f * 2, t, len: .1, vol: v * .26, type: "triangle", to }); },
    acc: (f, t, l, v, to) => { sing(f, t, Math.max(l * .92, .1), v * .25, "sawtooth", 2300, to, { cents: -7, at: .03 }); sing(f, t, Math.max(l * .92, .1), v * .2, "square", 1900, to, { cents: 8, at: .03, vib: .006 }); },
    trot: (f, t, l, v, to) => { sing(f, t, Math.max(l * .9, .12), v * .34, "sawtooth", 2100, to, { slide: .944, at: .014, vib: .017 }); sing(f, t, Math.max(l * .9, .12), v * .22, "triangle", 0, to, { slide: .944, at: .014 }); },
    mute: (f, t, l, v, to) => { sing(f, t, Math.max(l * .95, .13), v * .46, "sawtooth", 1250, to, { slide: .95, at: .022, vib: .009 }); }
  };
  /* 화음 악기 */
  const COMP = {
    saw: (f, t, d, v) => tone({ f, t, len: d * .8, vol: .05 * v, type: "sawtooth", lp: 1900, to: mus }), gtr: (f, t, d, v) => tone({ f, t, len: d * .75, vol: .072 * v, type: "triangle", lp: 2600, to: mus }),
    org: (f, t, d, v) => sing(f, t, d * .5, .034 * v, "square", 1500, mus, { at: .006 }), piano: (f, t, d, v) => { tone({ f, t, len: d * .9, vol: .07 * v, type: "triangle", to: mus }); }, acc: (f, t, d, v) => sing(f, t, d * .42, .034 * v, "sawtooth", 1900, mus, { at: .01 }),
    vibe: (f, t, d, v) => tone({ f, t, len: d * 1.8, vol: .06 * v, to: mus }), pad: (f, t, d, v) => sing(f, t, d * 7.4, .026 * v, "sawtooth", 1150, mus, { at: .12 })
  };
  const DRUM = {
    k: (t, v) => thud(t, .6 * v, 138, .15, mus), s: (t, v) => { hiss({ t, len: .12, vol: .25 * v, f: 1750, q: .7, to: mus }); hiss({ t: t + .012, len: .07, vol: .12 * v, f: 2600, q: .8, to: mus }); }, c: (t, v) => clap(t, .19 * v, mus),
    h: (t, v) => hiss({ t, len: .028, vol: .08 * v, type: "highpass", f: 7000, to: mus }), o: (t, v) => hiss({ t, len: .085, vol: .11 * v, type: "highpass", f: 6600, to: mus }), r: (t, v) => hiss({ t, len: .2, vol: .075 * v, type: "highpass", f: 6200, to: mus }),
    x: (t, v) => { tone({ f: 1720, t, len: .035, vol: .16 * v, type: "triangle", to: mus }); hiss({ t, len: .02, vol: .13 * v, f: 2500, q: 1.5, to: mus }); }, w: (t, v) => wood(v > .7 ? 1180 : 860, t, .3 * v, .08, mus), b: (t, v) => hiss({ t, len: .05, vol: .16 * v, f: 5400, q: .7, at: .012, to: mus }),
    j: (t, v) => { hiss({ t, len: .08, vol: .1 * v, type: "highpass", f: 8200, to: mus }); tone({ f: 4180, t, len: .07, vol: .022 * v, to: mus }); }, f: (t, v) => { hiss({ t, len: .055, vol: .34 * v, f: 2300, q: 3, to: mus }); tone({ f: 1500, t, len: .03, vol: .1 * v, to: mus }); }
  };
  const VOICE = Object.keys(DRUM);
  /* 가락 뒤에 은은하게 따라오는 메아리(하나만 두고 같이 쓴다) */
  let wetTo = null, wetOf = null; const echo = () => { if (wetOf === mus && wetTo) return wetTo; const g = ac.createGain(), d = ac.createDelay(.6), f = ac.createGain(); d.delayTime.value = .23; f.gain.value = .3; g.gain.value = 0; g.connect(d); d.connect(f).connect(d); d.connect(mus); wetTo = g; wetOf = mus; return g; };
  /* q: 급한 정도 0~1. 0.35부터 잘게 쪼갠 심벌, 0.45부터 화음 구르기, 0.55부터 한 옥타브 위 가락, 0.85부터 반음 두 개 위로 */
  const bar = (T, t, n, d, q) => { /* n: 노래가 시작되고 몇 번째 8분음표인지, d: 그 길이(초) */
    open(T); const L = T.len || 8, i = n % L, m = Math.floor(n / L), B = T.bars[m % T.bars.length], next = T.bars[(m + 1) % T.bars.length], up = (q > .85 ? 2 : 0) + (T.up || 0), c = B.c, h = d / 2, vol = T.vol, o8 = T.oct === undefined ? 12 : 12 * T.oct, late = (i % 2 ? d * (T.sw8 || 0) : 0), at = k => t + late + k * h * (late ? 1 - (T.sw8 || 0) : 1), pat = (s, k) => s[(m * L * 2 + i * 2 + k) % s.length];
    const lead = LEAD[T.lead], e = T.wet ? echo() : null; if (e && !i) e.gain.setValueAtTime(T.wet, t);
    [0, 1].forEach(k => {
      const j = i * 2 + k, a = at(k), v = NOTE(B.l[j]);
      /* 가락 */
      if (v !== null) { let w = 1; while (B.l[j + w] === "-") w++; const f = hz(deg(T, v, c) + o8 + up), len = w * h; lead(f, a, len, .3 * vol, mus); if (e) tone({ f, t: a, len: Math.min(len, d), vol: .2 * vol, type: "triangle", to: e }); /* 메아리는 가볍게 소리 하나로 */ if (q > .55) tone({ f: f * (f > 1100 ? .5 : 2), t: a, len: Math.max(d * .7, len * .7), vol: .045 * vol, type: "triangle", to: mus }); }
      /* 저음 */
      const b = pat(T.bs, k); if (b && b !== ".") { const lo = x => deg(T, x, c) - 12 + up - (deg(T, c, c) > T.key + 8 ? 12 : 0), nx = deg(T, next.c, next.c) - 12 + up - (deg(T, next.c, next.c) > T.key + 8 ? 12 : 0), p = b === "n" ? (nx > lo(c) ? nx - 1 : nx + (nx === lo(c) ? 7 : 1)) : lo(c + (b === "8" ? 7 : +b - 1)); let g = 1; while (g < 4 && pat(T.bs, k + g) === ".") g++; const len = T.soft ? g * h * 1.15 : Math.min(g * h * .92, d * .95); if (T.bi === "chip") sing(hz(p), a, len * .8, .11 * vol, "square", 1500, mus, { at: .004 }); else { tone({ f: hz(p), t: a, len, vol: (T.bs.length === 16 && !T.bs.includes(".") ? .27 : .37) * vol, type: "triangle", lp: 760, to: mus }); if (!T.soft) tone({ f: hz(p), t: a, len: len * .6, vol: .07 * vol, type: "sawtooth", lp: 900, to: mus }); } }
      /* 화음 */
      if (T.cp && pat(T.cp, k) === "x") (T.sev ? [c + 2, c + 4, c + 6] : [c, c + 2, c + 4]).forEach(x => { const p = deg(T, x, c); COMP[T.ci](hz(p + (p > T.key + 9 ? 0 : 12) + up), a, d, vol); });
      if (T.ar) { const p = deg(T, c + [0, 2, 4][+pat(T.ar, k)], c) + 12 + up; tone({ f: hz(p), t: a, len: h * .7, vol: .024 * vol, type: "square", lp: 4200, to: mus }); }
      else if (q > .45 && !T.soft) tone({ f: hz(deg(T, [c, c + 2, c + 4, c + 7][j % 4], c) + 24 + up), t: a, len: h * .8, vol: .02 * vol, type: "triangle", to: mus });
      /* 북. C 부분의 첫 두 마디는 북을 덜어서 숨을 고른다 */
      const thin = B.C && B.i < 2; VOICE.forEach(x => { if (!T[x] || thin && x === "k" && j % 8) return; const z = +pat(T[x], k); if (z) DRUM[x](a, z / 9 * vol); });
      if (q > .35 && k && !T.h && !T.soft) hiss({ t: a, len: .022, vol: .042 * vol, type: "highpass", f: 7800, to: mus });
      /* 마디 묶음 끝에는 두구두구 */
      if (B.last && i > L - 3 && !T.soft) { hiss({ t: a, len: .06, vol: (.13 + .03 * k) * vol, f: 1900, q: .7, to: mus }); tone({ f: 230 - (i - L + 2) * 40 - k * 20, f1: 90, t: a, len: .09, vol: .18 * vol, to: mus }); }
    });
    if (B.first && !i) hiss({ t, len: .5, vol: (T.soft ? .04 : .085) * vol, type: "highpass", f: 5200, to: mus });
  };
  /* 삐뽀삐뽀. 노래에 묻히지 않되 귀가 아프지 않게 작고 둥글게 */
  const siren = (t, n, d) => { if (n % 2) return; const f = n % 4 ? 720 : 960; tone({ f, t, len: d * 2 * .98, vol: .095, type: "triangle", lp: 2100, at: .03, to: mus }); tone({ f: f * 1.005, t, len: d * 2 * .98, vol: .05, type: "sawtooth", lp: 1300, at: .03, to: mus }); };
  const step = s => 60 / (s.T.bpm[0] + (s.T.bpm[1] - s.T.bpm[0]) * s.q ** 1.25) / 2;
  S._tune = id => open(TUNE[id]); S._bar = (id, t, n, q, wail) => { const s = { T: TUNE[id], q }, d = step(s); bar(s.T, t, n, d, q); if (wail) siren(t, n, d); return d; };
  /* 소리판이 아직 없거나 멈춰 있으면 될 때까지 다시 깨운다. 잘 나오다가 시계가 굳으면(이어폰을 꽂거나 뺐을 때 생긴다) 한 번 재웠다 깨운다 */
  let tried = 0, clock = -1, moved = 0, redo = 0;
  const alive = () => { const t = performance.now(); if (!ac || ac.state !== "running") { clock = -1; if (t - tried > 700 && pressed()) { tried = t; ready(); } return !!ac && ac.state === "running"; } if (ac.currentTime !== clock) { clock = ac.currentTime; moved = t; } else if (clock > 1 && t - moved > 2500 && redo < 5) { redo++; moved = t; try { ac.suspend().then(() => ready(), () => {}); } catch { /* 소리가 없어도 게임은 된다 */ } } return true; };
  /* 0.5초 앞까지 미리 적어 둔다. 그림을 그리느라 잠깐 바빠도 노래가 끊기지 않는다 */
  const beat = () => { const s = song; if (!s || s.off || !on || !alive()) return; try { if (s.at < ac.currentTime) s.at = ac.currentTime + .05; while (s.at < ac.currentTime + .5) { const d = step(s); bar(s.T, s.at, s.n, d, s.q); if (s.wail) siren(s.at, s.n, d); s.at += d; s.n++; } } catch { /* 소리가 안 나도 게임은 된다 */ } };
  setInterval(beat, 60);
  /* 노래: 틀기, 잠깐 멈추기, 이어서, 끄기 */
  S.music = id => { if (!TUNE[id]) return; song = { id, T: TUNE[id], q: 0, n: 0, at: 0, wail: false, off: false }; if (ready()) { stage(); beat(); } };
  S.hush = () => { if (song) song.off = true; if (ac && mus) { mus.gain.cancelScheduledValues(ac.currentTime); mus.gain.setTargetAtTime(0, ac.currentTime, .05); } };
  S.again = () => { if (!song) return; song.off = false; if (ready()) { mus.gain.cancelScheduledValues(ac.currentTime); mus.gain.setTargetAtTime(SONG, ac.currentTime + .02, .04); beat(); } };
  S.stop = () => { S.hush(); song = null; };
  S.heat = (q, wail = false) => { if (!song) return; song.q = Math.max(0, Math.min(1, q)); song.wail = wail; };
  S.set = v => { on = !!v; if (!on) { if (ac && mus) mus.gain.setTargetAtTime(0, ac.currentTime, .03); } else if (song && !song.off) S.again(); else ready(); };
  /* 게임 화면이 닫힐 때: 미리 적어 둔 음이 방 화면에 남아 울리지 않게 */
  S.bye = () => { song = null; try { if (end) end.disconnect(); if (ac && !lent && ac.close && ac.state !== "closed") ac.close().catch(() => {}); } catch { /* 이미 닫혔다 */ } };
  if (house()) addEventListener("pagehide", S.bye);
  /* 누를 때마다 소리판이 깨어 있는지 본다 */
  ["pointerdown", "pointerup", "touchend", "keydown"].forEach(k => addEventListener(k, () => { if (on && (!ac || ac.state !== "running")) { ready(); beat(); } }, { capture: true, passive: true }));
  Object.defineProperty(S, "on", { get: () => on }); Object.defineProperty(S, "song", { get: () => song });
  return S;
})();
