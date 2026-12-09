/* Mesa Criativa · Canvas: editor de criação (vetor + imagem), feito sobre Fabric.js (MIT)
   e com edição avançada de imagem pelo Photopea embutido. */

const FX_LIBS = ['https://cdn.jsdelivr.net/npm/fabric@5.3.0/dist/fabric.min.js', 'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js'];
const FX_FONTES = ['Geist', 'Inter', 'DM Sans', 'Manrope', 'Montserrat', 'Poppins', 'Space Grotesk', 'Archivo Black', 'Bebas Neue', 'Playfair Display', 'Instrument Serif', 'DM Serif Display', 'Caveat'];
const FX_PRESETS = [['Post 4:5', 1080, 1350], ['Post quadrado', 1080, 1080], ['Stories / Reels', 1080, 1920], ['Carrossel (5 telas)', 1080, 1350, 5], ['Paisagem 16:9', 1920, 1080], ['Capa YouTube', 1280, 720], ['A4 vertical', 1240, 1754], ['Cartão de visita', 1050, 600], ['Banner site', 1920, 600], ['Logo', 1000, 1000]];
const FX_PROPS = ['nome', 'isFrame', 'ajustes', 'bloqueado', 'selectable', 'evented', 'lockMovementX', 'lockMovementY', 'lockScalingX', 'lockScalingY', 'lockRotation', 'hasControls'];
let ED = null;
function fxCarrega() {
  if (window.__fxp) return window.__fxp;
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://fonts.googleapis.com/css2?' + FX_FONTES.filter(f => f !== 'Geist').map(f => 'family=' + f.replace(/ /g, '+') + (['Archivo Black', 'Bebas Neue', 'Caveat', 'Instrument Serif', 'DM Serif Display'].includes(f) ? '' : ':wght@400;500;600;700;800')).join('&') + '&display=swap'; document.head.appendChild(css);
  window.__fxp = FX_LIBS.reduce((pr, src) => pr.then(() => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('não carregou ' + src)); document.head.appendChild(s); })), Promise.resolve());
  return window.__fxp;
}

/* ---------- lista de designs ---------- */
VIEWS.canvas = () => {
  const cs = itens('canvas').sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  return intro('Canvas', 'Crie dentro da Mesa: pranchetas, vetores, textos e imagens, com ajustes de foto e exportação em PNG, JPG, SVG e PDF. Para retoque fino, abre o Photopea aqui dentro.') +
    `<div class="sec-t">Começar do zero</div><div class="pres rise">${FX_PRESETS.map((p, i) => `<button class="pre" data-a="novoDesign" data-i="${i}"><i style="aspect-ratio:${p[1]}/${p[2]};${p[3] ? 'box-shadow:6px 0 0 -1px #2A2A2A,12px 0 0 -2px #222' : ''}"></i><b>${p[0]}</b><span>${p[1]} × ${p[2]}${p[3] ? ' · ' + p[3] + ' telas' : ''}</span></button>`).join('')}<button class="pre" data-a="novoDesign" data-i="-1"><i class="livre">${ic('plus')}</i><b>Quadro livre</b><span>Sem prancheta</span></button></div>` +
    (cs.length ? `<div class="sec-t" style="margin-top:26px">Seus designs</div><div class="gridc">${cs.map(c => `<a class="card qd rise" href="#/tela/${c.id}"><div class="dthumb">${c.dados.thumb ? `<img src="${c.dados.thumb}" alt="">` : `<span class="vz">${ic('pen')}</span>`}</div><div class="lb"><b>${esc(c.titulo)}</b><div class="meta">${tagCli(c.cliente_id)}<span>${dataBR(c.updated_at)}</span></div></div></a>`).join('')}</div>` : '');
};
Object.assign(A, {
  novoCanvas: () => A.novoDesign({ dataset: { i: 0 } }),
  novoDesign: async el => {
    const p = FX_PRESETS[+el.dataset.i]; const frames = [];
    if (p) for (let k = 0; k < (p[3] || 1); k++) frames.push({ nome: p[3] ? `${p[0].split(' (')[0]} ${k + 1}` : p[0], x: k * (p[1] + 80), y: 0, w: p[1], h: p[2] });
    const c = await criaItem({ tipo: 'canvas', titulo: p ? p[0] : 'Quadro livre', cliente_id: S.filtroCli || null, dados: { versao: 2, novo: frames } });
    if (c) ir('tela/' + c.id);
  }
});

/* ---------- tela do editor ---------- */
const FERR = [['select', 'V', 'Mover e selecionar', '<path d="M5 3l14 8-6.5 1.5L10 19z"/>'], ['hand', 'H', 'Mão (ou segure espaço)', '<path d="M8 11V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4a1.5 1.5 0 0 1 3 0v6M14 10V5.5a1.5 1.5 0 0 1 3 0V13c0 4-2.5 7-6.5 7S5 17.5 4 15l-1.5-3.5a1.5 1.5 0 0 1 2.6-1.4L8 13"/>'],
  ['frame', 'F', 'Prancheta', '<path d="M7 3v18M17 3v18M3 7h18M3 17h18"/>'], ['rect', 'R', 'Retângulo', '<rect x="4" y="5" width="16" height="14" rx="1.5"/>'], ['ellipse', 'O', 'Elipse', '<circle cx="12" cy="12" r="8"/>'], ['line', 'L', 'Linha', '<path d="M5 19 19 5"/>'],
  ['pen', 'P', 'Caneta vetorial', '<path d="M12 3l7 7-4 9H9L5 10z"/><circle cx="12" cy="12" r="1.5"/>'], ['brush', 'B', 'Pincel', '<path d="M18 3l3 3-9 9-3-3zM9 12c-3 0-5 2-5 5 0 2-1 3-2 4 3 0 7-1 8-4"/>'], ['text', 'T', 'Texto', '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>'], ['image', 'I', 'Imagem', '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>']];
VIEWS.tela = () => {
  const c = item(S.id); if (!c) return `<div class="empty">Design não encontrado. <a href="#/canvas">Voltar</a></div>`;
  return `<div class="fx" id="fx">
  <div class="fx-top"><a class="btn ghost sm" href="#/canvas">${ic('left')}</a><input class="fx-nome" id="fxnome" value="${esc(c.titulo)}"><span class="saved" id="saved">Salvo</span><span style="flex:1"></span>
    <button class="btn ghost sm" data-fx="undo" title="Desfazer (⌘Z)">${fxi('<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>')}</button><button class="btn ghost sm" data-fx="redo" title="Refazer (⇧⌘Z)">${fxi('<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>')}</button>
    <div class="fx-zoom"><button class="btn ghost sm" data-fx="zout">−</button><button class="btn ghost sm" data-fx="zfit" id="zlbl">100%</button><button class="btn ghost sm" data-fx="zin">+</button></div>
    <button class="btn sm" data-fx="photopea" title="Abrir PSD, AI, Sketch ou editar a imagem selecionada">${fxi('<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 16V8h4a2.5 2.5 0 0 1 0 5H8"/>')}Photopea</button>
    <button class="btn pri sm" data-fx="exportar">${ic('down')}Exportar</button></div>
  <div class="fx-body">
    <div class="fx-tools">${FERR.map(([k, t, n, svg]) => `<button data-tool="${k}" title="${n} (${t})">${fxi(svg)}</button>`).join('')}</div>
    <div class="fx-left"><div class="fx-h">Camadas</div><div id="fxlayers" class="fx-layers"></div></div>
    <div class="fx-stage" id="fxstage"><canvas id="fxc"></canvas><div class="fx-load" id="fxload">Abrindo o editor...</div><div class="fx-dica" id="fxdica"></div></div>
    <div class="fx-right" id="fxprops"></div>
  </div><input type="file" id="fxfile" accept="image/*,.svg" multiple hidden><input type="file" id="fxppf" hidden></div>`;
};
const fxi = svg => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${svg}</svg>`;

DEPOIS.push(() => {
  if (S.view !== 'tela') { if (ED) fxFecha(); document.body.classList.remove('modo-ed'); return; }
  document.body.classList.add('modo-ed');
  const it = item(S.id); if (!it) return;
  if (ED && ED.id === it.id && document.contains(ED.el)) return;
  if (ED) fxFecha();
  fxCarrega().then(() => fxAbre(it)).catch(e => { const l = $('#fxload'); if (l) l.textContent = 'Não consegui abrir o editor: ' + e.message; });
});

function fxFecha() { try { fxSalvaAgora(); ED.canvas.dispose(); } catch (e) { } window.removeEventListener('resize', ED.onResize); document.removeEventListener('keydown', ED.onKey, true); document.removeEventListener('keyup', ED.onKeyUp, true); document.removeEventListener('paste', ED.onPaste); ED = null; }

function fxAbre(it) {
  const stage = $('#fxstage'); if (!stage) return;
  const canvas = new fabric.Canvas('fxc', { preserveObjectStacking: true, backgroundColor: '#1B1B1B', stopContextMenu: true, fireRightClick: true, selectionColor: 'rgba(255,106,43,.08)', selectionBorderColor: '#FF6A2B' });
  fabric.Object.prototype.set({ transparentCorners: false, cornerColor: '#fff', cornerStrokeColor: '#FF6A2B', borderColor: '#FF6A2B', cornerSize: 9, cornerStyle: 'rect', padding: 0, borderScaleFactor: 1.5 });
  ED = { id: it.id, it, canvas, el: $('#fx'), tool: 'select', hist: [], fut: [], restaurando: false, cor: '#FF6A2B', clip: null };
  const tamanho = () => { canvas.setWidth(stage.clientWidth); canvas.setHeight(stage.clientHeight); canvas.requestRenderAll(); };
  ED.onResize = tamanho; window.addEventListener('resize', tamanho); tamanho();
  const pronto = () => { $('#fxload').remove(); fxHist(true); fxEventos(); fxFerramenta('select'); fxCamadas(); fxProps(); setTimeout(() => fxZoomFit(), 30); };
  const d = it.dados || {};
  if (d.fabric) { canvas.loadFromJSON(d.fabric, () => { canvas.getObjects().forEach(o => { if (o.isFrame) fxFrameEstilo(o); if (o.bloqueado) fxTrava(o, true); }); canvas.renderAll(); pronto(); }); }
  else {
    (d.novo || []).forEach(f => canvas.add(fxNovoFrame(f.nome, f.x, f.y, f.w, f.h)));
    (d.notas || []).forEach(n => canvas.add(new fabric.Textbox(n.t || 'Nota', { left: n.x, top: n.y, width: 180, fontSize: 16, fill: '#EDEDED', backgroundColor: n.cor || '#2A2A2A', fontFamily: 'Geist', padding: 12 })));
    pronto(); fxSalva();
  }
}
function fxFrameEstilo(o) { o.set({ hasRotatingPoint: false, lockRotation: true, strokeWidth: 0 }); o.setControlsVisibility({ mtr: false }); return o; }
function fxNovoFrame(nome, x, y, w, h) { return fxFrameEstilo(new fabric.Rect({ left: x, top: y, width: w, height: h, fill: '#FFFFFF', nome, isFrame: true, objectCaching: false })); }

/* ---------- histórico e gravação ---------- */
function fxJSON() { return ED.canvas.toJSON(FX_PROPS); }
function fxHist(inicial) {
  if (ED.restaurando) return; const j = JSON.stringify(fxJSON());
  if (ED.hist[ED.hist.length - 1] === j) return; ED.hist.push(j); if (ED.hist.length > 60) ED.hist.shift(); if (!inicial) ED.fut = [];
}
function fxVolta(fut) {
  const de = fut ? ED.fut : ED.hist; const para = fut ? ED.hist : ED.fut;
  if (fut ? !de.length : de.length < 2) return;
  if (fut) { const j = de.pop(); para.push(j); fxRestaura(j); } else { para.push(de.pop()); fxRestaura(de[de.length - 1]); }
}
function fxRestaura(j) { ED.restaurando = true; ED.canvas.loadFromJSON(JSON.parse(j), () => { ED.canvas.getObjects().forEach(o => { if (o.isFrame) fxFrameEstilo(o); if (o.bloqueado) fxTrava(o, true); }); ED.canvas.renderAll(); ED.restaurando = false; fxCamadas(); fxProps(); fxSalva(); }); }
let fxT = null;
function fxSalva() { if (!ED) return; const s = $('#saved'); if (s) s.textContent = 'Salvando...'; clearTimeout(fxT); fxT = setTimeout(fxSalvaAgora, 900); }
function fxSalvaAgora() {
  if (!ED) return; clearTimeout(fxT); const it = ED.it;
  it.dados = { versao: 2, fabric: fxJSON(), thumb: fxThumb() }; salvaItem(it, true);
}
function fxThumb() { try { const f = fxFrames()[0]; const b = f ? { left: f.left, top: f.top, width: f.getScaledWidth(), height: f.getScaledHeight() } : fxLimites(ED.canvas.getObjects()); if (!b || !b.width) return ''; return fxRender(b, Math.min(1, 360 / Math.max(b.width, b.height)), 'jpeg', .7); } catch (e) { return ''; } }

/* ---------- eventos ---------- */
function fxEventos() {
  const c = ED.canvas; let desenhando = null, ini = null, pan = null, filhos = [];
  const muda = () => { fxHist(); fxCamadas(); fxSalva(); };
  c.on('object:added', e => { if (!ED.restaurando && !e.target.__tmp) muda(); });
  c.on('object:removed', e => { if (!ED.restaurando && !e.target.__tmp) muda(); });
  c.on('object:modified', () => { muda(); fxProps(); });
  c.on('text:changed', () => { fxSalva(); fxCamadas(); });
  c.on('path:created', e => { e.path.set({ nome: 'Pincel' }); muda(); });
  c.on('selection:created', () => { fxProps(); fxCamadas(); }); c.on('selection:updated', () => { fxProps(); fxCamadas(); }); c.on('selection:cleared', () => { fxProps(); fxCamadas(); });
  c.on('object:moving', e => { const o = e.target; if (o.isFrame && filhos.length) { const dx = o.left - o.__x0, dy = o.top - o.__y0; filhos.forEach(f => { f.set({ left: f.__x0 + dx, top: f.__y0 + dy }); f.setCoords(); }); } fxPropsLeve(); });
  c.on('object:scaling', fxPropsLeve); c.on('object:rotating', fxPropsLeve);
  c.on('after:render', () => { if (ED && !ED.exportando) fxRotulos(); });
  c.on('mouse:wheel', opt => {
    const e = opt.e; e.preventDefault(); e.stopPropagation();
    if (e.ctrlKey || e.metaKey) { let z = c.getZoom() * Math.pow(0.99, e.deltaY); z = Math.min(32, Math.max(0.02, z)); c.zoomToPoint({ x: e.offsetX, y: e.offsetY }, z); }
    else { const v = c.viewportTransform; v[4] -= e.deltaX; v[5] -= e.deltaY; c.setViewportTransform(v); }
    fxZoomLbl();
  });
  c.on('mouse:down', opt => {
    const e = opt.e; const p = c.getPointer(e); const t = ED.tool;
    if (t === 'hand' || ED.espaco || e.button === 1) { pan = { x: e.clientX, y: e.clientY }; c.selection = false; c.setCursor('grabbing'); return; }
    if (t === 'select' && !opt.target) { const f = fxRotuloEm(p); if (f) { c.setActiveObject(f); ED.arrFrame = { f, p0: p, x0: f.left, y0: f.top, filhos: fxDentro(f).map(o => [o, o.left, o.top]) }; c.selection = false; return; } }
    if (t === 'select' && opt.target && opt.target.isFrame) { const f = opt.target; f.__x0 = f.left; f.__y0 = f.top; filhos = fxDentro(f); filhos.forEach(o => { o.__x0 = o.left; o.__y0 = o.top; }); return; }
    filhos = [];
    if (t === 'pen') return fxCanetaPonto(p);
    if (['rect', 'ellipse', 'line', 'frame'].includes(t)) {
      ini = p; const base = { left: p.x, top: p.y, __tmp: true };
      desenhando = t === 'rect' ? new fabric.Rect({ ...base, width: 1, height: 1, fill: '#D9D9D9', rx: 0, ry: 0, nome: 'Retângulo' })
        : t === 'ellipse' ? new fabric.Ellipse({ ...base, rx: 1, ry: 1, fill: '#D9D9D9', nome: 'Elipse' })
        : t === 'line' ? new fabric.Line([p.x, p.y, p.x, p.y], { stroke: '#EDEDED', strokeWidth: 3, strokeLineCap: 'round', nome: 'Linha', __tmp: true })
        : fxNovoFrame('Prancheta', p.x, p.y, 1, 1);
      if (t === 'frame') desenhando.__tmp = true;
      c.add(desenhando); c.selection = false; return;
    }
    if (t === 'text' && !(opt.target && opt.target.type === 'textbox')) {
      const fsz = Math.round(Math.min(120, Math.max(28, 26 / c.getZoom()))); const tx = new fabric.Textbox('Digite aqui', { left: p.x, top: p.y, width: fsz * 8, fontFamily: 'Geist', fontSize: fsz, fill: fxCorTexto(p), fontWeight: 500, nome: 'Texto' });
      c.add(tx); c.setActiveObject(tx); tx.enterEditing(); tx.selectAll(); fxFerramenta('select');
    }
  });
  c.on('mouse:move', opt => {
    const e = opt.e;
    if (ED.arrFrame) { const a = ED.arrFrame, p = c.getPointer(e), dx = p.x - a.p0.x, dy = p.y - a.p0.y; a.f.set({ left: a.x0 + dx, top: a.y0 + dy }); a.f.setCoords(); a.filhos.forEach(([o, x, y]) => { o.set({ left: x + dx, top: y + dy }); o.setCoords(); }); c.requestRenderAll(); fxPropsLeve(); return; }
    if (pan) { const v = c.viewportTransform; v[4] += e.clientX - pan.x; v[5] += e.clientY - pan.y; pan = { x: e.clientX, y: e.clientY }; c.setViewportTransform(v); return; }
    if (ED.tool === 'pen') return fxCanetaMove(c.getPointer(e), e.buttons === 1);
    if (!desenhando) return; const p = c.getPointer(e); let w = p.x - ini.x, h = p.y - ini.y;
    if (e.shiftKey && desenhando.type !== 'line') { const m = Math.max(Math.abs(w), Math.abs(h)); w = Math.sign(w || 1) * m; h = Math.sign(h || 1) * m; }
    if (desenhando.type === 'line') desenhando.set({ x2: p.x, y2: e.shiftKey ? ini.y : p.y });
    else if (desenhando.type === 'ellipse') desenhando.set({ left: Math.min(ini.x, ini.x + w), top: Math.min(ini.y, ini.y + h), rx: Math.abs(w) / 2, ry: Math.abs(h) / 2 });
    else desenhando.set({ left: Math.min(ini.x, ini.x + w), top: Math.min(ini.y, ini.y + h), width: Math.abs(w), height: Math.abs(h) });
    c.requestRenderAll();
  });
  c.on('mouse:up', () => {
    if (ED.arrFrame) { ED.arrFrame = null; c.selection = true; fxHist(); fxSalva(); return; }
    if (pan) { pan = null; c.selection = ED.tool === 'select'; c.setCursor(ED.tool === 'hand' ? 'grab' : 'default'); return; }
    if (ED.tool === 'pen') return fxCanetaSolta();
    if (!desenhando) return; const o = desenhando; desenhando = null; c.remove(o); delete o.__tmp;
    if ((o.width || 0) < 3 && (o.rx || 0) < 2 && o.type !== 'line') { if (o.type === 'rect') o.set({ width: o.isFrame ? 1080 : 200, height: o.isFrame ? 1350 : 200 }); else o.set({ rx: 100, ry: 100 }); }
    if (o.isFrame) o.set({ nome: 'Prancheta ' + (fxFrames().length + 1) });
    c.add(o); if (o.isFrame) o.sendToBack(); o.setCoords(); c.setActiveObject(o); fxFerramenta('select'); c.requestRenderAll();
  });
  c.on('mouse:dblclick', opt => { if (ED.tool === 'pen') return fxCanetaFim(false); if (opt.target && opt.target.type === 'image') fxPhotopea(opt.target); });

  // teclado
  ED.onKey = e => {
    if (!ED || S.view !== 'tela') return; const at = c.getActiveObject();
    const digitando = (at && at.isEditing) || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
    if (e.code === 'Space' && !digitando) { if (!ED.espaco) { ED.espaco = true; c.defaultCursor = 'grab'; } e.preventDefault(); return; }
    if (digitando) { if (e.key === 'Escape' && at && at.isEditing) { at.exitEditing(); c.requestRenderAll(); } return; }
    const k = e.key.toLowerCase(), mod = e.metaKey || e.ctrlKey;
    if (mod && k === 'z') { e.preventDefault(); return fxVolta(e.shiftKey); }
    if (mod && k === 'y') { e.preventDefault(); return fxVolta(true); }
    if (mod && k === 'd') { e.preventDefault(); return fxAcao('duplicar'); }
    if (mod && k === 'g') { e.preventDefault(); return fxAcao(e.shiftKey ? 'desagrupar' : 'agrupar'); }
    if (mod && k === 'c') { if (at) { at.clone(cl => ED.clip = cl, FX_PROPS); } return; }
    if (mod && k === 'v') { if (ED.clip) { e.preventDefault(); fxCola(); } return; }
    if (mod && k === 'a') { e.preventDefault(); c.discardActiveObject(); const sel = new fabric.ActiveSelection(c.getObjects().filter(o => o.selectable !== false && !o.isFrame), { canvas: c }); c.setActiveObject(sel); return c.requestRenderAll(); }
    if (mod && (k === '=' || k === '+')) { e.preventDefault(); return fxZoom(1.25); }
    if (mod && k === '-') { e.preventDefault(); return fxZoom(0.8); }
    if (mod && k === '0') { e.preventDefault(); return fxZoomFit(); }
    if (mod && k === 'e') { e.preventDefault(); return fxExportar(); }
    if (mod && k === ']') return fxAcao(e.shiftKey ? 'frente' : 'subir');
    if (mod && k === '[') return fxAcao(e.shiftKey ? 'fundo' : 'descer');
    if (k === 'delete' || k === 'backspace') { if (at) { e.preventDefault(); fxAcao('apagar'); } return; }
    if (k === 'escape') { if (ED.pen) return fxCanetaFim(false); c.discardActiveObject(); c.requestRenderAll(); return fxFerramenta('select'); }
    if (k === 'enter' && ED.pen) return fxCanetaFim(false);
    if (k.startsWith('arrow') && at) { e.preventDefault(); const n = e.shiftKey ? 10 : 1; at.set({ left: at.left + (k === 'arrowleft' ? -n : k === 'arrowright' ? n : 0), top: at.top + (k === 'arrowup' ? -n : k === 'arrowdown' ? n : 0) }); at.setCoords(); c.requestRenderAll(); fxPropsLeve(); return fxSalva(); }
    const f = FERR.find(x => x[1].toLowerCase() === k); if (f && !mod) { e.preventDefault(); f[0] === 'image' ? $('#fxfile').click() : fxFerramenta(f[0]); }
  };
  ED.onKeyUp = e => { if (e.code === 'Space' && ED) { ED.espaco = false; c.defaultCursor = ED.tool === 'hand' ? 'grab' : 'default'; } };
  document.addEventListener('keydown', ED.onKey, true); document.addEventListener('keyup', ED.onKeyUp, true);
  ED.onPaste = e => { if (!ED) return; const fs = [...(e.clipboardData || {}).files || []].filter(f => f.type.startsWith('image/')); if (fs.length) { e.preventDefault(); fs.forEach(f => fxImagem(f)); } };
  document.addEventListener('paste', ED.onPaste);
  const st = $('#fxstage');
  st.ondragover = e => { e.preventDefault(); st.classList.add('alvo'); }; st.ondragleave = () => st.classList.remove('alvo');
  st.ondrop = e => { e.preventDefault(); st.classList.remove('alvo'); const p = c.getPointer(e); [...e.dataTransfer.files].forEach((f, i) => fxImagem(f, { x: p.x + i * 30, y: p.y + i * 30 })); };
  $('#fxfile').onchange = e => { [...e.target.files].forEach(f => fxImagem(f)); e.target.value = ''; };
  $('#fxnome').oninput = e => { ED.it.titulo = e.target.value; salvaItem(ED.it); };
  $$('[data-tool]').forEach(b => b.onclick = () => b.dataset.tool === 'image' ? $('#fxfile').click() : fxFerramenta(b.dataset.tool));
  $$('[data-fx]').forEach(b => b.onclick = () => ({ undo: () => fxVolta(false), redo: () => fxVolta(true), zin: () => fxZoom(1.25), zout: () => fxZoom(.8), zfit: fxZoomFit, exportar: fxExportar, photopea: () => { const a = c.getActiveObject(); a && a.type === 'image' ? fxPhotopea(a) : fxPhotopeaArquivo(); } })[b.dataset.fx]());
}
function fxCola() { ED.clip.clone(cl => { ED.canvas.discardActiveObject(); cl.set({ left: cl.left + 24, top: cl.top + 24, evented: true }); if (cl.type === 'activeSelection') { cl.canvas = ED.canvas; cl.forEachObject(o => ED.canvas.add(o)); cl.setCoords(); } else ED.canvas.add(cl); ED.clip.left += 24; ED.clip.top += 24; ED.canvas.setActiveObject(cl); ED.canvas.requestRenderAll(); }, FX_PROPS); }
function fxCorTexto(p) { const f = fxFrames().find(f => p.x >= f.left && p.x <= f.left + f.getScaledWidth() && p.y >= f.top && p.y <= f.top + f.getScaledHeight()); return f ? (fxClaro(f.fill) ? '#111111' : '#FFFFFF') : '#EDEDED'; }
function fxClaro(hex) { const c = new fabric.Color(hex || '#fff').getSource(); return (c[0] * 299 + c[1] * 587 + c[2] * 114) / 1000 > 140; }

/* ---------- ferramentas ---------- */
function fxFerramenta(t) {
  const c = ED.canvas; if (ED.pen && t !== 'pen') fxCanetaFim(false);
  ED.tool = t; c.isDrawingMode = t === 'brush'; c.selection = t === 'select';
  c.defaultCursor = t === 'hand' ? 'grab' : ['select'].includes(t) ? 'default' : 'crosshair';
  c.getObjects().forEach(o => { if (!o.bloqueado) o.evented = !o.isFrame && (t === 'select' || t === 'text'); });
  if (t === 'brush') { c.freeDrawingBrush = new fabric.PencilBrush(c); c.freeDrawingBrush.width = ED.pincel || 8; c.freeDrawingBrush.color = ED.cor; c.freeDrawingBrush.decimate = 2; }
  $$('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === t));
  const dicas = { select: 'Clique no nome da prancheta para selecionar ou arrastar. Arraste no vazio para selecionar vários.', pen: 'Clique para criar pontos. Arraste para fazer curva. Clique no primeiro ponto para fechar, ou Enter para terminar.', brush: 'Desenhe à mão livre. Cor e espessura no painel da direita.', frame: 'Arraste para criar uma prancheta, ou escolha um tamanho pronto à direita.', text: 'Clique onde quer escrever.', hand: 'Arraste para mover a tela. Dica: segure espaço em qualquer ferramenta.' };
  const d = $('#fxdica'); if (d) { d.textContent = dicas[t] || ''; d.classList.toggle('on', !!dicas[t]); clearTimeout(ED.tDica); ED.tDica = setTimeout(() => d.classList.remove('on'), t === 'pen' ? 9000 : 4500); }
  if (t !== 'select') { c.discardActiveObject(); c.requestRenderAll(); }
  fxProps();
}

/* caneta vetorial */
function fxCanetaPonto(p) {
  if (!ED.pen) ED.pen = { pts: [] };
  const pts = ED.pen.pts; const z = ED.canvas.getZoom();
  if (pts.length > 2 && Math.hypot(p.x - pts[0].x, p.y - pts[0].y) < 10 / z) return fxCanetaFim(true);
  pts.push({ x: p.x, y: p.y }); ED.pen.arrasta = pts[pts.length - 1]; fxCanetaPrevia();
}
function fxCanetaMove(p, apertado) { if (!ED.pen) return; if (apertado && ED.pen.arrasta) { const a = ED.pen.arrasta; if (Math.hypot(p.x - a.x, p.y - a.y) > 4) a.c = { x: p.x, y: p.y }; } ED.pen.mouse = p; fxCanetaPrevia(); }
function fxCanetaSolta() { if (ED.pen) ED.pen.arrasta = null; }
function fxCaminho(pts, fecha) {
  let d = `M ${pts[0].x} ${pts[0].y}`;
  const seg = (a, b) => { const c1 = a.c ? a.c : a; const c2 = b.c ? { x: 2 * b.x - b.c.x, y: 2 * b.y - b.c.y } : b; d += a.c || b.c ? ` C ${c1.x} ${c1.y} ${c2.x} ${c2.y} ${b.x} ${b.y}` : ` L ${b.x} ${b.y}`; };
  for (let i = 1; i < pts.length; i++) seg(pts[i - 1], pts[i]);
  if (fecha) { seg(pts[pts.length - 1], pts[0]); d += ' Z'; }
  return d;
}
function fxCanetaPrevia() {
  const c = ED.canvas; if (ED.pen.prev) c.remove(ED.pen.prev); (ED.pen.nos || []).forEach(n => c.remove(n));
  const pts = ED.pen.pts.concat(ED.pen.mouse && !ED.pen.arrasta ? [ED.pen.mouse] : []); if (!pts.length) return;
  const z = c.getZoom();
  ED.pen.prev = new fabric.Path(fxCaminho(pts, false), { fill: '', stroke: '#FF6A2B', strokeWidth: 1.5 / z, selectable: false, evented: false, __tmp: true, objectCaching: false });
  ED.pen.nos = ED.pen.pts.map((q, i) => new fabric.Rect({ left: q.x, top: q.y, width: 8 / z, height: 8 / z, originX: 'center', originY: 'center', fill: i === 0 ? '#FF6A2B' : '#fff', stroke: '#FF6A2B', strokeWidth: 1 / z, selectable: false, evented: false, __tmp: true }));
  c.add(ED.pen.prev); ED.pen.nos.forEach(n => c.add(n)); c.requestRenderAll();
}
function fxCanetaFim(fecha) {
  const c = ED.canvas; const pen = ED.pen; if (!pen) return; ED.pen = null;
  if (pen.prev) c.remove(pen.prev); (pen.nos || []).forEach(n => c.remove(n));
  if (pen.pts.length < 2) return c.requestRenderAll();
  const o = new fabric.Path(fxCaminho(pen.pts, fecha), fecha ? { fill: ED.cor, stroke: null, strokeWidth: 0, nome: 'Vetor' } : { fill: '', stroke: ED.cor, strokeWidth: 4, strokeLineCap: 'round', strokeLineJoin: 'round', nome: 'Traço' });
  c.add(o); c.setActiveObject(o); fxFerramenta('select');
}

/* imagens e svg */
function fxImagem(file, pos) {
  const c = ED.canvas; const centro = () => { const v = c.viewportTransform, z = c.getZoom(); return { x: (c.getWidth() / 2 - v[4]) / z, y: (c.getHeight() / 2 - v[5]) / z }; };
  const p = pos || centro();
  if (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name)) {
    const r = new FileReader(); r.onload = () => fabric.loadSVGFromString(r.result, (objs, opts) => { const g = fabric.util.groupSVGElements(objs, opts); g.set({ left: p.x, top: p.y, nome: file.name.replace(/\.svg$/i, '') }); c.add(g); c.setActiveObject(g); toast('SVG importado. Dê dois cliques em Desagrupar para editar cada parte.'); }); r.readAsText(file); return;
  }
  if (!file.type.startsWith('image/')) return toast('Abra PSD, AI e Sketch pelo botão Photopea.');
  comprimeImagem(file, 2200).then(url => fabric.Image.fromURL(url, img => {
    const f = fxFrames().find(f => p.x >= f.left && p.x <= f.left + f.getScaledWidth() && p.y >= f.top && p.y <= f.top + f.getScaledHeight());
    const max = f ? Math.min(f.getScaledWidth(), f.getScaledHeight()) : 800; if (img.width > max) img.scaleToWidth(max);
    img.set({ left: p.x - img.getScaledWidth() / 2, top: p.y - img.getScaledHeight() / 2, nome: file.name.replace(/\.\w+$/, ''), ajustes: {} });
    c.add(img); c.setActiveObject(img); c.requestRenderAll();
  }));
}

/* ---------- pranchetas e utilidades ---------- */
const fxFrames = () => ED.canvas.getObjects().filter(o => o.isFrame);
function fxDentro(f) { const b = { l: f.left, t: f.top, r: f.left + f.getScaledWidth(), b: f.top + f.getScaledHeight() }; return ED.canvas.getObjects().filter(o => o !== f && !o.isFrame && (() => { const c = o.getCenterPoint(); return c.x >= b.l && c.x <= b.r && c.y >= b.t && c.y <= b.b; })()); }
function fxLimites(objs) { if (!objs.length) return null; let l = 1e9, t = 1e9, r = -1e9, b = -1e9; objs.forEach(o => { const br = o.getBoundingRect(true, true); l = Math.min(l, br.left); t = Math.min(t, br.top); r = Math.max(r, br.left + br.width); b = Math.max(b, br.top + br.height); }); return { left: l, top: t, width: r - l, height: b - t }; }
function fxRotulos() {
  const c = ED.canvas, ctx = c.getContext(), v = c.viewportTransform, z = c.getZoom();
  ctx.save(); ctx.font = '500 12px Geist, system-ui'; ctx.textBaseline = 'bottom';
  const at = c.getActiveObject();
  fxFrames().forEach(f => { ctx.fillStyle = at === f ? '#FF6A2B' : '#8C8C8C'; ctx.fillText((f.nome || 'Prancheta') + '  ' + Math.round(f.getScaledWidth()) + '×' + Math.round(f.getScaledHeight()), f.left * z + v[4], f.top * z + v[5] - 6); });
  ctx.restore();
}
function fxRotuloEm(p) { const z = ED.canvas.getZoom(); const ctx = ED.canvas.getContext(); ctx.font = '500 12px Geist, system-ui'; return fxFrames().reverse().find(f => { const w = ctx.measureText((f.nome || 'Prancheta') + '  ' + Math.round(f.getScaledWidth()) + '×' + Math.round(f.getScaledHeight())).width / z; return p.x >= f.left && p.x <= f.left + w && p.y >= f.top - 22 / z && p.y <= f.top; }); }
function fxZoom(k, centro) { const c = ED.canvas; const z = Math.min(32, Math.max(0.02, c.getZoom() * k)); c.zoomToPoint(centro || { x: c.getWidth() / 2, y: c.getHeight() / 2 }, z); fxZoomLbl(); }
function fxZoomFit() {
  const c = ED.canvas; const objs = c.getObjects().filter(o => !o.__tmp); const b = fxLimites(objs);
  if (!b) { c.setViewportTransform([1, 0, 0, 1, c.getWidth() / 2, c.getHeight() / 2]); return fxZoomLbl(); }
  const z = Math.min(2, Math.min((c.getWidth() - 120) / b.width, (c.getHeight() - 120) / b.height));
  c.setViewportTransform([z, 0, 0, z, (c.getWidth() - b.width * z) / 2 - b.left * z, (c.getHeight() - b.height * z) / 2 - b.top * z]); fxZoomLbl();
}
function fxZoomLbl() { const l = $('#zlbl'); if (l) l.textContent = Math.round(ED.canvas.getZoom() * 100) + '%'; }
function fxTrava(o, sim) { o.bloqueado = sim; o.set({ selectable: !sim, evented: !sim, lockMovementX: sim, lockMovementY: sim, hasControls: !sim }); }

/* ---------- ações ---------- */
function fxAcao(a, extra) {
  const c = ED.canvas; const at = c.getActiveObject(); const sel = at ? (at.type === 'activeSelection' ? at.getObjects() : [at]) : [];
  const fim = () => { c.requestRenderAll(); fxHist(); fxCamadas(); fxProps(); fxSalva(); };
  if (a === 'apagar') { c.discardActiveObject(); sel.forEach(o => c.remove(o)); return fim(); }
  if (a === 'duplicar' && at) { at.clone(cl => { c.discardActiveObject(); cl.set({ left: cl.left + 24, top: cl.top + 24 }); if (cl.type === 'activeSelection') { cl.canvas = c; cl.forEachObject(o => c.add(o)); cl.setCoords(); } else c.add(cl); c.setActiveObject(cl); fim(); }, FX_PROPS); return; }
  if (a === 'agrupar' && at && at.type === 'activeSelection') { at.toGroup().set({ nome: 'Grupo' }); return fim(); }
  if (a === 'desagrupar' && at && at.type === 'group') { at.toActiveSelection(); return fim(); }
  if (a === 'frente') sel.forEach(o => o.bringToFront()); if (a === 'fundo') sel.forEach(o => o.sendToBack()); if (a === 'subir') sel.forEach(o => o.bringForward()); if (a === 'descer') sel.forEach(o => o.sendBackwards());
  if (['frente', 'fundo', 'subir', 'descer'].includes(a)) { fxFrames().forEach(f => f.sendToBack()); return fim(); }
  if (a === 'travar' && at) { sel.forEach(o => fxTrava(o, true)); c.discardActiveObject(); return fim(); }
  if (a === 'virarH' && at) { at.set('flipX', !at.flipX); return fim(); } if (a === 'virarV' && at) { at.set('flipY', !at.flipY); return fim(); }
  if (a.startsWith('al-') && at) {
    let ref; if (sel.length > 1) ref = fxLimites(sel); else { const f = fxFrames().find(f => f !== at && fxDentro(f).includes(at)); ref = f ? { left: f.left, top: f.top, width: f.getScaledWidth(), height: f.getScaledHeight() } : null; }
    if (!ref) return toast('Coloque o objeto dentro de uma prancheta ou selecione mais de um.');
    if (at.type === 'activeSelection') { const objs = at.getObjects(); c.discardActiveObject(); objs.forEach(o => fxAlinha(o, a, ref)); c.setActiveObject(new fabric.ActiveSelection(objs, { canvas: c })); } else fxAlinha(at, a, ref);
    return fim();
  }
}
function fxAlinha(o, a, r) { const b = o.getBoundingRect(true, true); let dx = 0, dy = 0; if (a === 'al-esq') dx = r.left - b.left; if (a === 'al-cen') dx = r.left + r.width / 2 - (b.left + b.width / 2); if (a === 'al-dir') dx = r.left + r.width - (b.left + b.width); if (a === 'al-top') dy = r.top - b.top; if (a === 'al-mei') dy = r.top + r.height / 2 - (b.top + b.height / 2); if (a === 'al-bai') dy = r.top + r.height - (b.top + b.height); o.set({ left: o.left + dx, top: o.top + dy }); o.setCoords(); }

/* ---------- camadas ---------- */
const TIPO = { rect: ['Retângulo', '<rect x="4" y="5" width="16" height="14" rx="1.5"/>'], ellipse: ['Elipse', '<circle cx="12" cy="12" r="8"/>'], circle: ['Círculo', '<circle cx="12" cy="12" r="8"/>'], line: ['Linha', '<path d="M5 19 19 5"/>'], path: ['Vetor', '<path d="M4 18C8 4 16 20 20 6"/>'], textbox: ['Texto', '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>'], 'i-text': ['Texto', '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>'], image: ['Imagem', '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>'], group: ['Grupo', '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/>'], frame: ['Prancheta', '<path d="M7 3v18M17 3v18M3 7h18M3 17h18"/>'] };
function fxCamadas() {
  const el = $('#fxlayers'); if (!el || !ED) return; const c = ED.canvas; const at = c.getActiveObject(); const sel = at ? (at.type === 'activeSelection' ? at.getObjects() : [at]) : [];
  const objs = c.getObjects().filter(o => !o.__tmp);
  el.innerHTML = objs.length ? objs.map((o, i) => [o, i]).reverse().map(([o, i]) => { const t = TIPO[o.isFrame ? 'frame' : o.type] || ['Objeto', '']; const nome = o.nome || (o.type === 'textbox' ? (o.text || '').slice(0, 24) : t[0]); return `<div class="ly ${sel.includes(o) ? 'on' : ''} ${o.isFrame ? 'fr' : ''} ${o.visible === false ? 'off' : ''}" data-ly="${i}">${fxi(t[1])}<span>${esc(nome)}</span><button data-lyv="${i}" title="Mostrar/ocultar">${fxi(o.visible === false ? '<path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A9.8 9.8 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3 3.8M6.6 6.6C3.9 8.4 2 12 2 12s3.5 7 10 7a9.6 9.6 0 0 0 5.4-1.6"/>' : '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>')}</button><button data-lyl="${i}" title="Travar">${fxi(o.bloqueado ? '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>' : '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>')}</button></div>`; }).join('') : '<p class="fx-vz">Nada aqui ainda. Use a barra da esquerda para criar.</p>';
  $$('[data-ly]').forEach(r => { r.onclick = e => { if (e.target.closest('button')) return; const o = c.getObjects()[+r.dataset.ly]; if (o.bloqueado) return; c.setActiveObject(o); c.requestRenderAll(); fxCamadas(); fxProps(); }; r.ondblclick = () => { const o = c.getObjects()[+r.dataset.ly]; const n = prompt('Nome da camada:', o.nome || ''); if (n !== null) { o.nome = n; fxCamadas(); fxSalva(); } }; });
  $$('[data-lyv]').forEach(b => b.onclick = () => { const o = c.getObjects()[+b.dataset.lyv]; o.visible = o.visible === false; if (!o.visible) c.discardActiveObject(); c.requestRenderAll(); fxCamadas(); fxSalva(); });
  $$('[data-lyl]').forEach(b => b.onclick = () => { const o = c.getObjects()[+b.dataset.lyl]; fxTrava(o, !o.bloqueado); if (o.bloqueado) c.discardActiveObject(); c.requestRenderAll(); fxCamadas(); fxSalva(); });
}

/* ---------- propriedades ---------- */
const num = (v, d = 0) => Math.round((+v || 0) * Math.pow(10, d)) / Math.pow(10, d);
function fxPropsLeve() { const o = ED && ED.canvas.getActiveObject(); if (!o) return; const set = (k, v) => { const i = $(`[data-p="${k}"]`); if (i && document.activeElement !== i) i.value = v; }; set('left', num(o.left)); set('top', num(o.top)); set('w', num(o.getScaledWidth())); set('h', num(o.getScaledHeight())); set('angle', num(o.angle)); }
function fxProps() {
  const el = $('#fxprops'); if (!el || !ED) return; const c = ED.canvas; const o = c.getActiveObject();
  const cor = (k, v, lbl) => `<label class="pc"><span>${lbl}</span><span class="cw"><input type="color" data-c="${k}" value="${fxHex(v)}"><input class="in" data-ch="${k}" value="${v ? fxHex(v).toUpperCase() : 'Nenhum'}"></span></label>`;
  const sl = (k, v, min, max, step, lbl) => `<label class="sl"><span>${lbl}<b>${v}</b></span><input type="range" data-s="${k}" min="${min}" max="${max}" step="${step}" value="${v}"></label>`;
  const btns = (l) => `<div class="bts">${l.map(([a, t, svg]) => `<button data-ac="${a}" title="${t}">${fxi(svg)}</button>`).join('')}</div>`;
  if (!o) {
    el.innerHTML = `<div class="fx-h">Documento</div><div class="pp">${cor('bg', c.backgroundColor, 'Fundo da área')}</div>
      <div class="fx-h">Nova prancheta</div><div class="pp prs">${FX_PRESETS.slice(0, 9).map((p, i) => `<button data-np="${i}"><span>${p[0]}</span><b>${p[1]}×${p[2]}</b></button>`).join('')}</div>
      ${ED.tool === 'brush' ? `<div class="fx-h">Pincel</div><div class="pp">${cor('pincelcor', ED.cor, 'Cor')}${sl('pincel', ED.pincel || 8, 1, 120, 1, 'Espessura')}</div>` : ''}
      ${ED.tool === 'pen' ? `<div class="fx-h">Caneta</div><div class="pp">${cor('pincelcor', ED.cor, 'Cor do vetor')}</div>` : ''}
      <div class="fx-h">Atalhos</div><div class="pp atl"><span><kbd>V</kbd> mover</span><span><kbd>F</kbd> prancheta</span><span><kbd>R</kbd> retângulo</span><span><kbd>O</kbd> elipse</span><span><kbd>P</kbd> caneta</span><span><kbd>T</kbd> texto</span><span><kbd>espaço</kbd> mão</span><span><kbd>⌘D</kbd> duplicar</span><span><kbd>⌘G</kbd> agrupar</span><span><kbd>⌘Z</kbd> desfazer</span><span><kbd>⌘0</kbd> ver tudo</span><span><kbd>⌘E</kbd> exportar</span></div>`;
    return fxLigaProps();
  }
  const multi = o.type === 'activeSelection'; const tipo = o.isFrame ? 'frame' : o.type;
  const temFill = !['line', 'image', 'activeSelection', 'group'].includes(o.type) && !(o.type === 'path' && !o.fill);
  let h = `<div class="fx-h">${multi ? o.getObjects().length + ' selecionados' : (TIPO[tipo] || ['Objeto'])[0]}${o.nome && !multi ? ` <span class="mut2">· ${esc(o.nome)}</span>` : ''}</div>
  <div class="pp">${btns([['al-esq', 'Alinhar à esquerda', '<path d="M4 3v18M8 7h12v4H8zM8 14h7v4H8z"/>'], ['al-cen', 'Centralizar na horizontal', '<path d="M12 3v18M6 7h12v4H6zM8.5 14h7v4h-7z"/>'], ['al-dir', 'Alinhar à direita', '<path d="M20 3v18M4 7h12v4H4zM9 14h7v4H9z"/>'], ['al-top', 'Alinhar ao topo', '<path d="M3 4h18M7 8h4v12H7zM14 8h4v7h-4z"/>'], ['al-mei', 'Centralizar na vertical', '<path d="M3 12h18M7 6h4v12H7zM14 8.5h4v7h-4z"/>'], ['al-bai', 'Alinhar embaixo', '<path d="M3 20h18M7 4h4v12H7zM14 9h4v7h-4z"/>']])}
  <div class="g4"><label><span>X</span><input class="in" data-p="left" value="${num(o.left)}"></label><label><span>Y</span><input class="in" data-p="top" value="${num(o.top)}"></label><label><span>L</span><input class="in" data-p="w" value="${num(o.getScaledWidth())}"></label><label><span>A</span><input class="in" data-p="h" value="${num(o.getScaledHeight())}"></label></div>
  ${o.isFrame ? '' : `<div class="g4"><label><span>°</span><input class="in" data-p="angle" value="${num(o.angle)}"></label>${o.type === 'rect' ? `<label><span>◜</span><input class="in" data-p="rx" value="${num(o.rx)}" title="Cantos"></label>` : '<span></span>'}<span></span><span></span></div>`}
  ${sl('opacity', num(o.opacity * 100), 0, 100, 1, 'Opacidade')}</div>`;
  if (o.isFrame) h += `<div class="fx-h">Prancheta</div><div class="pp"><label class="pc"><span>Nome</span><input class="in" data-p="nome" value="${esc(o.nome || '')}"></label>${cor('fill', o.fill, 'Fundo')}<div class="prs mini">${FX_PRESETS.slice(0, 8).filter(p => !p[3]).map((p, i) => `<button data-rs="${FX_PRESETS.indexOf(p)}">${p[1]}×${p[2]}</button>`).join('')}</div><button class="btn sm" data-ex1="1" style="width:100%;margin-top:8px">${ic('down')}Exportar esta prancheta</button></div>`;
  if (!multi && !o.isFrame) {
    if (temFill) h += `<div class="fx-h">Preenchimento</div><div class="pp">${cor('fill', typeof o.fill === 'string' ? o.fill : '', 'Cor')}</div>`;
    if (o.type !== 'image' && o.type !== 'textbox') h += `<div class="fx-h">Borda</div><div class="pp">${cor('stroke', o.stroke, 'Cor')}${sl('strokeWidth', num(o.strokeWidth), 0, 60, 1, 'Espessura')}</div>`;
    if (o.type === 'textbox') h += `<div class="fx-h">Texto</div><div class="pp"><label class="pc"><span>Fonte</span><select class="in" data-p="fontFamily">${FX_FONTES.map(f => `<option ${f === o.fontFamily ? 'selected' : ''} style="font-family:'${f}'">${f}</option>`).join('')}</select></label>
      <div class="g4"><label><span>Tam</span><input class="in" data-p="fontSize" value="${num(o.fontSize * (o.scaleY || 1))}"></label><label style="grid-column:span 2"><span>Peso</span><select class="in" data-p="fontWeight">${[[300, 'Light'], [400, 'Regular'], [500, 'Medium'], [600, 'Semibold'], [700, 'Bold'], [800, 'Extra']].map(([w, n]) => `<option value="${w}" ${+o.fontWeight === w ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label><span>Esp</span><input class="in" data-p="charSpacing" value="${num(o.charSpacing)}" title="Espaço entre letras"></label></div>
      <div class="g4"><label><span>Linha</span><input class="in" data-p="lineHeight" value="${num(o.lineHeight, 2)}"></label><span></span>${btns([['tx-left', 'Esquerda', '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>'], ['tx-center', 'Centro', '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>'], ['tx-right', 'Direita', '<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>']]).replace('class="bts"', 'class="bts" style="grid-column:span 2"')}</div>
      ${cor('fill', o.fill, 'Cor')}${btns([['tx-up', 'MAIÚSCULAS', '<path d="M4 18 8 6l4 12M5.5 14h5M14 18V6h3.5a3 3 0 0 1 0 6H14h4a3 3 0 0 1 0 6z"/>'], ['tx-it', 'Itálico', '<path d="M10 5h8M6 19h8M14 5l-4 14"/>'], ['tx-ul', 'Sublinhado', '<path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14"/>']])}</div>`;
    if (o.type === 'image') { const a = o.ajustes || {}; h += `<div class="fx-h">Ajustes de imagem</div><div class="pp">${sl('brilho', a.brilho || 0, -100, 100, 1, 'Brilho')}${sl('contraste', a.contraste || 0, -100, 100, 1, 'Contraste')}${sl('saturacao', a.saturacao || 0, -100, 100, 1, 'Saturação')}${sl('matiz', a.matiz || 0, -180, 180, 1, 'Matiz')}${sl('desfoque', a.desfoque || 0, 0, 100, 1, 'Desfoque')}${sl('ruido', a.ruido || 0, 0, 300, 5, 'Grão')}${sl('pixel', a.pixel || 0, 0, 40, 1, 'Pixelar')}
      <div class="chips">${[['pb', 'P&B'], ['sepia', 'Sépia'], ['inverter', 'Inverter'], ['nitidez', 'Nitidez'], ['vintage', 'Vintage']].map(([k, n]) => `<button data-fl="${k}" class="${a[k] ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="row" style="margin-top:10px"><button class="btn sm" data-ac="reset-img">Zerar ajustes</button><button class="btn sm" data-ac="photopea">Retoque no Photopea</button></div></div>`; }
    h += `<div class="fx-h">Sombra</div><div class="pp">${sl('sombra', o.shadow ? num(o.shadow.blur) : 0, 0, 80, 1, 'Desfoque da sombra')}</div>`;
  }
  h += `<div class="fx-h">Organizar</div><div class="pp">${btns([['frente', 'Trazer para frente', '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/>'], ['fundo', 'Enviar para trás', '<rect x="4" y="4" width="12" height="12" rx="2"/><path d="M20 8v10a2 2 0 0 1-2 2H8"/>'], ['duplicar', 'Duplicar (⌘D)', '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'], [multi ? 'agrupar' : o.type === 'group' ? 'desagrupar' : 'virarH', multi ? 'Agrupar (⌘G)' : o.type === 'group' ? 'Desagrupar' : 'Espelhar', multi || o.type === 'group' ? '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/>' : '<path d="M12 3v18M8 7l-5 5 5 5M16 7l5 5-5 5"/>'], ['travar', 'Travar', '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'], ['apagar', 'Apagar', '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>']])}</div>`;
  el.innerHTML = h; fxLigaProps();
}
function fxHex(v) { try { return v ? '#' + new fabric.Color(v).toHex() : '#000000'; } catch (e) { return '#000000'; } }
function fxLigaProps() {
  const c = ED.canvas; const o = c.getActiveObject(); const fim = () => { c.requestRenderAll(); fxSalva(); };
  const aplicaCor = (k, v) => { if (k === 'bg') { c.setBackgroundColor(v, () => c.requestRenderAll()); return fxSalva(); } if (k === 'pincelcor') { ED.cor = v; if (c.freeDrawingBrush) c.freeDrawingBrush.color = v; return; } if (!o) return; (o.type === 'activeSelection' ? o.getObjects() : [o]).forEach(x => x.set(k, v)); if (k === 'stroke' && !o.strokeWidth) o.set('strokeWidth', 2); fim(); };
  $$('[data-c]').forEach(i => { i.oninput = () => { aplicaCor(i.dataset.c, i.value); const t = $(`[data-ch="${i.dataset.c}"]`); if (t) t.value = i.value.toUpperCase(); }; i.onchange = () => fxHist(); });
  $$('[data-ch]').forEach(i => i.onchange = () => { let v = i.value.trim(); if (/^nenhum$/i.test(v) || !v) v = ''; else if (!v.startsWith('#')) v = '#' + v; aplicaCor(i.dataset.ch, v || null); fxHist(); fxProps(); });
  $$('[data-p]').forEach(i => i.onchange = () => {
    if (!o) return; const k = i.dataset.p; let v = i.value;
    if (k === 'nome') o.nome = v;
    else if (k === 'w') { const n = +v; if (n > 0) o.isFrame || o.type === 'rect' ? o.set({ width: n / o.scaleX }) : o.scaleToWidth(n); }
    else if (k === 'h') { const n = +v; if (n > 0) o.isFrame || o.type === 'rect' ? o.set({ height: n / o.scaleY }) : o.scaleToHeight(n); }
    else if (k === 'rx') o.set({ rx: +v, ry: +v });
    else if (k === 'fontSize') o.set({ fontSize: +v / (o.scaleY || 1) });
    else if (k === 'fontFamily') { o.set('fontFamily', v); document.fonts.load(`${o.fontWeight} 40px "${v}"`).then(() => { o.initDimensions && o.initDimensions(); c.requestRenderAll(); }); }
    else if (k === 'fontWeight') { o.set(k, +v); document.fonts.load(`${v} 40px "${o.fontFamily}"`).then(() => { o.initDimensions && o.initDimensions(); c.requestRenderAll(); }); }
    else o.set(k, isNaN(+v) ? v : +v);
    o.setCoords(); fim(); fxHist(); fxCamadas();
  });
  $$('[data-s]').forEach(i => { i.oninput = () => {
    const k = i.dataset.s, v = +i.value; const lb = i.previousElementSibling.querySelector('b'); if (lb) lb.textContent = v;
    if (k === 'pincel') { ED.pincel = v; if (c.freeDrawingBrush) c.freeDrawingBrush.width = v; return; }
    if (!o) return;
    if (k === 'opacity') (o.type === 'activeSelection' ? o.getObjects() : [o]).forEach(x => x.set('opacity', v / 100));
    else if (k === 'strokeWidth') o.set('strokeWidth', v);
    else if (k === 'sombra') o.set('shadow', v ? new fabric.Shadow({ color: 'rgba(0,0,0,.35)', blur: v, offsetX: 0, offsetY: v / 3 }) : null);
    else if (o.type === 'image') { o.ajustes = { ...(o.ajustes || {}), [k]: v }; fxFiltros(o); }
    c.requestRenderAll();
  }; i.onchange = () => { fxHist(); fxSalva(); }; });
  $$('[data-fl]').forEach(b => b.onclick = () => { o.ajustes = { ...(o.ajustes || {}), [b.dataset.fl]: !(o.ajustes || {})[b.dataset.fl] }; fxFiltros(o); b.classList.toggle('on'); fxHist(); fxSalva(); });
  $$('[data-ac]').forEach(b => b.onclick = () => {
    const a = b.dataset.ac;
    if (a === 'reset-img') { o.ajustes = {}; fxFiltros(o); fxHist(); fxSalva(); return fxProps(); }
    if (a === 'photopea') return fxPhotopea(o);
    if (a.startsWith('tx-')) { const m = { 'tx-left': ['textAlign', 'left'], 'tx-center': ['textAlign', 'center'], 'tx-right': ['textAlign', 'right'] }[a]; if (m) o.set(m[0], m[1]); if (a === 'tx-up') { o.__orig = o.__orig || o.text; o.set('text', o.text === o.text.toUpperCase() && o.__orig ? o.__orig : o.text.toUpperCase()); } if (a === 'tx-it') o.set('fontStyle', o.fontStyle === 'italic' ? 'normal' : 'italic'); if (a === 'tx-ul') o.set('underline', !o.underline); fim(); return fxHist(); }
    fxAcao(a);
  });
  $$('[data-np]').forEach(b => b.onclick = () => { const p = FX_PRESETS[+b.dataset.np]; const fs = fxFrames(); const x = fs.length ? Math.max(...fs.map(f => f.left + f.getScaledWidth())) + 80 : 0; const n = p[3] || 1; for (let k = 0; k < n; k++) { const f = fxNovoFrame(p[3] ? `${p[0].split(' (')[0]} ${k + 1}` : p[0], x + k * (p[1] + 80), fs.length ? fs[0].top : 0, p[1], p[2]); c.add(f); f.sendToBack(); } fxZoomFit(); });
  $$('[data-rs]').forEach(b => b.onclick = () => { const p = FX_PRESETS[+b.dataset.rs]; o.set({ width: p[1], height: p[2], scaleX: 1, scaleY: 1 }); o.setCoords(); fim(); fxHist(); fxProps(); });
  const e1 = $('[data-ex1]'); if (e1) e1.onclick = () => fxExportar([o]);
}
function fxFiltros(o) {
  const F = fabric.Image.filters, a = o.ajustes || {}, f = [];
  if (a.brilho) f.push(new F.Brightness({ brightness: a.brilho / 200 })); if (a.contraste) f.push(new F.Contrast({ contrast: a.contraste / 150 }));
  if (a.saturacao) f.push(new F.Saturation({ saturation: a.saturacao / 100 })); if (a.matiz) f.push(new F.HueRotation({ rotation: a.matiz / 180 }));
  if (a.desfoque) f.push(new F.Blur({ blur: a.desfoque / 200 })); if (a.ruido) f.push(new F.Noise({ noise: a.ruido })); if (a.pixel) f.push(new F.Pixelate({ blocksize: a.pixel }));
  if (a.pb) f.push(new F.Grayscale()); if (a.sepia) f.push(new F.Sepia()); if (a.inverter) f.push(new F.Invert()); if (a.vintage) f.push(new F.Vintage());
  if (a.nitidez) f.push(new F.Convolute({ matrix: [0, -1, 0, -1, 5, -1, 0, -1, 0] }));
  o.filters = f; o.applyFilters(); ED.canvas.requestRenderAll();
}

/* ---------- exportar ---------- */
function fxRender(b, mult, formato, q) {
  const c = ED.canvas; const v = c.viewportTransform.slice(); const at = c.getActiveObject(); ED.exportando = true;
  c.discardActiveObject(); c.setViewportTransform([1, 0, 0, 1, 0, 0]); const bg = c.backgroundColor; if (formato === 'png') c.backgroundColor = null;
  const url = c.toDataURL({ format: formato, quality: q || .95, left: b.left, top: b.top, width: b.width, height: b.height, multiplier: mult });
  c.backgroundColor = bg; c.setViewportTransform(v); ED.exportando = false; if (at) c.setActiveObject(at); c.requestRenderAll(); return url;
}
function fxExportar(sel) {
  const fs = sel || fxFrames(); const nome = (ED.it.titulo || 'design').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'design';
  const alvo = fs.length ? fs : [{ __livre: true }];
  modal(`<h2>Exportar</h2><p class="sub">${fs.length ? fs.length + ' prancheta' + (fs.length > 1 ? 's' : '') : 'Tudo que está na área (sem prancheta)'}</p>
  ${fs.length > 1 ? `<div class="exl">${fs.map((f, i) => `<label><input type="checkbox" name="f${i}" checked> ${esc(f.nome || 'Prancheta ' + (i + 1))}</label>`).join('')}</div>` : ''}
  <div class="two"><label class="f"><span>Formato</span><select class="in" name="fmt"><option value="png">PNG</option><option value="jpeg">JPG</option><option value="svg">SVG (vetor)</option><option value="pdf">PDF${fs.length > 1 ? ' (uma página por prancheta)' : ''}</option></select></label><label class="f"><span>Tamanho</span><select class="in" name="mult"><option value="1">1x</option><option value="2">2x</option><option value="3">3x</option><option value="0.5">0,5x</option></select></label></div>
  <div class="acts"><button class="btn" data-x>Cancelar</button><button class="btn pri">${ic('down')}Baixar</button></div>`, async d => {
    const escolhidas = alvo.filter((f, i) => fs.length <= 1 || d['f' + i]); if (!escolhidas.length) return toast('Escolha pelo menos uma.');
    const caixas = escolhidas.map(f => f.__livre ? fxLimites(ED.canvas.getObjects()) : { left: f.left, top: f.top, width: f.getScaledWidth(), height: f.getScaledHeight(), nome: f.nome });
    const mult = +d.mult; const baixa = (href, n) => { const a = document.createElement('a'); a.href = href; a.download = n; document.body.appendChild(a); a.click(); a.remove(); };
    if (d.fmt === 'pdf') {
      const { jsPDF } = window.jspdf; let pdf;
      caixas.forEach((b, i) => { const w = b.width, h = b.height, o = w > h ? 'l' : 'p'; if (!pdf) pdf = new jsPDF({ unit: 'px', format: [w, h], orientation: o, hotfixes: ['px_scaling'] }); else pdf.addPage([w, h], o); pdf.addImage(fxRender(b, Math.max(1, mult), 'jpeg', .92), 'JPEG', 0, 0, w, h); });
      pdf.save(nome + '.pdf');
    } else if (d.fmt === 'svg') {
      const c = ED.canvas; caixas.forEach((b, i) => { const at = c.getActiveObject(); c.discardActiveObject(); const svg = c.toSVG({ viewBox: { x: b.left, y: b.top, width: b.width, height: b.height }, width: b.width, height: b.height }); if (at) c.setActiveObject(at); baixa(URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })), `${nome}${caixas.length > 1 ? '-' + (i + 1) : ''}.svg`); });
    } else caixas.forEach((b, i) => setTimeout(() => baixa(fxRender(b, mult, d.fmt), `${nome}${caixas.length > 1 ? '-' + (i + 1) : ''}.${d.fmt === 'jpeg' ? 'jpg' : 'png'}`), i * 250));
    fecha(); toast('Exportado.');
  });
}

/* ---------- Photopea embutido ---------- */
function fxPhotopeaAbre(buffer, aoAplicar, titulo) {
  let ov = $('#ppea'); if (ov) ov.remove();
  ov = document.createElement('div'); ov.id = 'ppea';
  ov.innerHTML = `<div class="pph"><b>${esc(titulo || 'Photopea')}</b><span class="small mut">Edite à vontade (recorte de fundo, pincel, camadas, PSD). Depois clique em Aplicar.</span><span style="flex:1"></span><button class="btn sm" id="ppx">Cancelar</button><button class="btn pri sm" id="ppok">Aplicar na Mesa</button></div><iframe id="ppif" src="https://www.photopea.com#${encodeURIComponent(JSON.stringify({ environment: { lang: 'pt', theme: 2, vmode: 0, intro: false } }))}" allow="clipboard-read; clipboard-write"></iframe>`;
  document.body.appendChild(ov);
  const fr = $('#ppif'); let pronto = false, esperando = false;
  const msg = e => {
    if (e.source !== fr.contentWindow) return;
    if (e.data === 'done' && !pronto) { pronto = true; if (buffer) fr.contentWindow.postMessage(buffer, '*'); return; }
    if (esperando && e.data instanceof ArrayBuffer) { esperando = false; const url = URL.createObjectURL(new Blob([e.data], { type: 'image/png' })); const r = new FileReader(); r.onload = () => { aoAplicar(r.result); fechaP(); }; fetch(url).then(x => x.blob()).then(b => r.readAsDataURL(b)); }
  };
  const fechaP = () => { window.removeEventListener('message', msg); ov.remove(); };
  window.addEventListener('message', msg);
  $('#ppx').onclick = fechaP;
  $('#ppok').onclick = () => { if (!pronto) return toast('Espere o Photopea abrir.'); esperando = true; $('#ppok').textContent = 'Trazendo...'; fr.contentWindow.postMessage('app.activeDocument.saveToOE("png");', '*'); };
}
async function fxPhotopea(img) {
  if (!img || img.type !== 'image') return fxPhotopeaArquivo();
  const el = img.getElement(); const cv = document.createElement('canvas'); cv.width = el.naturalWidth || el.width; cv.height = el.naturalHeight || el.height; cv.getContext('2d').drawImage(el, 0, 0);
  const buf = await new Promise(ok => cv.toBlob(b => b.arrayBuffer().then(ok), 'image/png'));
  fxPhotopeaAbre(buf, url => { const w = img.getScaledWidth(); img.setSrc(url, () => { img.scaleToWidth(w); img.ajustes = {}; img.filters = []; ED.canvas.requestRenderAll(); fxHist(); fxSalva(); toast('Imagem atualizada.'); }); }, 'Retoque: ' + (img.nome || 'imagem'));
}
function fxPhotopeaArquivo() {
  const inp = $('#fxppf'); inp.accept = '.psd,.ai,.sketch,.fig,.xd,.pdf,.eps,.tiff,.tif,.raw,.cr2,.nef,.webp,.png,.jpg,.jpeg,.svg';
  inp.onchange = async e => { const f = e.target.files[0]; if (!f) return; const buf = await f.arrayBuffer(); inp.value = '';
    fxPhotopeaAbre(buf, url => fabric.Image.fromURL(url, img => { const c = ED.canvas, v = c.viewportTransform, z = c.getZoom(); if (img.width > 1200) img.scaleToWidth(1200); img.set({ left: (c.getWidth() / 2 - v[4]) / z - img.getScaledWidth() / 2, top: (c.getHeight() / 2 - v[5]) / z - img.getScaledHeight() / 2, nome: f.name.replace(/\.\w+$/, ''), ajustes: {} }); c.add(img); c.setActiveObject(img); toast('Trazido do Photopea.'); }), f.name); };
  inp.click();
}
