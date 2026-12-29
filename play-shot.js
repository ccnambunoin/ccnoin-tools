/* 배틀: 작게 줄인 화면을 글자로 바꾸는 옆 일꾼 */
onmessage = async e => { const { p, t } = e.data; try { const c = new OffscreenCanvas(p.width, p.height); c.getContext("2d", { willReadFrequently: true }).drawImage(p, 0, 0); p.close(); postMessage(new FileReaderSync().readAsDataURL(await c.convertToBlob({ type: t, quality: .42 }))); } catch { postMessage(""); } };
