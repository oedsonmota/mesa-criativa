/* Mesa Criativa · Canvas: imagem (pixels). Borracha, pincel, carimbo, corretivo, desfoque, clarear/escurecer,
   varinha mágica, recorte, remoção de fundo, conta-gotas. Abre e exporta PSD com camadas (ag-psd, MIT)
   e exporta AI/PDF vetorial (svg2pdf.js, MIT). */

FX_EXTRA.svgpdf = FX_CDN + 'svg2pdf.js@2.2.4/dist/svg2pdf.umd.min.js';

/* ---------- base ---------- */
function fxPixCanvas(img) {
  if (img.__cv) return img.__cv;
  const src = img._originalElement || img._element; const W = src.naturalWidth || src.width, H = src.naturalHeight || src.height;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d', { willReadFrequently: true }).drawImage(src, 0, 0);
  img.setElement(cv, { width: img.width, height: img.height }); img.__cv = cv; img.__ver = (img.__ver || 0) + 1; return cv;
}
function fxPixAtualiza(img) {
  if (img.filters && img.filters.length) { if (!img.__raf) img.__raf = requestAnimationFrame(() => { img.__raf = 0; img.applyFilters(); img.dirty = true; ED && ED.canvas.requestRenderAll(); }); }
  else { img.dirty = true; ED.canvas.requestRenderAll(); }
}
function fxPixGrava(img) {
  clearTimeout(img.__tg); img.__tg = setTimeout(() => {
    if (!img.__cv) return; const v = img.__ver; const url = img.__cv.toDataURL('image/png'); const el = new Image();
    el.onload = () => { if (img.__ver !== v || !img.__cv) return; img.setElement(el, { width: img.width, height: img.height }); delete img.__cv; img.dirty = true; if (ED) { ED.canvas.requestRenderAll(); fxHist(); fxSalva(); } };
    el.src = url;
  }, 350);
}
function fxPixPonto(img, p) { const l = fabric.util.transformPoint(p, fabric.util.invertTransform(img.calcTransformMatrix())); return { x: l.x + img.width / 2 + (img.cropX || 0), y: l.y + img.height / 2 + (img.cropY || 0) }; }
function fxPixTela(img, q) { return fabric.util.transformPoint({ x: q.x - img.width / 2 - (img.cropX || 0), y: q.y - img.height / 2 - (img.cropY || 0) }, img.calcTransformMatrix()); }
const FX_DABS = {};
function fxDab(r, dureza) {
  r = Math.max(1, Math.round(r)); const k = r + ':' + Math.round(dureza * 20); if (FX_DABS[k]) return FX_DABS[k];
  const cv = document.createElement('canvas'); cv.width = cv.height = r * 2; const x = cv.getContext('2d'); const g = x.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(Math.min(.99, Math.max(.01, dureza)), 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2);
  const ks = Object.keys(FX_DABS); if (ks.length > 40) delete FX_DABS[ks[0]]; return (FX_DABS[k] = cv);
}
let FX_TMP = null; function fxTmp(w, h) { if (!FX_TMP) FX_TMP = document.createElement('canvas'); FX_TMP.width = Math.max(1, Math.ceil(w)); FX_TMP.height = Math.max(1, Math.ceil(h)); const x = FX_TMP.getContext('2d', { willReadFrequently: true }); x.clearRect(0, 0, FX_TMP.width, FX_TMP.height); return [FX_TMP, x]; }

/* ---------- pincéis de pixel ---------- */
function fxPixAlvo(p) { const at = ED.canvas.getActiveObject(); if (at && at.type === 'image' && at.containsPoint(new fabric.Point(p.x, p.y), null, true)) return at; return fxAcha(p, o => o.type === 'image'); }
function fxPixDown(opt) {
  if (ED.tool === 'iarem') return fxIaDown(opt);
  const c = ED.canvas, e = opt.e, p = c.getPointer(e), t = ED.tool;
  if (t === 'wand') return fxVarinha(p, e.shiftKey);
  const img = fxPixAlvo(p); if (!img) return toast('Passe o pincel em cima de uma imagem.');
  const q = fxPixPonto(img, p);
  if (t === 'clone' && e.altKey) { ED.cloneOrig = { img, q, off: null, tela: p }; fxProps(); c.requestRenderAll(); return toast('Origem marcada. Agora pinte onde quer copiar.'); }
  if (t === 'clone' && (!ED.cloneOrig || ED.cloneOrig.img !== img)) return toast('Segure ⌥ (Alt) e clique para marcar de onde copiar.');
  if (c.getActiveObject() !== img) { c.setActiveObject(img); }
  const cv = fxPixCanvas(img); img.__ver++;
  ED.traco = { img, cv, ult: q, snap: null, sobra: 0 };
  if (t === 'clone') { const s = document.createElement('canvas'); s.width = cv.width; s.height = cv.height; s.getContext('2d').drawImage(cv, 0, 0); ED.traco.snap = s; if (!ED.cloneOrig.off) ED.cloneOrig.off = { x: ED.cloneOrig.q.x - q.x, y: ED.cloneOrig.q.y - q.y }; }
  fxDabEm(ED.traco, q); fxPixAtualiza(img);
}
function fxPixMove(opt) {
  const c = ED.canvas; fxCursorPixel(opt.e); if (ED.tool === 'iarem') return fxIaMove(opt);
  const tr = ED.traco; if (!tr || !(opt.e.buttons & 1)) return;
  const q = fxPixPonto(tr.img, c.getPointer(opt.e)); const r = ED.opt.tam / 2 / Math.abs(tr.img.scaleX); const passo = Math.max(1, r * 0.22);
  const dx = q.x - tr.ult.x, dy = q.y - tr.ult.y, d = Math.hypot(dx, dy); if (d < passo) return;
  const n = Math.floor(d / passo); for (let i = 1; i <= n; i++) fxDabEm(tr, { x: tr.ult.x + dx * i / n, y: tr.ult.y + dy * i / n });
  tr.ult = q; fxPixAtualiza(tr.img);
}
function fxPixUp() { if (ED.tool === 'iarem') return fxIaUp(); const tr = ED.traco; if (!tr) return; ED.traco = null; fxPixGrava(tr.img); }
function fxDabEm(tr, q) {
  const t = ED.tool, o = ED.opt, cv = tr.cv, ctx = cv.getContext('2d', { willReadFrequently: true });
  const r = Math.max(1, o.tam / 2 / Math.abs(tr.img.scaleX)); const dab = fxDab(r, o.dureza); const a = o.forca / 100;
  const x0 = q.x - r, y0 = q.y - r, D = r * 2;
  ctx.save();
  if (t === 'eraser') { ctx.globalCompositeOperation = 'destination-out'; ctx.globalAlpha = a; ctx.drawImage(dab, x0, y0, D, D); }
  else if (t === 'pixbrush') { const [tc, tx] = fxTmp(D, D); tx.fillStyle = ED.cor; tx.fillRect(0, 0, D, D); tx.globalCompositeOperation = 'destination-in'; tx.drawImage(dab, 0, 0, D, D); ctx.globalAlpha = a * 0.6; ctx.drawImage(tc, x0, y0); }
  else if (t === 'clone') { const off = ED.cloneOrig.off; const [tc, tx] = fxTmp(D, D); tx.drawImage(tr.snap, x0 + off.x, y0 + off.y, D, D, 0, 0, D, D); tx.globalCompositeOperation = 'destination-in'; tx.drawImage(dab, 0, 0, D, D); ctx.globalAlpha = a; ctx.drawImage(tc, x0, y0); ED.cloneOrig.tela = fxPixTela(tr.img, { x: q.x + off.x, y: q.y + off.y }); }
  else if (t === 'blurb' || t === 'dodge') {
    const pad = Math.ceil(r); const [tc, tx] = fxTmp(D + pad * 2, D + pad * 2);
    tx.filter = t === 'blurb' ? `blur(${Math.max(1, r * 0.18 * (0.4 + a))}px)` : (ED.opt.modoDodge === 'clarear' ? 'brightness(1.18)' : 'brightness(0.84)');
    tx.drawImage(cv, x0 - pad, y0 - pad, D + pad * 2, D + pad * 2, 0, 0, D + pad * 2, D + pad * 2); tx.filter = 'none';
    tx.globalCompositeOperation = 'destination-in'; tx.drawImage(dab, pad, pad, D, D);
    ctx.globalAlpha = t === 'blurb' ? Math.min(1, .5 + a / 2) : a * 0.35; ctx.drawImage(tc, pad, pad, D, D, x0, y0, D, D);
  }
  else if (t === 'heal') fxCorretivo(ctx, cv, q, r, a);
  ctx.restore();
}
/* corretivo: copia a textura de um ponto vizinho parecido e ajusta a cor média ao redor */
function fxCorretivo(ctx, cv, q, r, forca) {
  r = Math.max(2, Math.round(r)); const dist = Math.round(r * 2.3), M = dist + r + 2; const bx = Math.round(q.x) - M, by = Math.round(q.y) - M, S = M * 2;
  const sx = Math.max(0, bx), sy = Math.max(0, by), sw = Math.min(cv.width, bx + S) - sx, sh = Math.min(cv.height, by + S) - sy; if (sw <= 0 || sh <= 0) return;
  const img = ctx.getImageData(sx, sy, sw, sh), d = img.data, orig = new Uint8ClampedArray(d);
  const px = (x, y) => { x = Math.round(x) - sx; y = Math.round(y) - sy; if (x < 0 || y < 0 || x >= sw || y >= sh) return -1; return (y * sw + x) * 4; };
  const media = (cx, cy, rr, anel) => { let s = [0, 0, 0], s2 = 0, n = 0; const passo = Math.max(1, rr / 10); for (let y = -rr * (anel ? 1.5 : 1); y <= rr * (anel ? 1.5 : 1); y += passo) for (let x = -rr * (anel ? 1.5 : 1); x <= rr * (anel ? 1.5 : 1); x += passo) { const dd = Math.hypot(x, y); if (anel ? (dd < rr * 1.1 || dd > rr * 1.5) : dd > rr) continue; const i = px(cx + x, cy + y); if (i < 0 || orig[i + 3] < 10) continue; s[0] += orig[i]; s[1] += orig[i + 1]; s[2] += orig[i + 2]; s2 += orig[i] * orig[i] + orig[i + 1] * orig[i + 1] + orig[i + 2] * orig[i + 2]; n++; } if (!n) return null; const m = s.map(v => v / n); return { m, sd: Math.sqrt(Math.max(0, s2 / n / 3 - (m[0] * m[0] + m[1] * m[1] + m[2] * m[2]) / 3)) }; };
  const anel = media(q.x, q.y, r, true); if (!anel) return;
  let melhor = null; for (let k = 0; k < 12; k++) { const ang = k * Math.PI / 6; const cx = q.x + Math.cos(ang) * dist, cy = q.y + Math.sin(ang) * dist; const m = media(cx, cy, r, false); if (!m) continue; const sc = Math.abs(m.m[0] - anel.m[0]) + Math.abs(m.m[1] - anel.m[1]) + Math.abs(m.m[2] - anel.m[2]) + m.sd * 0.8; if (!melhor || sc < melhor.sc) melhor = { sc, cx, cy, m: m.m }; }
  if (!melhor) return; const dm = [0, 1, 2].map(k => anel.m[k] - melhor.m[k]); const dur = ED.opt.dureza;
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const dd = Math.hypot(x, y) / r; if (dd > 1) continue; const i = px(q.x + x, q.y + y), j = px(melhor.cx + x, melhor.cy + y); if (i < 0 || j < 0) continue;
    const w = (dd <= dur ? 1 : 1 - (dd - dur) / (1 - dur || 1)) * forca;
    for (let k = 0; k < 3; k++) d[i + k] = orig[i + k] * (1 - w) + Math.min(255, Math.max(0, orig[j + k] + dm[k])) * w;
  }
  ctx.putImageData(img, sx, sy);
}
function fxCursorPixel(e) {
  const c = ED && ED.canvas; if (!c) return; const ctx = c.contextTop; c.clearContext(ctx);
  if (!FX_RASTER.includes(ED.tool) || ED.tool === 'wand' || ED.espaco) return;
  if (e) ED.mouseTela = c.getPointer(e, true); const m = ED.mouseTela; if (!m) return;
  const r = Math.max(2, ED.opt.tam / 2 * c.getZoom()); ctx.save(); ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.beginPath(); ctx.arc(m.x, m.y, r + .5, 0, 7); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.arc(m.x, m.y, r - .5, 0, 7); ctx.stroke();
  if (ED.opt.dureza < .9) { ctx.setLineDash([2, 3]); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(m.x, m.y, Math.max(1, r * ED.opt.dureza), 0, 7); ctx.stroke(); }
  ctx.restore();
}

/* ---------- varinha mágica ---------- */
function fxPixDados(img) { const cv = img.__cv || (() => { const s = img._originalElement || img._element; const k = document.createElement('canvas'); k.width = s.naturalWidth || s.width; k.height = s.naturalHeight || s.height; k.getContext('2d').drawImage(s, 0, 0); return k; })(); return cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, cv.width, cv.height); }
function fxMascaraCor(dados, sementes, tol, contiguo) {
  const W = dados.width, H = dados.height, d = dados.data, m = new Uint8Array(W * H); if (!sementes.length) return m;
  const ref = sementes.map(([x, y]) => { const i = (y * W + x) * 4; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; });
  const parecido = i => { const p = i * 4; for (const r of ref) { if (Math.max(Math.abs(d[p] - r[0]), Math.abs(d[p + 1] - r[1]), Math.abs(d[p + 2] - r[2]), Math.abs(d[p + 3] - r[3])) <= tol) return true; } return false; };
  if (!contiguo) { for (let i = 0; i < W * H; i++) if (parecido(i)) m[i] = 1; return m; }
  const pilha = new Int32Array(W * H); let n = 0; sementes.forEach(([x, y]) => { const i = y * W + x; if (!m[i]) { m[i] = 1; pilha[n++] = i; } });
  while (n) { const i = pilha[--n], x = i % W, y = (i / W) | 0; const viz = [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]; for (const v of viz) if (v >= 0 && !m[v] && parecido(v)) { m[v] = 1; pilha[n++] = v; } }
  return m;
}
function fxVarinha(p, soma) {
  const img = fxPixAlvo(p); if (!img) return toast('Clique numa imagem.');
  const q = fxPixPonto(img, p); const dados = fxPixDados(img); const x = Math.floor(q.x), y = Math.floor(q.y); if (x < 0 || y < 0 || x >= dados.width || y >= dados.height) return;
  const m = fxMascaraCor(dados, [[x, y]], ED.opt.tol, ED.opt.contiguo);
  if (soma && ED.sel && ED.sel.img === img) for (let i = 0; i < m.length; i++) m[i] = m[i] | ED.sel.mask[i];
  ED.sel = { img, w: dados.width, h: dados.height, mask: m }; fxSelOverlay(); ED.canvas.setActiveObject(img); ED.canvas.requestRenderAll(); fxProps();
}
function fxSelOverlay() {
  const s = ED.sel; const cv = document.createElement('canvas'); cv.width = s.w; cv.height = s.h; const x = cv.getContext('2d'); const id = x.createImageData(s.w, s.h);
  for (let i = 0; i < s.mask.length; i++) if (s.mask[i]) { const k = i * 4; const borda = (i % s.w && !s.mask[i - 1]) || !s.mask[i + 1] || !s.mask[i - s.w] || !s.mask[i + s.w]; id.data[k] = 255; id.data[k + 1] = borda ? 255 : 106; id.data[k + 2] = borda ? 255 : 43; id.data[k + 3] = borda ? 255 : 110; }
  x.putImageData(id, 0, 0); s.over = cv;
}
function fxSelDesenha(ctx) {
  const s = ED.sel, img = s.img; if (!img.canvas) { ED.sel = null; return; } const v = ED.canvas.viewportTransform; const M = img.calcTransformMatrix();
  ctx.save(); ctx.transform(v[0], v[1], v[2], v[3], v[4], v[5]); ctx.transform(M[0], M[1], M[2], M[3], M[4], M[5]);
  ctx.beginPath(); ctx.rect(-img.width / 2, -img.height / 2, img.width, img.height); ctx.clip(); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(s.over, -img.width / 2 - (img.cropX || 0), -img.height / 2 - (img.cropY || 0)); ctx.restore();
}
function fxSelApaga(manter) {
  const s = ED.sel; if (!s) return; const img = s.img; const cv = fxPixCanvas(img); const ctx = cv.getContext('2d', { willReadFrequently: true }); const id = ctx.getImageData(0, 0, cv.width, cv.height);
  for (let i = 0; i < s.mask.length; i++) if (manter === true ? !s.mask[i] : s.mask[i]) id.data[i * 4 + 3] = 0;
  ctx.putImageData(id, 0, 0); img.__ver++; ED.sel = null; fxPixAtualiza(img); fxPixGrava(img); fxProps();
}
function fxSelInverte() { const s = ED.sel; if (!s) return; for (let i = 0; i < s.mask.length; i++) s.mask[i] = s.mask[i] ? 0 : 1; fxSelOverlay(); ED.canvas.requestRenderAll(); }

/* ---------- remover fundo de cor lisa ---------- */
function fxRemoveFundo(img) {
  if (!img || img.type !== 'image') return;
  const dados = fxPixDados(img), W = dados.width, H = dados.height; const sementes = []; const passo = Math.max(1, Math.round(Math.min(W, H) / 120));
  const borda = fxCorBorda(dados); const d = dados.data; const perto = (x, y) => { const i = (y * W + x) * 4; return d[i + 3] > 10 && Math.abs(d[i] - borda[0]) + Math.abs(d[i + 1] - borda[1]) + Math.abs(d[i + 2] - borda[2]) < 90; };
  for (let x = 0; x < W; x += passo) { if (perto(x, 0)) sementes.push([x, 0]); if (perto(x, H - 1)) sementes.push([x, H - 1]); }
  for (let y = 0; y < H; y += passo) { if (perto(0, y)) sementes.push([0, y]); if (perto(W - 1, y)) sementes.push([W - 1, y]); }
  if (!sementes.length) return toast('Não achei um fundo liso nas bordas. Use a varinha mágica (W).');
  const m = fxMascaraCor(dados, sementes.slice(0, 12), 38, true);
  const cv = fxPixCanvas(img); const ctx = cv.getContext('2d', { willReadFrequently: true }); const id = ctx.getImageData(0, 0, W, H);
  let n = 0; for (let i = 0; i < m.length; i++) if (m[i]) { id.data[i * 4 + 3] = 0; n++; } else { const x = i % W, y = (i / W) | 0; const viz = (x > 0 && m[i - 1]) + (x < W - 1 && m[i + 1]) + (y > 0 && m[i - W]) + (y < H - 1 && m[i + W]); if (viz) id.data[i * 4 + 3] = Math.round(id.data[i * 4 + 3] * (1 - viz * 0.18)); }
  if (n < W * H * 0.02) return toast('Quase nada foi removido. Para fundos com detalhes, use a varinha mágica (W).');
  ctx.putImageData(id, 0, 0); img.__ver++; fxPixAtualiza(img); fxPixGrava(img); toast('Fundo removido. Se sobrou algum pedaço, use a borracha (E) ou a varinha (W).');
}
/* aplica os ajustes nos pixels de vez */
function fxAchata(img) {
  if (!img || img.type !== 'image') return; if (!img.filters || !img.filters.length) return toast('Essa imagem não tem ajustes para aplicar.');
  const el = img._element; const cv = document.createElement('canvas'); cv.width = el.width; cv.height = el.height; cv.getContext('2d').drawImage(el, 0, 0);
  img.filters = []; img.ajustes = {}; img.setElement(cv, { width: img.width, height: img.height }); img.__cv = cv; img.__ver = (img.__ver || 0) + 1; fxPixGrava(img); ED.canvas.requestRenderAll(); fxProps(); toast('Ajustes aplicados nos pixels.');
}

/* ---------- recorte ---------- */
function fxCropEntra(img) {
  const c = ED.canvas; if (!img || img.type !== 'image') return;
  if ((img.angle || 0) % 360 || img.flipX || img.flipY) return toast('Para recortar, deixe a imagem sem giro e sem espelhar.');
  if (ED.crop) fxCropSai(true);
  const orig = { cropX: img.cropX || 0, cropY: img.cropY || 0, width: img.width, height: img.height, left: img.left, top: img.top };
  const el = img._originalElement || img._element; const W = el.naturalWidth || el.width, H = el.naturalHeight || el.height;
  const vis = img.getBoundingRect(true, true);
  img.set({ cropX: 0, cropY: 0, width: W, height: H, left: img.left - orig.cropX * img.scaleX, top: img.top - orig.cropY * img.scaleY }); img.setCoords();
  const box = new fabric.Rect({ left: vis.left, top: vis.top, width: vis.width, height: vis.height, fill: 'rgba(0,0,0,0)', strokeWidth: 0, __tmp: true, lockRotation: true, hasRotatingPoint: false, cornerSize: 12, cornerStyle: 'rect', transparentCorners: false, cornerColor: '#fff', cornerStrokeColor: '#000', borderColor: '#fff', lockScalingFlip: true, nome: 'Recorte' });
  box.setControlsVisibility({ mtr: false });
  ED.crop = { img, box, orig, lim: img.getBoundingRect(true, true) }; img.__ev = img.evented; img.evented = false; img.selectable = false;
  c.add(box); c.setActiveObject(box); ED.opt.ratio = 'livre'; c.uniformScaling = false;
  ED.cropPrende = e => { if (!ED.crop || e.target !== ED.crop.box) return; fxCropPrende(); };
  c.on('object:moving', ED.cropPrende); c.on('object:scaling', ED.cropPrende);
  $$('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === 'crop')); ED.tool = 'crop';
  c.requestRenderAll(); fxProps();
}
function fxCropPrende() {
  const { box, lim } = ED.crop; box.setCoords(); let b = box.getBoundingRect(true, true);
  if (b.width > lim.width) box.set('scaleX', box.scaleX * lim.width / b.width); if (b.height > lim.height) box.set('scaleY', box.scaleY * lim.height / b.height); box.setCoords(); b = box.getBoundingRect(true, true);
  let dx = 0, dy = 0; if (b.left < lim.left) dx = lim.left - b.left; if (b.top < lim.top) dy = lim.top - b.top; if (b.left + b.width > lim.left + lim.width) dx = lim.left + lim.width - b.left - b.width; if (b.top + b.height > lim.top + lim.height) dy = lim.top + lim.height - b.top - b.height;
  box.set({ left: box.left + dx, top: box.top + dy }); box.setCoords();
}
function fxCropProporcao() {
  const cr = ED.crop; if (!cr) return; const c = ED.canvas; const box = cr.box; const r = ED.opt.ratio; const b = box.getBoundingRect(true, true); const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
  let k = null; if (r === 'orig') k = cr.orig.width / cr.orig.height; else if (r !== 'livre') { const [a, bb] = r.split(':').map(Number); k = a / bb; }
  const livre = !k; ['ml', 'mr', 'mt', 'mb'].forEach(n => box.setControlVisible(n, livre)); c.uniformScaling = !livre;
  if (k) { let w = b.width, h = w / k; if (h > cr.lim.height) { h = cr.lim.height; w = h * k; } if (w > cr.lim.width) { w = cr.lim.width; h = w / k; } box.set({ scaleX: 1, scaleY: 1, width: w, height: h, left: cx - w / 2, top: cy - h / 2 }); fxCropPrende(); }
  c.requestRenderAll();
}
function fxCropDesenha(ctx) {
  const { img, box } = ED.crop; const c = ED.canvas, v = c.viewportTransform, z = c.getZoom(); const X = x => x * z + v[4], Y = y => y * z + v[5];
  const a = img.getBoundingRect(true, true), b = box.getBoundingRect(true, true);
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.beginPath(); ctx.rect(X(a.left), Y(a.top), a.width * z, a.height * z); ctx.rect(X(b.left), Y(b.top), b.width * z, b.height * z); ctx.fill('evenodd');
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1; ctx.strokeRect(X(b.left) + .5, Y(b.top) + .5, b.width * z, b.height * z);
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); for (let k = 1; k < 3; k++) { ctx.moveTo(X(b.left + b.width * k / 3), Y(b.top)); ctx.lineTo(X(b.left + b.width * k / 3), Y(b.top + b.height)); ctx.moveTo(X(b.left), Y(b.top + b.height * k / 3)); ctx.lineTo(X(b.left + b.width), Y(b.top + b.height * k / 3)); } ctx.stroke();
  ctx.restore(); fxPilula(ctx, X(b.left + b.width / 2), Y(b.top + b.height) + 8, Math.round(b.width) + ' × ' + Math.round(b.height), '#FF6A2B', 'centro');
}
function fxCropSai(aplicado) {
  const c = ED.canvas, cr = ED.crop; if (!cr) return; ED.crop = null;
  c.off('object:moving', ED.cropPrende); c.off('object:scaling', ED.cropPrende); c.uniformScaling = true;
  if (!aplicado) cr.img.set(cr.orig); cr.img.evented = cr.img.__ev !== false; cr.img.selectable = true; delete cr.img.__ev; cr.img.setCoords();
  c.remove(cr.box); ED.tool = 'crop'; fxFerramenta('select', true); c.setActiveObject(cr.img); c.requestRenderAll(); fxProps();
}
function fxCropAplica() {
  const cr = ED.crop; if (!cr) return; const { img, box } = cr; const b = box.getBoundingRect(true, true);
  const el = img._originalElement || img._element; const W = el.naturalWidth || el.width, H = el.naturalHeight || el.height;
  let cx = (b.left - img.left) / img.scaleX, cy = (b.top - img.top) / img.scaleY, w = b.width / img.scaleX, h = b.height / img.scaleY;
  cx = Math.max(0, Math.min(W - 1, cx)); cy = Math.max(0, Math.min(H - 1, cy)); w = Math.min(W - cx, w); h = Math.min(H - cy, h);
  img.set({ cropX: cx, cropY: cy, width: w, height: h, left: b.left, top: b.top }); img.dirty = true;
  fxCropSai(true); fxHist(); fxSalva(); toast('Recortado. Dá para refazer quando quiser: o resto da foto continua guardado.');
}

/* ---------- conta-gotas ---------- */
function fxContaGotas(k) {
  const aplica = hex => {
    const c = ED.canvas; const at = c.getActiveObject(); hex = hex.toUpperCase();
    if (!k || k === 'pincelcor' || !at) { if (!at || k === 'pincelcor') { ED.cor = hex; if (c.freeDrawingBrush) c.freeDrawingBrush.color = hex; fxProps(); return toast('Cor ' + hex + ' guardada no pincel.'); } k = 'fill'; }
    if (k === 'bg') c.setBackgroundColor(hex, () => c.requestRenderAll());
    else if (k === 'g1' || k === 'g2') { at.grad = { ...at.grad, ['c' + k[1]]: hex }; fxGradiente(at); }
    else fxSelecao().forEach(o => { if (k === 'fill') o.grad = null; o.set(k, hex); });
    c.requestRenderAll(); fxHist(); fxSalva(); fxProps();
  };
  if (window.EyeDropper) { new EyeDropper().open().then(r => aplica(r.sRGBHex)).catch(() => { }); return; }
  toast('Clique em qualquer ponto da tela para pegar a cor.'); const c = ED.canvas;
  const pega = opt => { c.off('mouse:down:before', pega); const p = c.getPointer(opt.e, true); const r = c.getRetinaScaling(); const px = c.getContext().getImageData(Math.round(p.x * r), Math.round(p.y * r), 1, 1).data; aplica('#' + [px[0], px[1], px[2]].map(v => v.toString(16).padStart(2, '0')).join('')); };
  c.on('mouse:down:before', pega);
}

/* ---------- PSD: abrir com camadas ---------- */
const FX_PSD_MODO = { normal: 'source-over', multiply: 'multiply', screen: 'screen', overlay: 'overlay', darken: 'darken', lighten: 'lighten', 'color dodge': 'color-dodge', 'color burn': 'color-burn', 'hard light': 'hard-light', 'soft light': 'soft-light', difference: 'difference', exclusion: 'exclusion', hue: 'hue', saturation: 'saturation', color: 'color', luminosity: 'luminosity' };
const fxModoPSD = gco => Object.keys(FX_PSD_MODO).find(k => FX_PSD_MODO[k] === gco) || 'normal';
async function fxAbrePSD(file) {
  const c = ED.canvas; toast('Abrindo ' + file.name + '...');
  try {
    await fxLib('psd'); const psd = agPsd.readPsd(await file.arrayBuffer(), { skipThumbnail: true });
    const fs = fxFrames(); const x0 = fs.length ? Math.max(...fs.map(f => f.left + f.getScaledWidth())) + 120 : 0, y0 = fs.length ? fs[0].top : 0;
    const frame = fxNovoFrame(file.name.replace(/\.\w+$/, ''), x0, y0, psd.width, psd.height); frame.set('fill', 'rgba(255,255,255,0)');
    const carrega = url => new Promise(ok => fabric.Image.fromURL(url, ok));
    const aplicaMascara = (cv, ly) => { const m = ly.mask; if (!m || !m.canvas || m.disabled) return cv; const out = document.createElement('canvas'); out.width = cv.width; out.height = cv.height; const x = out.getContext('2d'); x.drawImage(cv, 0, 0); const id = x.getImageData(0, 0, out.width, out.height); const mc = m.canvas.getContext('2d').getImageData(0, 0, m.canvas.width, m.canvas.height); const def = m.defaultColor === undefined ? 255 : m.defaultColor; for (let y = 0; y < out.height; y++) for (let xx = 0; xx < out.width; xx++) { const gx = xx + (ly.left || 0) - (m.left || 0), gy = y + (ly.top || 0) - (m.top || 0); const v = gx >= 0 && gy >= 0 && gx < m.canvas.width && gy < m.canvas.height ? mc.data[(gy * m.canvas.width + gx) * 4] : def; const k = (y * out.width + xx) * 4 + 3; id.data[k] = id.data[k] * v / 255; } x.putImageData(id, 0, 0); return out; };
    const fonte = n => { n = (n || '').toLowerCase(); return FX_FONTES.find(f => n.replace(/[-_ ]/g, '').includes(f.toLowerCase().replace(/ /g, ''))) || 'Inter'; };
    const cor = cl => cl && cl.r !== undefined ? '#' + [cl.r, cl.g, cl.b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('') : '#111111';
    const percorre = async (lista) => {
      const out = [];
      for (const ly of (lista || [])) {
        if (ly.children) { const filhos = await percorre(ly.children); if (filhos.length) { const g = filhos.length > 1 ? new fabric.Group(filhos, { nome: ly.name || 'Grupo' }) : filhos[0]; if (ly.hidden) g.visible = false; if (ly.opacity !== undefined && ly.opacity < 1) g.opacity *= ly.opacity; out.push(g); } continue; }
        if (!ly.canvas || !ly.canvas.width) continue;
        const cv = aplicaMascara(ly.canvas, ly); const img = await carrega(cv.toDataURL('image/png'));
        img.set({ left: x0 + (ly.left || 0), top: y0 + (ly.top || 0), nome: ly.name || 'Camada', opacity: ly.opacity === undefined ? 1 : ly.opacity, globalCompositeOperation: FX_PSD_MODO[ly.blendMode] || 'source-over', visible: !ly.hidden, ajustes: {} });
        if (ly.text && ly.text.text) {
          const st = ly.text.style || {}; const esc = ly.text.transform ? Math.abs(ly.text.transform[0]) || 1 : 1; const tam = (st.fontSize || 24) * esc;
          const tx = new fabric.Textbox(ly.text.text.replace(/\r/g, '\n'), { left: x0 + (ly.left || 0), top: y0 + (ly.top || 0) - tam * 0.08, width: Math.max(40, (ly.right - ly.left) + tam * 0.6), fontSize: tam, fontFamily: fonte(st.font && st.font.name), fontWeight: /bold/i.test((st.font && st.font.name) || '') || st.fauxBold ? 700 : 400, fill: cor(st.fillColor), nome: ly.name || 'Texto', opacity: img.opacity, visible: !ly.hidden, textAlign: ((ly.text.paragraphStyle || {}).justification || 'left').replace('justify-all', 'justify') });
          img.set({ visible: false, nome: (ly.name || 'Texto') + ' (original)' }); out.push(img); out.push(tx); continue;
        }
        out.push(img);
      }
      return out;
    };
    const objs = await percorre(psd.children);
    ED.restaurando = true; c.add(frame); frame.sendToBack(); fxFrames().reverse().forEach(f => f.sendToBack()); objs.forEach(o => c.add(o)); ED.restaurando = false;
    fxMuda(); fxEnquadra(fxCaixa(frame), true); c.setActiveObject(frame); c.requestRenderAll(); fxProps();
    toast(`PSD aberto: ${objs.length} camadas.${objs.some(o => o.type === 'textbox') ? ' Os textos viraram editáveis (o original fica oculto embaixo).' : ''}`);
  } catch (e) { ED && (ED.restaurando = false); console.error(e); toast('Não consegui abrir o PSD: ' + e.message); }
}

/* ---------- PSD: exportar com camadas ---------- */
function fxCamadaCanvas(o) {
  const op = o.opacity, gco = o.globalCompositeOperation; o.opacity = 1; o.globalCompositeOperation = 'source-over';
  const cv = o.toCanvasElement({ multiplier: 1 }); o.opacity = op; o.globalCompositeOperation = gco;
  const ce = o.getCenterPoint(); return { cv, left: Math.round(ce.x - cv.width / 2), top: Math.round(ce.y - cv.height / 2) };
}
function fxExportaPSD(frame, nome) {
  const c = ED.canvas; const objs = fxDentro(frame).filter(o => !o.__tmp).sort((a, b) => c.getObjects().indexOf(a) - c.getObjects().indexOf(b));
  const W = Math.round(frame.getScaledWidth()), H = Math.round(frame.getScaledHeight()), fx = frame.left, fy = frame.top;
  const fundo = document.createElement('canvas'); fundo.width = W; fundo.height = H; const fc = fundo.getContext('2d'); fc.fillStyle = typeof frame.fill === 'string' ? frame.fill : '#ffffff'; fc.fillRect(0, 0, W, H);
  const camadas = [{ name: 'Fundo', canvas: fundo, left: 0, top: 0 }];
  const at = c.getActiveObject(); c.discardActiveObject();
  objs.forEach(o => {
    try {
      const r = fxCamadaCanvas(o); const ly = { name: o.nome || (TIPO[o.type] || ['Camada'])[0], canvas: r.cv, left: r.left - Math.round(fx), top: r.top - Math.round(fy), opacity: o.opacity, blendMode: fxModoPSD(o.globalCompositeOperation), hidden: o.visible === false };
      if (o.type === 'textbox' && !o.angle) { const st = { font: { name: (o.fontFamily || 'Inter').replace(/ /g, '') + (+o.fontWeight >= 700 ? '-Bold' : '-Regular') }, fontSize: o.fontSize * o.scaleY, fillColor: (() => { const k = new fabric.Color(typeof o.fill === 'string' ? o.fill : '#000').getSource(); return { r: k[0], g: k[1], b: k[2] }; })(), tracking: o.charSpacing || 0, autoLeading: false, leading: o.fontSize * o.scaleY * o.lineHeight * 1.13 }; ly.text = { text: o.text, transform: [1, 0, 0, 1, o.left - fx, o.top - fy + o.fontSize * o.scaleY * 0.85], style: st, paragraphStyle: { justification: o.textAlign === 'justify' ? 'justify-all' : o.textAlign || 'left' } }; }
      camadas.push(ly);
    } catch (e) { console.warn('camada', o, e); }
  });
  if (at) c.setActiveObject(at);
  let buf; try { buf = agPsd.writePsd({ width: W, height: H, children: camadas }, { invalidateTextLayers: true, generateThumbnail: true }); }
  catch (e) { camadas.forEach(l => delete l.text); buf = agPsd.writePsd({ width: W, height: H, children: camadas }, { generateThumbnail: true }); }
  fxBaixa(URL.createObjectURL(new Blob([buf], { type: 'image/vnd.adobe.photoshop' })), nome + '.psd');
}

/* ---------- AI / PDF vetorial ---------- */
async function fxSVGVetorial(b, so) {
  const c = ED.canvas; const temp = [], ocultos = []; const at = c.getActiveObject(); c.discardActiveObject();
  const dentro = o => { const r = o.getBoundingRect(true, true); return r.left < b.left + b.width && r.left + r.width > b.left && r.top < b.top + b.height && r.top + r.height > b.top; };
  try {
    await fxLib('opentype');
    for (const o of c.getObjects().slice()) { if (o.type !== 'textbox' || o.visible === false || !dentro(o) || (so && !so.includes(o))) continue; const p = await fxTextoPath(o); if (p) { p.__tmp = true; c.insertAt(p, c.getObjects().indexOf(o) + 1, false); o.visible = false; temp.push(p); ocultos.push(o); } }
  } catch (e) { console.warn('texto em curvas falhou', e); }
  let ocultos2 = []; if (so) { ocultos2 = c.getObjects().filter(o => !so.includes(o) && !temp.includes(o) && o.visible !== false); ocultos2.forEach(o => o.visible = false); }
  const svg = c.toSVG({ viewBox: { x: b.left, y: b.top, width: b.width, height: b.height }, width: b.width, height: b.height });
  ocultos2.forEach(o => o.visible = true); temp.forEach(p => c.remove(p)); ocultos.forEach(o => o.visible = true); if (at) c.setActiveObject(at); c.requestRenderAll();
  return svg;
}
async function fxExportaVetorPDF(caixas, nome, ext, so) {
  await fxLib('pdf'); await fxLib('svgpdf'); const { jsPDF } = window.jspdf; let pdf;
  for (const b of caixas) {
    const w = b.width, h = b.height, o = w > h ? 'l' : 'p'; if (!pdf) pdf = new jsPDF({ unit: 'pt', format: [w, h], orientation: o }); else pdf.addPage([w, h], o);
    const svg = await fxSVGVetorial(b, so); const el = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement;
    const tmp = document.createElement('div'); tmp.style.cssText = 'position:fixed;left:-99999px;top:0'; tmp.appendChild(el); document.body.appendChild(tmp);
    try { await pdf.svg(el, { x: 0, y: 0, width: w, height: h }); } finally { tmp.remove(); }
  }
  const blob = pdf.output('blob'); fxBaixa(URL.createObjectURL(blob), nome + '.' + ext);
}
