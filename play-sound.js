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
  const ready = () => { if (!on) return false; try { if (!ac) wire(new (window.AudioContext || window.webkitAudioContext)()); if (ac.state !== "running" && ac.resume) ac.resume(); return true; } catch { return false; } };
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
    paper: t => { hiss({ t, len: .13, vol: .16, f: 2600, f1: 5400, q: .7, at: .03 }); hiss({ t: t + .07, len: .06, vol: .08, type: "highpass", f: 5200 }); },
    swish: t => { hiss({ t, len: .24, vol: .24, f: 900, f1: 4600, q: 1.4, at: .07 }); }, /* 반려한 서류가 휙 */
    pen: t => [0, .07, .13].forEach((a, i) => hiss({ t: t + a, len: .06, vol: .15, f: 3000 + i * 500, q: 2.5, at: .012 })),
    /* 퇴근길 */
    near: t => { hiss({ t, len: .16, vol: .17, f: 1500, f1: 520, q: 2, at: .03 }); }, coffee: t => { bell(hz(79), t, .15, .3); bell(hz(84), t + .07, .15, .3); bell(hz(91), t + .14, .13, .55); }, guard: t => { tone({ f: 620, f1: 180, t, len: .3, vol: .2, type: "triangle" }); hiss({ t, len: .22, vol: .22, type: "highpass", f: 2600 }); },
    hurt: t => { thud(t, .7, 210, .24); hiss({ t, len: .2, vol: .3, type: "lowpass", f: 1800 }); tone({ f: 330, f1: 82, t: t + .12, len: .5, vol: .15, type: "sawtooth", lp: 900 }); }, door: t => { bell(hz(76), t, .18, .4); bell(hz(72), t + .17, .18, .6); }, /* 다음 곳으로 */
    /* 틀린그림찾기 */
    find: (t, n = 0) => { const k = UP[Math.min(6, Math.max(0, n - 1))]; [79, 84, 91].forEach((m, i) => bell(hz(m + k), t + i * .055, .13, .36)); },
    /* 졸지 마! */
    wake: (t, n = 0) => { const k = UP[Math.min(8, Math.max(0, n - 1))]; tone({ f: 300, f1: 1050, t, len: .12, vol: .2, type: "triangle" }); bell(hz(81 + k), t + .06, .16, .28); }, yawn: t => tone({ f: 250, f1: 168, t, len: .5, vol: .045, type: "triangle", at: .16 }), snore: t => { hiss({ t, len: .36, vol: .045, f: 260, q: 5, at: .16 }); }, bust: t => { [0, .13].forEach(a => tone({ f: 196, f1: 176, t: t + a, len: .11, vol: .16, type: "square", lp: 900 })); },
    /* 도시락 탑 */
    drop: t => { wood(240, t, .4, .12); thud(t, .3, 130, .1); }, fit: (t, n = 0) => { const k = UP[Math.min(UP.length - 1, Math.max(0, n - 1))]; wood(300, t, .3, .1); [0, 4, 7].forEach((m, i) => bell(hz(74 + k + m), t + .02 + i * .03, .11, .32)); }, slice: t => { hiss({ t, len: .1, vol: .2, f: 5200, f1: 2200, q: 1.2 }); wood(210, t + .02, .32, .12); },
    crash: t => { for (let i = 0; i < 9; i++) { const a = i * .075 + (i % 3) * .013; wood(170 + (i * 97) % 260, t + a, .32 - i * .02, .14); hiss({ t: t + a, len: .07, vol: .13, f: 900 + (i * 523) % 2400, q: 1 }); } thud(t + .62, .6, 130, .3); }
  };
  S.names = Object.keys(FX);
  /* 노래에 묻히는 작은 소리는 키운다 */
  const LOUD = { tick: 3, count: 2, pop: 3, pen: 2.6, paper: 2.6, swish: 2.2, near: 3, snore: 7, yawn: 2, stamp: 2, drop: 1.6, guard: 2, bust: 1.7, bad: 1.8, boss: 1.6, slice: 1.4, coffee: 1.4, crash: .85 };
  S.play = (kind, n) => { if (on && kind === "stamp" && navigator.vibrate) try { navigator.vibrate(18); } catch { /* 진동이 없는 기기 */ } if (!FX[kind] || !ready()) return; const all = fx; try { fx = ac.createGain(); fx.gain.value = LOUD[kind] || 1; fx.connect(all); FX[kind](ac.currentTime + .004, n); } catch { /* 소리가 안 나도 게임은 된다 */ } fx = all; };

  /* ── 노래 ── 한 줄이 네 마디, 한 마디가 8분음표 여덟 개. 숫자는 계이름(1=도, 8=높은 도), 0은 쉼 */
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10];
  const TUNE = {
    docs: { bpm: [98, 150], key: 60, lead: "wood", ch: [1, 6, 4, 5], a: ["50358075", "60531000", "40689086", "70567090"], b: ["a0805080", "98603060", "86406080", "90752050"] },
    dodge: { bpm: [108, 184], key: 57, min: true, lead: "reed", ch: [1, 6, 7, 1], run: true, a: ["11035043", "60531030", "70542040", "54321000"], b: ["80875070", "80653050", "90754050", "75421010"] },
    spot: { bpm: [88, 136], key: 62, min: true, lead: "pluck", ch: [1, 1, 4, 5], swing: .16, a: ["10032000", "10504300", "40065000", "50705000"], b: ["80075000", "60503000", "40608060", "54325000"] },
    doze: { bpm: [80, 140], key: 65, lead: "bell", ch: [1, 3, 4, 5], swing: .2, a: ["30050030", "50070050", "60806040", "50002000"], b: ["80050030", "70050030", "60401040", "20405070"] },
    pass: { bpm: [104, 158], key: 55, lead: "wood", ch: [1, 5, 6, 4], march: true, a: ["10123050", "50432000", "30346080", "60543010"], b: ["80765030", "70652050", "80636080", "40605050"] },
    lunch: { bpm: [98, 154], key: 62, lead: "pluck", ch: [1, 4, 1, 5], a: ["30508050", "60806040", "50301030", "20507000"], b: ["a0853050", "80646080", "a0985030", "70905000"] }
  };
  S.tunes = Object.keys(TUNE);
  const deg = (T, d) => { const s = T.min ? MIN : MAJ, i = d - 1; return T.key + s[(i % 7 + 7) % 7] + 12 * Math.floor(i / 7); };
  /* q: 급한 정도 0~1. 0.35부터 북, 0.6부터 높은 가락, 0.85부터 반음 두 개 위로 */
  const bar = (T, t, n, d, q) => { /* n: 노래가 시작되고 몇 번째 8분음표인지, d: 그 길이(초) */
    const i = n % 8, m = Math.floor(n / 8), up = q > .85 ? 2 : 0, c = T.ch[m % 4], line = (Math.floor(m / 4) % 2 ? T.b : T.a)[m % 4], ch = line[i], v = ch === "a" ? 10 : +ch, at = t + (i % 2 ? d * (T.swing || 0) : 0), inst = { wood, pluck, bell, reed: (f, a, vol, len, to) => tone({ f, t: a, len, vol: vol * .5, type: "square", lp: 1500 + 1600 * q, to }) }[T.lead];
    if (v) { const f = hz(deg(T, v) + 12 + up); inst(f, at, .3, d * 1.7, mus); if (q > .6) tone({ f: f * 2, t: at, len: d * .8, vol: .055, type: "triangle", to: mus }); }
    /* 저음 */ const root = hz(deg(T, c) - 12 + up); if (T.run ? true : i % 4 === 0 || q > .5 && i % 2 === 0) tone({ f: T.run && i % 2 ? root * 2 : i === 4 ? hz(deg(T, c + 4) - 24 + up + (deg(T, c + 4) - deg(T, c) > 7 ? 0 : 12)) : root, t: at, len: d * (T.run ? .9 : 1.6), vol: T.run ? .3 : .4, type: "triangle", lp: 620, to: mus });
    /* 받쳐 주는 화음은 엇박에 */ if (i % 4 === 2 || T.march && i % 2 === 1) [c, c + 2, c + 4].forEach(k => tone({ f: hz(deg(T, k) + (deg(T, k) > T.key + 9 ? 0 : 12) + up), t: at, len: d * .9, vol: .065, type: "triangle", lp: 1900, to: mus }));
    /* 북 */ hiss({ t: at, len: .03, vol: i % 2 ? .05 : .03, type: "highpass", f: 6500, to: mus }); if (q > .3 && i % 4 === 0) thud(at, .5, 128, .13, mus); if (q > .3 && i % 8 === 4 || q > .7 && i % 4 === 2) { hiss({ t: at, len: .1, vol: .2, f: 1700, q: .7, to: mus }); } if (q > .6) hiss({ t: at + d / 2, len: .025, vol: .06, type: "highpass", f: 7500, to: mus }); if (q > .85 && i > 5) hiss({ t: at + d / 2, len: .05, vol: .16, f: 1900, q: .7, to: mus });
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
