/* Mesa Criativa · Canvas: encaixe magnético, guias inteligentes, medidas, contorno ao passar o mouse,
   ⌥ arrastar para duplicar, gestos de toque e trackpad e menu do botão direito. */

const FX_GUIA = '#FF2D78', FX_MEDIDA = '#FF3B30';

function fxGuiasLiga() {
  const c = ED.canvas;
  c.on('mouse:up', () => { ED.snap = null; if (ED.guias.length) { ED.guias = []; c.requestRenderAll(); } });
  c.on('mouse:move', e => { if (!e.e.altKey && ED.medidas) { ED.medidas = null; c.requestRenderAll(); } });
  c.on('object:modified', e => fxNormaliza(e.target));
  c.on('mouse:move', e => { if (ED.tool !== 'select' || ED.guiaArr) return; const g = fxGuiaEm(c.getPointer(e.e)); if (g !== ED.guiaHover) { ED.guiaHover = g; c.setCursor(g ? (g.eixo === 'x' ? 'ew-resize' : 'ns-resize') : c.defaultCursor); c.requestRenderAll(); } });
  fxReguasMonta();
  // gestos de toque: pinça para zoom, dois dedos para mover
  const up = c.upperCanvasEl; const ponto = t => { const r = up.getBoundingClientRect(); return { x: t.clientX - r.left, y: t.clientY - r.top }; };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  up.addEventListener('touchstart', e => {
    if (e.touches.length !== 2) return; e.preventDefault();
    const a = ponto(e.touches[0]), b = ponto(e.touches[1]);
    c._groupSelector = null; c._currentTransform = null; c.isDrawingMode = false;
    ED.pinca = { d0: dist(a, b), z0: c.getZoom(), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, v0: c.viewportTransform.slice() };
  }, { passive: false });
  up.addEventListener('touchmove', e => {
    if (!ED || !ED.pinca || e.touches.length !== 2) return; e.preventDefault();
    const a = ponto(e.touches[0]), b = ponto(e.touches[1]), p = ED.pinca;
    const z = Math.min(64, Math.max(0.02, p.z0 * dist(a, b) / p.d0)); const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
    const wx = (p.cx - p.v0[4]) / p.z0, wy = (p.cy - p.v0[5]) / p.z0;
    c.setViewportTransform([z, 0, 0, z, cx - wx * z, cy - wy * z]); fxZoomLbl();
  }, { passive: false });
  up.addEventListener('touchend', e => { if (ED && ED.pinca && e.touches.length < 2) { setTimeout(() => { if (ED) { ED.pinca = null; c.isDrawingMode = ED.tool === 'brush'; } }, 60); } });
  // Safari: pinça do trackpad
  up.addEventListener('gesturestart', e => { e.preventDefault(); ED.gesto = { z0: c.getZoom() }; });
  up.addEventListener('gesturechange', e => { e.preventDefault(); if (!ED.gesto) return; const r = up.getBoundingClientRect(); c.zoomToPoint({ x: e.clientX - r.left, y: e.clientY - r.top }, Math.min(64, Math.max(0.02, ED.gesto.z0 * e.scale))); fxZoomLbl(); });
  up.addEventListener('gestureend', e => { e.preventDefault(); ED.gesto = null; });
  if (!window.__fxMenuDoc) { window.__fxMenuDoc = true; document.addEventListener('pointerdown', e => { if (!e.target.closest('#fxmenu') && e.button !== 2) fxMenuFecha(); }, true); document.addEventListener('keydown', e => { if (e.key === 'Escape') fxMenuFecha(); }); }
}

/* objetos de borda reta viram largura/altura de verdade ao terminar de escalar (como no Figma) */
function fxNormaliza(o) {
  if (!o || o.type === 'activeSelection' || o.type === 'group') return;
  if ((o.type === 'rect' || o.type === 'ellipse') && (Math.abs(o.scaleX - 1) > 1e-6 || Math.abs(o.scaleY - 1) > 1e-6)) {
    const c = o.getCenterPoint();
    if (o.type === 'rect') o.set({ width: o.width * o.scaleX, height: o.height * o.scaleY, scaleX: 1, scaleY: 1 });
    else o.set({ rx: o.rx * o.scaleX, ry: o.ry * o.scaleY, width: o.width * o.scaleX, height: o.height * o.scaleY, scaleX: 1, scaleY: 1 });
    o.setPositionByOrigin(c, 'center', 'center'); o.setCoords(); ED.canvas.requestRenderAll(); fxProps();
  }
}

/* ---------- encaixe ---------- */
function fxCandidatos(excluir) {
  const ex = new Set(excluir); const xs = [], ys = [];
  ED.canvas.getObjects().forEach(o => {
    if (ex.has(o) || o.__tmp || o.visible === false) return; const b = o.getBoundingRect(true, true);
    if (!fxVisivelRect(b)) return;
    [b.left, b.left + b.width / 2, b.left + b.width].forEach(v => xs.push({ v, b }));
    [b.top, b.top + b.height / 2, b.top + b.height].forEach(v => ys.push({ v, b }));
  });
  fxGradeCandidatos(xs, ys);
  if (ED.verGuias) (ED.guiasFixas || []).forEach(g => (g.eixo === 'x' ? xs : ys).push({ v: g.v, b: { left: 1e9, top: 1e9, width: -2e9, height: -2e9 }, guia: true }));
  return { xs, ys };
}
function fxVisivelRect(b) { const c = ED.canvas, v = c.viewportTransform, z = c.getZoom(); const m = 200; const l = b.left * z + v[4], t = b.top * z + v[5]; return l + b.width * z > -m && t + b.height * z > -m && l < c.getWidth() + m && t < c.getHeight() + m; }
function fxMelhor(meus, cands, lim) { let best = null; meus.forEach((m, i) => cands.forEach(cd => { const d = cd.v - m; if (Math.abs(d) <= lim && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, v: cd.v, i }; })); return best; }
function fxGuiasDe(eixo, valor, cands, br) {
  const ms = cands.filter(cd => Math.abs(cd.v - valor) < 0.5); if (!ms.length) return [];
  let a = eixo === 'x' ? br.top : br.left, z = eixo === 'x' ? br.top + br.height : br.left + br.width;
  ms.forEach(cd => { a = Math.min(a, eixo === 'x' ? cd.b.top : cd.b.left); z = Math.max(z, eixo === 'x' ? cd.b.top + cd.b.height : cd.b.left + cd.b.width); });
  return [eixo === 'x' ? { x1: valor, y1: a, x2: valor, y2: z } : { x1: a, y1: valor, x2: z, y2: valor }];
}
function fxEncaixeMove(e) {
  const o = e.target, ev = e.e || {}; const c = ED.canvas;
  // shift trava o eixo
  const orig = e.manual ? { left: ED.arrFrame.x0, top: ED.arrFrame.y0 } : e.transform && e.transform.original;
  if (ev.shiftKey && orig) { if (Math.abs(o.left - orig.left) > Math.abs(o.top - orig.top)) o.set('top', orig.top); else o.set('left', orig.left); }
  ED.guias = [];
  if (ev.metaKey || ev.ctrlKey) { o.setCoords(); return; }
  if (!ED.snap || ED.snap.o !== o) { const ex = [o].concat(o.type === 'activeSelection' ? o.getObjects() : []).concat(o.isFrame ? fxDentro(o) : []); ED.snap = { o, ...fxCandidatos(ex) }; }
  o.setCoords(); let br = o.getBoundingRect(true, true); const lim = 6 / c.getZoom();
  const bx = fxMelhor([br.left, br.left + br.width / 2, br.left + br.width], ED.snap.xs, lim);
  const by = fxMelhor([br.top, br.top + br.height / 2, br.top + br.height], ED.snap.ys, lim);
  if (bx) o.set('left', o.left + bx.d); else if (!o.angle && c.getZoom() >= 0.5) o.set('left', Math.round(o.left));
  if (by) o.set('top', o.top + by.d); else if (!o.angle && c.getZoom() >= 0.5) o.set('top', Math.round(o.top));
  o.setCoords(); br = o.getBoundingRect(true, true);
  if (bx) ED.guias.push(...fxGuiasDe('x', bx.v, ED.snap.xs, br));
  if (by) ED.guias.push(...fxGuiasDe('y', by.v, ED.snap.ys, br));
}
function fxEncaixeEscala(e) {
  const o = e.target, ev = e.e || {}, c = ED.canvas; ED.guias = [];
  if (!o || o.type === 'textbox' || o.type === 'activeSelection' || (o.angle || 0) % 90 || ev.metaKey || ev.ctrlKey || ev.altKey) return;
  const cn = e.transform && e.transform.corner; if (!cn) return;
  if (!ED.snap || ED.snap.o !== o) { ED.snap = { o, ...fxCandidatos([o].concat(o.isFrame ? [] : [])) }; }
  o.setCoords(); const br = o.getBoundingRect(true, true); const lim = 6 / c.getZoom();
  const movE = ['tl', 'bl', 'ml'].includes(cn), movD = ['tr', 'br', 'mr'].includes(cn), movT = ['tl', 'tr', 'mt'].includes(cn), movB = ['bl', 'br', 'mb'].includes(cn);
  const sx = movE || movD ? fxMelhor([movE ? br.left : br.left + br.width], ED.snap.xs, lim) : null;
  const sy = movT || movB ? fxMelhor([movT ? br.top : br.top + br.height], ED.snap.ys, lim) : null;
  let kx = 1, ky = 1;
  if (sx) { const W = movD ? sx.v - br.left : br.left + br.width - sx.v; if (W > 1) kx = W / br.width; }
  if (sy) { const H = movB ? sy.v - br.top : br.top + br.height - sy.v; if (H > 1) ky = H / br.height; }
  const canto = cn.length === 2 && cn[0] !== 'm'; const uniforme = canto && c.uniformScaling !== !!ev.shiftKey;
  if (uniforme) { const k = sx && (!sy || Math.abs(sx.d) <= Math.abs(sy.d)) ? kx : sy ? ky : 1; kx = ky = k; }
  if (kx === 1 && ky === 1) return;
  o.set({ scaleX: o.scaleX * kx, scaleY: o.scaleY * ky }); o.setCoords();
  const nb = o.getBoundingRect(true, true);
  o.set({ left: o.left + (movE ? (br.left + br.width) - (nb.left + nb.width) : br.left - nb.left), top: o.top + (movT ? (br.top + br.height) - (nb.top + nb.height) : br.top - nb.top) }); o.setCoords();
  const fb = o.getBoundingRect(true, true);
  if (sx && kx !== 1) ED.guias.push(...fxGuiasDe('x', sx.v, ED.snap.xs, fb));
  if (sy && ky !== 1) ED.guias.push(...fxGuiasDe('y', sy.v, ED.snap.ys, fb));
}
/* encaixa um ponto solto (ao começar a desenhar uma forma ou clicar com a caneta) */
function fxEncaixePonto(p) {
  if (!ED || !ED.canvas) return p; const lim = 6 / ED.canvas.getZoom(); const cs = fxCandidatos([]);
  const bx = fxMelhor([p.x], cs.xs, lim), by = fxMelhor([p.y], cs.ys, lim);
  return { x: bx ? bx.v : p.x, y: by ? by.v : p.y };
}

/* ---------- ⌥ arrastar duplica ---------- */
function fxAltDuplica(t) {
  const c = ED.canvas; const objs = t.type === 'activeSelection' ? t.getObjects() : [t];
  objs.forEach(o => { const idx = c.getObjects().indexOf(o); const d = fabric.util.qrDecompose(o.calcTransformMatrix()); o.clone(cl => { cl.set({ scaleX: d.scaleX, scaleY: d.scaleY, angle: d.angle, skewX: d.skewX, skewY: 0 }); cl.setPositionByOrigin(new fabric.Point(d.translateX, d.translateY), 'center', 'center'); cl.setCoords(); c.insertAt(cl, Math.max(0, idx), false); }, FX_PROPS); });
}

/* ---------- medidas com ⌥ ---------- */
function fxMedidaAtualiza(opt) {
  const c = ED.canvas; const at = c.getActiveObject(); if (!at || !ED.mouse) { if (ED.medidas) { ED.medidas = null; c.requestRenderAll(); } return; }
  const A = at.getBoundingRect(true, true); let alvo = opt.target && opt.target !== at && !(at.type === 'activeSelection' && at.contains(opt.target)) ? opt.target : null;
  if (!alvo) { const f = fxFrameEm(ED.mouse); if (f && f !== at) alvo = f; }
  if (!alvo) { ED.medidas = null; return c.requestRenderAll(); }
  const B = alvo.getBoundingRect(true, true); const m = [];
  const Ar = A.left + A.width, Ab = A.top + A.height, Br = B.left + B.width, Bb = B.top + B.height, cy = A.top + A.height / 2, cx = A.left + A.width / 2;
  const dentro = A.left >= B.left - .5 && A.top >= B.top - .5 && Ar <= Br + .5 && Ab <= Bb + .5;
  if (dentro) { m.push([B.left, cy, A.left, cy], [Ar, cy, Br, cy], [cx, B.top, cx, A.top], [cx, Ab, cx, Bb]); }
  else {
    const yM = (Math.max(A.top, B.top) + Math.min(Ab, Bb)) / 2, xM = (Math.max(A.left, B.left) + Math.min(Ar, Br)) / 2;
    const yy = Math.max(A.top, B.top) <= Math.min(Ab, Bb) ? yM : cy, xx = Math.max(A.left, B.left) <= Math.min(Ar, Br) ? xM : cx;
    if (Ar <= B.left) m.push([Ar, yy, B.left, yy]); else if (Br <= A.left) m.push([Br, yy, A.left, yy]);
    if (Ab <= B.top) m.push([xx, Ab, xx, B.top]); else if (Bb <= A.top) m.push([xx, Bb, xx, A.top]);
    if (!m.length) { if (A.left !== B.left) m.push([Math.min(A.left, B.left), cy, Math.max(A.left, B.left), cy]); if (A.top !== B.top) m.push([cx, Math.min(A.top, B.top), cx, Math.max(A.top, B.top)]); }
  }
  ED.medidas = { alvo: B, linhas: m.filter(l => Math.hypot(l[2] - l[0], l[3] - l[1]) > 0.3) }; c.requestRenderAll();
}

/* ---------- desenhos por cima da tela ---------- */
function fxPilula(ctx, x, y, txt, cor, alinh) {
  ctx.font = '600 11px Geist, system-ui'; const w = ctx.measureText(txt).width + 12, h = 19; let px = alinh === 'centro' ? x - w / 2 : x; const py = y;
  ctx.fillStyle = cor; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(px, py, w, h, 4); else ctx.rect(px, py, w, h); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(txt, px + 6, py + h / 2 + .5);
}
function fxDesenhaExtras() {
  const c = ED.canvas, ctx = c.getContext(), v = c.viewportTransform, z = c.getZoom();
  const X = x => x * z + v[4], Y = y => y * z + v[5];
  ctx.save();
  // nomes das pranchetas
  const at = c.getActiveObject(); const sel = fxSelecao();
  ctx.font = '500 11.5px Geist, system-ui'; ctx.textBaseline = 'bottom';
  fxFrames().forEach(f => { if (f.visible === false) return; const ativo = sel.includes(f) || ED.hover === f; ctx.fillStyle = ativo ? '#FF6A2B' : '#8C8C8C'; let t = fxRotuloTxt(f); const max = Math.max(40, f.getScaledWidth() * z); while (t.length > 3 && ctx.measureText(t).width > max) t = t.slice(0, -2); if (t !== fxRotuloTxt(f)) t += '…'; ctx.fillText(t, X(f.left), Y(f.top) - 6); });
  fxGradeDesenhaTudo(ctx, X, Y, z);
  fxGuiasFixasDesenha(ctx, X, Y);
  // contorno ao passar o mouse
  const hv = ED.hover; if (hv && hv.canvas && !sel.includes(hv) && hv.visible !== false && ED.tool === 'select') {
    ctx.strokeStyle = '#FF6A2B'; ctx.lineWidth = 1.5; const a = hv.aCoords || hv.calcACoords(); ctx.beginPath(); ['tl', 'tr', 'br', 'bl'].forEach((k, i) => { const p = a[k]; i ? ctx.lineTo(X(p.x), Y(p.y)) : ctx.moveTo(X(p.x), Y(p.y)); }); ctx.closePath(); ctx.stroke();
  }
  // guias de encaixe
  if (ED.guias.length) {
    ctx.strokeStyle = FX_GUIA; ctx.lineWidth = 1; ctx.beginPath();
    ED.guias.forEach(g => { ctx.moveTo(Math.round(X(g.x1)) + .5, Math.round(Y(g.y1)) + .5); ctx.lineTo(Math.round(X(g.x2)) + .5, Math.round(Y(g.y2)) + .5); }); ctx.stroke();
    ctx.beginPath(); ED.guias.forEach(g => [[g.x1, g.y1], [g.x2, g.y2]].forEach(([x, y]) => { const px = X(x), py = Y(y); ctx.moveTo(px - 3, py - 3); ctx.lineTo(px + 3, py + 3); ctx.moveTo(px + 3, py - 3); ctx.lineTo(px - 3, py + 3); })); ctx.stroke();
  }
  // medidas com ⌥
  if (ED.medidas) {
    const B = ED.medidas.alvo; ctx.strokeStyle = FX_MEDIDA; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.strokeRect(X(B.left), Y(B.top), B.width * z, B.height * z); ctx.setLineDash([]);
    ED.medidas.linhas.forEach(([x1, y1, x2, y2]) => { ctx.beginPath(); ctx.moveTo(X(x1), Y(y1)); ctx.lineTo(X(x2), Y(y2)); ctx.stroke(); const d = Math.round(Math.hypot(x2 - x1, y2 - y1)); fxPilula(ctx, (X(x1) + X(x2)) / 2, (Y(y1) + Y(y2)) / 2 - 9.5, d + '', FX_MEDIDA, 'centro'); });
  }
  // tamanho da seleção
  if (at && !at.isEditing && !ED.crop && !ED.nos && ED.tool !== 'brush') {
    const b = at.getBoundingRect(true, true); const txt = Math.round(at.getScaledWidth()) + ' × ' + Math.round(at.getScaledHeight());
    fxPilula(ctx, X(b.left + b.width / 2), Y(b.top + b.height) + 8, txt, '#FF6A2B', 'centro');
  }
  if (ED.medida) fxPilula(ctx, X(ED.medida.x) + 12, Y(ED.medida.y) + 12, ED.medida.txt, '#FF6A2B');
  ctx.restore();
  if (ED.sel) fxSelDesenha(ctx);
  if (ED.iaMask) fxIaMascaraDesenha(ctx);
  if (ED.crop) fxCropDesenha(ctx);
  if (ED.nos) fxNosDesenha(ctx);
  fxComentDesenha(ctx);
  fxReguasDesenha();
  if (ED.cloneOrig && ED.tool === 'clone') { const p = ED.cloneOrig.tela; if (p) { ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), 6, 0, 7); ctx.moveTo(X(p.x) - 10, Y(p.y)); ctx.lineTo(X(p.x) + 10, Y(p.y)); ctx.moveTo(X(p.x), Y(p.y) - 10); ctx.lineTo(X(p.x), Y(p.y) + 10); ctx.stroke(); ctx.restore(); } }
}

/* ---------- menu do botão direito ---------- */
function fxMenuFecha() { const m = document.getElementById('fxmenu'); if (m) m.remove(); }
function fxMenu(opt) {
  const c = ED.canvas, e = opt.e; fxMenuFecha();
  let alvo = opt.target; const sel0 = fxSelecao();
  if (!alvo) { const f = fxRotuloEm(c.getPointer(e)); if (f) alvo = f; }
  if (alvo && !sel0.includes(alvo) && !alvo.bloqueado) { c.setActiveObject(alvo); c.requestRenderAll(); }
  const sel = fxSelecao(); const um = sel.length === 1 ? sel[0] : null; const vet = sel.filter(o => fxEhVetor(o) && !o.isFrame);
  const it = (a, n, k, ok = true) => ok ? `<button data-mn="${a}"><span>${n}</span>${k ? `<kbd>${k}</kbd>` : ''}</button>` : '';
  let h = '';
  if (sel.length) {
    h += it('copiar', 'Copiar', '⌘C') + it('recortarObj', 'Recortar', '⌘X') + it('colar', 'Colar aqui', '⌘V', !!ED.clip) + it('duplicar', 'Duplicar', '⌘D') + it('apagar', 'Apagar', '⌫') + '<hr>';
    h += it('frente', 'Trazer para frente', '⌥⌘]') + it('fundo', 'Enviar para trás', '⌥⌘[') + '<hr>';
    h += it('agrupar', 'Agrupar', '⌘G', sel.length > 1) + it('desagrupar', 'Desagrupar', '⇧⌘G', !!um && um.type === 'group') + it('envolver', 'Envolver em prancheta', '⌥⌘G') + it('mascara', 'Usar como máscara', '⌥⌘M', sel.length > 1) + it('soltaMascara', 'Soltar máscara', '', !!um && !!um.mascara);
    if (vet.length > 1) h += '<hr>' + it('unir', 'Unir formas') + it('subtrair', 'Subtrair') + it('intersecao', 'Interseção') + it('excluir', 'Excluir sobreposição') + it('dividir', 'Dividir');
    if (um && fxEhVetor(um) && !um.isFrame) h += '<hr>' + it('pontos', 'Editar pontos', 'Enter', um.type !== 'textbox') + it('curvas', um.type === 'textbox' ? 'Converter texto em curvas' : 'Converter em vetor', '', um.type !== 'path');
    if (um && um.type === 'image') h += '<hr>' + it('iaFundo', 'Remover fundo com IA') + it('iaAssunto', 'Selecionar assunto com IA') + it('recortar', 'Recortar imagem', 'C') + it('semFundo', 'Remover fundo de cor lisa') + it('vetorizar', 'Vetorizar imagem') + it('achatar', 'Aplicar ajustes nos pixels');
    h += '<hr>' + it('virarH', 'Espelhar na horizontal', '⇧H') + it('virarV', 'Espelhar na vertical', '⇧V') + it('ocultar', 'Ocultar', '⇧⌘H') + it('travar', 'Travar', '⇧⌘L') + it('renomear', 'Renomear', '', !!um) + '<hr>' + it('exportarSel', 'Exportar seleção...', '');
  } else {
    h += it('colar', 'Colar aqui', '⌘V', !!ED.clip) + it('tudo', 'Selecionar tudo', '⌘A') + '<hr>' + it('zfit', 'Ver tudo', '⇧1') + it('z100', 'Zoom 100%', '⌘0') + '<hr>' + it('img', 'Inserir imagem', '⇧⌘K') + it('abrir', 'Abrir PSD ou SVG', '');
  }
  const m = document.createElement('div'); m.id = 'fxmenu'; m.innerHTML = h.replace(/(<hr>)+/g, '<hr>').replace(/^<hr>|<hr>$/g, ''); document.body.appendChild(m);
  const r = m.getBoundingClientRect(); m.style.left = Math.min(e.clientX, innerWidth - r.width - 8) + 'px'; m.style.top = Math.min(e.clientY, innerHeight - r.height - 8) + 'px';
  m.querySelectorAll('[data-mn]').forEach(b => b.onclick = () => {
    const a = b.dataset.mn; fxMenuFecha(); const at = c.getActiveObject();
    const mapa = { copiar: () => at && at.clone(cl => ED.clip = cl, FX_PROPS), recortarObj: () => at && at.clone(cl => { ED.clip = cl; fxAcao('apagar'); }, FX_PROPS), colar: () => ED.clip && fxCola(), tudo: () => { const s = c.getObjects().filter(o => o.selectable !== false && !o.isFrame && !o.__tmp && o.visible !== false); if (s.length) { c.setActiveObject(new fabric.ActiveSelection(s, { canvas: c })); c.requestRenderAll(); } }, zfit: fxZoomFit, z100: fxZoom100, img: () => $('#fxfile').click(), abrir: () => $('#fxabrir').click(), renomear: () => fxRenomeia(at), dividir: () => fxBooleana('dividir') };
    (mapa[a] || (() => fxAcao(a)))();
  });
}

/* ---------- réguas e linhas-guia (⌘R mostra/oculta réguas, ⌘; mostra/oculta guias) ---------- */
const FX_RG = 20;
function fxReguasMonta() {
  const st = $('#fxstage'); if (!st || $('#rgx')) return;
  st.insertAdjacentHTML('beforeend', `<canvas id="rgx" class="rg rgx"></canvas><canvas id="rgy" class="rg rgy"></canvas><div class="rg-c" title="Réguas (⌘R)"></div>`);
  const ini = (eixo) => e => {
    if (e.button !== 0) return; e.preventDefault(); ED.guiaArr = { eixo, nova: true, v: null }; ED.verGuias = true;
    const mv = ev => { const p = ED.canvas.getPointer(ev); ED.guiaArr.v = eixo === 'x' ? p.x : p.y; const r = st.getBoundingClientRect(); ED.guiaArr.fora = eixo === 'x' ? ev.clientX - r.left < FX_RG : ev.clientY - r.top < FX_RG; ED.canvas.requestRenderAll(); };
    const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); const g = ED.guiaArr; ED.guiaArr = null; if (g && g.v !== null && !g.fora) { ED.guiasFixas.push({ eixo, v: Math.round(g.v) }); fxSalva(); } ED.canvas.requestRenderAll(); };
    document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
  };
  $('#rgx').onpointerdown = ini('y'); $('#rgy').onpointerdown = ini('x');
  $('.rg-c').onclick = () => { ED.guiasFixas = []; fxSalva(); ED.canvas.requestRenderAll(); toast('Linhas-guia apagadas.'); };
  fxReguasVisivel();
}
function fxReguasVisivel() { const st = $('#fxstage'); if (st) st.classList.toggle('com-regua', !!ED.reguas); }
function fxReguasDesenha() {
  if (!ED.reguas) return; const c = ED.canvas, v = c.viewportTransform, z = c.getZoom(); const dpr = window.devicePixelRatio || 1;
  const passos = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000]; const passo = passos.find(s => s * z >= 60) || 10000;
  const at = c.getActiveObject(); const fr = at ? (at.isFrame ? at : fxFrames().find(f => fxDentro(f).includes(at))) : null; const ox = fr ? fr.left : 0, oy = fr ? fr.top : 0;
  const sb = at ? at.getBoundingRect(true, true) : null;
  [['rgx', 'x'], ['rgy', 'y']].forEach(([id, eixo]) => {
    const cv = $('#' + id); if (!cv) return; const w = eixo === 'x' ? c.getWidth() : FX_RG, h = eixo === 'x' ? FX_RG : c.getHeight();
    if (cv.width !== w * dpr || cv.height !== h * dpr) { cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = '#111'; x.fillRect(0, 0, w, h);
    const o = eixo === 'x' ? ox : oy, off = eixo === 'x' ? v[4] : v[5], L = eixo === 'x' ? w : h;
    if (sb) { const a = (eixo === 'x' ? sb.left : sb.top) * z + off, b = (eixo === 'x' ? sb.left + sb.width : sb.top + sb.height) * z + off; x.fillStyle = 'rgba(255,106,43,.10)'; eixo === 'x' ? x.fillRect(a, 0, b - a, h) : x.fillRect(0, a, w, b - a); x.fillStyle = '#FF6A2B'; eixo === 'x' ? (x.fillRect(Math.round(a), 0, 1, h), x.fillRect(Math.round(b), 0, 1, h)) : (x.fillRect(0, Math.round(a), w, 1), x.fillRect(0, Math.round(b), w, 1)); }
    x.strokeStyle = '#3A3A3A'; x.fillStyle = '#8A8A8A'; x.font = '9.5px Geist, system-ui'; x.lineWidth = 1; x.beginPath();
    const i0 = Math.floor(((-off) / z - o) / passo) - 1, i1 = Math.ceil(((L - off) / z - o) / passo) + 1;
    for (let i = i0; i <= i1; i++) { const val = o + i * passo, p = Math.round(val * z + off) + .5; for (let k = 1; k < 10; k++) { const pq = Math.round((val + passo * k / 10) * z + off) + .5; if (eixo === 'x') { x.moveTo(pq, h); x.lineTo(pq, h - (k === 5 ? 6 : 3)); } else { x.moveTo(w, pq); x.lineTo(w - (k === 5 ? 6 : 3), pq); } }
      if (eixo === 'x') { x.moveTo(p, h); x.lineTo(p, 0); x.fillText(String(i * passo), p + 3, 10); } else { x.moveTo(w, p); x.lineTo(0, p); x.save(); x.translate(10, p - 3); x.rotate(-Math.PI / 2); x.fillText(String(i * passo), 0, 0); x.restore(); } }
    x.stroke(); x.fillStyle = '#262626'; eixo === 'x' ? x.fillRect(0, h - 1, w, 1) : x.fillRect(w - 1, 0, 1, h);
  });
}
function fxGuiasFixasDesenha(ctx, X, Y) {
  const c = ED.canvas; const lista = (ED.verGuias ? ED.guiasFixas : []).concat(ED.guiaArr && ED.guiaArr.v !== null ? [{ eixo: ED.guiaArr.eixo, v: ED.guiaArr.v, temp: true }] : []);
  if (!lista.length) return; ctx.save(); ctx.lineWidth = 1;
  lista.forEach(g => { ctx.strokeStyle = g.temp ? (ED.guiaArr.fora ? 'rgba(255,59,48,.8)' : '#22D3EE') : ED.guiaHover === g ? '#67E8F9' : 'rgba(34,211,238,.75)'; ctx.beginPath(); if (g.eixo === 'x') { const p = Math.round(X(g.v)) + .5; ctx.moveTo(p, 0); ctx.lineTo(p, c.getHeight()); } else { const p = Math.round(Y(g.v)) + .5; ctx.moveTo(0, p); ctx.lineTo(c.getWidth(), p); } ctx.stroke();
    if (g.temp || ED.guiaHover === g) fxPilula(ctx, g.eixo === 'x' ? X(g.v) + 6 : 26, g.eixo === 'x' ? 26 : Y(g.v) + 6, (g.eixo === 'x' ? 'X ' : 'Y ') + Math.round(g.v), '#0E7490'); });
  ctx.restore();
}
function fxGuiaEm(p) { if (!ED.verGuias) return null; const lim = 4 / ED.canvas.getZoom(); return ED.guiasFixas.find(g => Math.abs((g.eixo === 'x' ? p.x : p.y) - g.v) < lim) || null; }
function fxGuiaPega(p, e) {
  const g = fxGuiaEm(p); if (!g) return false; const st = $('#fxstage');
  ED.guiaArr = { eixo: g.eixo, v: g.v, mover: g }; ED.guiasFixas = ED.guiasFixas.filter(x => x !== g); ED.canvas.selection = false;
  const mv = ev => { const q = ED.canvas.getPointer(ev); ED.guiaArr.v = g.eixo === 'x' ? q.x : q.y; const r = st.getBoundingClientRect(); ED.guiaArr.fora = ED.reguas && (g.eixo === 'x' ? ev.clientX - r.left < FX_RG : ev.clientY - r.top < FX_RG); ED.canvas.requestRenderAll(); };
  const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); const a = ED.guiaArr; ED.guiaArr = null; if (a && !a.fora) ED.guiasFixas.push({ eixo: a.eixo, v: Math.round(a.v) }); ED.canvas.selection = ED.tool === 'select'; fxSalva(); ED.canvas.requestRenderAll(); };
  document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); return true;
}
/* posiciona um menu flutuante sempre dentro da tela (abre para cima se faltar espaço embaixo) */
function fxPosiciona(d, r, alinhaDireita) {
  const m = d.getBoundingClientRect(); let x = alinhaDireita ? r.right - m.width : r.left; let y = r.bottom + 6;
  if (y + m.height > innerHeight - 8) y = Math.max(8, r.top - m.height - 6);
  x = Math.max(8, Math.min(x, innerWidth - m.width - 8)); d.style.left = x + 'px'; d.style.top = y + 'px';
}
