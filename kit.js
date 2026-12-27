/*
  사진 도구(photo.html)와 가리기 도구(mask.html)가 함께 쓰는 기능: 파일 넣기, 사진 열기(아이폰 HEIC 포함), 저장, 내 설정.
  모두 이 기기 안에서만 처리합니다. 고치면 두 파일의 kit.js?v= 숫자를 하나 올립니다.
*/
(() => {
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const kb = n => n >= 1048576 ? (n / 1048576).toFixed(1) + "MB" : Math.max(1, Math.round(n / 1024)) + "KB";
  const today = () => { const d = new Date(); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`; };
  const base = n => n.replace(/\.[^.]+$/, "");
  const touch = matchMedia("(pointer:coarse)").matches;
  const canPick = "showSaveFilePicker" in window && window.self === window.top;
  const canShare = touch && !!navigator.canShare && navigator.canShare({ files: [new File(["x"], "x.jpg", { type: "image/jpeg" })] });
  class UserError extends Error {}

  document.body.insertAdjacentHTML("beforeend", `<div class="busy" id="busy" role="status"><div class="spin"></div><span id="busyT"></span></div><div class="toast" id="toast" role="status"></div>`);
  let tt; const toast = (t, ok) => { const el = $("#toast"); el.textContent = t; el.classList.toggle("yay", ok === true); el.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => el.classList.remove("show"), 4800); };
  const busy = (on, t) => { $("#busy").classList.toggle("on", !!on); if (t) $("#busyT").textContent = t; };
  const rest = () => new Promise(r => setTimeout(r));   /* 화면이 멈춘 듯 보이지 않게 한 번 쉬어 준다 */

  /* ── 파일 넣기 ── */
  const zones = [];
  function drop(zone, input, onFiles, when) {
    const give = l => { const f = [...l]; if (f.length) onFiles(f); };
    input.addEventListener("change", () => { const f = [...input.files]; input.value = ""; give(f); });
    if (zone) { ["dragenter", "dragover"].forEach(e => zone.addEventListener(e, () => zone.classList.add("over"))); ["dragleave", "drop"].forEach(e => zone.addEventListener(e, () => zone.classList.remove("over"))); }
    zones.push({ give, when });
  }
  const files = e => e.dataTransfer && [...e.dataTransfer.types].includes("Files");
  addEventListener("dragover", e => { if (files(e)) { e.preventDefault(); document.body.classList.add("drag"); } });
  addEventListener("dragleave", e => { if (!e.relatedTarget) document.body.classList.remove("drag"); });
  addEventListener("drop", e => { document.body.classList.remove("drag"); if (!files(e)) return; e.preventDefault(); zones.find(z => z.when())?.give(e.dataTransfer.files); });
  if (touch) document.querySelectorAll("[data-touch]").forEach(e => { e.textContent = e.dataset.touch; });

  /* ── 할 일 고르기(탭) ── */
  function tabs(ids, onShow) {
    const show = t => { if (!ids.includes(t)) t = ids[0]; document.querySelectorAll(".tab").forEach(x => { const on = x.dataset.tab === t; x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1; }); ids.forEach(i => { $("#" + i).hidden = i !== t; }); api.tab = t; onShow?.(t); };
    document.querySelectorAll(".tab").forEach(b => { b.addEventListener("click", () => { show(b.dataset.tab); history.replaceState(null, "", "#" + b.dataset.tab); });
      b.addEventListener("keydown", e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const l = [...document.querySelectorAll(".tab")], n = l[(l.indexOf(b) + d + l.length) % l.length]; n.click(); n.focus(); }); });
    show(location.hash.slice(1)); addEventListener("hashchange", () => show(location.hash.slice(1)));
  }

  /* ── 사진 열기 ── */
  const isPhoto = f => /^image\//.test(f.type) && !/svg/.test(f.type) || /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif)$/i.test(f.name);
  const isHeic = async f => /\.(heic|heif)$/i.test(f.name) || /hei[cf]/.test(f.type) || /^(heic|heix|hevc|hevx|mif1|msf1)$/.test(await f.slice(8, 12).text());
  const module = async (url, sum) => { const r = await fetch(url, { integrity: sum }); return import(URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: "text/javascript" }))); };
  let heic;
  /* 어떤 사진이든 똑바로 세운 그림(ImageBitmap)으로. 못 여는 사진은 오류 */
  async function open(f) {
    try { return await createImageBitmap(f, { imageOrientation: "from-image" }); }
    catch (e) {
      if (!await isHeic(f)) throw e;
      heic ||= module("https://cdn.jsdelivr.net/npm/heic-to@1.6.7/dist/csp/heic-to.min.js", "sha384-DGA0VYTCHvs5S5J0YlnqNdEN9cADJ/BEO+Qf26TzGRbsZ/FrWWvEdDdAnLvySm2I").catch(x => { heic = null; throw x; });
      return (await heic).heicTo({ blob: f, type: "bitmap" });
    }
  }
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const pen = (c, o) => { const g = c.getContext("2d", o); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; return g; };
  /* 크게 줄일 때는 반씩 줄여야 어느 브라우저에서나 매끈하다 */
  function shrink(src, sx, sy, sw, sh, w, h, back) {
    let cur = src, x = sx, y = sy, cw = sw, ch = sh;
    while (cw / 2 > w && ch / 2 > h) { const c = canvas(cw / 2, ch / 2); pen(c).drawImage(cur, x, y, cw, ch, 0, 0, c.width, c.height); cur = c; x = y = 0; cw = c.width; ch = c.height; }
    const o = canvas(w, h), g = pen(o); if (back) { g.fillStyle = back; g.fillRect(0, 0, o.width, o.height); } g.drawImage(cur, x, y, cw, ch, 0, 0, o.width, o.height); return o;
  }
  const blob = (c, type, q) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new UserError("사진이 너무 커서 만들지 못했어요. 크기를 줄여 주세요")), type, q));
  async function thumb(bmp) { const k = Math.min(1, 220 / Math.max(bmp.width, bmp.height)); return URL.createObjectURL(await blob(shrink(bmp, 0, 0, bmp.width, bmp.height, bmp.width * k, bmp.height * k, "#fff"), "image/jpeg", .8)); }

  /* ── 저장 ── */
  const EXT = { jpg: ["사진 파일", "image/jpeg"], png: ["사진 파일", "image/png"], webp: ["사진 파일", "image/webp"], zip: ["압축 파일", "application/zip"], xlsx: ["엑셀 파일", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"], txt: ["글 파일", "text/plain"] };
  function safe(n) {
    const m = String(n).match(/^(.*?)(\.[A-Za-z0-9]{2,4})?$/), ext = m[2] || ""; let b = m[1].replace(/[\\/:*?"<>|\x00-\x1f]/g, "_").replace(/[. ]+$/, "").trim() || "파일";
    if (b.length > 80) b = b.slice(0, 80) + "…"; return b + ext;
  }
  const download = (b, name) => { const url = URL.createObjectURL(b), a = Object.assign(document.createElement("a"), { href: url, download: name }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 20000); };
  let saving = false;
  /* 크롬·엣지는 바탕화면이 먼저 열리는 저장 창, 휴대폰은 공유 창, 그 밖은 다운로드 폴더.
     make() 는 { files: [{ name, blob }], info } 를 준다. 여러 개면 압축 파일 하나로 묶는다. */
  async function save({ name, ext, msg, make, share = true }) {
    if (saving) return false; saving = true; name = safe(name); let handle = null;
    const phone = canShare && share;
    try {
      if (canPick && !phone) {
        try { handle = await showSaveFilePicker({ suggestedName: name, startIn: "desktop", types: [{ description: EXT[ext][0], accept: { [EXT[ext][1]]: ["." + ext] } }] }); }
        catch (e) { if (e.name === "AbortError") return false; if (e.name === "NotAllowedError") { toast("저장 창이 이미 떠 있어요. 그 창에서 ‘저장’을 눌러 주세요"); return false; } }
      }
      busy(true, msg || "만드는 중이에요"); await rest();
      let out, info = "";
      try {
        const r = await make(); info = r.info || "";
        if (phone) { busy(false); return await shareSheet(r.files, info); }
        if (ext === "zip") { if (!window.JSZip) throw new UserError("여러 장을 묶는 부품을 인터넷에서 못 받았어요. 새로 고침하거나 한 장씩 저장해 주세요"); const z = new JSZip(); r.files.forEach(f => z.file(f.name, f.blob)); out = await z.generateAsync({ type: "blob" }); } else out = r.files[0].blob;
      } catch (e) {
        console.error(e); if (handle?.remove) try { await handle.remove(); } catch {}
        toast(e instanceof UserError ? e.message : "만들다가 문제가 생겼어요. 파일을 확인하고 다시 해 주세요"); return false;
      }
      if (handle) {
        try { const w = await handle.createWritable(); await w.write(out); await w.close(); } catch (e) { console.error(e); toast("저장하지 못했어요. 같은 이름의 파일이 열려 있으면 닫고 다시 해 주세요"); return false; }
        toast(`저장했어요: ${handle.name}${info ? ", " + info : ""}`, true);
      } else { download(out, name); toast(`다운로드 폴더에 저장했어요${info ? ", " + info : ""}`, true); }
      return true;
    } finally { busy(false); saving = false; }
  }
  /* 휴대폰: 만든 뒤 한 번 더 눌러야 공유 창이 열린다(브라우저 규칙) */
  function shareSheet(list, info) {
    return new Promise(done => {
      const box = document.createElement("div"); box.className = "ready"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "저장하기");
      box.innerHTML = `<p>다 됐어요${info ? ". " + esc(info) : ""}</p><button class="btn primary" data-a="share">사진첩에 저장하거나 보내기</button><button class="btn" data-a="down">파일로 받기</button><button class="link" data-a="no">닫기</button>`;
      document.body.append(box); box.querySelector("button").focus();
      box.onclick = async e => {
        const a = e.target.closest("button")?.dataset.a; if (!a) return; let ok = false;
        if (a === "share") { const fs = list.map(f => new File([f.blob], f.name, { type: f.blob.type })); try { if (!navigator.canShare({ files: fs })) throw 0; await navigator.share({ files: fs }); ok = true; } catch (x) { if (x?.name === "AbortError") return; toast("공유 창을 열지 못했어요. ‘파일로 받기’를 눌러 주세요"); return; } }
        if (a === "down") { if (list.length > 1) { const z = new JSZip(); list.forEach(f => z.file(f.name, f.blob)); download(await z.generateAsync({ type: "blob" }), `사진_${today()}.zip`); } else download(list[0].blob, list[0].name); toast("다운로드 폴더에 저장했어요", true); ok = true; }
        box.remove(); done(ok);
      };
    });
  }
  const where = touch ? (canShare ? "저장을 누르면 사진첩에 넣거나 보낼 곳을 고르는 창이 열려요. ‘파일로 받기’를 고르면 다운로드에 남아요." : "저장한 파일은 휴대폰의 ‘다운로드’나 ‘파일’ 앱에서 찾을 수 있어요.")
    : canPick ? "저장을 누르면 바탕화면이 열린 저장 창이 떠요. 이름을 보고 ‘저장’만 누르면 돼요." : "이 브라우저에서는 ‘다운로드’ 폴더에 저장돼요. Ctrl + J를 누르면 바로 찾을 수 있어요.";
  document.querySelectorAll("[data-where]").forEach(e => { e.textContent = where; });

  /* ── 내 설정: 미리 만든 것 + 직접 저장한 것. 이 기기에만 남는다(파일·이름은 남기지 않는다) ── */
  function presets(el, { key, builtin, get, set }) {
    const K = "ccnoin-tools:set:" + key; let mine = [], on = null;
    try { mine = JSON.parse(localStorage.getItem(K) || "[]").filter(x => x && typeof x.name === "string" && x.set && typeof x.set === "object").slice(0, 20); } catch {}
    const keep = () => { try { localStorage.setItem(K, JSON.stringify(mine)); return true; } catch { return false; } };
    const all = () => [...builtin, ...mine];
    const draw = (form = false) => {
      el.innerHTML = `<b>빠른 설정</b><div class="row">${all().map((p, i) => `<span class="chip"><button type="button" class="word" data-p="${i}" aria-pressed="${on === i}">${esc(p.name)}</button>${i >= builtin.length ? `<button type="button" class="del" data-d="${i}" aria-label="${esc(p.name)} 지우기">✕</button>` : ""}</span>`).join("")}</div>`
        + (form ? `<form class="keep"><input class="field" maxlength="20" placeholder="이름 (예: 소식지용)" aria-label="설정 이름"><button class="btn primary">저장</button></form>` : `<button type="button" class="link" data-n>지금 설정을 내 설정으로 저장</button>`);
      if (form) { const f = el.querySelector("form"), i = f.querySelector("input"); i.focus();
        i.onkeydown = e => { if (e.key === "Escape") draw(); };
        f.onsubmit = e => { e.preventDefault(); const n = i.value.trim(); if (!n) return i.focus(); const at = mine.findIndex(x => x.name === n), v = { name: n, set: JSON.parse(JSON.stringify(get())) }; if (at < 0) mine.push(v); else mine[at] = v; on = builtin.length + (at < 0 ? mine.length - 1 : at); const ok = keep(); draw(); toast(ok ? `‘${n}’ 저장했어요. 다음에도 여기서 바로 고를 수 있어요` : "이 브라우저에서는 설정을 남길 수 없어요. 지금 화면에서만 쓸 수 있어요"); }; }
    };
    el.onclick = e => { const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.p) { on = +b.dataset.p; set(JSON.parse(JSON.stringify(all()[on].set))); draw(); el.querySelector(`[data-p="${on}"]`)?.focus(); }
      else if (b.dataset.d) { const p = mine.splice(b.dataset.d - builtin.length, 1)[0]; on = null; keep(); draw(); toast(`‘${p.name}’ 지웠어요`); }
      else if ("n" in b.dataset) draw(true); };
    draw(); return { off() { if (on !== null) { on = null; el.querySelectorAll("[data-p]").forEach(b => b.setAttribute("aria-pressed", false)); } } };
  }

  /* ── 설정 칸 잇기 ──
     data-k="이름" 을 단 칸(단추 묶음의 data-v, 입력칸)이 S 의 값과 함께 움직인다. data-if="size=long|pct" 는 그때만 보인다. */
  function bind(root, S, change) {
    const typed = (k, v) => typeof S[k] === "number" ? (Number.isFinite(+v) && v !== "" ? +v : S[k]) : typeof S[k] === "boolean" ? v === true || v === "true" : v;
    const put = (k, v, el) => { v = typed(k, v); if (typeof v === "number" && el?.type === "number") v = Math.min(+(el.max || 1e9), Math.max(+(el.min || 0), Math.round(v))); if (S[k] === v) return; S[k] = v; sync(el); change(k); };
    const test = c => c.split("&").every(t => { const m = t.match(/^(!?)(\w+)(?:=(.*))?$/), v = S[m[2]], y = m[3] === undefined ? !!v : m[3].split("|").includes(String(v)); return m[1] ? !y : y; });
    function sync(skip) {
      root.querySelectorAll("[data-k]").forEach(el => { const v = S[el.dataset.k];
        if (el.matches("input,select")) { if (el.type === "checkbox") el.checked = !!v; else if (el !== skip || el.type === "range") { if (document.activeElement !== el || el.type === "range") el.value = v; } }
        else el.querySelectorAll("[data-v]").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === String(v))); });
      root.querySelectorAll("[data-if]").forEach(el => { el.hidden = !test(el.dataset.if); });
      root.querySelectorAll("output[data-o]").forEach(o => { o.textContent = S[o.dataset.o] + (o.dataset.u || ""); });
    }
    root.addEventListener("click", e => { const b = e.target.closest("[data-v]"), g = b?.closest("[data-k]"); if (g && root.contains(g) && !g.matches("input")) put(g.dataset.k, b.dataset.v); });
    root.addEventListener("input", e => { const el = e.target.closest("input[data-k],select[data-k]"); if (el && el.type !== "number") put(el.dataset.k, el.type === "checkbox" ? el.checked : el.value, el); });
    root.addEventListener("change", e => { const el = e.target.closest("input[data-k]"); if (el && el.type === "number") { put(el.dataset.k, el.value, el); el.value = S[el.dataset.k]; } });
    root.addEventListener("focusout", e => { const el = e.target.closest?.("input[data-k]"); if (el && el.type === "number") el.value = S[el.dataset.k]; });
    sync(); return sync;
  }

  const api = window.KIT = { $, esc, kb, today, base, touch, UserError, toast, busy, rest, drop, tabs, isPhoto, open, module, canvas, pen, shrink, blob, thumb, save, safe, presets, bind, tab: "" };
})();
