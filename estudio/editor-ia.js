/* Mesa Criativa · Canvas: IA dentro do navegador (nada sai do computador da pessoa).
   Remover objeto/mancha: LaMa (Apache-2.0). Remover fundo e selecionar assunto: ormbg (Apache-2.0). Motor: onnxruntime-web (MIT). */

FX_EXTRA.ort = FX_CDN + 'onnxruntime-web@1.20.1/dist/ort.min.js';
const FX_IA = {
  lama: { url: 'https://huggingface.co/Carve/LaMa-ONNX/resolve/main/lama_fp32.onnx', mb: 198, nome: 'remoção' },
  fundo: { url: 'https://huggingface.co/onnx-community/ormbg-ONNX/resolve/main/onnx/model_quantized.onnx', mb: 42, nome: 'recorte' }
};
FX_RASTER.push('iarem');
FERR.splice(FERR.findIndex(f => f[0] === 'wand') + 1, 0, ['iarem', 'G', 'Remover com IA (pinte por cima)', '<path d="M4 20 15 9"/><path d="m15 9 1-1"/><path d="M18 2.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9zM8 3l.6 1.4L10 5l-1.4.6L8 7l-.6-1.4L6 5l1.4-.6z"/>']);
const FX_SESS = {};
function fxIaAviso(txt, pct) {
  let el = $('#iabox'); if (!txt) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'iabox'; el.innerHTML = '<div class="ia-sp"></div><div class="ia-t"><b></b><i><u></u></i></div>'; $('#fxstage').appendChild(el); }
  el.querySelector('b').textContent = txt; const bar = el.querySelector('i'); bar.hidden = pct == null; if (pct != null) el.querySelector('u').style.width = Math.round(pct * 100) + '%';
}
async function fxIaSessao(k) {
  if (FX_SESS[k]) return FX_SESS[k]; const m = FX_IA[k];
  await fxLib('ort'); ort.env.wasm.wasmPaths = FX_CDN + 'onnxruntime-web@1.20.1/dist/'; ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 2) : 1;
  let buf = null; const nomeCache = 'mesa-ia-v1';
  try { const cache = await caches.open(nomeCache); const r = await cache.match(m.url); if (r) buf = await r.arrayBuffer(); } catch (e) { }
  if (!buf) {
    fxIaAviso(`Baixando a IA de ${m.nome} (${m.mb} MB, só na primeira vez)`, 0);
    const resp = await fetch(m.url); if (!resp.ok) throw new Error('não consegui baixar o modelo'); const total = +resp.headers.get('content-length') || m.mb * 1048576;
    const rd = resp.body.getReader(); const partes = []; let n = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; partes.push(value); n += value.length; fxIaAviso(`Baixando a IA de ${m.nome} (${m.mb} MB, só na primeira vez)`, n / total); }
    const blob = new Blob(partes); buf = await blob.arrayBuffer(); try { const cache = await caches.open(nomeCache); await cache.put(m.url, new Response(blob)); } catch (e) { }
  }
  fxIaAviso('Preparando a IA...'); FX_SESS[k] = await ort.InferenceSession.create(buf, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  return FX_SESS[k];
}
const fxEspera = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 30)));

/* ---------- remover fundo / selecionar assunto ---------- */
async function fxIaAlfa(img) {
  const cv = fxPixCanvas(img); const W = cv.width, H = cv.height; const S = 1024;
  const s = await fxIaSessao('fundo'); fxIaAviso('A IA está separando o assunto do fundo...'); await fxEspera();
  const t = document.createElement('canvas'); t.width = t.height = S; const tx = t.getContext('2d', { willReadFrequently: true }); tx.drawImage(cv, 0, 0, S, S);
  const d = tx.getImageData(0, 0, S, S).data; const f = new Float32Array(3 * S * S); for (let i = 0; i < S * S; i++) { f[i] = d[i * 4] / 255; f[i + S * S] = d[i * 4 + 1] / 255; f[i + 2 * S * S] = d[i * 4 + 2] / 255; }
  const r = await s.run({ pixel_values: new ort.Tensor('float32', f, [1, 3, S, S]) }); const a = r.alphas.data;
  const id = tx.createImageData(S, S); for (let i = 0; i < S * S; i++) { const v = Math.max(0, Math.min(255, a[i] * 255)); id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = 255; id.data[i * 4 + 3] = v; }
  tx.putImageData(id, 0, 0); const m = document.createElement('canvas'); m.width = W; m.height = H; const mx = m.getContext('2d', { willReadFrequently: true }); mx.imageSmoothingQuality = 'high'; mx.drawImage(t, 0, 0, W, H);
  return mx.getImageData(0, 0, W, H).data;
}
async function fxIaFundo(img) {
  if (!img || img.type !== 'image') return toast('Selecione uma imagem.'); if (ED.iaOcupada) return; ED.iaOcupada = true;
  try { const alfa = await fxIaAlfa(img); const cv = fxPixCanvas(img); const ctx = cv.getContext('2d', { willReadFrequently: true }); const id = ctx.getImageData(0, 0, cv.width, cv.height);
    for (let i = 3; i < id.data.length; i += 4) id.data[i] = id.data[i] * alfa[i] / 255; ctx.putImageData(id, 0, 0); img.__ver++; fxPixAtualiza(img); fxPixGrava(img); toast('Fundo removido com IA.'); }
  catch (e) { console.error(e); toast('A IA não conseguiu agora: ' + e.message); }
  finally { ED.iaOcupada = false; fxIaAviso(null); }
}
async function fxIaAssunto(img) {
  if (!img || img.type !== 'image') return toast('Selecione uma imagem.'); if (ED.iaOcupada) return; ED.iaOcupada = true;
  try { const alfa = await fxIaAlfa(img); const cv = img.__cv; const W = cv.width, H = cv.height; const m = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) m[i] = alfa[i * 4 + 3] > 127 ? 1 : 0;
    ED.sel = { img, w: W, h: H, mask: m }; fxSelOverlay(); fxFerramenta('wand', true); ED.canvas.setActiveObject(img); ED.canvas.requestRenderAll(); fxProps(); toast('Assunto selecionado. Apague, mantenha só ele ou inverta.'); }
  catch (e) { console.error(e); toast('A IA não conseguiu agora: ' + e.message); }
  finally { ED.iaOcupada = false; fxIaAviso(null); }
}

/* ---------- pincel "Remover com IA" ---------- */
function fxIaDown(opt) {
  const c = ED.canvas, p = c.getPointer(opt.e); const img = fxPixAlvo(p); if (!img) return toast('Pinte em cima de uma imagem.'); if (ED.iaOcupada) return;
  const cv = fxPixCanvas(img); if (!ED.iaMask || ED.iaMask.img !== img) { const m = document.createElement('canvas'); m.width = cv.width; m.height = cv.height; ED.iaMask = { img, cv: m }; }
  ED.iaTraco = { img, ult: fxPixPonto(img, p) }; fxIaPinta(ED.iaTraco.ult, ED.iaTraco.ult); c.requestRenderAll();
}
function fxIaMove(opt) { const tr = ED.iaTraco; if (!tr || !(opt.e.buttons & 1)) return; const q = fxPixPonto(tr.img, ED.canvas.getPointer(opt.e)); fxIaPinta(tr.ult, q); tr.ult = q; ED.canvas.requestRenderAll(); }
function fxIaPinta(a, b) { const x = ED.iaMask.cv.getContext('2d'); x.strokeStyle = '#FF3B6B'; x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = Math.max(2, ED.opt.tam / Math.abs(ED.iaMask.img.scaleX)); x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x + .01, b.y); x.stroke(); }
function fxIaUp() { if (!ED.iaTraco) return; ED.iaTraco = null; fxIaInpaint(ED.iaMask.img, ED.iaMask.cv); }
function fxIaMascaraDesenha(ctx) {
  const m = ED.iaMask; if (!m || !m.img.canvas) return; const img = m.img, v = ED.canvas.viewportTransform, M = img.calcTransformMatrix();
  ctx.save(); ctx.globalAlpha = ED.iaOcupada ? .35 + .2 * Math.sin(performance.now() / 180) : .5; ctx.transform(v[0], v[1], v[2], v[3], v[4], v[5]); ctx.transform(M[0], M[1], M[2], M[3], M[4], M[5]);
  ctx.beginPath(); ctx.rect(-img.width / 2, -img.height / 2, img.width, img.height); ctx.clip(); ctx.drawImage(m.cv, -img.width / 2 - (img.cropX || 0), -img.height / 2 - (img.cropY || 0)); ctx.restore();
  if (ED.iaOcupada) requestAnimationFrame(() => ED && ED.canvas.requestRenderAll());
}
async function fxIaInpaint(img, maskCv) {
  if (ED.iaOcupada) return; const cv = fxPixCanvas(img); const W = cv.width, H = cv.height;
  const md = maskCv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
  let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (md[(y * W + x) * 4 + 3] > 0) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  if (x1 < 0) return;
  ED.iaOcupada = true; ED.canvas.requestRenderAll();
  try {
    const s = await fxIaSessao('lama'); fxIaAviso('A IA está apagando e preenchendo...'); await fxEspera();
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1; let lado = Math.max(bw, bh) + Math.max(64, Math.max(bw, bh) * .6); lado = Math.min(lado, Math.max(W, H));
    let rx = Math.round((x0 + x1) / 2 - lado / 2), ry = Math.round((y0 + y1) / 2 - lado / 2); let rw = Math.round(Math.min(lado, W)), rh = Math.round(Math.min(lado, H)); rx = Math.max(0, Math.min(W - rw, rx)); ry = Math.max(0, Math.min(H - rh, ry));
    const S = 512; const ti = document.createElement('canvas'); ti.width = ti.height = S; const tix = ti.getContext('2d', { willReadFrequently: true }); tix.drawImage(cv, rx, ry, rw, rh, 0, 0, S, S);
    const tm = document.createElement('canvas'); tm.width = tm.height = S; const tmx = tm.getContext('2d', { willReadFrequently: true }); tmx.filter = 'blur(2px)'; tmx.drawImage(maskCv, rx, ry, rw, rh, 0, 0, S, S); tmx.filter = 'none';
    const di = tix.getImageData(0, 0, S, S).data, dm = tmx.getImageData(0, 0, S, S).data; const fi = new Float32Array(3 * S * S), fm = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) { fi[i] = di[i * 4] / 255; fi[i + S * S] = di[i * 4 + 1] / 255; fi[i + 2 * S * S] = di[i * 4 + 2] / 255; fm[i] = dm[i * 4 + 3] > 8 ? 1 : 0; }
    const r = await s.run({ image: new ort.Tensor('float32', fi, [1, 3, S, S]), mask: new ort.Tensor('float32', fm, [1, 1, S, S]) }); const o = r.output.data;
    const out = tix.createImageData(S, S); for (let i = 0; i < S * S; i++) { out.data[i * 4] = o[i]; out.data[i * 4 + 1] = o[i + S * S]; out.data[i * 4 + 2] = o[i + 2 * S * S]; out.data[i * 4 + 3] = 255; } tix.putImageData(out, 0, 0);
    // cola só a parte pintada, com borda suave, na resolução original
    const pr = document.createElement('canvas'); pr.width = rw; pr.height = rh; const px = pr.getContext('2d'); px.imageSmoothingQuality = 'high'; px.drawImage(ti, 0, 0, rw, rh);
    const fe = document.createElement('canvas'); fe.width = rw; fe.height = rh; const fx = fe.getContext('2d'); fx.filter = `blur(${Math.max(1.5, rw / 300)}px)`; fx.drawImage(maskCv, rx, ry, rw, rh, 0, 0, rw, rh); fx.drawImage(maskCv, rx, ry, rw, rh, 0, 0, rw, rh);
    px.globalCompositeOperation = 'destination-in'; px.drawImage(fe, 0, 0);
    const ctx = cv.getContext('2d'); const alfaAntes = ctx.getImageData(rx, ry, rw, rh); ctx.drawImage(pr, rx, ry);
    const depois = ctx.getImageData(rx, ry, rw, rh); for (let i = 3; i < depois.data.length; i += 4) depois.data[i] = Math.max(alfaAntes.data[i], depois.data[i]); ctx.putImageData(depois, rx, ry);
    img.__ver++; fxPixAtualiza(img); fxPixGrava(img);
  } catch (e) { console.error(e); toast('A IA não conseguiu agora: ' + e.message); }
  finally { ED.iaOcupada = false; ED.iaMask = null; fxIaAviso(null); ED.canvas.requestRenderAll(); }
}
/* usar a seleção da varinha (ou do assunto) como área para a IA apagar */
function fxIaApagaSelecao() {
  const s = ED.sel; if (!s) return; const m = document.createElement('canvas'); m.width = s.w; m.height = s.h; const x = m.getContext('2d'); const id = x.createImageData(s.w, s.h);
  for (let i = 0; i < s.mask.length; i++) if (s.mask[i]) id.data[i * 4 + 3] = 255; x.putImageData(id, 0, 0); x.filter = 'blur(3px)'; x.drawImage(m, 0, 0); const img = s.img; ED.sel = null; ED.iaMask = { img, cv: m }; fxProps(); fxIaInpaint(img, m);
}
