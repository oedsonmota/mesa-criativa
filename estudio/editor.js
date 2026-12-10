/* Mesa Criativa · Canvas: editor de criação próprio (vetor + imagem), feito sobre Fabric.js (MIT).
   Módulos: editor-guias.js (encaixe, guias, gestos, menu), editor-vetor.js (pontos, booleanas, máscara, vetorizar),
   editor-pixel.js (recorte, borracha, carimbo, varinha, fundo, PSD). */

const FX_CDN = 'https://cdn.jsdelivr.net/npm/';
const FX_LIBS = [FX_CDN + 'fabric@5.3.0/dist/fabric.min.js'];
const FX_EXTRA = { pdf: FX_CDN + 'jspdf@2.5.1/dist/jspdf.umd.min.js', paper: FX_CDN + 'paper@0.12.18/dist/paper-core.min.js', opentype: FX_CDN + 'opentype.js@1.3.4/dist/opentype.min.js', tracer: FX_CDN + 'imagetracerjs@1.2.6/imagetracer_v1.2.6.js', psd: FX_CDN + 'ag-psd@34.2.5/dist/bundle.js' };
const FX_FONTES = ['Geist', 'Inter', 'DM Sans', 'Manrope', 'Montserrat', 'Poppins', 'Space Grotesk', 'Archivo Black', 'Bebas Neue', 'Playfair Display', 'Instrument Serif', 'DM Serif Display', 'Caveat'];
const FX_PRESETS = [['Post 4:5', 1080, 1350], ['Post quadrado', 1080, 1080], ['Stories / Reels', 1080, 1920], ['Carrossel (5 telas)', 1080, 1350, 5], ['Paisagem 16:9', 1920, 1080], ['Capa YouTube', 1280, 720], ['A4 vertical', 1240, 1754], ['Cartão de visita', 1050, 600], ['Banner site', 1920, 600], ['Logo', 1000, 1000]];
const FX_PROPS = ['nome', 'isFrame', 'ajustes', 'bloqueado', 'selectable', 'evented', 'lockMovementX', 'lockMovementY', 'lockScalingX', 'lockScalingY', 'lockRotation', 'hasControls', 'grad', 'mascara'];
const FX_RASTER = ['eraser', 'pixbrush', 'clone', 'heal', 'blurb', 'dodge', 'wand'];
let ED = null;
function fxCarrega() {
  if (window.__fxp) return window.__fxp;
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://fonts.googleapis.com/css2?' + FX_FONTES.filter(f => f !== 'Geist').map(f => 'family=' + f.replace(/ /g, '+') + (['Archivo Black', 'Bebas Neue', 'Caveat', 'Instrument Serif', 'DM Serif Display'].includes(f) ? '' : ':wght@400;500;600;700;800')).join('&') + '&display=swap'; document.head.appendChild(css);
  window.__fxp = FX_LIBS.reduce((pr, src) => pr.then(() => fxScript(src)), Promise.resolve());
  return window.__fxp;
}
function fxScript(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('não carregou ' + src.split('/').pop())); document.head.appendChild(s); }); }
const FX_CARREGADAS = {};
function fxLib(k) { return FX_CARREGADAS[k] || (FX_CARREGADAS[k] = fxScript(FX_EXTRA[k]).catch(e => { delete FX_CARREGADAS[k]; throw e; })); }

/* ---------- lista de designs ---------- */
VIEWS.canvas = () => {
  const cs = itens('canvas').sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  return intro('Canvas', 'Crie dentro da Mesa: pranchetas, vetores, textos e imagens. Edição de pontos, operações booleanas, máscara, recorte, borracha, carimbo, varinha mágica, remoção de fundo e exportação em PNG, JPG, SVG, PDF e PSD com camadas.') +
    `<div class="sec-t">Começar do zero</div><div class="pres rise">${FX_PRESETS.map((p, i) => `<button class="pre" data-a="novoDesign" data-i="${i}"><i style="aspect-ratio:${p[1]}/${p[2]};${p[3] ? 'box-shadow:6px 0 0 -1px #2A2A2A,12px 0 0 -2px #222' : ''}"></i><b>${p[0].replace(/ \(.*\)$/, '')}</b><span>${p[1]} × ${p[2]}${p[3] ? ' · ' + p[3] + ' telas' : ''}</span></button>`).join('')}<button class="pre" data-a="novoDesign" data-i="-1"><i class="livre">${ic('plus')}</i><b>Quadro livre</b><span>Sem prancheta</span></button><button class="pre" data-a="abrePSD"><i class="livre">${fxi('<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>')}</i><b>Abrir arquivo</b><span>PSD, .mesa, SVG</span></button></div>` +
    (cs.length ? `<div class="sec-t" style="margin-top:26px">Seus designs</div><div class="gridc">${cs.map(c => `<a class="card qd rise" href="#/tela/${c.id}"><div class="dthumb">${c.dados.thumb ? `<img src="${c.dados.thumb}" alt="">` : `<span class="vz">${ic('pen')}</span>`}</div><div class="lb"><b>${esc(c.titulo)}</b><div class="meta">${tagCli(c.cliente_id)}<span>${dataBR(c.updated_at)}</span></div></div></a>`).join('')}</div>` : '');
};
Object.assign(A, {
  novoCanvas: () => A.novoDesign({ dataset: { i: 0 } }),
  novoDesign: async el => {
    const p = FX_PRESETS[+el.dataset.i]; const frames = [];
    if (p) for (let k = 0; k < (p[3] || 1); k++) frames.push({ nome: p[3] ? `${p[0].split(' (')[0]} ${k + 1}` : p[0], x: k * (p[1] + 80), y: 0, w: p[1], h: p[2] });
    const c = await criaItem({ tipo: 'canvas', titulo: p ? p[0] : 'Quadro livre', cliente_id: S.filtroCli || null, dados: { versao: 2, novo: frames } });
    if (c) ir('tela/' + c.id);
  },
  abrePSD: () => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.psd,.psb,.mesa,.svg';
    inp.onchange = async () => { const f = inp.files[0]; if (!f) return; window.__psdPendente = f; const c = await criaItem({ tipo: 'canvas', titulo: f.name.replace(/\.\w+$/, ''), cliente_id: S.filtroCli || null, dados: { versao: 2, novo: [] } }); if (c) ir('tela/' + c.id); };
    inp.click();
  }
});

/* ---------- tela do editor ---------- */
const FERR = [
  ['select', 'V', 'Mover e selecionar', '<path d="M5 3l14 8-6.5 1.5L10 19z"/>'],
  ['direct', 'A', 'Editar pontos do vetor', '<path d="M6 3l12 7-5.5 1.3L10 17z" fill="currentColor"/><rect x="15" y="15" width="5" height="5" rx="1"/>'],
  ['hand', 'H', 'Mão (ou segure espaço)', '<path d="M8 11V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4a1.5 1.5 0 0 1 3 0v6M14 10V5.5a1.5 1.5 0 0 1 3 0V13c0 4-2.5 7-6.5 7S5 17.5 4 15l-1.5-3.5a1.5 1.5 0 0 1 2.6-1.4L8 13"/>'],
  '|',
  ['frame', 'F', 'Prancheta', '<path d="M7 3v18M17 3v18M3 7h18M3 17h18"/>'],
  ['rect', 'R', 'Retângulo', '<rect x="4" y="5" width="16" height="14" rx="1.5"/>'],
  ['ellipse', 'O', 'Elipse', '<circle cx="12" cy="12" r="8"/>'],
  ['poly', 'Y', 'Polígono e estrela', '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>'],
  ['line', 'L', 'Linha', '<path d="M5 19 19 5"/>'],
  ['pen', 'P', 'Caneta vetorial', '<path d="M12 3l7 7-4 9H9L5 10z"/><circle cx="12" cy="12" r="1.5"/>'],
  ['brush', 'B', 'Lápis (traço vetorial)', '<path d="M4 20l1.5-5L16 4.5a2.1 2.1 0 0 1 3 3L8.5 18z"/><path d="M14 6.5l3 3"/>'],
  ['text', 'T', 'Texto', '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>'],
  '|',
  ['crop', 'C', 'Recortar imagem', '<path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14"/>'],
  ['eraser', 'E', 'Borracha', '<path d="M7 21h10M5.5 15.5l8-8 5 5-6 6H8.5z"/><path d="M10 11l5 5"/>'],
  ['pixbrush', 'N', 'Pincel de pixel', '<path d="M18 3l3 3-9 9-3-3zM9 12c-3 0-5 2-5 5 0 2-1 3-2 4 3 0 7-1 8-4"/>'],
  ['clone', 'S', 'Carimbo (⌥ clique define a origem)', '<path d="M9 3h6v5l3 3H6l3-3zM5 14h14v3H5zM7 21h10"/>'],
  ['heal', 'J', 'Corretivo de manchas', '<rect x="3" y="8" width="18" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="M11 11h.01M13 13h.01M11 13h.01M13 11h.01"/>'],
  ['blurb', 'U', 'Desfocar com pincel', '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>'],
  ['dodge', 'Q', 'Clarear e escurecer', '<circle cx="12" cy="12" r="8"/><path d="M12 4v16" /><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>'],
  ['wand', 'W', 'Varinha mágica', '<path d="M4 20 15 9M14 4v2M19 9h2M17.5 5.5 19 4M12 2.5h.01M20.5 12h.01"/><path d="m15 9 1-1"/>'],
  '|',
  ['zoom', 'Z', 'Lupa (⌥ clique afasta)', '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6M8 11h6"/>'],
  ['eyedrop', 'I', 'Conta-gotas', '<path d="M14 5l5 5M16.5 2.5a2.1 2.1 0 0 1 3 3L17 8l-1-1-9 9-3 1 1-3 9-9-1-1z"/>'],
  ['image', 'K', 'Inserir imagem ou SVG (⇧⌘K)', '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>']];
VIEWS.tela = () => {
  const c = item(S.id); if (!c) return `<div class="empty">Design não encontrado. <a href="#/canvas">Voltar</a></div>`;
  return `<div class="fx" id="fx">
  <div class="fx-top"><a class="btn ghost sm" href="#/canvas" title="Voltar">${ic('left')}</a><input class="fx-nome" id="fxnome" value="${esc(c.titulo)}"><span class="saved" id="saved">Salvo</span><span style="flex:1"></span>
    <button class="btn ghost sm" data-fx="undo" title="Desfazer (⌘Z)">${fxi('<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>')}</button><button class="btn ghost sm" data-fx="redo" title="Refazer (⇧⌘Z)">${fxi('<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>')}</button>
    <div class="fx-zoom"><button class="btn ghost sm" data-fx="zout" title="Afastar (⌘−)">−</button><button class="btn ghost sm" data-fx="zfit" id="zlbl" title="Ver tudo (⇧1)">100%</button><button class="btn ghost sm" data-fx="zin" title="Aproximar (⌘+)">+</button></div>
    <button class="btn ghost sm" data-fx="plugins" title="Plugins">${fxi('<path d="M9 3h6v4a2 2 0 1 0 4 0h2v6h-2a2 2 0 1 0 0 4h2v4H3v-4h2a2 2 0 1 0 0-4H3V7h6z"/>')}<span class="tx">Plugins</span></button>
    <button class="btn ghost sm" data-fx="comentarios" title="Comentários">${fxi('<path d="M4 5h16v11H9l-5 4z"/>')}<i class="bdg" id="cmn" hidden></i></button>
    <button class="btn sm" data-fx="abrir" title="Abrir PSD com camadas, .mesa, SVG ou imagem">${fxi('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>')}Abrir</button>
    <button class="btn sm" data-fx="compartilhar">${fxi('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>')}Compartilhar</button>
    <button class="btn pri sm" data-fx="exportar">${ic('down')}Exportar</button></div>
  <div class="fx-body">
    <div class="fx-tools">${FERR.map(f => f === '|' ? '<i class="sep"></i>' : `<button data-tool="${f[0]}" data-tip="${f[2]}" data-k="${f[1]}">${fxi(f[3])}</button>`).join('')}</div>
    <div class="fx-left"><div id="fxpages" class="fx-pages"></div><div class="fx-abas"><button data-lt="camadas" class="on">Camadas</button><button data-lt="icones">Ícones</button></div><div id="fxlayers" class="fx-layers"></div><div id="fxicones" class="fx-icones" hidden></div></div>
    <div class="fx-stage" id="fxstage"><canvas id="fxc"></canvas><div class="fx-load" id="fxload">Abrindo o editor...</div><div class="fx-dica" id="fxdica"></div><div class="fx-tip" id="fxtip"></div></div>
    <div class="fx-right" id="fxprops"></div>
  </div><input type="file" id="fxfile" accept="image/*,video/*,.svg" multiple hidden><input type="file" id="fxabrir" accept=".mesa,.psd,.psb,.svg,image/*,video/*" hidden></div>`;
};
const fxi = svg => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${svg}</svg>`;

DEPOIS.push(() => {
  if (S.view !== 'tela') { if (ED) fxFecha(); document.body.classList.remove('modo-ed'); return; }
  document.body.classList.add('modo-ed');
  const it = item(S.id); if (!it) return;
  if (ED && ED.id === it.id && document.contains(ED.el)) return;
  if (ED) fxFecha();
  fxCarrega().then(() => completaItem(it)).then(() => { if (S.view === 'tela' && S.id === it.id) fxAbre(it); }).catch(e => { const l = $('#fxload'); if (l) l.textContent = 'Não consegui abrir o editor: ' + e.message; });
});

function fxFecha() {
  try { fxSalvaAgora(); ED.canvas.dispose(); } catch (e) { }
  window.removeEventListener('resize', ED.onResize); document.removeEventListener('keydown', ED.onKey, true); document.removeEventListener('keyup', ED.onKeyUp, true); document.removeEventListener('paste', ED.onPaste); window.removeEventListener('blur', ED.onBlur); clearInterval(ED.tCm); const pl = $('#plgpn'); if (pl) pl.remove();
  const m = $('#fxmenu'); if (m) m.remove(); ED = null;
}

function fxAbre(it) {
  const stage = $('#fxstage'); if (!stage) return;
  const canvas = new fabric.Canvas('fxc', { preserveObjectStacking: true, backgroundColor: '#1B1B1B', stopContextMenu: true, fireRightClick: true, fireMiddleClick: true, selectionColor: 'rgba(255,106,43,.07)', selectionBorderColor: '#FF6A2B', selectionLineWidth: 1, uniformScaling: true, uniScaleKey: 'shiftKey', altActionKey: 'none', centeredKey: 'altKey', targetFindTolerance: 4, enablePointerEvents: true });
  fabric.Object.prototype.set({ transparentCorners: false, cornerColor: '#fff', cornerStrokeColor: '#FF6A2B', borderColor: '#FF6A2B', cornerSize: 8, touchCornerSize: 24, cornerStyle: 'rect', padding: 0, borderScaleFactor: 1.5, strokeUniform: true });
  fabric.Object.prototype.controls.mtr.offsetY = -26; fabric.Object.prototype.controls.mtr.withConnection = false; fabric.Object.prototype.controls.mtr.cursorStyle = 'grab';
  fxPatches();
  ED = { id: it.id, it, canvas, el: $('#fx'), tool: 'select', hist: [], fut: [], restaurando: false, cor: '#FF6A2B', clip: null, guias: [], guiasFixas: (it.dados && it.dados.guias) || [], verGuias: true, reguas: (it.dados && it.dados.reguas) !== false, opt: { tam: 40, dureza: 0.5, forca: 100, tol: 32, contiguo: true, ratio: 'livre', lados: 5, estrela: true, interno: 45, modoDodge: 'clarear', borda: 0 } };
  const tamanho = () => { canvas.setWidth(stage.clientWidth); canvas.setHeight(stage.clientHeight); canvas.calcOffset(); canvas.requestRenderAll(); };
  ED.onResize = tamanho; window.addEventListener('resize', tamanho); tamanho();
  const pronto = () => { try { pronto2(); } catch (e) { console.error(e); toast('Abri o design, mas algo não carregou direito: ' + e.message); } };
  const pronto2 = () => {
    $('#fxload').remove(); fxHist(true); fxEventos(); fxGuiasLiga(); fxAbasLiga(); if (window.psMonta) psMonta(); fxPaginas(); fxFerramenta('select'); fxCamadas(); fxProps(); setTimeout(() => fxZoomFit(), 30); fxVideoLoop();
    fxFontesDaConta().then(() => { const fs = new Set(canvas.getObjects().filter(o => o.type === 'textbox').map(o => o.fontFamily)); Promise.all([...fs].map(fxCarregaFonte)).then(() => { canvas.getObjects().forEach(o => { if (o.type === 'textbox') { o.initDimensions(); o.dirty = true; } }); canvas.requestRenderAll(); }); });
    if (window.__psdPendente) { const f = window.__psdPendente; window.__psdPendente = null; fxImagem(f); }
  };
  const d = fxPaginasIni(it);
  if (d.fabric) { canvas.loadFromJSON(d.fabric, () => { try { fxPosCarga(); canvas.renderAll(); } catch (e) { console.error(e); } pronto(); }); }
  else {
    (d.novo || []).forEach(f => canvas.add(fxNovoFrame(f.nome, f.x, f.y, f.w, f.h)));
    (d.notas || []).forEach(n => canvas.add(new fabric.Textbox(n.t || 'Nota', { left: n.x, top: n.y, width: 180, fontSize: 16, fill: '#EDEDED', backgroundColor: n.cor || '#2A2A2A', fontFamily: 'Geist', padding: 12 })));
    pronto(); fxSalva();
  }
}
function fxPosCarga() { ED.canvas.getObjects().forEach(o => { if (o.type === 'textbox' && (!o.styles || typeof o.styles !== 'object' || Array.isArray(o.styles))) o.styles = {}; if (o.isFrame) fxFrameEstilo(o); if (o.bloqueado) fxTrava(o, true); }); }
function fxFrameEstilo(o) { o.set({ hasRotatingPoint: false, lockRotation: true, strokeWidth: 0, objectCaching: false }); o.setControlsVisibility({ mtr: false }); return o; }
function fxNovoFrame(nome, x, y, w, h) { return fxFrameEstilo(new fabric.Rect({ left: x, top: y, width: w, height: h, fill: '#FFFFFF', nome, isFrame: true })); }

/* ---------- histórico e gravação ---------- */
function fxJSON() { return ED.canvas.toJSON(FX_PROPS); }
function fxHist(inicial) {
  if (!ED || ED.restaurando) return; const j = JSON.stringify(fxJSON());
  if (ED.hist[ED.hist.length - 1] === j) return; ED.hist.push(j); if (ED.hist.length > 50) ED.hist.shift(); if (!inicial) ED.fut = [];
}
function fxVolta(fut) {
  if (ED.nos) fxNosSai();
  const de = fut ? ED.fut : ED.hist; const para = fut ? ED.hist : ED.fut;
  if (fut ? !de.length : de.length < 2) return;
  if (fut) { const j = de.pop(); para.push(j); fxRestaura(j); } else { para.push(de.pop()); fxRestaura(de[de.length - 1]); }
}
function fxRestaura(j) { ED.restaurando = true; ED.sel = null; ED.canvas.loadFromJSON(JSON.parse(j), () => { fxPosCarga(); fxFerramenta(ED.tool, true); ED.canvas.renderAll(); ED.restaurando = false; fxCamadas(); fxProps(); fxSalva(); }); }
let fxT = null;
function fxSalva() { if (!ED) return; const s = $('#saved'); if (s) s.textContent = 'Salvando...'; clearTimeout(fxT); fxT = setTimeout(() => window.requestIdleCallback ? requestIdleCallback(fxSalvaAgora, { timeout: 2500 }) : fxSalvaAgora(), 900); }
function fxSalvaAgora() {
  if (!ED) return; clearTimeout(fxT); const it = ED.it;
  it.dados = { versao: 3, paginas: fxPaginasGrava(), pagina: ED.pag, thumb: fxThumb(), reguas: ED.reguas, versoesFab: (() => { const vf = (it.dados || {}).versoesFab; if (!vf) return undefined; const usados = new Set(ED.paginas.flatMap(p => (p.versoes || []).map(v => v.id))); return Object.fromEntries(Object.entries(vf).filter(([k]) => usados.has(k))); })() }; salvaItem(it, true);
}
function fxThumb() { try { const f = fxFrames()[0]; const b = f ? fxCaixa(f) : fxLimites(ED.canvas.getObjects()); if (!b || !b.width) return ''; return fxRender(b, Math.min(1, 360 / Math.max(b.width, b.height)), 'jpeg', .7); } catch (e) { return ''; } }
const fxMuda = () => { fxHist(); fxCamadas(); fxSalva(); };

/* ---------- eventos ---------- */
function fxEventos() {
  const c = ED.canvas; let desenhando = null, ini = null, pan = null, filhos = [];
  c.on('object:added', e => { if (!ED.restaurando && !e.target.__tmp) fxMuda(); });
  c.on('object:removed', e => { if (!ED.restaurando && !e.target.__tmp) fxMuda(); });
  c.on('object:modified', e => { fxMuda(); fxProps(); });
  c.on('text:changed', () => { fxSalva(); fxCamadas(); });
  c.on('text:selection:changed', () => { clearTimeout(ED.tSelTx); ED.tSelTx = setTimeout(fxProps, 120); });
  c.on('text:editing:exited', () => fxProps());
  c.on('path:created', e => { e.path.set({ nome: 'Lápis', strokeUniform: true }); fxMuda(); });
  c.on('selection:created', () => { fxProps(); fxCamadas(); }); c.on('selection:updated', () => { fxProps(); fxCamadas(); }); c.on('selection:cleared', () => { fxProps(); fxCamadas(); });
  c.on('object:moving', e => {
    const o = e.target; fxEncaixeMove(e);
    if (o.isFrame && filhos.length) { const dx = o.left - o.__x0, dy = o.top - o.__y0; filhos.forEach(f => { f.set({ left: f.__x0 + dx, top: f.__y0 + dy }); f.setCoords(); }); }
    fxPropsLeve();
  });
  c.on('object:scaling', e => { fxEncaixeEscala(e); fxPropsLeve(); }); c.on('object:rotating', e => { if (!e.e.shiftKey) { const a = e.target.angle % 360; for (const s of [0, 90, 180, 270, 360]) if (Math.abs(a - s) < 3) e.target.set('angle', s % 360); } fxPropsLeve(); });
  c.on('before:render', () => { if (ED && ED.exportando) return; });
  c.on('after:render', () => { if (ED && !ED.exportando) { fxDesenhaExtras(); if (window.psDesenhaExtras) psDesenhaExtras(c.getContext()); } });
  c.on('mouse:wheel', opt => {
    const e = opt.e; e.preventDefault(); e.stopPropagation();
    if (e.ctrlKey || e.metaKey || e.altKey) { let z = c.getZoom() * Math.pow(e.ctrlKey && !e.metaKey && Math.abs(e.deltaY) < 50 ? 0.985 : 0.998, e.deltaY); z = Math.min(64, Math.max(0.02, z)); c.zoomToPoint({ x: e.offsetX, y: e.offsetY }, z); }
    else { const v = c.viewportTransform; v[4] -= e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX; v[5] -= e.shiftKey && !e.deltaX ? 0 : e.deltaY; c.setViewportTransform(v); }
    fxZoomLbl(); fxCursorPixel(opt.e);
  });
  c.on('mouse:down:before', opt => { if (opt.e.altKey && ED.tool === 'select' && opt.target && !opt.target.isFrame && c.getActiveObject() && opt.target === c.getActiveObject()) fxAltDuplica(opt.target); });
  c.on('mouse:down', opt => {
    const e = opt.e; const p = c.getPointer(e); const t = ED.tool; fxMenuFecha();
    if (ED.pinca) return;
    if (e.button === 2) return fxMenu(opt);
    if (t === 'hand' || ED.espaco || e.button === 1) { pan = { x: e.clientX, y: e.clientY }; c.selection = false; c.setCursor('grabbing'); return; }
    if (ED.nos) return fxNosDown(opt);
    if (t === 'direct') { const alvo = opt.target || fxAcha(p, o => fxEhVetor(o)); if (alvo && fxEhVetor(alvo)) return fxNosEntra(alvo); return toast('Clique num vetor, forma ou traço para editar os pontos.'); }
    if (ED.crop) return;
    if (typeof FX_SELF !== 'undefined' && FX_SELF.includes(t)) return psSelDown(opt);
    if (FX_RASTER.includes(t)) return fxPixDown(opt);
    if (t === 'crop') { const im = (opt.target && opt.target.type === 'image') ? opt.target : fxAcha(p, o => o.type === 'image'); if (im) return fxCropEntra(im); return toast('Clique numa imagem para recortar.'); }
    if (t === 'eyedrop') return fxContaGotas();
    if (t === 'select' && !opt.target && fxGuiaPega(p, e)) return;
    if (t === 'zoom') { fxZoom(e.altKey ? 0.5 : 2, c.getPointer(e, true)); return; }
    if (t === 'select' && !opt.target) { const f = fxRotuloEm(p); if (f) { c.setActiveObject(f); ED.arrFrame = { f, p0: p, x0: f.left, y0: f.top, filhos: fxDentro(f).map(o => [o, o.left, o.top]) }; c.selection = false; return; } }
    if (t === 'select' && opt.target && opt.target.isFrame) { const f = opt.target; f.__x0 = f.left; f.__y0 = f.top; filhos = fxDentro(f); filhos.forEach(o => { o.__x0 = o.left; o.__y0 = o.top; }); return; }
    filhos = [];
    if (t === 'pen') return fxCanetaPonto(p);
    if (['rect', 'ellipse', 'line', 'frame', 'poly'].includes(t)) {
      ini = fxEncaixePonto(p); const base = { left: ini.x, top: ini.y, __tmp: true };
      desenhando = t === 'rect' ? new fabric.Rect({ ...base, width: 1, height: 1, fill: '#D9D9D9', rx: 0, ry: 0, strokeWidth: 0, nome: 'Retângulo' })
        : t === 'ellipse' ? new fabric.Ellipse({ ...base, rx: 1, ry: 1, fill: '#D9D9D9', strokeWidth: 0, nome: 'Elipse' })
        : t === 'line' ? new fabric.Line([ini.x, ini.y, ini.x, ini.y], { stroke: '#EDEDED', strokeWidth: 3, strokeLineCap: 'round', nome: 'Linha', __tmp: true })
        : t === 'poly' ? new fabric.Path(fxPoliD(ini.x, ini.y, 1, 1), { ...base, fill: '#D9D9D9', strokeWidth: 0, nome: ED.opt.estrela ? 'Estrela' : 'Polígono' })
        : fxNovoFrame('Prancheta', ini.x, ini.y, 1, 1);
      desenhando.__tmp = true;
      c.add(desenhando); c.selection = false; return;
    }
    if (t === 'text' && !(opt.target && opt.target.type === 'textbox')) {
      const fsz = Math.round(Math.min(120, Math.max(28, 26 / c.getZoom()))); const tx = new fabric.Textbox('Digite aqui', { left: p.x, top: p.y, width: fsz * 8, fontFamily: 'Geist', fontSize: fsz, fill: fxCorTexto(p), fontWeight: 500, nome: 'Texto' });
      c.add(tx); c.setActiveObject(tx); tx.enterEditing(); tx.selectAll(); fxFerramenta('select');
    }
  });
  c.on('mouse:move', opt => {
    const e = opt.e; ED.mouse = c.getPointer(e);
    if (ED.pinca) return;
    if (ED.nos) return fxNosMove(opt);
    if (ED.arrFrame) { const a = ED.arrFrame, p = c.getPointer(e); let dx = p.x - a.p0.x, dy = p.y - a.p0.y; a.f.set({ left: a.x0 + dx, top: a.y0 + dy }); const ajuste = fxEncaixeMove({ target: a.f, e, manual: true }); a.filhos.forEach(([o, x, y]) => { o.set({ left: x + (a.f.left - a.x0), top: y + (a.f.top - a.y0) }); o.setCoords(); }); a.f.setCoords(); c.requestRenderAll(); fxPropsLeve(); return; }
    if (pan) { const v = c.viewportTransform; v[4] += e.clientX - pan.x; v[5] += e.clientY - pan.y; pan = { x: e.clientX, y: e.clientY }; c.setViewportTransform(v); return; }
    if (typeof FX_SELF !== 'undefined' && FX_SELF.includes(ED.tool)) return psSelMove(opt);
    if (FX_RASTER.includes(ED.tool)) return fxPixMove(opt);
    if (ED.tool === 'pen') return fxCanetaMove(c.getPointer(e), e.buttons === 1);
    if (e.altKey && ED.tool === 'select') fxMedidaAtualiza(opt);
    if (!desenhando) return; let p = fxEncaixePonto(c.getPointer(e)); let w = p.x - ini.x, h = p.y - ini.y;
    if (e.shiftKey && desenhando.type !== 'line') { const m = Math.max(Math.abs(w), Math.abs(h)); w = Math.sign(w || 1) * m; h = Math.sign(h || 1) * m; }
    if (e.altKey && desenhando.type !== 'line') { ini.cx = ini.cx || ini.x; }
    const L = Math.min(ini.x, ini.x + w), T = Math.min(ini.y, ini.y + h), W = Math.abs(w), H = Math.abs(h);
    if (desenhando.type === 'line') { let x2 = p.x, y2 = p.y; if (e.shiftKey) { const ang = Math.round(Math.atan2(y2 - ini.y, x2 - ini.x) / (Math.PI / 4)) * Math.PI / 4, d = Math.hypot(x2 - ini.x, y2 - ini.y); x2 = ini.x + Math.cos(ang) * d; y2 = ini.y + Math.sin(ang) * d; } desenhando.set({ x2, y2 }); }
    else if (desenhando.type === 'ellipse') desenhando.set({ left: L, top: T, rx: W / 2, ry: H / 2 });
    else if (desenhando.type === 'path') { const nv = new fabric.Path(fxPoliD(L, T, Math.max(W, 1), Math.max(H, 1))); desenhando.set({ path: nv.path, width: nv.width, height: nv.height, pathOffset: nv.pathOffset, left: L, top: T }); desenhando.dirty = true; }
    else desenhando.set({ left: L, top: T, width: W, height: H });
    ED.medida = { x: p.x, y: p.y, txt: desenhando.type === 'line' ? Math.round(Math.hypot(desenhando.x2 - desenhando.x1, desenhando.y2 - desenhando.y1)) + '' : Math.round(W) + ' × ' + Math.round(H) };
    c.requestRenderAll();
  });
  c.on('mouse:up', opt => {
    ED.medida = null;
    if (ED.nos) return fxNosUp(opt);
    if (ED.arrFrame) { ED.arrFrame = null; ED.guias = []; c.selection = true; fxHist(); fxSalva(); c.requestRenderAll(); return; }
    if (pan) { pan = null; c.selection = ED.tool === 'select'; c.setCursor(ED.tool === 'hand' ? 'grab' : 'default'); return; }
    if (typeof FX_SELF !== 'undefined' && FX_SELF.includes(ED.tool)) return psSelUp(opt);
    if (FX_RASTER.includes(ED.tool)) return fxPixUp(opt);
    if (ED.tool === 'pen') return fxCanetaSolta();
    if (ED.guias.length) { ED.guias = []; c.requestRenderAll(); }
    if (!desenhando) return; const o = desenhando; desenhando = null; c.remove(o); delete o.__tmp;
    const pequeno = o.type === 'line' ? Math.hypot(o.x2 - o.x1, o.y2 - o.y1) < 3 : o.getScaledWidth() < 4 && o.getScaledHeight() < 4;
    if (pequeno) { if (o.type === 'line') o.set({ x2: o.x1 + 200 }); else if (o.type === 'rect') o.set({ width: o.isFrame ? 1080 : 200, height: o.isFrame ? 1350 : 200 }); else if (o.type === 'ellipse') o.set({ rx: 100, ry: 100 }); else { const nv = new fabric.Path(fxPoliD(o.left, o.top, 200, 200)); o.set({ path: nv.path, width: nv.width, height: nv.height, pathOffset: nv.pathOffset }); } }
    if (o.isFrame) o.set({ nome: 'Prancheta ' + (fxFrames().length + 1) });
    c.add(o); if (o.isFrame) o.sendToBack(); o.setCoords(); c.setActiveObject(o); fxFerramenta('select'); c.requestRenderAll();
  });
  c.on('mouse:dblclick', opt => {
    if (ED.tool === 'pen') return fxCanetaFim(false);
    if (ED.nos) return fxNosDuplo(opt);
    const t = opt.target; if (!t) { const f = fxRotuloEm(c.getPointer(opt.e)); if (f) fxRenomeia(f); return; }
    if (t.type === 'image') return fxCropEntra(t);
    if (fxEhVetor(t) && t.type !== 'textbox') return fxNosEntra(t);
    if (t.type === 'group') { const filhos = t.getObjects(); const p = c.getPointer(opt.e); t.toActiveSelection(); c.discardActiveObject(); const alvo = filhos.slice().reverse().find(o => o.containsPoint(c.getPointer(opt.e, true) ? new fabric.Point(p.x, p.y) : p)); if (alvo) c.setActiveObject(alvo); fxMuda(); c.requestRenderAll(); toast('Grupo desfeito para editar. ⌘G agrupa de novo.'); }
  });
  c.on('mouse:over', e => { if (ED.tool === 'select' && e.target && !e.target.__tmp) { ED.hover = e.target; c.requestRenderAll(); } });
  c.on('mouse:out', e => { if (ED.hover === e.target) { ED.hover = null; c.requestRenderAll(); } });

  // teclado
  ED.onKey = e => {
    if (!ED || S.view !== 'tela') return; const at = c.getActiveObject();
    const digitando = (at && at.isEditing) || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
    if (e.code === 'Space' && !digitando) { if (!ED.espaco) { ED.espaco = true; c.defaultCursor = 'grab'; c.setCursor('grab'); } e.preventDefault(); return; }
    if (e.key === 'Alt') { ED.alt = true; if (ED.mouse) fxMedidaAtualiza({ e: { altKey: true }, target: c.findTarget(e) }); }
    if (digitando) { if (e.key === 'Escape' && at && at.isEditing) { at.exitEditing(); c.requestRenderAll(); } return; }
    const k = e.key.toLowerCase(), mod = e.metaKey || e.ctrlKey;
    if (ED.crop) { if (k === 'enter') { e.preventDefault(); return fxCropAplica(); } if (k === 'escape') { e.preventDefault(); return fxCropSai(false); } }
    if (ED.nos) { if (k === 'enter' || k === 'escape') { e.preventDefault(); return fxNosSai(); } if (k === 'delete' || k === 'backspace') { e.preventDefault(); return fxNosApaga(); } }
    if ((k === 'backspace' || k === 'delete') && (e.altKey || mod) && window.psPreenche) { e.preventDefault(); return psPreenche(e.altKey ? ED.cor : ED.corFundo); }
    if (mod && k === 'j' && ED.sel && window.psSelCamada) { e.preventDefault(); return psSelCamada(); }
    if (ED.sel) { if (k === 'delete' || k === 'backspace') { e.preventDefault(); return fxSelApaga(); } if (k === 'escape') { ED.sel = null; c.requestRenderAll(); return; } if (mod && k === 'i' && e.shiftKey) { e.preventDefault(); return fxSelInverte(); } }
    if (mod && k === 'd' && ED.sel) { e.preventDefault(); ED.sel = null; c.requestRenderAll(); return fxProps(); }
    if (mod && e.altKey && k === 'z') { e.preventDefault(); return fxVolta(false); }
    if (mod && k === 'z') { e.preventDefault(); return fxVolta(e.shiftKey); }
    if (mod && k === 'r') { e.preventDefault(); ED.reguas = !ED.reguas; fxReguasVisivel(); c.requestRenderAll(); return fxSalva(); }
    if (mod && e.code === 'Semicolon') { e.preventDefault(); ED.verGuias = !ED.verGuias; c.requestRenderAll(); return toast(ED.verGuias ? 'Guias visíveis.' : 'Guias ocultas.'); }
    if (mod && k === 'j') { e.preventDefault(); return fxAcao('duplicar'); }
    if (mod && k === '1' && !e.shiftKey) { e.preventDefault(); return fxZoom100(); }
    if (mod && k === '2' && !e.shiftKey && !e.altKey) { e.preventDefault(); return fxAcao('travar'); }
    if (mod && k === '3' && !e.shiftKey) { e.preventDefault(); return fxAcao('ocultar'); }
    if (mod && k === '7' && !e.altKey) { e.preventDefault(); return fxAcao('mascara'); }
    if (mod && k === '7' && e.altKey) { e.preventDefault(); return fxAcao('soltaMascara'); }
    if (mod && k === '8') { e.preventDefault(); return fxAcao('unir'); }
    if (mod && e.shiftKey && k === 'o') { e.preventDefault(); return fxAcao('curvas'); }
    if (mod && e.shiftKey && k === 'e') { e.preventDefault(); return fxExportar(); }
    if (mod && e.shiftKey && k === 'u' && at && at.type === 'image') { e.preventDefault(); at.ajustes = { ...(at.ajustes || {}), pb: !(at.ajustes || {}).pb }; fxFiltros(at); fxHist(); fxSalva(); return fxProps(); }
    if (mod && k === 'i' && !e.shiftKey && at && at.type === 'image') { e.preventDefault(); at.ajustes = { ...(at.ajustes || {}), inverter: !(at.ajustes || {}).inverter }; fxFiltros(at); fxHist(); fxSalva(); return fxProps(); }
    if (mod && e.shiftKey && k === ']') { e.preventDefault(); return fxAcao('frente'); }
    if (mod && e.shiftKey && k === '[') { e.preventDefault(); return fxAcao('fundo'); }
    if (k === 'tab' && !mod) { e.preventDefault(); ED.el.classList.toggle('sem-paineis'); setTimeout(ED.onResize, 0); return; }
    if (mod && e.code === 'Backslash') { e.preventDefault(); ED.el.classList.toggle('sem-paineis'); setTimeout(ED.onResize, 0); return; }
    if (k === 'x' && !mod && e.shiftKey && at && !at.isFrame) { e.preventDefault(); fxSelecao().forEach(o => { const f = o.fill, s = o.stroke; if (typeof f === 'object' && f) return; o.set({ fill: s || '', stroke: f || null }); if (o.stroke && !o.strokeWidth) o.set('strokeWidth', 2); }); c.requestRenderAll(); fxHist(); fxSalva(); return fxProps(); }
    if (k === 'd' && !mod) { e.preventDefault(); return psCoresPadrao(); }
    if (k === 'x' && !mod) { e.preventDefault(); return psTrocaCores(); }
    if (k === 'f' && !mod) { e.preventDefault(); ED.el.classList.toggle('sem-paineis'); setTimeout(ED.onResize, 0); return; }
    if ((k === '{' || k === '}' || (e.shiftKey && (e.code === 'BracketLeft' || e.code === 'BracketRight'))) && FX_RASTER.includes(ED.tool)) { e.preventDefault(); ED.opt.dureza = Math.max(0, Math.min(1, ED.opt.dureza + (e.code === 'BracketRight' ? .25 : -.25))); fxProps(); return fxCursorPixel(); }
    if (mod && k === 'y') { e.preventDefault(); return fxVolta(true); }
    if (mod && k === 'd') { e.preventDefault(); return psDesmarca(); }
    if (e.ctrlKey && !e.metaKey && k === 'g' && /Mac/.test(navigator.platform)) { e.preventDefault(); ED.semGrade = !ED.semGrade; c.requestRenderAll(); return toast(ED.semGrade ? 'Grades de layout ocultas.' : 'Grades de layout visíveis.'); }
    if (mod && e.shiftKey && k === 's') { e.preventDefault(); return fxSalvaArquivo(); }
    if (mod && e.altKey && e.shiftKey && k === 'w') { e.preventDefault(); return fxExportar(); }
    if (mod && e.altKey && e.shiftKey && k === 'k') { e.preventDefault(); return psAtalhos(); }
    if (mod && e.altKey && k === 'c') { e.preventDefault(); return psTamPrancheta(); }
    if (mod && e.altKey && k === '3') { e.preventDefault(); return psMostraTodas(); }
    if (mod && k === 'o') { e.preventDefault(); return $('#fxabrir').click(); }
    if (mod && k === 't') { e.preventDefault(); return fxFerramenta('select'); }
    if (mod && k === 'u' && !e.shiftKey) { e.preventDefault(); return psMostra('ajustes'); }
    if (mod && k === 's') { e.preventDefault(); fxSalvaAgora(); return toast('Salvo na nuvem. Para um arquivo no computador: Exportar > Arquivo da Mesa.'); }
    if (mod && e.altKey && k === 'g') { e.preventDefault(); return fxAcao('envolver'); }
    if (mod && k === 'g') { e.preventDefault(); return fxAcao(e.shiftKey ? 'desagrupar' : 'agrupar'); }
    if (mod && e.altKey && k === 'm') { e.preventDefault(); return fxAcao('mascara'); }
    if (mod && k === 'c') { if (at) { at.clone(cl => ED.clip = cl, FX_PROPS); } return; }
    if (mod && k === 'x') { if (at) { e.preventDefault(); at.clone(cl => { ED.clip = cl; fxAcao('apagar'); }, FX_PROPS); } return; }
    if (mod && k === 'v') { if (ED.clip) { e.preventDefault(); fxCola(); } return; }
    if (mod && k === 'a') { e.preventDefault(); c.discardActiveObject(); const sel = new fabric.ActiveSelection(c.getObjects().filter(o => o.selectable !== false && !o.isFrame && !o.__tmp && o.visible !== false), { canvas: c }); c.setActiveObject(sel); return c.requestRenderAll(); }
    if (mod && (k === '=' || k === '+')) { e.preventDefault(); return fxZoom(1.25); }
    if (mod && k === '-') { e.preventDefault(); return fxZoom(0.8); }
    if (mod && k === '0') { e.preventDefault(); return fxZoom100(); }
    if (e.shiftKey && e.code === 'Digit1') { e.preventDefault(); return fxZoomFit(); }
    if (e.shiftKey && e.code === 'Digit2') { e.preventDefault(); return fxZoomSel(); }
    if (mod && k === 'e') { e.preventDefault(); return fxExportar(); }
    if (mod && k === 'k' && e.shiftKey) { e.preventDefault(); return $('#fxfile').click(); }
    if (mod && k === 'l' && e.shiftKey) { e.preventDefault(); return fxAcao('travar'); }
    if (mod && k === 'h' && e.shiftKey) { e.preventDefault(); return fxAcao('ocultar'); }
    if (mod && k === ']') { e.preventDefault(); return fxAcao(e.altKey ? 'frente' : 'subir'); }
    if (mod && k === '[') { e.preventDefault(); return fxAcao(e.altKey ? 'fundo' : 'descer'); }
    if (e.shiftKey && (k === 'h' || k === 'v') && at && !mod) { e.preventDefault(); return fxAcao(k === 'h' ? 'virarH' : 'virarV'); }
    if (k === '[' || k === ']') { if (FX_RASTER.includes(ED.tool)) { ED.opt.tam = Math.max(2, Math.min(800, Math.round(ED.opt.tam * (k === ']' ? 1.2 : 0.83)))); fxProps(); fxCursorPixel(); } return; }
    if (k === 'delete' || k === 'backspace') { if (at) { e.preventDefault(); fxAcao('apagar'); } return; }
    if (k === 'escape') { if (ED.pen) return fxCanetaFim(false); c.discardActiveObject(); c.requestRenderAll(); return fxFerramenta('select'); }
    if (k === 'enter') { if (ED.pen) return fxCanetaFim(false); if (at && at.type === 'textbox') { e.preventDefault(); at.enterEditing(); at.selectAll(); return; } if (at && fxEhVetor(at)) { e.preventDefault(); return fxNosEntra(at); } if (at && at.type === 'image') { e.preventDefault(); return fxCropEntra(at); } }
    if (k.startsWith('arrow') && at) { e.preventDefault(); const n = e.shiftKey ? 10 : 1; const dx = k === 'arrowleft' ? -n : k === 'arrowright' ? n : 0, dy = k === 'arrowup' ? -n : k === 'arrowdown' ? n : 0; at.set({ left: at.left + dx, top: at.top + dy }); at.setCoords(); if (at.isFrame) fxDentro(at, true).forEach(o => { o.set({ left: o.left + dx, top: o.top + dy }); o.setCoords(); }); c.requestRenderAll(); fxPropsLeve(); return fxSalva(); }
    if (/^[0-9]$/.test(k) && at && !mod && !e.shiftKey) { const v = k === '0' ? 1 : +k / 10; (at.type === 'activeSelection' ? at.getObjects() : [at]).forEach(o => o.set('opacity', v)); c.requestRenderAll(); fxProps(); return fxSalva(); }
    if (!mod && !e.altKey && /^[a-z]$/.test(k) && psTecla(k, e)) e.preventDefault();
  };
  ED.onKeyUp = e => { if (!ED) return; if (e.key === 'z' && ED.zoomTemp) { } if (e.code === 'Space') { ED.espaco = false; c.defaultCursor = fxCursorBase(); c.setCursor(c.defaultCursor); } if (e.key === 'Alt') { ED.alt = false; ED.medidas = null; c.requestRenderAll(); } };
  ED.onBlur = () => { if (!ED) return; ED.espaco = false; ED.alt = false; ED.medidas = null; };
  document.addEventListener('keydown', ED.onKey, true); document.addEventListener('keyup', ED.onKeyUp, true); window.addEventListener('blur', ED.onBlur);
  ED.onPaste = e => {
    if (!ED || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return; const at = c.getActiveObject(); if (at && at.isEditing) return;
    const fs = [...((e.clipboardData || {}).files || [])].filter(f => f.type.startsWith('image/'));
    if (fs.length) { e.preventDefault(); fs.forEach(f => fxImagem(f)); return; }
    const txt = (e.clipboardData || { getData: () => '' }).getData('text/plain');
    if (!ED.clip && txt && /^\s*<svg[\s>]/i.test(txt)) { e.preventDefault(); fxSVGTexto(txt, 'SVG colado'); }
  };
  document.addEventListener('paste', ED.onPaste);
  const st = $('#fxstage');
  st.ondragover = e => { e.preventDefault(); st.classList.add('alvo'); }; st.ondragleave = () => st.classList.remove('alvo');
  st.ondrop = e => { e.preventDefault(); st.classList.remove('alvo'); const p = c.getPointer(e); const ic = e.dataTransfer.getData('text/icone'); if (ic) return fxIconeInsere(ic, p); [...e.dataTransfer.files].forEach((f, i) => /\.psd$|\.psb$/i.test(f.name) ? fxAbrePSD(f) : fxImagem(f, { x: p.x + i * 30, y: p.y + i * 30 })); };
  $('#fxfile').onchange = e => { [...e.target.files].forEach(f => fxImagem(f)); e.target.value = ''; };
  $('#fxabrir').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; /\.mesa$/i.test(f.name) ? fxAbreArquivo(f) : /\.ps[db]$/i.test(f.name) ? fxAbrePSD(f) : fxImagem(f); };
  $('#fxnome').oninput = e => { ED.it.titulo = e.target.value; salvaItem(ED.it); };
  $$('[data-tool]').forEach(b => { b.onclick = () => b.dataset.tool === 'image' ? $('#fxfile').click() : fxFerramenta(b.dataset.tool); b.onmouseenter = () => fxTip(b, `${b.dataset.tip} <kbd>${b.dataset.k}</kbd>`); b.onmouseleave = () => fxTip(null); });
  $$('[data-fx]').forEach(b => b.onclick = () => ({ undo: () => fxVolta(false), redo: () => fxVolta(true), zin: () => fxZoom(1.25), zout: () => fxZoom(.8), zfit: fxZoomFit, exportar: () => fxExportar(), abrir: () => $('#fxabrir').click(), compartilhar: fxCompartilhar, comentarios: fxComentAlterna, plugins: () => fxPluginsMenu(b) })[b.dataset.fx]());
  fxComentCarrega(); fxTopo();
}
function fxTip(b, html) { const t = $('#fxtip'); if (!t) return; if (!b) return t.classList.remove('on'); const r = b.getBoundingClientRect(), s = $('#fxstage').getBoundingClientRect(); t.innerHTML = html; t.style.top = (r.top - s.top + r.height / 2) + 'px'; t.classList.add('on'); }
function fxCola() {
  const c = ED.canvas; const m = ED.mouse; ED.clip.clone(cl => {
    c.discardActiveObject();
    const dentro = m && fxVisivel(m); if (dentro) { const b = cl.getBoundingRect(true, true); cl.set({ left: cl.left + (m.x - (b.left + b.width / 2)), top: cl.top + (m.y - (b.top + b.height / 2)) }); } else cl.set({ left: cl.left + 24, top: cl.top + 24 });
    cl.set({ evented: true }); if (cl.type === 'activeSelection') { cl.canvas = c; cl.forEachObject(o => c.add(o)); cl.setCoords(); } else c.add(cl);
    if (!dentro) { ED.clip.left += 24; ED.clip.top += 24; } c.setActiveObject(cl); c.requestRenderAll();
  }, FX_PROPS);
}
function fxVisivel(p) { const c = ED.canvas, v = c.viewportTransform, z = c.getZoom(); const x = p.x * z + v[4], y = p.y * z + v[5]; return x > 0 && y > 0 && x < c.getWidth() && y < c.getHeight(); }
function fxCorTexto(p) { const f = fxFrames().find(f => p.x >= f.left && p.x <= f.left + f.getScaledWidth() && p.y >= f.top && p.y <= f.top + f.getScaledHeight()); return f ? (fxClaro(typeof f.fill === 'string' ? f.fill : '#fff') ? '#111111' : '#FFFFFF') : '#EDEDED'; }
function fxClaro(hex) { const c = new fabric.Color(hex || '#fff').getSource(); return (c[0] * 299 + c[1] * 587 + c[2] * 114) / 1000 > 140; }
function fxAcha(p, filtro) { return ED.canvas.getObjects().slice().reverse().find(o => o.visible !== false && !o.__tmp && !o.bloqueado && filtro(o) && o.containsPoint(new fabric.Point(p.x, p.y), null, true)); }
function fxRenomeia(o) { const n = prompt('Nome:', o.nome || ''); if (n !== null) { o.nome = n; fxCamadas(); fxProps(); ED.canvas.requestRenderAll(); fxSalva(); } }

/* ---------- ferramentas ---------- */
function fxCursorBase() { const t = ED.tool; return t === 'hand' ? 'grab' : t === 'select' ? 'default' : t === 'direct' ? 'default' : FX_RASTER.includes(t) && t !== 'wand' ? 'none' : t === 'eyedrop' ? 'copy' : t === 'zoom' ? 'zoom-in' : 'crosshair'; }
function fxFerramenta(t, silencioso) {
  const c = ED.canvas; if (ED.pen && t !== 'pen') fxCanetaFim(false); if (ED.nos && t !== 'direct') fxNosSai(); if (ED.crop && t !== 'crop') fxCropSai(true);
  if (t === 'eyedrop') { fxContaGotas(); return; }
  ED.tool = t; c.isDrawingMode = t === 'brush'; c.selection = t === 'select';
  c.defaultCursor = fxCursorBase(); c.hoverCursor = t === 'select' ? 'move' : c.defaultCursor; c.setCursor(c.defaultCursor);
  c.getObjects().forEach(o => { if (!o.bloqueado) o.evented = !o.isFrame && ['select', 'text', 'direct', 'crop'].includes(t); });
  if (t === 'brush') { c.freeDrawingBrush = new fabric.PencilBrush(c); c.freeDrawingBrush.width = ED.pincel || 6; c.freeDrawingBrush.color = ED.cor; c.freeDrawingBrush.decimate = 2.5; c.freeDrawingBrush.strokeLineCap = 'round'; c.freeDrawingBrush.strokeLineJoin = 'round'; }
  $$('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === t));
  if (!FX_RASTER.includes(t)) { c.clearContext(c.contextTop); }
  if (window.psFerrUI) psFerrUI(t);
  const dicas = { iarem: 'Pinte por cima do que quer apagar. Ao soltar, a IA preenche.', select: 'Arraste perto das bordas para encaixar. ⌥ arrastando duplica. Segure ⌥ e passe o mouse para ver distâncias.', direct: 'Clique num vetor. Arraste pontos e alças. Clique na linha para criar ponto. Duplo clique alterna canto e curva. Delete apaga o ponto.', pen: 'Clique para criar pontos. Arraste para fazer curva. Clique no primeiro ponto para fechar, ou Enter para terminar.', brush: 'Desenhe à mão livre. Sai um traço vetorial suavizado.', frame: 'Arraste para criar uma prancheta, ou escolha um tamanho pronto à direita.', text: 'Clique onde quer escrever.', hand: 'Arraste para mover a tela. Dica: segure espaço em qualquer ferramenta.', poly: 'Arraste para desenhar. Pontas e formato no painel da direita.', crop: 'Clique numa imagem. Ajuste a caixa e aperte Enter.', eraser: 'Apaga pixels da imagem. [ e ] mudam o tamanho.', pixbrush: 'Pinta direto nos pixels da imagem. [ e ] mudam o tamanho.', clone: '⌥ clique para escolher de onde copiar. Depois pinte por cima.', heal: 'Passe por cima de manchas, fios e marcas pequenas.', blurb: 'Pinte para desfocar só aquela parte.', dodge: 'Clareia ou escurece onde você pintar. Modo no painel.', wand: 'Clique numa cor da imagem para selecionar. Shift soma. Delete apaga o que foi selecionado.' };
  const d = $('#fxdica'); if (d && !silencioso) { d.textContent = dicas[t] || ''; d.classList.toggle('on', !!dicas[t]); clearTimeout(ED.tDica); ED.tDica = setTimeout(() => d.classList.remove('on'), 5500); }
  if (!['select', 'crop', 'direct', 'zoom'].includes(t) && !FX_RASTER.includes(t)) { c.discardActiveObject(); }
  c.requestRenderAll(); fxProps();
}

/* caneta vetorial */
function fxCanetaPonto(p) {
  if (!ED.pen) ED.pen = { pts: [] };
  const pts = ED.pen.pts; const z = ED.canvas.getZoom();
  if (pts.length > 2 && Math.hypot(p.x - pts[0].x, p.y - pts[0].y) < 10 / z) return fxCanetaFim(true);
  const q = fxEncaixePonto(p); if (pts.length && ED.shiftPen) { }
  pts.push({ x: q.x, y: q.y }); ED.pen.arrasta = pts[pts.length - 1]; fxCanetaPrevia();
}
function fxCanetaMove(p, apertado) { if (!ED.pen) return; if (apertado && ED.pen.arrasta) { const a = ED.pen.arrasta; if (Math.hypot(p.x - a.x, p.y - a.y) > 4 / ED.canvas.getZoom()) a.c = { x: p.x, y: p.y }; } ED.pen.mouse = p; fxCanetaPrevia(); }
function fxCanetaSolta() { if (ED.pen) ED.pen.arrasta = null; }
function fxCaminho(pts, fecha) {
  let d = `M ${pts[0].x} ${pts[0].y}`;
  const seg = (a, b) => { const c1 = a.c ? a.c : a; const c2 = b.c ? { x: 2 * b.x - b.c.x, y: 2 * b.y - b.c.y } : b; d += a.c || b.c ? ` C ${c1.x} ${c1.y} ${c2.x} ${c2.y} ${b.x} ${b.y}` : ` L ${b.x} ${b.y}`; };
  for (let i = 1; i < pts.length; i++) seg(pts[i - 1], pts[i]);
  if (fecha) { seg(pts[pts.length - 1], pts[0]); d += ' Z'; }
  return d;
}
function fxCanetaPrevia() {
  const c = ED.canvas; if (ED.pen.prev) c.remove(ED.pen.prev);
  const pts = ED.pen.pts.concat(ED.pen.mouse && !ED.pen.arrasta ? [ED.pen.mouse] : []); if (!pts.length) return;
  const z = c.getZoom();
  ED.pen.prev = new fabric.Path(fxCaminho(pts, false), { fill: '', stroke: '#FF6A2B', strokeWidth: 1.5 / z, strokeUniform: false, selectable: false, evented: false, __tmp: true, objectCaching: false });
  c.add(ED.pen.prev); c.requestRenderAll();
}
function fxCanetaFim(fecha) {
  const c = ED.canvas; const pen = ED.pen; if (!pen) return; ED.pen = null;
  if (pen.prev) c.remove(pen.prev);
  if (pen.pts.length < 2) return c.requestRenderAll();
  const o = new fabric.Path(fxCaminho(pen.pts, fecha), fecha ? { fill: ED.cor, stroke: null, strokeWidth: 0, nome: 'Vetor' } : { fill: '', stroke: ED.cor, strokeWidth: 4, strokeLineCap: 'round', strokeLineJoin: 'round', nome: 'Traço' });
  fxPathAjusta(o); c.add(o); c.setActiveObject(o); fxFerramenta('select');
}
/* polígono / estrela dentro da caixa L,T,W,H */
function fxPoliD(L, T, W, H) {
  const n = Math.max(3, ED.opt.lados | 0), est = ED.opt.estrela, r2 = ED.opt.interno / 100, pts = [];
  const tot = est ? n * 2 : n; for (let i = 0; i < tot; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / tot; const r = est && i % 2 ? r2 : 1; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); const mnx = Math.min(...xs), mxx = Math.max(...xs), mny = Math.min(...ys), mxy = Math.max(...ys);
  return 'M ' + pts.map(([x, y]) => `${L + (x - mnx) / (mxx - mnx) * W} ${T + (y - mny) / (mxy - mny) * H}`).join(' L ') + ' Z';
}
/* corrige a posição de um Path para que as coordenadas do desenho batam com a tela */
function fxPathAjusta(o) { o.setCoords(); return o; }

/* imagens e svg */
function fxCentroTela() { const c = ED.canvas, v = c.viewportTransform, z = c.getZoom(); return { x: (c.getWidth() / 2 - v[4]) / z, y: (c.getHeight() / 2 - v[5]) / z }; }
function fxFrameEm(p) { return fxFrames().reverse().find(f => p.x >= f.left && p.x <= f.left + f.getScaledWidth() && p.y >= f.top && p.y <= f.top + f.getScaledHeight()); }
function fxSVGTexto(txt, nome, p) {
  const c = ED.canvas; p = p || fxCentroTela();
  fabric.loadSVGFromString(txt, (objs, opts) => { if (!objs.length) return toast('Esse SVG veio vazio.'); const g = fabric.util.groupSVGElements(objs, opts); g.set({ nome }); const f = fxFrameEm(p); const max = f ? Math.min(f.getScaledWidth(), f.getScaledHeight()) * .8 : 900; if (g.getScaledWidth() > max) g.scaleToWidth(max); g.set({ left: p.x - g.getScaledWidth() / 2, top: p.y - g.getScaledHeight() / 2 }); c.add(g); c.setActiveObject(g); c.requestRenderAll(); toast('SVG importado. Duplo clique abre o grupo para editar cada parte.'); });
}
function fxImagem(file, pos) {
  const c = ED.canvas; const p = pos || fxCentroTela();
  if (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name)) { const r = new FileReader(); r.onload = () => fxSVGTexto(r.result, file.name.replace(/\.svg$/i, ''), p); r.readAsText(file); return; }
  if (/\.ps[db]$/i.test(file.name)) return fxAbrePSD(file);
  if (/\.mesa$/i.test(file.name)) return fxAbreArquivo(file);
  if (file.type.startsWith('video/')) return fxVideo(file, pos);
  if (!file.type.startsWith('image/')) return toast('Esse formato não abre aqui. Use imagem, SVG ou PSD.');
  comprimeImagem(file, 3000).then(url => fabric.Image.fromURL(url, img => {
    const f = fxFrameEm(p);
    const max = f ? Math.min(f.getScaledWidth(), f.getScaledHeight()) : 900; if (img.width > max) img.scaleToWidth(max);
    img.set({ left: p.x - img.getScaledWidth() / 2, top: p.y - img.getScaledHeight() / 2, nome: file.name.replace(/\.\w+$/, ''), ajustes: {} });
    c.add(img); if (ED.tool !== 'select' && !FX_RASTER.includes(ED.tool)) fxFerramenta('select'); c.setActiveObject(img); c.requestRenderAll();
  }));
}

/* ---------- pranchetas e utilidades ---------- */
const fxFrames = () => ED.canvas.getObjects().filter(o => o.isFrame);
const fxCaixa = f => ({ left: f.left, top: f.top, width: f.getScaledWidth(), height: f.getScaledHeight(), nome: f.nome });
function fxDentro(f, incluiTravados) { const b = { l: f.left, t: f.top, r: f.left + f.getScaledWidth(), b: f.top + f.getScaledHeight() }; return ED.canvas.getObjects().filter(o => o !== f && !o.isFrame && !o.__tmp && (incluiTravados || !o.bloqueado || true) && (() => { const c = o.getCenterPoint(); return c.x >= b.l && c.x <= b.r && c.y >= b.t && c.y <= b.b; })()); }
function fxLimites(objs) { objs = objs.filter(o => !o.__tmp); if (!objs.length) return null; let l = 1e9, t = 1e9, r = -1e9, b = -1e9; objs.forEach(o => { const br = o.getBoundingRect(true, true); l = Math.min(l, br.left); t = Math.min(t, br.top); r = Math.max(r, br.left + br.width); b = Math.max(b, br.top + br.height); }); return { left: l, top: t, width: r - l, height: b - t }; }
function fxRotuloTxt(f) { return (f.nome || 'Prancheta'); }
function fxRotuloEm(p) { const z = ED.canvas.getZoom(); const ctx = ED.canvas.getContext(); ctx.save(); ctx.font = '500 11.5px Geist, system-ui'; const r = fxFrames().reverse().find(f => { const w = Math.max(ctx.measureText(fxRotuloTxt(f)).width, Math.min(80, f.getScaledWidth() * z)) / z; return p.x >= f.left && p.x <= f.left + w && p.y >= f.top - 22 / z && p.y <= f.top; }); ctx.restore(); return r; }
function fxZoom(k, centro) { const c = ED.canvas; const z = Math.min(64, Math.max(0.02, c.getZoom() * k)); fxAnimaZoom(z, centro || { x: c.getWidth() / 2, y: c.getHeight() / 2 }); }
function fxAnimaZoom(z1, ponto) {
  const c = ED.canvas, z0 = c.getZoom(), t0 = performance.now(); cancelAnimationFrame(ED.rafZ);
  const passo = t => { if (!ED) return; const k = Math.min(1, (t - t0) / 160), e = 1 - Math.pow(1 - k, 3); c.zoomToPoint(ponto, z0 + (z1 - z0) * e); fxZoomLbl(); if (k < 1) ED.rafZ = requestAnimationFrame(passo); };
  ED.rafZ = requestAnimationFrame(passo);
}
function fxAnimaVista(v1) {
  const c = ED.canvas, v0 = c.viewportTransform.slice(), t0 = performance.now(); cancelAnimationFrame(ED.rafZ);
  const passo = t => { if (!ED) return; const k = Math.min(1, (t - t0) / 220), e = 1 - Math.pow(1 - k, 3); c.setViewportTransform(v0.map((a, i) => a + (v1[i] - a) * e)); fxZoomLbl(); if (k < 1) ED.rafZ = requestAnimationFrame(passo); };
  ED.rafZ = requestAnimationFrame(passo);
}
function fxEnquadra(b, anima) {
  const c = ED.canvas; if (!b || !b.width) { c.setViewportTransform([1, 0, 0, 1, c.getWidth() / 2, c.getHeight() / 2]); return fxZoomLbl(); }
  const z = Math.min(4, Math.min((c.getWidth() - 120) / b.width, (c.getHeight() - 120) / b.height));
  const v = [z, 0, 0, z, (c.getWidth() - b.width * z) / 2 - b.left * z, (c.getHeight() - b.height * z) / 2 - b.top * z];
  anima ? fxAnimaVista(v) : (c.setViewportTransform(v), fxZoomLbl());
}
function fxZoomFit() { fxEnquadra(fxLimites(ED.canvas.getObjects()), !!ED.hist.length && ED.canvas.getZoom() !== 1); }
function fxZoomSel() { const at = ED.canvas.getActiveObject(); if (at) fxEnquadra(at.getBoundingRect(true, true), true); }
function fxZoom100() { const c = ED.canvas; fxAnimaZoom(1, { x: c.getWidth() / 2, y: c.getHeight() / 2 }); }
function fxZoomLbl() { const l = $('#zlbl'); if (l) l.textContent = Math.round(ED.canvas.getZoom() * 100) + '%'; }
function fxTrava(o, sim) { o.bloqueado = sim; o.set({ selectable: !sim, evented: !sim, lockMovementX: sim, lockMovementY: sim, hasControls: !sim }); }
function fxSelecao() { const at = ED.canvas.getActiveObject(); return at ? (at.type === 'activeSelection' ? at.getObjects() : [at]) : []; }

/* ---------- ações ---------- */
function fxAcao(a, extra) {
  const c = ED.canvas; const at = c.getActiveObject(); const sel = fxSelecao();
  const fim = () => { c.requestRenderAll(); fxHist(); fxCamadas(); fxProps(); fxSalva(); };
  if (a === 'apagar') { c.discardActiveObject(); sel.forEach(o => { if (o.isFrame) fxDentro(o).forEach(f => f.__soltoDoFrame = true); c.remove(o); }); return fim(); }
  if (a === 'duplicar' && at) { at.clone(cl => { c.discardActiveObject(); const dx = at.isFrame ? at.getScaledWidth() + 80 : 24, dy = at.isFrame ? 0 : 24; cl.set({ left: cl.left + dx, top: cl.top + dy }); if (cl.type === 'activeSelection') { cl.canvas = c; cl.forEachObject(o => c.add(o)); cl.setCoords(); } else { c.add(cl); if (cl.isFrame) { fxFrameEstilo(cl); cl.nome = (at.nome || 'Prancheta') + ' cópia'; cl.sendToBack(); fxDentro(at).forEach(o => o.clone(k => { k.set({ left: k.left + dx, top: k.top + dy }); c.add(k); }, FX_PROPS)); } } c.setActiveObject(cl); fim(); }, FX_PROPS); return; }
  if (a === 'agrupar' && at && at.type === 'activeSelection') { if (sel.some(o => o.isFrame)) return toast('Pranchetas não entram em grupo. Use "Envolver em prancheta".'); at.toGroup().set({ nome: 'Grupo' }); return fim(); }
  if (a === 'desagrupar' && at && at.type === 'group') { at.toActiveSelection(); return fim(); }
  if (a === 'envolver' && sel.length) { const b = fxLimites(sel); const f = fxNovoFrame('Prancheta ' + (fxFrames().length + 1), Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)); f.set('fill', 'rgba(255,255,255,0)'); c.discardActiveObject(); c.add(f); f.sendToBack(); fxFrames().forEach(x => x.sendToBack()); c.setActiveObject(f); return fim(); }
  if (a === 'frente') sel.forEach(o => o.bringToFront()); if (a === 'fundo') sel.forEach(o => o.sendToBack()); if (a === 'subir') sel.forEach(o => o.bringForward()); if (a === 'descer') sel.forEach(o => o.sendBackwards());
  if (['frente', 'fundo', 'subir', 'descer'].includes(a)) { fxFrames().reverse().forEach(f => f.sendToBack()); return fim(); }
  if (a === 'travar' && at) { sel.forEach(o => fxTrava(o, true)); c.discardActiveObject(); toast('Travado. Destrave pelo cadeado na lista de camadas.'); return fim(); }
  if (a === 'ocultar' && at) { sel.forEach(o => o.visible = false); c.discardActiveObject(); return fim(); }
  if (a === 'virarH' && at) { at.set('flipX', !at.flipX); return fim(); } if (a === 'virarV' && at) { at.set('flipY', !at.flipY); return fim(); }
  if (a === 'girar90' && at) { at.rotate(((at.angle || 0) + 90) % 360); at.setCoords(); return fim(); }
  if (a === 'mascara') return fxMascara();
  if (a === 'soltaMascara') return fxSoltaMascara(at);
  if (['unir', 'subtrair', 'intersecao', 'excluir', 'dividir'].includes(a)) return fxBooleana(a);
  if (a === 'curvas') return fxConverteVetor(sel);
  if (a === 'pontos' && at) return fxNosEntra(at);
  if (a === 'vetorizar' && at) return fxVetorizar(at);
  if (a === 'recortar' && at) return fxCropEntra(at);
  if (a === 'semFundo' && at) return fxRemoveFundo(at);
  if (a === 'iaFundo' && at) return fxIaFundo(at);
  if (a === 'iaAssunto' && at) return fxIaAssunto(at);
  if (a === 'achatar' && at) return fxAchata(at);
  if (a === 'exportarSel' && sel.length) return fxExportar(sel, true);
  if (a.startsWith('dist-') && sel.length > 2) {
    const h = a === 'dist-h'; const os = sel.slice().sort((p, q) => h ? p.getBoundingRect(true, true).left - q.getBoundingRect(true, true).left : p.getBoundingRect(true, true).top - q.getBoundingRect(true, true).top);
    const bs = os.map(o => o.getBoundingRect(true, true)); const tot = bs.reduce((s, b) => s + (h ? b.width : b.height), 0); const ini = h ? bs[0].left : bs[0].top; const fimP = h ? bs[bs.length - 1].left + bs[bs.length - 1].width : bs[bs.length - 1].top + bs[bs.length - 1].height; const gap = (fimP - ini - tot) / (os.length - 1);
    c.discardActiveObject(); let cur = ini; os.forEach((o, i) => { const b = bs[i]; if (h) o.set({ left: o.left + (cur - b.left) }); else o.set({ top: o.top + (cur - b.top) }); o.setCoords(); cur += (h ? b.width : b.height) + gap; });
    c.setActiveObject(new fabric.ActiveSelection(os, { canvas: c })); return fim();
  }
  if (a.startsWith('al-') && at) {
    let ref; if (sel.length > 1) ref = fxLimites(sel); else { const f = fxFrames().find(f => f !== at && fxDentro(f).includes(at)); ref = f ? fxCaixa(f) : null; }
    if (!ref) return toast('Coloque o objeto dentro de uma prancheta ou selecione mais de um.');
    if (at.type === 'activeSelection') { const objs = at.getObjects(); c.discardActiveObject(); objs.forEach(o => fxAlinha(o, a, ref)); c.setActiveObject(new fabric.ActiveSelection(objs, { canvas: c })); } else fxAlinha(at, a, ref);
    return fim();
  }
}
function fxAlinha(o, a, r) { const b = o.getBoundingRect(true, true); let dx = 0, dy = 0; if (a === 'al-esq') dx = r.left - b.left; if (a === 'al-cen') dx = r.left + r.width / 2 - (b.left + b.width / 2); if (a === 'al-dir') dx = r.left + r.width - (b.left + b.width); if (a === 'al-top') dy = r.top - b.top; if (a === 'al-mei') dy = r.top + r.height / 2 - (b.top + b.height / 2); if (a === 'al-bai') dy = r.top + r.height - (b.top + b.height); o.set({ left: o.left + dx, top: o.top + dy }); o.setCoords(); }

/* ---------- camadas (aninhadas por prancheta, arrastar para reordenar) ---------- */
const TIPO = { rect: ['Retângulo', '<rect x="4" y="5" width="16" height="14" rx="1.5"/>'], ellipse: ['Elipse', '<circle cx="12" cy="12" r="8"/>'], circle: ['Círculo', '<circle cx="12" cy="12" r="8"/>'], line: ['Linha', '<path d="M5 19 19 5"/>'], path: ['Vetor', '<path d="M4 18C8 4 16 20 20 6"/>'], polygon: ['Polígono', '<path d="M12 3l9 7-3.5 10h-11L3 10z"/>'], textbox: ['Texto', '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>'], 'i-text': ['Texto', '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>'], image: ['Imagem', '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>'], group: ['Grupo', '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/>'], video: ['Vídeo', '<rect x="3" y="5" width="14" height="14" rx="2.5"/><path d="m17 10 4-2.5v9L17 14"/>'], frame: ['Prancheta', '<path d="M7 3v18M17 3v18M3 7h18M3 17h18"/>'], mask: ['Máscara', '<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>'] };
function fxCamadas() {
  const el = $('#fxlayers'); if (!el || !ED) return; const c = ED.canvas; const sel = fxSelecao();
  const todos = c.getObjects(); const objs = todos.filter(o => !o.__tmp);
  const dono = new Map(); const frames = objs.filter(o => o.isFrame);
  objs.forEach(o => { if (o.isFrame) return; const p = fabric.util.transformPoint({ x: 0, y: 0 }, o.calcTransformMatrix()); const f = frames.slice().reverse().find(f => p.x >= f.left && p.x <= f.left + f.getScaledWidth() && p.y >= f.top && p.y <= f.top + f.getScaledHeight()); if (f) dono.set(o, f); });
  const linha = (o, nivel) => { const i = todos.indexOf(o); const t = TIPO[o.isFrame ? 'frame' : o.clipPath && o.mascara ? 'mask' : o.type] || ['Objeto', '']; const nome = o.nome || (o.type === 'textbox' ? (o.text || '').slice(0, 24) : t[0]); return `<div class="ly ${sel.includes(o) ? 'on' : ''} ${o.isFrame ? 'fr' : ''} ${o.visible === false ? 'off' : ''}" data-ly="${i}" draggable="true" style="padding-left:${6 + nivel * 14}px">${fxi(t[1])}<span>${esc(nome)}</span><button data-lyv="${i}" title="Mostrar/ocultar">${fxi(o.visible === false ? '<path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A9.8 9.8 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3 3.8M6.6 6.6C3.9 8.4 2 12 2 12s3.5 7 10 7a9.6 9.6 0 0 0 5.4-1.6"/>' : '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>')}</button><button data-lyl="${i}" title="Travar">${fxi(o.bloqueado ? '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>' : '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>')}</button></div>`; };
  let h = '';
  const soltos = objs.filter(o => !o.isFrame && !dono.has(o)).reverse(); soltos.forEach(o => h += linha(o, 0));
  frames.slice().reverse().forEach(f => { h += linha(f, 0); objs.filter(o => dono.get(o) === f).reverse().forEach(o => h += linha(o, 1)); });
  el.innerHTML = objs.length ? h : '<p class="fx-vz">Nada aqui ainda. Use a barra da esquerda para criar, ou arraste uma imagem, SVG ou PSD para a área.</p>';
  $$('[data-ly]').forEach(r => {
    const o = () => c.getObjects()[+r.dataset.ly];
    r.onclick = e => { if (e.target.closest('button')) return; const ob = o(); if (!ob || ob.bloqueado || ob.visible === false) return; if (e.shiftKey || e.metaKey) { const s = fxSelecao(); const nova = s.includes(ob) ? s.filter(x => x !== ob) : s.concat(ob); c.discardActiveObject(); if (nova.length === 1) c.setActiveObject(nova[0]); else if (nova.length) c.setActiveObject(new fabric.ActiveSelection(nova, { canvas: c })); } else c.setActiveObject(ob); c.requestRenderAll(); fxCamadas(); fxProps(); };
    r.ondblclick = e => { if (e.target.closest('button')) return; const ob = o(); const sp = r.querySelector('span'); sp.contentEditable = true; sp.focus(); document.getSelection().selectAllChildren(sp); const fim = () => { sp.contentEditable = false; ob.nome = sp.textContent.trim() || ob.nome; fxCamadas(); fxProps(); fxSalva(); c.requestRenderAll(); }; sp.onblur = fim; sp.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === 'Escape') { ev.preventDefault(); sp.blur(); } ev.stopPropagation(); }; };
    r.onmouseenter = () => { ED.hover = o(); c.requestRenderAll(); }; r.onmouseleave = () => { ED.hover = null; c.requestRenderAll(); };
    r.ondragstart = e => { e.dataTransfer.setData('text/ly', r.dataset.ly); r.classList.add('arr'); };
    r.ondragend = () => r.classList.remove('arr');
    r.ondragover = e => { e.preventDefault(); const b = r.getBoundingClientRect(); r.classList.toggle('acima', e.clientY < b.top + b.height / 2); r.classList.toggle('abaixo', e.clientY >= b.top + b.height / 2); };
    r.ondragleave = () => r.classList.remove('acima', 'abaixo');
    r.ondrop = e => { e.preventDefault(); r.classList.remove('acima', 'abaixo'); const de = c.getObjects()[+e.dataTransfer.getData('text/ly')]; const para = o(); if (!de || de === para || de.isFrame !== para.isFrame && de.isFrame) return; const b = r.getBoundingClientRect(); const acima = e.clientY < b.top + b.height / 2; let idx = c.getObjects().indexOf(para); const di = c.getObjects().indexOf(de); if (di < idx) idx--; if (acima) idx++; de.moveTo(Math.max(0, idx)); if (!de.isFrame && para.isFrame && !acima) { } fxFrames().reverse().forEach(f => f.sendToBack()); c.requestRenderAll(); fxMuda(); };
  });
  $$('[data-lyv]').forEach(b => b.onclick = () => { const o = c.getObjects()[+b.dataset.lyv]; o.visible = o.visible === false; if (!o.visible) c.discardActiveObject(); c.requestRenderAll(); fxMuda(); });
  $$('[data-lyl]').forEach(b => b.onclick = () => { const o = c.getObjects()[+b.dataset.lyl]; fxTrava(o, !o.bloqueado); if (o.bloqueado) c.discardActiveObject(); c.requestRenderAll(); fxMuda(); });
  const on = el.querySelector('.ly.on'); if (on && !ED.rolouCamada) { const r = on.getBoundingClientRect(), p = el.parentElement.getBoundingClientRect(); if (r.top < p.top || r.bottom > p.bottom) on.scrollIntoView({ block: 'nearest' }); }
}

/* ---------- propriedades ---------- */
const num = (v, d = 0) => Math.round((+v || 0) * Math.pow(10, d)) / Math.pow(10, d);
const FX_MODOS = [['source-over', 'Normal'], ['multiply', 'Multiplicar'], ['screen', 'Tela'], ['overlay', 'Sobrepor'], ['darken', 'Escurecer'], ['lighten', 'Clarear'], ['color-dodge', 'Subexposição de cor'], ['color-burn', 'Superexposição de cor'], ['hard-light', 'Luz direta'], ['soft-light', 'Luz suave'], ['difference', 'Diferença'], ['exclusion', 'Exclusão'], ['hue', 'Matiz'], ['saturation', 'Saturação'], ['color', 'Cor'], ['luminosity', 'Luminosidade']];
function fxPropsLeve() { const o = ED && ED.canvas.getActiveObject(); if (!o) return; const set = (k, v) => { const i = $(`[data-p="${k}"]`); if (i && document.activeElement !== i) i.value = v; }; set('left', num(o.left)); set('top', num(o.top)); set('w', num(o.getScaledWidth())); set('h', num(o.getScaledHeight())); set('angle', num(o.angle)); }
function fxCoresDoc() { const s = new Set(); ED.canvas.getObjects().forEach(o => { [o.fill, o.stroke].forEach(v => { if (typeof v === 'string' && v && !/^rgba?\(.*,\s*0\)$/.test(v)) try { s.add('#' + new fabric.Color(v).toHex()); } catch (e) { } }); if (o.grad) { s.add(o.grad.c1); s.add(o.grad.c2); } }); return [...s].filter(Boolean).slice(0, 14); }
function fxProps() {
  const el = $('#fxprops'); if (!el || !ED) return; if (ED.verComent) { fxComentPainel(); if (!$('#pscm')) return; } const c = ED.canvas; const o = c.getActiveObject(); const op = ED.opt;
  const cor = (k, v, lbl) => `<label class="pc"><span>${lbl}</span><span class="cw"><input type="color" data-c="${k}" value="${fxHex(v)}"><input class="in" data-ch="${k}" value="${v ? fxHex(v).toUpperCase() : 'Nenhum'}"><button class="gota" data-gota="${k}" title="Conta-gotas">${fxi('<path d="M14 5l5 5M16.5 2.5a2.1 2.1 0 0 1 3 3L17 8l-1-1-9 9-3 1 1-3 9-9-1-1z"/>')}</button></span></label>`;
  const sl = (k, v, min, max, step, lbl, suf) => `<label class="sl"><span>${lbl}<b>${v}${suf || ''}</b></span><input type="range" data-s="${k}" min="${min}" max="${max}" step="${step}" value="${v}"></label>`;
  const slo = (k, v, min, max, step, lbl, suf) => sl('opt-' + k, v, min, max, step, lbl, suf);
  const btns = (l, extra) => `<div class="bts" ${extra || ''}>${l.map(([a, t, svg]) => `<button data-ac="${a}" title="${t}">${fxi(svg)}</button>`).join('')}</div>`;
  const tbt = (l) => `<div class="tbt">${l.map(([a, t, svg]) => `<button data-ac="${a}">${fxi(svg)}<span>${t}</span></button>`).join('')}</div>`;
  const sw = fxCoresDoc(); const amostras = k => sw.length ? `<div class="sws">${sw.map(x => `<button data-sw="${k}" data-v="${x}" style="background:${x}" title="${x}"></button>`).join('')}</div>` : '';
  let h = '';
  // opções da ferramenta
  const t = ED.tool;
  if (FX_RASTER.includes(t) || t === 'poly' || t === 'brush' || t === 'pen') {
    const nomes = { iarem: 'Remover com IA', eraser: 'Borracha', pixbrush: 'Pincel de pixel', clone: 'Carimbo', heal: 'Corretivo', blurb: 'Desfocar', dodge: 'Clarear e escurecer', wand: 'Varinha mágica', poly: 'Polígono e estrela', brush: 'Lápis', pen: 'Caneta' };
    h += `<div class="fx-h">${nomes[t]}</div><div class="pp">`;
    if (t === 'iarem') h += slo('tam', op.tam, 4, 600, 1, 'Tamanho do pincel (use [ e ])', 'px') + `<p class="mut2 small" style="margin:10px 0 0;line-height:1.5">Pinte por cima do que quer tirar: pessoa, fio, mancha, texto. Ao soltar, a IA apaga e preenche com o que estaria atrás. Roda no seu computador, nada é enviado.</p>`;
    else if (t === 'wand') h += slo('tol', op.tol, 0, 128, 1, 'Tolerância') + `<label class="ck"><input type="checkbox" data-opt="contiguo" ${op.contiguo ? 'checked' : ''}> Só a área conectada</label>` + (ED.sel ? `<div class="tbt" style="margin-top:10px"><button data-ac="sel-apaga">${fxi('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>')}<span>Apagar o selecionado</span></button><button data-ac="sel-ia">${fxi('<path d="M18 2.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9zM4 20 15 9"/>')}<span>Apagar e preencher com IA</span></button><button data-ac="sel-mantem">${fxi('<path d="M5 12l4 4 10-10"/>')}<span>Manter só o selecionado</span></button><button data-ac="sel-inverte">${fxi('<path d="M4 12a8 8 0 0 1 14-5M20 12a8 8 0 0 1-14 5M18 3v4h-4M6 21v-4h4"/>')}<span>Inverter seleção (⇧⌘I)</span></button><button data-ac="sel-limpa">${fxi('<path d="M6 6l12 12M18 6 6 18"/>')}<span>Desfazer seleção</span></button></div>` : '<p class="mut2 small" style="margin:8px 0 0">Clique na imagem. Shift soma áreas. Delete apaga o selecionado.</p>');
    else if (t === 'poly') h += slo('lados', op.lados, 3, 24, 1, 'Pontas') + `<label class="ck"><input type="checkbox" data-opt="estrela" ${op.estrela ? 'checked' : ''}> Estrela</label>` + (op.estrela ? slo('interno', op.interno, 10, 95, 1, 'Raio interno', '%') : '');
    else if (t === 'brush' || t === 'pen') h += cor('pincelcor', ED.cor, 'Cor') + (t === 'brush' ? sl('pincel', ED.pincel || 6, 1, 120, 1, 'Espessura') : '');
    else {
      h += slo('tam', op.tam, 2, 600, 1, 'Tamanho (use [ e ])', 'px') + (t !== 'clone' ? '' : '') + slo('dureza', Math.round(op.dureza * 100), 0, 100, 1, 'Dureza', '%') + slo('forca', op.forca, 1, 100, 1, t === 'eraser' ? 'Força' : t === 'blurb' ? 'Intensidade' : 'Opacidade', '%');
      if (t === 'pixbrush') h += cor('pincelcor', ED.cor, 'Cor');
      if (t === 'dodge') h += `<div class="seg2"><button data-optv="modoDodge:clarear" class="${op.modoDodge === 'clarear' ? 'on' : ''}">Clarear</button><button data-optv="modoDodge:escurecer" class="${op.modoDodge === 'escurecer' ? 'on' : ''}">Escurecer</button></div>`;
      if (t === 'clone') h += `<p class="mut2 small" style="margin:8px 0 0">${ED.cloneOrig ? 'Origem marcada. Pinte onde quer copiar.' : 'Segure ⌥ (Alt) e clique para marcar a origem.'}</p>`;
    }
    h += `</div>`;
  }
  if (ED.crop) {
    h += `<div class="fx-h">Recorte</div><div class="pp"><div class="seg2 wrap">${[['livre', 'Livre'], ['orig', 'Original'], ['1:1', '1:1'], ['4:5', '4:5'], ['9:16', '9:16'], ['16:9', '16:9'], ['3:2', '3:2']].map(([k, n]) => `<button data-crop="${k}" class="${op.ratio === k ? 'on' : ''}">${n}</button>`).join('')}</div><div class="row" style="margin-top:10px"><button class="btn sm" data-ac="crop-sai">Cancelar</button><button class="btn pri sm" data-ac="crop-ok">Recortar (Enter)</button></div></div>`;
    el.innerHTML = h; return fxLigaProps();
  }
  if (ED.nos) {
    h += `<div class="fx-h">Editando pontos</div><div class="pp"><p class="mut2 small" style="margin:0 0 8px">Arraste pontos e alças. Clique na linha cria ponto. Duplo clique alterna canto e curva. ⌥ quebra a alça. Delete apaga o ponto.</p>${tbt([['no-curva', 'Ponto em curva', '<path d="M4 18C8 4 16 4 20 18"/><circle cx="12" cy="7.5" r="2"/>'], ['no-canto', 'Ponto em canto', '<path d="M4 18 12 6l8 12"/><rect x="10" y="4" width="4" height="4"/>'], ['no-apaga', 'Apagar ponto', '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'], ['no-abre', ED.nos.fechado ? 'Abrir caminho' : 'Fechar caminho', '<path d="M5 19a7 7 0 1 1 14 0"/>']])}<button class="btn pri sm" data-ac="no-ok" style="width:100%;margin-top:10px">Pronto (Enter)</button></div>`;
    el.innerHTML = h; return fxLigaProps();
  }
  if (!o) {
    if (!h) h += `<div class="fx-h">Documento</div><div class="pp">${cor('bg', c.backgroundColor, 'Fundo da área')}</div>
      <div class="fx-h">Nova prancheta</div><div class="pp prs">${FX_PRESETS.slice(0, 9).map((p, i) => `<button data-np="${i}"><span>${p[0]}</span><b>${p[1]}×${p[2]}</b></button>`).join('')}</div>
      ${fxEstilosDocHTML()}<div class="fx-h">Arquivo</div><div class="pp"><div class="tbt"><button data-ac="salvaArq">${fxi('<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v6h8V3M8 21v-7h8v7"/>')}<span>Salvar no computador (.mesa)</span></button><button data-ac="abreArq">${fxi('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>')}<span>Abrir arquivo</span></button></div></div>
      <div class="fx-h">Atalhos</div><div class="pp atl"><span><kbd>V</kbd> mover</span><span><kbd>A</kbd> pontos</span><span><kbd>F</kbd> prancheta</span><span><kbd>P</kbd> caneta</span><span><kbd>T</kbd> texto</span><span><kbd>C</kbd> recortar</span><span><kbd>E</kbd> borracha</span><span><kbd>W</kbd> varinha</span><span><kbd>espaço</kbd> mão</span><span><kbd>⌥</kbd> distâncias</span><span><kbd>⌘D</kbd> duplicar</span><span><kbd>⌘G</kbd> agrupar</span><span><kbd>⌥⌘G</kbd> prancheta</span><span><kbd>⌥⌘M</kbd> máscara</span><span><kbd>⇧1</kbd> ver tudo</span><span><kbd>⇧2</kbd> ver seleção</span><span><kbd>1–0</kbd> opacidade</span><span><kbd>⌘E</kbd> exportar</span><span><kbd>⌘R</kbd> réguas</span><span><kbd>⌘;</kbd> guias</span><span><kbd>⌘J</kbd> duplicar</span><span><kbd>⌘7</kbd> máscara</span><span><kbd>⌘8</kbd> unir</span><span><kbd>⇧⌘O</kbd> contornos</span><span><kbd>X</kbd> troca cor/borda</span><span><kbd>Z</kbd> lupa</span><span><kbd>Tab</kbd> esconde painéis</span><span><kbd>[ ]</kbd> pincel</span></div><p class="mut2 small" style="padding:0 12px">Arraste da régua para criar uma linha-guia. Arraste a guia de volta para a régua para apagar.</p>`;
    el.innerHTML = h; return fxLigaProps();
  }
  const multi = o.type === 'activeSelection'; const tipo = o.isFrame ? 'frame' : o.type; const objs = multi ? o.getObjects() : [o];
  const temFill = !['line', 'image', 'video', 'activeSelection', 'group'].includes(o.type) && !(o.type === 'path' && !o.fill && !o.grad);
  const vetoriais = objs.filter(x => fxEhVetor(x) && !x.isFrame);
  h += `<div class="fx-h">${multi ? objs.length + ' selecionados' : (TIPO[tipo] || ['Objeto'])[0]}${o.nome && !multi ? ` <span class="mut2">· ${esc(o.nome)}</span>` : ''}</div>
  <div class="pp">${btns([['al-esq', 'Alinhar à esquerda', '<path d="M4 3v18M8 7h12v4H8zM8 14h7v4H8z"/>'], ['al-cen', 'Centralizar na horizontal', '<path d="M12 3v18M6 7h12v4H6zM8.5 14h7v4h-7z"/>'], ['al-dir', 'Alinhar à direita', '<path d="M20 3v18M4 7h12v4H4zM9 14h7v4H9z"/>'], ['al-top', 'Alinhar ao topo', '<path d="M3 4h18M7 8h4v12H7zM14 8h4v7h-4z"/>'], ['al-mei', 'Centralizar na vertical', '<path d="M3 12h18M7 6h4v12H7zM14 8.5h4v7h-4z"/>'], ['al-bai', 'Alinhar embaixo', '<path d="M3 20h18M7 4h4v12H7zM14 9h4v7h-4z"/>']].concat(objs.length > 2 ? [['dist-h', 'Distribuir na horizontal', '<path d="M4 4v16M20 4v16M9 8h6v8H9z"/>'], ['dist-v', 'Distribuir na vertical', '<path d="M4 4h16M4 20h16M8 9h8v6H8z"/>']] : []))}
  <div class="g4"><label><span>X</span><input class="in" data-p="left" value="${num(o.left)}"></label><label><span>Y</span><input class="in" data-p="top" value="${num(o.top)}"></label><label><span>L</span><input class="in" data-p="w" value="${num(o.getScaledWidth())}"></label><label><span>A</span><input class="in" data-p="h" value="${num(o.getScaledHeight())}"></label></div>
  ${o.isFrame ? '' : `<div class="g4"><label><span>Ângulo</span><input class="in" data-p="angle" value="${num(o.angle)}"></label>${o.type === 'rect' ? `<label><span>Cantos</span><input class="in" data-p="rx" value="${num(o.rx)}"></label>` : '<span></span>'}<span></span>${btns([['girar90', 'Girar 90°', '<path d="M20 12a8 8 0 1 1-3-6.3M20 4v5h-5"/>']], 'style="margin:0;align-self:end"')}</div>`}
  ${sl('opacity', num(o.opacity * 100), 0, 100, 1, 'Opacidade', '%')}
  ${o.isFrame || multi ? '' : `<label class="pc"><span>Mesclagem</span><select class="in" data-p="globalCompositeOperation">${FX_MODOS.map(([v, n]) => `<option value="${v}" ${(o.globalCompositeOperation || 'source-over') === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`}</div>`;
  if (o.isFrame) h += `<div class="fx-h">Prancheta</div><div class="pp"><label class="pc"><span>Nome</span><input class="in" data-p="nome" value="${esc(o.nome || '')}"></label>${cor('fill', typeof o.fill === 'string' ? o.fill : '#FFFFFF', 'Fundo')}${amostras('fill')}<label class="ck"><input type="checkbox" data-clipa ${o.clipa !== false ? 'checked' : ''}> Cortar o que passar da prancheta</label><div class="prs mini">${FX_PRESETS.slice(0, 8).filter(p => !p[3]).map(p => `<button data-rs="${FX_PRESETS.indexOf(p)}">${p[1]}×${p[2]}</button>`).join('')}</div></div>${fxGradeHTML(o)}${fxEfeitosHTML(o)}`;
  if (multi && vetoriais.length >= 2) h += `<div class="fx-h">Combinar formas</div><div class="pp">${tbt([['unir', 'Unir', '<path d="M4 4h10v6h6v10H10v-6H4z"/>'], ['subtrair', 'Subtrair da de baixo', '<path d="M4 4h10v6h-4v4H4z"/><path d="M10 10h10v10H10z" stroke-dasharray="2 2"/>'], ['intersecao', 'Interseção', '<path d="M4 4h10v10H4zM10 10h10v10H10z" stroke-dasharray="2 2"/><path d="M10 10h4v4h-4z" fill="currentColor"/>'], ['excluir', 'Excluir sobreposição', '<path d="M4 4h10v6h-4v4H4zM14 10h6v10H10v-6h4z"/>']])}</div>`;
  if (multi) h += `<div class="fx-h">Juntar</div><div class="pp">${tbt([['mascara', 'Criar máscara com a de baixo', '<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>'], ['agrupar', 'Agrupar (⌘G)', '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/>'], ['envolver', 'Envolver em prancheta (⌥⌘G)', '<path d="M7 3v18M17 3v18M3 7h18M3 17h18"/>']])}</div>`;
  if (!multi && !o.isFrame) {
    if (temFill) {
      const g = o.grad; const tp = g ? g.tipo : (o.fill ? 'solido' : 'nenhum');
      h += `<div class="fx-h">Preenchimento</div><div class="pp"><div class="seg2">${[['solido', 'Sólido'], ['linear', 'Linear'], ['radial', 'Radial'], ['nenhum', 'Nenhum']].map(([k, n]) => `<button data-fill="${k}" class="${tp === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
      if (tp === 'solido') h += cor('fill', typeof o.fill === 'string' ? o.fill : '', fxTemSelTexto(o) ? 'Cor das letras selecionadas' : 'Cor') + amostras('fill');
      if (tp !== 'nenhum') h += fxEstilosCorHTML('fill');
      if (g) h += cor('g1', g.c1, 'Cor inicial') + cor('g2', g.c2, 'Cor final') + (g.tipo === 'linear' ? sl('gang', g.ang || 0, 0, 360, 1, 'Ângulo', '°') : '') + amostras('g1');
      h += `</div>`;
    }
    if (o.type !== 'image' && o.type !== 'video' && o.type !== 'group') {
      const tr = o.strokeDashArray ? (o.strokeDashArray[0] <= (o.strokeWidth || 1) ? 'pont' : 'trac') : 'sol';
      h += `<div class="fx-h">Borda</div><div class="pp">${cor('stroke', o.stroke, 'Cor')}${sl('strokeWidth', o.stroke ? num(o.strokeWidth, 1) : 0, 0, 80, 0.5, 'Espessura', 'px')}
      ${o.stroke && o.strokeWidth ? `<div class="g4"><label style="grid-column:span 2"><span>Traço</span><select class="in" data-tr="dash"><option value="sol" ${tr === 'sol' ? 'selected' : ''}>Contínuo</option><option value="trac" ${tr === 'trac' ? 'selected' : ''}>Tracejado</option><option value="pont" ${tr === 'pont' ? 'selected' : ''}>Pontilhado</option></select></label><label style="grid-column:span 2"><span>Pontas</span><select class="in" data-tr="cap">${[['butt', 'Retas'], ['round', 'Redondas'], ['square', 'Quadradas']].map(([v, n]) => `<option value="${v}" ${o.strokeLineCap === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label style="grid-column:span 2"><span>Cantos</span><select class="in" data-tr="join">${[['miter', 'Vivos'], ['round', 'Redondos'], ['bevel', 'Chanfrados']].map(([v, n]) => `<option value="${v}" ${o.strokeLineJoin === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label style="grid-column:span 2;justify-content:flex-end"><span></span><span class="ck" style="margin:0"><input type="checkbox" data-tr="uni" ${o.strokeUniform ? 'checked' : ''}> Fixa ao escalar</span></label></div>` : ''}</div>`;
    }
    if (o.type === 'textbox') h += `<div class="fx-h">Texto</div><div class="pp">${fxFonteCampo(o)}
      <div class="g4"><label><span>Tamanho</span><input class="in" data-p="fontSize" value="${num(o.fontSize * (o.scaleY || 1))}"></label><label style="grid-column:span 2"><span>Peso</span><select class="in" data-p="fontWeight">${[[100, 'Thin'], [200, 'Extra light'], [300, 'Light'], [400, 'Regular'], [500, 'Medium'], [600, 'Semibold'], [700, 'Bold'], [800, 'Extra bold'], [900, 'Black']].map(([w, n]) => `<option value="${w}" ${+o.fontWeight === w ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label><span>Letras</span><input class="in" data-p="charSpacing" value="${num(o.charSpacing)}" title="Espaço entre letras"></label></div>
      <div class="g4"><label><span>Linha</span><input class="in" data-p="lineHeight" value="${num(o.lineHeight, 2)}" title="Altura da linha"></label><label style="grid-column:span 3"><span>Alinhamento</span>${btns([['tx-left', 'Esquerda', '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>'], ['tx-center', 'Centro', '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>'], ['tx-right', 'Direita', '<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>'], ['tx-just', 'Justificado', '<path d="M4 6h16M4 10h16M4 14h16M4 18h16"/>']], 'style="margin:0"')}</label></div>
      <div class="fx-sub">Estilo</div>${btns([['tx-it', 'Itálico', '<path d="M10 5h8M6 19h8M14 5l-4 14"/>'], ['tx-ul', 'Sublinhado', '<path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14"/>'], ['tx-st', 'Riscado', '<path d="M5 12h14M8 6.5A4 4 0 0 1 12 4c2.5 0 4 1.3 4 3M16 16c0 2.2-1.8 4-4.5 4S7 18.5 7 17"/>'], ['tx-sup', 'Sobrescrito (selecione as letras)', '<path d="M4 19 12 7M4 7l8 12M16 9a2 2 0 1 1 4 0c0 1.5-4 3-4 4h4"/>'], ['tx-sub', 'Subscrito (selecione as letras)', '<path d="M4 5l8 12M4 17 12 5M16 15a2 2 0 1 1 4 0c0 1.5-4 3-4 4h4"/>']], 'style="margin:0"')}
      <div class="fx-sub">Maiúsculas e minúsculas</div><div class="seg2" style="margin-top:0"><button data-ac="tx-up" title="TUDO MAIÚSCULO">AA</button><button data-ac="tx-low" title="tudo minúsculo">aa</button><button data-ac="tx-tit" title="Primeira Maiúscula">Aa</button></div>
      ${fxTextoExtrasHTML(o)}
      <div class="tbt" style="margin-top:10px"><button data-ac="curvas" title="⇧⌘O">${fxi('<path d="M4 18C8 4 16 20 20 6"/><circle cx="4" cy="18" r="1.6"/><circle cx="20" cy="6" r="1.6"/>')}<span>Converter texto em curvas</span></button></div></div>`;
    if (vetoriais.length && o.type !== 'textbox') h += `<div class="fx-h">Vetor</div><div class="pp">${tbt([['pontos', 'Editar pontos (Enter)', '<path d="M4 18C8 4 16 20 20 6"/><rect x="2.5" y="16.5" width="3" height="3"/><rect x="18.5" y="4.5" width="3" height="3"/>']].concat(o.type !== 'path' ? [['curvas', 'Converter em vetor', '<path d="M4 18C8 4 16 20 20 6"/>']] : []))}</div>`;
    if (o.type === 'group') h += fxGrupoTracoHTML(o);
    if (o.type === 'video') h += fxVideoHTML(o);
    if (o.clipPath && o.mascara) h += `<div class="fx-h">Máscara</div><div class="pp">${tbt([['soltaMascara', 'Soltar máscara', '<circle cx="8" cy="12" r="5"/><circle cx="16" cy="12" r="5" stroke-dasharray="2 2"/>']])}</div>`;
    if (o.type === 'image') {
      const a = o.ajustes || {};
      h += `<div class="fx-h">Editar imagem</div><div class="pp">${tbt([['recortar', 'Recortar (C)', '<path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14"/>'], ['iaFundo', 'Remover fundo com IA', '<path d="M18 2.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"/><circle cx="10" cy="12" r="3.5"/><path d="M4 21c1-3.5 3.3-5.5 6-5.5s5 2 6 5.5"/>'], ['iaAssunto', 'Selecionar assunto com IA', '<path d="M18 2.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"/><path d="M4 8V5a1 1 0 0 1 1-1h3M4 16v3a1 1 0 0 0 1 1h3M16 20h3a1 1 0 0 0 1-1v-3"/><circle cx="12" cy="12" r="3"/>'], ['semFundo', 'Remover fundo de cor lisa', '<rect x="3" y="3" width="18" height="18" rx="2" stroke-dasharray="3 2"/><circle cx="12" cy="11" r="3.5"/><path d="M6 21c1-3.5 3.3-5.5 6-5.5s5 2 6 5.5"/>'], ['vetorizar', 'Vetorizar imagem', '<path d="M4 18C8 4 16 20 20 6"/><rect x="2.5" y="16.5" width="3" height="3"/><rect x="18.5" y="4.5" width="3" height="3"/>'], ['achatar', 'Aplicar ajustes nos pixels', '<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>']])}
      <div class="pxt">${[['iarem', 'Remover IA'], ['eraser', 'Borracha'], ['pixbrush', 'Pincel'], ['clone', 'Carimbo'], ['heal', 'Corretivo'], ['blurb', 'Desfocar'], ['dodge', 'Clarear'], ['wand', 'Varinha']].map(([k, n]) => `<button data-tl="${k}">${fxi(FERR.find(f => f[0] === k)[3])}<span>${n}</span></button>`).join('')}</div></div>
      <div class="fx-h">Ajustes</div><div class="pp">${sl('brilho', a.brilho || 0, -100, 100, 1, 'Brilho')}${sl('exposicao', a.exposicao || 0, -100, 100, 1, 'Exposição')}${sl('contraste', a.contraste || 0, -100, 100, 1, 'Contraste')}${sl('saturacao', a.saturacao || 0, -100, 100, 1, 'Saturação')}${sl('vibracao', a.vibracao || 0, -100, 100, 1, 'Vibração')}${sl('temperatura', a.temperatura || 0, -100, 100, 1, 'Temperatura')}${sl('matiz', a.matiz || 0, -180, 180, 1, 'Matiz')}${sl('nitidez', a.nitidez || 0, 0, 100, 1, 'Nitidez')}${sl('desfoque', a.desfoque || 0, 0, 100, 1, 'Desfoque')}${sl('ruido', a.ruido || 0, 0, 300, 5, 'Grão')}${sl('pixel', a.pixel || 0, 0, 40, 1, 'Pixelar')}
      <div class="chips">${[['pb', 'P&B'], ['sepia', 'Sépia'], ['inverter', 'Inverter'], ['vintage', 'Vintage'], ['kodachrome', 'Kodachrome'], ['polaroid', 'Polaroid'], ['tecnicolor', 'Technicolor']].map(([k, n]) => `<button data-fl="${k}" class="${a[k] ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="row" style="margin-top:10px"><button class="btn sm" data-ac="reset-img">Zerar ajustes</button></div></div>`;
    }
    h += fxEfeitosHTML(o);
  }
  h += `<div class="fx-h">Organizar</div><div class="pp">${btns([['frente', 'Trazer para frente (⌥⌘])', '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/>'], ['fundo', 'Enviar para trás (⌥⌘[)', '<rect x="4" y="4" width="12" height="12" rx="2"/><path d="M20 8v10a2 2 0 0 1-2 2H8"/>'], ['duplicar', 'Duplicar (⌘D)', '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'], ['virarH', 'Espelhar na horizontal (⇧H)', '<path d="M12 3v18M8 7l-5 5 5 5M16 7l5 5-5 5"/>'], ['virarV', 'Espelhar na vertical (⇧V)', '<path d="M3 12h18M7 8l5-5 5 5M7 16l5 5 5-5"/>'], [o.type === 'group' ? 'desagrupar' : 'travar', o.type === 'group' ? 'Desagrupar (⇧⌘G)' : 'Travar (⇧⌘L)', o.type === 'group' ? '<rect x="3" y="3" width="8" height="8" rx="1" stroke-dasharray="2 2"/><rect x="13" y="13" width="8" height="8" rx="1"/>' : '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'], ['apagar', 'Apagar', '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>']])}</div>`;
  h += `<div class="fx-h">Exportar</div><div class="pp"><div class="g4"><label style="grid-column:span 2"><span>Formato</span><select class="in" id="qxf"><option value="png">PNG</option><option value="jpeg">JPG</option><option value="svg">SVG</option><option value="pdf">PDF</option><option value="pdfv">PDF vetorial</option><option value="ai">AI (Illustrator)</option>${o.isFrame ? '<option value="psd">PSD (camadas)</option>' : ''}</select></label><label style="grid-column:span 2"><span>Tamanho</span><select class="in" id="qxm"><option value="1">1x</option><option value="2" selected>2x</option><option value="3">3x</option><option value="4">4x</option></select></label></div><button class="btn sm" data-ac="qexp" style="width:100%;margin-top:8px">${ic('down')}Exportar ${o.isFrame ? esc(o.nome || 'prancheta') : multi ? 'seleção' : 'este objeto'}</button></div>`;
  el.innerHTML = h; fxLigaProps();
}
function fxHex(v) { try { return v && typeof v === 'string' ? '#' + new fabric.Color(v).toHex() : '#000000'; } catch (e) { return '#000000'; } }
function fxGradiente(o) {
  const g = o.grad; if (!g) return; let coords;
  if (g.tipo === 'linear') { const a = (g.ang || 0) * Math.PI / 180, dx = Math.cos(a) / 2, dy = Math.sin(a) / 2; coords = { x1: .5 - dx, y1: .5 - dy, x2: .5 + dx, y2: .5 + dy }; }
  else coords = { x1: .5, y1: .5, r1: 0, x2: .5, y2: .5, r2: .5 };
  o.set('fill', new fabric.Gradient({ type: g.tipo, gradientUnits: 'percentage', coords, colorStops: [{ offset: 0, color: g.c1 }, { offset: 1, color: g.c2 }] })); o.dirty = true;
}
function fxLigaProps() {
  const c = ED.canvas; const o = c.getActiveObject(); const fim = () => { c.requestRenderAll(); fxSalva(); };
  const alvos = () => o ? (o.type === 'activeSelection' ? o.getObjects() : [o]) : [];
  const aplicaCor = (k, v) => {
    if (k === 'bg') { c.setBackgroundColor(v || '#1B1B1B', () => c.requestRenderAll()); return fxSalva(); }
    if (k === 'pincelcor') { ED.cor = v; if (c.freeDrawingBrush) c.freeDrawingBrush.color = v; return; }
    if (!o) return;
    if (k === 'g1' || k === 'g2') { o.grad = { ...o.grad, ['c' + k[1]]: v }; fxGradiente(o); return fim(); }
    if (fxTemSelTexto(o) && (k === 'fill' || k === 'stroke')) { fxTextoAplica(o, { [k]: v }); return fxSalva(); }
    alvos().forEach(x => { if (k === 'fill') x.grad = null; x.set(k, v); }); if (k === 'stroke' && v && !o.strokeWidth) o.set('strokeWidth', 2); fim();
  };
  $$('[data-c]').forEach(i => { i.oninput = () => { aplicaCor(i.dataset.c, i.value); const t = $(`[data-ch="${i.dataset.c}"]`); if (t) t.value = i.value.toUpperCase(); }; i.onchange = () => { fxHist(); if (i.dataset.c === 'stroke') fxProps(); }; });
  $$('[data-ch]').forEach(i => i.onchange = () => { let v = i.value.trim(); if (/^nenhum$/i.test(v) || !v) v = ''; else if (!v.startsWith('#') && /^[0-9a-f]{3,8}$/i.test(v)) v = '#' + v; aplicaCor(i.dataset.ch, v || null); fxHist(); fxProps(); });
  $$('[data-gota]').forEach(b => b.onclick = () => fxContaGotas(b.dataset.gota));
  $$('[data-sw]').forEach(b => b.onclick = () => { aplicaCor(b.dataset.sw, b.dataset.v); fxHist(); fxProps(); });
  $$('[data-fill]').forEach(b => b.onclick = () => {
    const k = b.dataset.fill; const base = typeof o.fill === 'string' && o.fill ? fxHex(o.fill) : (o.grad ? o.grad.c1 : '#D9D9D9');
    if (k === 'solido') { o.grad = null; o.set('fill', base); } else if (k === 'nenhum') { o.grad = null; o.set('fill', ''); if (!o.stroke) o.set({ stroke: '#EDEDED', strokeWidth: 2 }); }
    else { o.grad = { tipo: k, c1: o.grad ? o.grad.c1 : base, c2: o.grad ? o.grad.c2 : '#111111', ang: o.grad ? o.grad.ang || 0 : 90 }; fxGradiente(o); }
    fim(); fxHist(); fxProps();
  });
  $$('[data-tr]').forEach(i => i.onchange = () => { const k = i.dataset.tr; alvos().forEach(x => { const w = x.strokeWidth || 1; if (k === 'dash') x.set('strokeDashArray', i.value === 'sol' ? null : i.value === 'trac' ? [w * 4, w * 2.5] : [w * .01, w * 2]); if (k === 'dash' && i.value === 'pont') x.set('strokeLineCap', 'round'); if (k === 'cap') x.set('strokeLineCap', i.value); if (k === 'join') x.set('strokeLineJoin', i.value); if (k === 'uni') x.set('strokeUniform', i.checked); x.dirty = true; }); fim(); fxHist(); });
  $$('[data-p]').forEach(i => i.onchange = () => {
    if (!o) return; const k = i.dataset.p; let v = i.value;
    if (k === 'nome') o.nome = v;
    else if (k === 'w') { const n = +v; if (n > 0) o.isFrame || o.type === 'rect' ? o.set({ width: n / o.scaleX }) : o.scaleToWidth(n); }
    else if (k === 'h') { const n = +v; if (n > 0) o.isFrame || o.type === 'rect' ? o.set({ height: n / o.scaleY }) : o.scaleToHeight(n); }
    else if (k === 'left' || k === 'top') { const n = +v, d = n - o[k]; o.set(k, n); if (o.isFrame) fxDentro(o).forEach(x => { x.set(k, x[k] + d); x.setCoords(); }); }
    else if (k === 'angle') o.rotate(+v);
    else if (k === 'rx') o.set({ rx: +v, ry: +v });
    else if (k === 'fontSize' && fxTemSelTexto(o)) fxTextoAplica(o, { fontSize: +v / (o.scaleY || 1) });
    else if (k === 'fontWeight' && fxTemSelTexto(o)) { fxTextoAplica(o, { fontWeight: +v }); }
    else if (k === 'fontSize') o.set({ fontSize: +v / (o.scaleY || 1) });
    else if (k === 'fontFamily') { o.set('fontFamily', v); document.fonts.load(`${o.fontWeight} 40px "${v}"`).then(() => { o.initDimensions && o.initDimensions(); c.requestRenderAll(); }); }
    else if (k === 'fontWeight') { o.set(k, +v); document.fonts.load(`${v} 40px "${o.fontFamily}"`).then(() => { o.initDimensions && o.initDimensions(); c.requestRenderAll(); }); }
    else if (k === 'globalCompositeOperation') { o.set(k, v); o.dirty = true; }
    else o.set(k, isNaN(+v) || v === '' ? v : +v);
    o.setCoords(); fim(); fxHist(); fxCamadas();
  });
  $$('[data-p]').forEach(i => { if (i.tagName === 'INPUT') i.onkeydown = e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const n = (+i.value || 0) + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 10 : 1); i.value = n; i.onchange(); } if (e.key === 'Enter') i.blur(); }; });
  $$('[data-s]').forEach(i => { i.oninput = () => {
    const k = i.dataset.s, v = +i.value; const lb = i.previousElementSibling.querySelector('b'); if (lb) lb.textContent = v + (lb.textContent.match(/[%°px]+$/) || [''])[0];
    if (k.startsWith('opt-')) { const ok = k.slice(4); ED.opt[ok] = ok === 'dureza' ? v / 100 : v; fxCursorPixel(); return; }
    if (k === 'pincel') { ED.pincel = v; if (c.freeDrawingBrush) c.freeDrawingBrush.width = v; return; }
    if (!o) return;
    if (k === 'opacity') alvos().forEach(x => x.set('opacity', v / 100));
    else if (k === 'strokeWidth') { alvos().forEach(x => { x.set('strokeWidth', v); if (x.strokeDashArray) { const pont = x.strokeDashArray[0] < x.strokeDashArray[1] / 2; x.set('strokeDashArray', pont ? [v * .01, v * 2] : [v * 4, v * 2.5]); } }); }
    else if (k === 'gang') { o.grad = { ...o.grad, ang: v }; fxGradiente(o); }
    else if (k === 'sombraop') { const col = new fabric.Color(o.shadow.color); col.setAlpha(v / 100); o.shadow.color = col.toRgba(); o.dirty = true; }
    else if (o.type === 'image') { o.ajustes = { ...(o.ajustes || {}), [k]: v }; clearTimeout(ED.tFiltro); ED.tFiltro = setTimeout(() => fxFiltros(o), 16); }
    c.requestRenderAll();
  }; i.onchange = () => { fxHist(); fxSalva(); if (i.dataset.s === 'opt-lados' || i.dataset.s === 'opt-interno') { } }; });
  $$('[data-opt]').forEach(i => i.onchange = () => { ED.opt[i.dataset.opt] = i.checked; fxProps(); });
  $$('[data-optv]').forEach(b => b.onclick = () => { const [k, v] = b.dataset.optv.split(':'); ED.opt[k] = v; fxProps(); });
  $$('[data-crop]').forEach(b => b.onclick = () => { ED.opt.ratio = b.dataset.crop; fxCropProporcao(); fxProps(); });
  $$('[data-tl]').forEach(b => b.onclick = () => fxFerramenta(b.dataset.tl));
  $$('[data-fl]').forEach(b => b.onclick = () => { o.ajustes = { ...(o.ajustes || {}), [b.dataset.fl]: !(o.ajustes || {})[b.dataset.fl] }; fxFiltros(o); b.classList.toggle('on'); fxHist(); fxSalva(); });
  $$('[data-sh]').forEach(i => i.onchange = () => { o.set('shadow', i.checked ? new fabric.Shadow({ color: 'rgba(0,0,0,0.35)', blur: 24, offsetX: 0, offsetY: 8 }) : null); fim(); fxHist(); fxProps(); });
  $$('[data-shv]').forEach(i => i.oninput = () => { const k = i.dataset.shv; if (k === 'color') { const a = new fabric.Color(o.shadow.color).getAlpha(); const col = new fabric.Color(i.value); col.setAlpha(a); o.shadow.color = col.toRgba(); } else o.shadow[k] = +i.value || 0; o.dirty = true; c.requestRenderAll(); clearTimeout(ED.tSh); ED.tSh = setTimeout(() => { fxHist(); fxSalva(); }, 400); });
  $$('[data-ac]').forEach(b => b.onclick = () => {
    const a = b.dataset.ac;
    if (a === 'reset-img') { o.ajustes = {}; fxFiltros(o); fxHist(); fxSalva(); return fxProps(); }
    if (a === 'qexp') return fxExportaRapido(fxSelecao(), $('#qxf').value, +$('#qxm').value);
    if (a.startsWith('sel-')) return ({ 'sel-ia': fxIaApagaSelecao, 'sel-apaga': fxSelApaga, 'sel-mantem': () => fxSelApaga(true), 'sel-inverte': fxSelInverte, 'sel-limpa': () => { ED.sel = null; c.requestRenderAll(); fxProps(); } })[a]();
    if (a.startsWith('crop-')) return a === 'crop-ok' ? fxCropAplica() : fxCropSai(false);
    if (a.startsWith('no-')) return fxNosAcao(a);
    if (a === 'salvaArq') return fxSalvaArquivo();
    if (a === 'abreArq') return $('#fxabrir').click();
    if (['tx-just', 'tx-sup', 'tx-sub', 'tx-low', 'tx-tit'].includes(a)) return fxTextoAcao(o, a);
    if (fxTemSelTexto(o) && ['tx-it', 'tx-ul', 'tx-st'].includes(a)) { const st = o.getSelectionStyles(o.selectionStart, o.selectionEnd); const k = { 'tx-it': 'fontStyle', 'tx-ul': 'underline', 'tx-st': 'linethrough' }[a]; const atual = st.length && st.every(x => a === 'tx-it' ? x.fontStyle === 'italic' : x[k]); fxTextoAplica(o, { [k]: a === 'tx-it' ? (atual ? 'normal' : 'italic') : !atual }); fxHist(); return fxSalva(); }
    if (a.startsWith('tx-')) { const m = { 'tx-left': ['textAlign', 'left'], 'tx-center': ['textAlign', 'center'], 'tx-right': ['textAlign', 'right'] }[a]; if (m) o.set(m[0], m[1]); if (a === 'tx-up') { o.__orig = o.__orig || o.text; o.set('text', o.text === o.text.toUpperCase() && o.__orig ? o.__orig : o.text.toUpperCase()); } if (a === 'tx-it') o.set('fontStyle', o.fontStyle === 'italic' ? 'normal' : 'italic'); if (a === 'tx-ul') o.set('underline', !o.underline); if (a === 'tx-st') o.set('linethrough', !o.linethrough); fim(); return fxHist(); }
    fxAcao(a);
  });
  $$('[data-np]').forEach(b => b.onclick = () => { const p = FX_PRESETS[+b.dataset.np]; const fs = fxFrames(); const x = fs.length ? Math.max(...fs.map(f => f.left + f.getScaledWidth())) + 80 : 0; const n = p[3] || 1; let ultimo; for (let k = 0; k < n; k++) { const f = fxNovoFrame(p[3] ? `${p[0].split(' (')[0]} ${k + 1}` : p[0], x + k * (p[1] + 80), fs.length ? fs[0].top : 0, p[1], p[2]); c.add(f); f.sendToBack(); ultimo = f; } fxEnquadra(fxLimites(c.getObjects()), true); });
  $$('[data-rs]').forEach(b => b.onclick = () => { const p = FX_PRESETS[+b.dataset.rs]; o.set({ width: p[1], height: p[2], scaleX: 1, scaleY: 1 }); o.setCoords(); fim(); fxHist(); fxProps(); });
  fxLigaEstilos(o);
  if (o && o.type === 'textbox') fxLigaTexto(o);
  if (o && o.isFrame) { fxLigaGrade(o); $$('[data-clipa]').forEach(i => i.onchange = () => { o.clipa = i.checked; c.requestRenderAll(); fxHist(); fxSalva(); }); }
  if (o && o.type !== 'activeSelection') fxLigaEfeitos(o);
  if (o && o.type === 'video') fxLigaVideo(o);
  if (o && o.type === 'group') fxLigaGrupoTraco(o);
}
function fxFiltros(o) {
  const F = fabric.Image.filters, a = o.ajustes || {}, f = [];
  if (a.exposicao) f.push(new F.Gamma({ gamma: [Math.pow(2, a.exposicao / 70), Math.pow(2, a.exposicao / 70), Math.pow(2, a.exposicao / 70)] }));
  if (a.brilho) f.push(new F.Brightness({ brightness: a.brilho / 200 })); if (a.contraste) f.push(new F.Contrast({ contrast: a.contraste / 150 }));
  if (a.saturacao) f.push(new F.Saturation({ saturation: a.saturacao / 100 })); if (a.vibracao) f.push(new F.Vibrance({ vibrance: a.vibracao / 100 }));
  if (a.temperatura) { const k = a.temperatura / 100 * 0.12; f.push(new F.ColorMatrix({ matrix: [1, 0, 0, 0, k, 0, 1, 0, 0, k * 0.25, 0, 0, 1, 0, -k, 0, 0, 0, 1, 0] })); }
  if (a.matiz) f.push(new F.HueRotation({ rotation: a.matiz / 180 }));
  if (a.nitidez) { const s = a.nitidez / 50; f.push(new F.Convolute({ matrix: [0, -s, 0, -s, 1 + 4 * s, -s, 0, -s, 0] })); }
  if (a.desfoque) f.push(new F.Blur({ blur: a.desfoque / 200 })); if (a.ruido) f.push(new F.Noise({ noise: a.ruido })); if (a.pixel) f.push(new F.Pixelate({ blocksize: a.pixel }));
  if (a.pb) f.push(new F.Grayscale()); if (a.sepia) f.push(new F.Sepia()); if (a.inverter) f.push(new F.Invert()); if (a.vintage) f.push(new F.Vintage());
  if (a.kodachrome) f.push(new F.Kodachrome()); if (a.polaroid) f.push(new F.Polaroid()); if (a.tecnicolor) f.push(new F.Technicolor());
  o.filters = f; o.applyFilters(); o.dirty = true; ED.canvas.requestRenderAll();
}

/* ---------- exportar ---------- */
function fxRender(b, mult, formato, q, so) {
  const c = ED.canvas; const v = c.viewportTransform.slice(); const at = c.getActiveObject(); ED.exportando = true;
  c.discardActiveObject(); c.setViewportTransform([1, 0, 0, 1, 0, 0]); const bg = c.backgroundColor; if (formato === 'png') c.backgroundColor = null;
  let ocultos = []; if (so) { ocultos = c.getObjects().filter(o => !so.includes(o) && o.visible !== false); ocultos.forEach(o => o.visible = false); }
  const url = c.toDataURL({ format: formato, quality: q || .95, left: b.left, top: b.top, width: b.width, height: b.height, multiplier: mult });
  ocultos.forEach(o => o.visible = true);
  c.backgroundColor = bg; c.setViewportTransform(v); ED.exportando = false; if (at) c.setActiveObject(at); c.requestRenderAll(); return url;
}
const fxNomeArq = s => (s || 'design').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'design';
const fxBaixa = (href, n) => { const a = document.createElement('a'); a.href = href; a.download = n; document.body.appendChild(a); a.click(); a.remove(); };
function fxExportaRapido(sel, fmt, mult) {
  if (!sel.length) return; const nome = fxNomeArq(sel.length === 1 ? sel[0].nome || ED.it.titulo : ED.it.titulo);
  if (sel.length === 1 && sel[0].isFrame) return fxGera([fxCaixa(sel[0])], fmt, mult, nome, null, sel);
  const b = fxLimites(sel); fxGera([b], fmt, mult, nome, sel);
}
async function fxGera(caixas, fmt, mult, nome, so, frames) {
  const c = ED.canvas;
  try {
    if (fmt === 'psd') { await fxLib('psd'); (frames || []).forEach((f, i) => setTimeout(() => fxExportaPSD(f, nome + (frames.length > 1 ? '-' + (i + 1) : '')), i * 300)); return toast('PSD gerado com uma camada por objeto.'); }
    if (fmt === 'ai' || fmt === 'pdfv') { toast('Gerando arquivo vetorial...'); await fxExportaVetorPDF(caixas, nome, fmt === 'ai' ? 'ai' : 'pdf', so); return toast('Exportado. Abre no Illustrator com tudo editável.'); }
    if (fmt === 'pdf') {
      await fxLib('pdf'); const { jsPDF } = window.jspdf; let pdf;
      caixas.forEach(b => { const w = b.width, h = b.height, o = w > h ? 'l' : 'p'; if (!pdf) pdf = new jsPDF({ unit: 'px', format: [w, h], orientation: o, hotfixes: ['px_scaling'] }); else pdf.addPage([w, h], o); pdf.addImage(fxRender(b, Math.max(1, mult), 'jpeg', .92, so), 'JPEG', 0, 0, w, h); });
      pdf.save(nome + '.pdf');
    } else if (fmt === 'svg') {
      caixas.forEach((b, i) => { const at = c.getActiveObject(); c.discardActiveObject(); let ocultos = []; if (so) { ocultos = c.getObjects().filter(o => !so.includes(o) && o.visible !== false); ocultos.forEach(o => o.visible = false); } const svg = c.toSVG({ viewBox: { x: b.left, y: b.top, width: b.width, height: b.height }, width: b.width, height: b.height }); ocultos.forEach(o => o.visible = true); if (at) c.setActiveObject(at); fxBaixa(URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })), `${nome}${caixas.length > 1 ? '-' + (i + 1) : ''}.svg`); });
    } else caixas.forEach((b, i) => setTimeout(() => fxBaixa(fxRender(b, mult, fmt, .95, so), `${nome}${caixas.length > 1 ? '-' + (i + 1) : ''}.${fmt === 'jpeg' ? 'jpg' : 'png'}`), i * 250));
    toast('Exportado.');
  } catch (e) { toast('Não consegui exportar: ' + e.message); }
}
function fxExportar(sel) {
  const fs = sel || fxFrames(); const nome = fxNomeArq(ED.it.titulo);
  const alvo = fs.length ? fs : [{ __livre: true }];
  modal(`<h2>Exportar</h2><p class="sub">${fs.length ? fs.length + ' prancheta' + (fs.length > 1 ? 's' : '') : 'Tudo que está na área (sem prancheta)'}</p>
  ${fs.length > 1 ? `<div class="exl">${fs.map((f, i) => `<label><input type="checkbox" name="f${i}" checked> ${esc(f.nome || 'Prancheta ' + (i + 1))}</label>`).join('')}</div>` : ''}
  <div class="two"><label class="f"><span>Formato</span><select class="in" name="fmt"><option value="png">PNG</option><option value="jpeg">JPG</option><option value="svg">SVG (vetor)</option><option value="pdf">PDF imagem${fs.length > 1 ? ' (uma página por prancheta)' : ''}</option><option value="pdfv">PDF vetorial (para gráfica)</option><option value="ai">AI (Illustrator, vetorial)</option>${fs.length ? '<option value="psd">PSD com camadas (Photoshop)</option>' : ''}<option value="mesa">Arquivo da Mesa (.mesa, todas as páginas)</option></select></label><label class="f"><span>Tamanho</span><select class="in" name="mult"><option value="1">1x</option><option value="2">2x</option><option value="3">3x</option><option value="0.5">0,5x</option></select></label></div>
  <div class="acts"><button class="btn" data-x>Cancelar</button><button class="btn pri">${ic('down')}Baixar</button></div>`, async d => {
    const escolhidas = alvo.filter((f, i) => fs.length <= 1 || d['f' + i]); if (!escolhidas.length) return toast('Escolha pelo menos uma.');
    const caixas = escolhidas.map(f => f.__livre ? fxLimites(ED.canvas.getObjects()) : fxCaixa(f));
    fecha(); if (d.fmt === 'mesa') return fxSalvaArquivo(); fxGera(caixas, d.fmt, +d.mult, nome, null, escolhidas.filter(f => !f.__livre));
  });
}
