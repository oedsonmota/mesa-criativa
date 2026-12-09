/* Mesa Criativa · Canvas: páginas, estilos salvos (cor, texto, efeito, grade), grade de layout, prancheta que corta o conteúdo,
   efeitos (várias sombras, brilho, desfoque), fontes do Google e próprias, estilo por letra, ícones (Lucide, ISC), vídeo e arquivo .mesa. */

FX_EXTRA.icones = FX_CDN + 'lucide-static@1.89.0/icon-nodes.json';
FX_EXTRA.tags = FX_CDN + 'lucide-static@1.89.0/tags.json';
FX_PROPS.push('grade', 'clipa', 'efeitos', 'videoSrc', 'loop', 'mudo');

/* ---------- efeitos e prancheta que corta o conteúdo (aplicados na hora de desenhar) ---------- */
function fxPatches() {
  if (fabric.__mesa) return; fabric.__mesa = true;
  const r0 = fabric.Object.prototype.render;
  fabric.Object.prototype.render = function (ctx) {
    const filtro = fxFiltroCss(this, ctx); const fr = fxFrameDono(this);
    if (!filtro && !fr) return r0.call(this, ctx);
    ctx.save();
    if (fr) { ctx.beginPath(); ctx.rect(fr.left, fr.top, fr.width * fr.scaleX, fr.height * fr.scaleY); ctx.clip(); }
    if (filtro) ctx.filter = filtro;
    r0.call(this, ctx); ctx.restore();
  };
  /* vídeo dentro da tela */
  fabric.Video = fabric.util.createClass(fabric.Image, {
    type: 'video', objectCaching: false,
    initialize(el, o) { this.callSuper('initialize', el, o); this.videoSrc = (o && o.videoSrc) || el.currentSrc || el.src; },
    getSrc() { return this.videoSrc; },
    toObject(p) { const o = this.callSuper('toObject', p); o.src = this.videoSrc; o.videoSrc = this.videoSrc; o.filters = []; return o; }
  });
  fabric.Video.fromObject = (obj, cb) => { fxCriaVideoEl(obj.videoSrc || obj.src, obj.loop !== false, obj.mudo !== false).then(el => { const o = { ...obj }; delete o.filters; delete o.resizeFilter; const v = new fabric.Video(el, o); v.set({ width: obj.width, height: obj.height }); cb(v); fxVideoLoop(); }).catch(() => cb(null)); };
}
function fxFiltroCss(o, ctx) {
  const ef = (o.efeitos || []).filter(e => e.on !== false); if (!ef.length || (ED && ED.exportandoSVG)) return '';
  const m = ctx.getTransform(); const s = Math.hypot(m.a, m.b) || 1; const p = [];
  ef.forEach(e => {
    if (e.t === 'sombra') p.push(`drop-shadow(${(e.x || 0) * s}px ${(e.y || 0) * s}px ${(e.b || 0) * s / 2}px ${e.cor || 'rgba(0,0,0,.3)'})`);
    if (e.t === 'brilho') p.push(`drop-shadow(0px 0px ${(e.b || 0) * s / 2}px ${e.cor || '#FF6A2B'})`);
    if (e.t === 'desfoque') p.push(`blur(${(e.b || 0) * s / 2}px)`);
  });
  return p.join(' ');
}
function fxFrameDono(o) {
  if (!ED || o.isFrame || o.__tmp || !o.canvas || (o.group && o.group.type !== 'activeSelection')) return null;
  const c = fabric.util.transformPoint({ x: 0, y: 0 }, o.calcTransformMatrix());
  const fs = o.canvas._objects; for (let i = fs.length - 1; i >= 0; i--) { const f = fs[i]; if (!f.isFrame || f.clipa === false || f.visible === false) continue; if (c.x >= f.left && c.x <= f.left + f.width * f.scaleX && c.y >= f.top && c.y <= f.top + f.height * f.scaleY) return f; }
  return null;
}

/* ---------- páginas ---------- */
function fxPaginasIni(it) {
  const d = it.dados || {};
  ED.paginas = Array.isArray(d.paginas) && d.paginas.length ? d.paginas : [{ id: 'p1', nome: 'Página 1', fabric: d.fabric || null, novo: d.novo, notas: d.notas, guias: d.guias || [] }];
  ED.pag = Math.min(d.pagina || 0, ED.paginas.length - 1); ED.guiasFixas = ED.paginas[ED.pag].guias || [];
  return ED.paginas[ED.pag];
}
function fxPaginasGrava() { const p = ED.paginas[ED.pag]; p.fabric = fxJSON(); p.guias = ED.guiasFixas; delete p.novo; delete p.notas; return ED.paginas.map(x => ({ id: x.id, nome: x.nome, fabric: x.fabric, guias: x.guias || [] })); }
function fxPaginas() {
  const el = $('#fxpages'); if (!el || !ED) return;
  el.innerHTML = `<div class="fx-h">Páginas<button class="fxmini" data-pg-novo title="Nova página">${fxi('<path d="M12 5v14M5 12h14"/>')}</button></div>` + ED.paginas.map((p, i) => `<div class="pg ${i === ED.pag ? 'on' : ''}" data-pg="${i}">${i === ED.pag ? fxi('<path d="M5 12l4 4 10-10"/>') : '<i></i>'}<span>${esc(p.nome)}</span>${ED.paginas.length > 1 ? `<button data-pg-x="${i}" title="Apagar página">${fxi('<path d="M6 6l12 12M18 6 6 18"/>')}</button>` : ''}</div>`).join('');
  $$('[data-pg]').forEach(r => { r.onclick = e => { if (e.target.closest('button')) return; fxPaginaVai(+r.dataset.pg); }; r.ondblclick = () => { const sp = r.querySelector('span'); sp.contentEditable = true; sp.focus(); document.getSelection().selectAllChildren(sp); const fim = () => { sp.contentEditable = false; ED.paginas[+r.dataset.pg].nome = sp.textContent.trim() || 'Página'; fxSalva(); fxPaginas(); }; sp.onblur = fim; sp.onkeydown = ev => { ev.stopPropagation(); if (ev.key === 'Enter' || ev.key === 'Escape') { ev.preventDefault(); sp.blur(); } }; }; });
  $$('[data-pg-x]').forEach(b => b.onclick = () => { const i = +b.dataset.pgX; if (!confirm(`Apagar a página "${ED.paginas[i].nome}"?`)) return; fxPaginasGrava(); ED.paginas.splice(i, 1); const nv = Math.max(0, Math.min(ED.pag > i ? ED.pag - 1 : ED.pag, ED.paginas.length - 1)); ED.pag = -1; fxPaginaVai(nv, true); });
  const nb = $('[data-pg-novo]'); if (nb) nb.onclick = () => { fxPaginasGrava(); ED.paginas.push({ id: 'p' + Date.now(), nome: 'Página ' + (ED.paginas.length + 1), fabric: null, guias: [] }); fxPaginaVai(ED.paginas.length - 1, true); };
}
function fxPaginaVai(i, jaGravou) {
  if (!ED || i === ED.pag) return; const c = ED.canvas;
  if (!jaGravou && ED.pag >= 0) fxPaginasGrava();
  if (ED.nos) fxNosSai(true); if (ED.crop) fxCropSai(false); ED.sel = null;
  ED.pag = i; const p = ED.paginas[i]; ED.guiasFixas = p.guias || [];
  ED.restaurando = true; c.discardActiveObject(); c.clear();
  const fim = () => { fxPosCarga(); if (!c.backgroundColor) c.setBackgroundColor('#1B1B1B'); c.renderAll(); ED.restaurando = false; ED.hist = []; ED.fut = []; fxHist(true); fxFerramenta(ED.tool === 'crop' || ED.tool === 'direct' ? 'select' : ED.tool, true); fxCamadas(); fxProps(); fxPaginas(); fxZoomFit(); fxSalva(); fxVideoLoop(); };
  if (p.fabric) c.loadFromJSON(p.fabric, fim); else { c.setBackgroundColor('#1B1B1B'); fim(); }
}

/* ---------- estilos salvos (ficam na conta: valem para todos os designs) ---------- */
function fxEstilos() { const cfg = itens('config').find(i => i.titulo === 'estilos'); return (cfg && cfg.dados) || {}; }
async function fxEstilosSalva(muda) {
  let cfg = itens('config').find(i => i.titulo === 'estilos');
  if (!cfg) { cfg = await criaItem({ tipo: 'config', titulo: 'estilos', dados: {} }); if (!cfg) return; }
  cfg.dados = { cores: [], textos: [], efeitos: [], grades: [], fontes: [], ...cfg.dados }; muda(cfg.dados); salvaItem(cfg, true); fxProps();
}
function fxEstilosCorHTML(k) {
  const cs = fxEstilos().cores || [];
  return `<div class="est"><span>Estilos de cor</span><div class="sws">${cs.map((x, i) => `<button data-estc="${i}" data-k="${k}" style="background:${x.grad ? `linear-gradient(${(x.grad.ang || 0) + 90}deg,${x.grad.c1},${x.grad.c2})` : x.v}" title="${esc(x.nome)}"></button>`).join('')}<button class="add" data-estc-novo="${k}" title="Salvar a cor atual como estilo">+</button></div></div>`;
}
function fxEstiloSel(tipo, titulo) {
  const l = fxEstilos()[tipo] || [];
  return `<div class="est-row"><select class="in" data-est-ap="${tipo}"><option value="">${titulo}</option>${l.map((x, i) => `<option value="${i}">${esc(x.nome)}</option>`).join('')}</select><button class="btn sm" data-est-novo="${tipo}" title="Salvar como estilo">${fxi('<path d="M12 5v14M5 12h14"/>')}</button></div>`;
}
function fxEstilosDocHTML() {
  const e = fxEstilos(); const blocos = [['cores', 'Cores'], ['textos', 'Textos'], ['efeitos', 'Efeitos'], ['grades', 'Grades']].filter(([k]) => (e[k] || []).length);
  if (!blocos.length) return `<div class="fx-h">Estilos</div><div class="pp"><p class="mut2 small" style="margin:0">Salve cores, textos, efeitos e grades pelo botão + de cada seção. Eles ficam disponíveis em todos os seus designs.</p></div>`;
  return `<div class="fx-h">Estilos da conta</div><div class="pp">${blocos.map(([k, n]) => `<div class="estl"><b>${n}</b>${e[k].map((x, i) => `<span>${k === 'cores' ? `<i style="background:${x.grad ? x.grad.c1 : x.v}"></i>` : ''}${esc(x.nome)}<button data-est-x="${k}:${i}" title="Apagar">×</button></span>`).join('')}</div>`).join('')}</div>`;
}
function fxLigaEstilos(o) {
  const c = ED.canvas;
  $$('[data-estc]').forEach(b => b.onclick = () => { const x = fxEstilos().cores[+b.dataset.estc]; if (!x) return; const k = b.dataset.k; if (!o) { ED.cor = x.v; return toast('Cor no pincel.'); } fxSelecao().forEach(ob => { if (k === 'fill' && x.grad) { ob.grad = { ...x.grad }; fxGradiente(ob); } else { if (k === 'fill') ob.grad = null; ob.set(k, x.v); } }); c.requestRenderAll(); fxHist(); fxSalva(); fxProps(); });
  $$('[data-estc-novo]').forEach(b => b.onclick = () => { if (!o) return; const k = b.dataset.estcNovo; const v = o[k]; const nome = prompt('Nome do estilo de cor:', o.grad && k === 'fill' ? 'Gradiente' : fxHex(v).toUpperCase()); if (!nome) return; fxEstilosSalva(d => d.cores.push(o.grad && k === 'fill' ? { nome, grad: { ...o.grad } } : { nome, v: fxHex(v) })); });
  $$('[data-est-novo]').forEach(b => b.onclick = () => {
    if (!o) return; const t = b.dataset.estNovo; const nome = prompt('Nome do estilo:', t === 'textos' ? `${o.fontFamily} ${Math.round(o.fontSize * o.scaleY)}` : t === 'efeitos' ? 'Sombra suave' : 'Grade 12 colunas'); if (!nome) return;
    if (t === 'textos') fxEstilosSalva(d => d.textos.push({ nome, p: { fontFamily: o.fontFamily, fontSize: Math.round(o.fontSize * o.scaleY), fontWeight: o.fontWeight, fontStyle: o.fontStyle, lineHeight: o.lineHeight, charSpacing: o.charSpacing, underline: o.underline, linethrough: o.linethrough, textAlign: o.textAlign, fill: typeof o.fill === 'string' ? o.fill : '#111111' } }));
    if (t === 'efeitos') fxEstilosSalva(d => d.efeitos.push({ nome, efeitos: JSON.parse(JSON.stringify(o.efeitos || [])) }));
    if (t === 'grades') fxEstilosSalva(d => d.grades.push({ nome, grade: { ...(o.grade || {}) } }));
  });
  $$('[data-est-ap]').forEach(s => s.onchange = () => {
    const t = s.dataset.estAp, x = (fxEstilos()[t] || [])[+s.value]; if (!x || !o) return;
    fxSelecao().forEach(ob => { if (t === 'textos' && ob.type === 'textbox') { ob.set({ ...x.p, scaleX: 1, scaleY: 1 }); fxCarregaFonte(x.p.fontFamily).then(() => { ob.initDimensions(); c.requestRenderAll(); }); } if (t === 'efeitos') ob.efeitos = JSON.parse(JSON.stringify(x.efeitos)); if (t === 'grades' && ob.isFrame) ob.grade = { ...x.grade }; ob.dirty = true; });
    c.requestRenderAll(); fxHist(); fxSalva(); fxProps();
  });
  $$('[data-est-x]').forEach(b => b.onclick = () => { const [k, i] = b.dataset.estX.split(':'); fxEstilosSalva(d => d[k].splice(+i, 1)); });
}

/* ---------- grade de layout da prancheta (⌃G mostra/oculta) ---------- */
function fxGradeCols(f) {
  const g = f.grade; if (!g || g.on === false) return null; const W = f.width * f.scaleX, H = f.height * f.scaleY; const n = Math.max(1, g.n || 12), m = g.margem || 0, gt = g.med || 0; const r = [];
  if (g.tipo === 'quadriculado') { const t = Math.max(2, g.tam || 8); return { q: t }; }
  const tot = (g.tipo === 'linhas' ? H : W) - m * 2, w = (tot - gt * (n - 1)) / n; if (w <= 0) return null;
  for (let i = 0; i < n; i++) r.push([m + i * (w + gt), w]); return { eixo: g.tipo === 'linhas' ? 'y' : 'x', faixas: r };
}
function fxGradeDesenhaTudo(ctx, X, Y, z) {
  if (ED.semGrade) return; ctx.save();
  fxFrames().forEach(f => {
    const g = fxGradeCols(f); if (!g || f.visible === false) return; const cor = (f.grade && f.grade.cor) || 'rgba(255,45,120,.10)';
    ctx.save(); ctx.beginPath(); ctx.rect(X(f.left), Y(f.top), f.width * f.scaleX * z, f.height * f.scaleY * z); ctx.clip();
    if (g.q) { if (g.q * z < 4) { ctx.restore(); return; } ctx.strokeStyle = cor.replace(/[\d.]+\)$/, '.35)'); ctx.lineWidth = 1; ctx.beginPath(); for (let x = 0; x <= f.width * f.scaleX; x += g.q) { const p = Math.round(X(f.left + x)) + .5; ctx.moveTo(p, Y(f.top)); ctx.lineTo(p, Y(f.top + f.height * f.scaleY)); } for (let y = 0; y <= f.height * f.scaleY; y += g.q) { const p = Math.round(Y(f.top + y)) + .5; ctx.moveTo(X(f.left), p); ctx.lineTo(X(f.left + f.width * f.scaleX), p); } ctx.stroke(); }
    else { ctx.fillStyle = cor; g.faixas.forEach(([a, w]) => g.eixo === 'x' ? ctx.fillRect(X(f.left + a), Y(f.top), w * z, f.height * f.scaleY * z) : ctx.fillRect(X(f.left), Y(f.top + a), f.width * f.scaleX * z, w * z)); }
    ctx.restore();
  });
  ctx.restore();
}
function fxGradeCandidatos(xs, ys) { if (ED.semGrade) return; fxFrames().forEach(f => { const g = fxGradeCols(f); if (!g || g.q) return; const b = { left: 1e9, top: 1e9, width: -2e9, height: -2e9 }; g.faixas.forEach(([a, w]) => { const l = g.eixo === 'x' ? xs : ys, o = g.eixo === 'x' ? f.left : f.top; l.push({ v: o + a, b }, { v: o + a + w, b }); }); }); }
function fxGradeHTML(f) {
  const g = f.grade || { on: false, tipo: 'colunas', n: 12, med: 20, margem: 40 }; const on = f.grade && f.grade.on !== false;
  return `<div class="fx-h">Grade de layout <label class="ck" style="margin:0 0 0 auto"><input type="checkbox" data-gr="on" ${on ? 'checked' : ''}></label></div>${on ? `<div class="pp"><div class="seg2">${[['colunas', 'Colunas'], ['linhas', 'Linhas'], ['quadriculado', 'Quadriculado']].map(([k, n]) => `<button data-grt="${k}" class="${g.tipo === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    ${g.tipo === 'quadriculado' ? `<div class="g4"><label style="grid-column:span 2"><span>Tamanho</span><input class="in" data-grv="tam" value="${g.tam || 8}"></label></div>` : `<div class="g4"><label><span>Qtd.</span><input class="in" data-grv="n" value="${g.n || 12}"></label><label><span>Entre</span><input class="in" data-grv="med" value="${g.med || 0}"></label><label><span>Margem</span><input class="in" data-grv="margem" value="${g.margem || 0}"></label><label><span>Cor</span><input type="color" class="shc" data-grc value="${fxHex(g.cor || '#FF2D78')}"></label></div>`}
    ${fxEstiloSel('grades', 'Aplicar estilo de grade...')}<p class="mut2 small" style="margin:8px 0 0">⌃G mostra ou oculta. As peças encaixam nas colunas.</p></div>` : '<div class="pp" style="padding-bottom:4px"></div>'}`;
}
function fxLigaGrade(f) {
  const c = ED.canvas; const fim = () => { c.requestRenderAll(); fxHist(); fxSalva(); fxProps(); };
  $$('[data-gr]').forEach(i => i.onchange = () => { f.grade = { tipo: 'colunas', n: 12, med: 20, margem: 40, ...(f.grade || {}), on: i.checked }; fim(); });
  $$('[data-grt]').forEach(b => b.onclick = () => { f.grade = { ...f.grade, tipo: b.dataset.grt }; if (b.dataset.grt === 'linhas' && !f.grade.n) f.grade.n = 6; fim(); });
  $$('[data-grv]').forEach(i => i.onchange = () => { f.grade = { ...f.grade, [i.dataset.grv]: Math.max(0, +i.value || 0) }; fim(); });
  $$('[data-grc]').forEach(i => i.oninput = () => { const k = new fabric.Color(i.value); k.setAlpha(.12); f.grade = { ...f.grade, cor: k.toRgba() }; c.requestRenderAll(); clearTimeout(ED.tGr); ED.tGr = setTimeout(() => { fxHist(); fxSalva(); }, 400); });
}

/* ---------- efeitos ---------- */
const FX_EF_NOME = { sombra: 'Sombra', brilho: 'Brilho externo', desfoque: 'Desfoque da camada' };
function fxEfeitosHTML(o) {
  if (o.shadow && !(o.efeitos || []).length) { const s = o.shadow; o.efeitos = [{ t: 'sombra', x: s.offsetX, y: s.offsetY, b: s.blur, cor: s.color, on: true }]; o.shadow = null; }
  const ef = o.efeitos || [];
  return `<div class="fx-h">Efeitos<button class="fxmini" data-ef-menu title="Adicionar efeito" style="margin-left:auto">${fxi('<path d="M12 5v14M5 12h14"/>')}</button></div><div class="pp">${ef.map((e, i) => `<div class="ef ${e.on === false ? 'off' : ''}"><div class="ef-t"><button data-ef-on="${i}" title="Ligar/desligar">${fxi(e.on === false ? '<path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M2 12s3.5-7 10-7c2 0 3.7.6 5.1 1.5M22 12s-1.2 2.4-3.4 4.4"/>' : '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>')}</button><span>${FX_EF_NOME[e.t]}</span><button data-ef-x="${i}" title="Remover">${fxi('<path d="M6 12h12"/>')}</button></div>
    <div class="g4">${e.t === 'sombra' ? `<label><span>X</span><input class="in" data-efv="${i}:x" value="${num(e.x)}"></label><label><span>Y</span><input class="in" data-efv="${i}:y" value="${num(e.y)}"></label>` : ''}<label><span>${e.t === 'desfoque' ? 'Força' : 'Desf.'}</span><input class="in" data-efv="${i}:b" value="${num(e.b)}"></label>${e.t !== 'desfoque' ? `<label><span>Cor</span><input type="color" class="shc" data-efc="${i}" value="${fxHex(e.cor)}"></label>` : ''}</div>${e.t !== 'desfoque' ? `<label class="sl"><span>Opacidade<b>${Math.round(new fabric.Color(e.cor || '#000').getAlpha() * 100)}%</b></span><input type="range" min="0" max="100" data-efa="${i}" value="${Math.round(new fabric.Color(e.cor || '#000').getAlpha() * 100)}"></label>` : ''}</div>`).join('')}
    ${ef.length ? '' : '<p class="mut2 small" style="margin:0">Sombra, brilho e desfoque. Pode empilhar vários.</p>'}${fxEstiloSel('efeitos', 'Aplicar estilo de efeito...')}</div>`;
}
function fxLigaEfeitos(o) {
  const c = ED.canvas; const fim = (redesenha) => { o.dirty = true; c.requestRenderAll(); clearTimeout(ED.tEf); ED.tEf = setTimeout(() => { fxHist(); fxSalva(); }, 300); if (redesenha) fxProps(); };
  const m = $('[data-ef-menu]'); if (m) m.onclick = ev => { fxMenuFecha(); const d = document.createElement('div'); d.id = 'fxmenu'; d.innerHTML = Object.entries(FX_EF_NOME).map(([k, n]) => `<button data-efn="${k}"><span>${n}</span></button>`).join(''); document.body.appendChild(d); fxPosiciona(d, m.getBoundingClientRect(), true); d.querySelectorAll('[data-efn]').forEach(b => b.onclick = () => { fxMenuFecha(); const t = b.dataset.efn; o.efeitos = (o.efeitos || []).concat(t === 'sombra' ? { t, x: 0, y: 8, b: 24, cor: 'rgba(0,0,0,0.3)', on: true } : t === 'brilho' ? { t, b: 30, cor: 'rgba(255,106,43,0.8)', on: true } : { t, b: 6, on: true }); fim(true); }); };
  $$('[data-ef-on]').forEach(b => b.onclick = () => { const e = o.efeitos[+b.dataset.efOn]; e.on = e.on === false; fim(true); });
  $$('[data-ef-x]').forEach(b => b.onclick = () => { o.efeitos.splice(+b.dataset.efX, 1); fim(true); });
  $$('[data-efv]').forEach(i => { i.oninput = () => { const [n, k] = i.dataset.efv.split(':'); o.efeitos[+n][k] = +i.value || 0; fim(); }; i.onkeydown = e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); i.value = (+i.value || 0) + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 10 : 1); i.oninput(); } }; });
  $$('[data-efc]').forEach(i => i.oninput = () => { const e = o.efeitos[+i.dataset.efc]; const a = new fabric.Color(e.cor || '#000').getAlpha(); const k = new fabric.Color(i.value); k.setAlpha(a); e.cor = k.toRgba(); fim(); });
  $$('[data-efa]').forEach(i => i.oninput = () => { const e = o.efeitos[+i.dataset.efa]; const k = new fabric.Color(e.cor || '#000'); k.setAlpha(+i.value / 100); e.cor = k.toRgba(); i.previousElementSibling.querySelector('b').textContent = i.value + '%'; fim(); });
}

/* ---------- fontes ---------- */
const FX_GOOGLE = ['Inter', 'Geist', 'Roboto', 'Open Sans', 'Montserrat', 'Poppins', 'Lato', 'Oswald', 'Raleway', 'Nunito', 'Rubik', 'Work Sans', 'DM Sans', 'Manrope', 'Space Grotesk', 'Sora', 'Outfit', 'Plus Jakarta Sans', 'Urbanist', 'Archivo', 'Archivo Black', 'Bricolage Grotesque', 'Syne', 'Unbounded', 'Familjen Grotesk', 'Red Hat Display', 'Chivo', 'IBM Plex Sans', 'Josefin Sans', 'Kanit', 'Barlow', 'Barlow Condensed', 'Bebas Neue', 'Anton', 'Righteous', 'Playfair Display', 'Fraunces', 'Merriweather', 'Libre Baskerville', 'Cormorant Garamond', 'EB Garamond', 'Instrument Serif', 'DM Serif Display', 'Abril Fatface', 'IBM Plex Serif', 'Caveat', 'Pacifico', 'Dancing Script', 'Permanent Marker', 'Lobster', 'Space Mono', 'JetBrains Mono', 'Inconsolata'];
const FX_FONTE_OK = new Set(['Geist']);
window.FX_FONTES_PROPRIAS = window.FX_FONTES_PROPRIAS || {};
function fxCarregaFonte(nome) {
  if (!nome || FX_FONTE_OK.has(nome) || FX_FONTES_PROPRIAS[nome]) return document.fonts.load(`400 40px "${nome}"`).catch(() => { });
  FX_FONTE_OK.add(nome);
  return new Promise(ok => { const fam = nome.replace(/ /g, '+'); const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?family=${fam}:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,700&display=swap`;
    l.onload = () => Promise.all([300, 400, 500, 600, 700, 800].map(w => document.fonts.load(`${w} 40px "${nome}"`))).then(ok, ok);
    l.onerror = () => { l.remove(); const l2 = document.createElement('link'); l2.rel = 'stylesheet'; l2.href = `https://fonts.googleapis.com/css2?family=${fam}&display=swap`; l2.onload = () => document.fonts.load(`400 40px "${nome}"`).then(ok, ok); l2.onerror = () => { FX_FONTE_OK.delete(nome); ok(); }; document.head.appendChild(l2); };
    document.head.appendChild(l); });
}
async function fxFontesDaConta() { for (const f of (fxEstilos().fontes || [])) { if (FX_FONTES_PROPRIAS[f.nome]) continue; try { const buf = await (await fetch(f.url)).arrayBuffer(); FX_FONTES_PROPRIAS[f.nome] = buf; const ff = new FontFace(f.nome, buf); await ff.load(); document.fonts.add(ff); } catch (e) { } } }
function fxFonteCampo(o) { return `<label class="pc"><span>Fonte</span><button class="in fonte-bt" data-fonte style="font-family:'${esc(o.fontFamily)}'">${esc(o.fontFamily)}<span>▾</span></button></label>`; }
function fxFonteAbre(bt, aplica) {
  fxMenuFecha(); const d = document.createElement('div'); d.id = 'fxmenu'; d.className = 'fontes';
  const proprias = (fxEstilos().fontes || []).map(f => f.nome); const google = [...new Set([...(fxEstilos().fontesGoogle || []), ...FX_GOOGLE])];
  d.innerHTML = `<input class="in" placeholder="Buscar fonte" id="fbusca"><div class="fl" id="flista"></div><button class="fup" id="fup">${fxi('<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>')}<span>Enviar minha fonte (.ttf, .otf, .woff)</span></button>`;
  document.body.appendChild(d); fxPosiciona(d, bt.getBoundingClientRect(), true);
  const pinta = q => { q = (q || '').trim().toLowerCase(); const f = l => l.filter(n => n.toLowerCase().includes(q)); const ps = f(proprias), gs = f(google);
    $('#flista').innerHTML = (ps.length ? `<div class="fsec">Suas fontes</div>` + ps.map(n => `<button data-fn="${esc(n)}" style="font-family:'${esc(n)}'">${esc(n)}</button>`).join('') : '') + `<div class="fsec">Google Fonts</div>` + gs.map(n => `<button data-fn="${esc(n)}" data-g="1" style="font-family:'${esc(n)}'">${esc(n)}</button>`).join('') + (q && !google.some(n => n.toLowerCase() === q) ? `<button data-fn="${esc(q.replace(/\b\w/g, c => c.toUpperCase()))}" data-g="1" data-nova="1"><span>Usar “${esc(q.replace(/\b\w/g, c => c.toUpperCase()))}” do Google Fonts</span></button>` : '');
    $$('#flista [data-g]').forEach(b => { if (!b.dataset.nova) fxCarregaFonte(b.dataset.fn); });
    $$('#flista [data-fn]').forEach(b => b.onclick = async () => { const n = b.dataset.fn; fxMenuFecha(); await fxCarregaFonte(n); if (b.dataset.nova) { if (!document.fonts.check(`16px "${n}"`)) return toast('Não achei essa fonte no Google Fonts. Confira o nome.'); fxEstilosSalva(dd => { dd.fontesGoogle = [...new Set([n, ...(dd.fontesGoogle || [])])]; }); } aplica(n); }); };
  pinta(''); const bi = $('#fbusca'); bi.focus(); bi.oninput = () => pinta(bi.value); bi.onkeydown = e => e.stopPropagation();
  $('#fup').onclick = () => { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.ttf,.otf,.woff,.woff2'; inp.onchange = async () => { const f = inp.files[0]; if (!f) return; fxMenuFecha(); const nome = f.name.replace(/\.\w+$/, '').replace(/[-_]+/g, ' '); try { const buf = await f.arrayBuffer(); const ff = new FontFace(nome, buf); await ff.load(); document.fonts.add(ff); FX_FONTES_PROPRIAS[nome] = buf; const url = await fxSobe(f, 'fontes'); fxEstilosSalva(dd => { dd.fontes = (dd.fontes || []).filter(x => x.nome !== nome).concat({ nome, url }); }); aplica(nome); toast('Fonte ' + nome + ' adicionada à sua conta.'); } catch (e) { toast('Não consegui ler essa fonte: ' + e.message); } }; inp.click(); };
}

/* ---------- texto: estilo por letra e parágrafo ---------- */
const fxTemSelTexto = o => o && o.type === 'textbox' && o.isEditing && o.selectionStart !== o.selectionEnd;
function fxTextoAplica(o, props) {
  if (fxTemSelTexto(o)) { o.setSelectionStyles(props, o.selectionStart, o.selectionEnd); }
  else { o.set(props); if (o.styles && Object.keys(o.styles).length) { Object.keys(props).forEach(k => { Object.values(o.styles).forEach(l => Object.values(l).forEach(st => delete st[k])); }); } }
  o.initDimensions && o.initDimensions(); o.dirty = true; ED.canvas.requestRenderAll();
}
function fxTextoExtrasHTML(o) {
  const sel = fxTemSelTexto(o);
  return `${sel ? '<p class="selaviso">Mudanças só nas letras selecionadas</p>' : ''}
  <label class="pc"><span>Fundo atrás do texto</span><span class="cw"><input type="color" data-txbg value="${fxHex(o.textBackgroundColor || '#FFFFFF')}"><input class="in" data-txbgh value="${o.textBackgroundColor ? fxHex(o.textBackgroundColor).toUpperCase() : 'Nenhum'}"></span></label>
  ${fxEstiloSel('textos', 'Aplicar estilo de texto...')}`;
}
function fxLigaTexto(o) {
  const c = ED.canvas; const fim = () => { c.requestRenderAll(); fxHist(); fxSalva(); };
  const fb = $('[data-fonte]'); if (fb) fb.onclick = () => fxFonteAbre(fb, n => { fxTextoAplica(o, { fontFamily: n }); fxCarregaFonte(n).then(() => { o.initDimensions(); c.requestRenderAll(); }); fim(); fxProps(); });
  $$('[data-txbg]').forEach(i => i.oninput = () => { fxTextoAplica(o, { textBackgroundColor: i.value }); fxSalva(); });
  $$('[data-txbgh]').forEach(i => i.onchange = () => { const v = i.value.trim(); fxTextoAplica(o, { textBackgroundColor: /^nenhum$/i.test(v) || !v ? '' : (v.startsWith('#') ? v : '#' + v) }); fim(); fxProps(); });
}
function fxTextoAcao(o, a) {
  const s = o.selectionStart, e = o.selectionEnd, tem = fxTemSelTexto(o);
  if (a === 'tx-just') o.set('textAlign', 'justify');
  if (a === 'tx-sup' || a === 'tx-sub') { if (!tem) return toast('Selecione as letras dentro do texto primeiro.'); a === 'tx-sup' ? o.setSuperscript(s, e) : o.setSubscript(s, e); }
  if (a === 'tx-low' || a === 'tx-tit') { const f = a === 'tx-low' ? t => t.toLowerCase() : t => t.toLowerCase().replace(/(^|\s)(\p{L})/gu, (m, p, l) => p + l.toUpperCase()); if (tem) { const t = o.text; o.set('text', t.slice(0, s) + f(t.slice(s, e)) + t.slice(e)); o.selectionStart = s; o.selectionEnd = e; } else o.set('text', f(o.text)); }
  o.initDimensions(); o.dirty = true; ED.canvas.requestRenderAll(); fxHist(); fxSalva();
}

/* ---------- ícones ---------- */
const FX_PT = { casa: 'home', inicio: 'home', seta: 'arrow', coracao: 'heart', usuario: 'user', pessoa: 'user', estrela: 'star', busca: 'search', lupa: 'search', configuracao: 'settings', engrenagem: 'settings', email: 'mail', carta: 'mail', telefone: 'phone', celular: 'smartphone', camera: 'camera', foto: 'image', imagem: 'image', video: 'video', musica: 'music', calendario: 'calendar', relogio: 'clock', hora: 'clock', carrinho: 'shopping-cart', compra: 'shopping', sacola: 'shopping-bag', dinheiro: 'dollar', cartao: 'credit-card', mapa: 'map', local: 'map-pin', pin: 'pin', lixo: 'trash', lixeira: 'trash', editar: 'edit', lapis: 'pencil', check: 'check', ok: 'check', fechar: 'x', mais: 'plus', menos: 'minus', menu: 'menu', grafico: 'chart', estatistica: 'chart', nuvem: 'cloud', sol: 'sun', lua: 'moon', chuva: 'cloud-rain', fogo: 'flame', raio: 'zap', energia: 'zap', presente: 'gift', trofeu: 'trophy', bandeira: 'flag', livro: 'book', escola: 'graduation', casaco: 'shirt', roupa: 'shirt', comida: 'utensils', cafe: 'coffee', bebida: 'cup', carro: 'car', aviao: 'plane', bicicleta: 'bike', mundo: 'globe', internet: 'globe', link: 'link', cadeado: 'lock', chave: 'key', escudo: 'shield', alerta: 'alert', aviso: 'alert', info: 'info', ajuda: 'help', pergunta: 'help', mensagem: 'message', chat: 'message', conversa: 'message', compartilhar: 'share', baixar: 'download', enviar: 'send', upload: 'upload', pasta: 'folder', arquivo: 'file', documento: 'file-text', lampada: 'lightbulb', ideia: 'lightbulb', pincel: 'brush', paleta: 'palette', cor: 'palette', tesoura: 'scissors', mesa: 'table', cadeira: 'armchair', computador: 'monitor', notebook: 'laptop', teclado: 'keyboard', mouse: 'mouse', fone: 'headphones', microfone: 'mic', play: 'play', pausa: 'pause', som: 'volume', olho: 'eye', mao: 'hand', joia: 'thumbs-up', curtir: 'thumbs-up', sorriso: 'smile', rosto: 'smile', cachorro: 'dog', gato: 'cat', planta: 'leaf', folha: 'leaf', arvore: 'tree', flor: 'flower', predio: 'building', loja: 'store', empresa: 'building', equipe: 'users', grupo: 'users', tempo: 'timer', foguete: 'rocket', alvo: 'target', diamante: 'gem', coroa: 'crown', instagram: 'instagram', whatsapp: 'message-circle', youtube: 'youtube', linkedin: 'linkedin', facebook: 'facebook' };
const FX_IC_TOP = ['heart', 'star', 'house', 'user', 'search', 'check', 'x', 'plus', 'arrow-right', 'arrow-up-right', 'chevron-right', 'mail', 'phone', 'message-circle', 'send', 'map-pin', 'calendar', 'clock', 'camera', 'image', 'play', 'instagram', 'youtube', 'linkedin', 'shopping-bag', 'shopping-cart', 'credit-card', 'gift', 'sparkles', 'zap', 'flame', 'sun', 'moon', 'smile', 'thumbs-up', 'globe', 'lock', 'shield-check', 'bell', 'bookmark', 'share-2', 'download', 'link', 'lightbulb', 'rocket', 'target', 'trophy', 'crown', 'gem', 'palette', 'pen-tool', 'layers', 'coffee', 'music', 'headphones', 'mic', 'video', 'wifi', 'battery-full', 'settings'];
async function fxIconesAbre() {
  const el = $('#fxicones'); if (!el) return;
  if (!ED.icones) { el.innerHTML = '<p class="fx-vz">Carregando ícones...</p>'; try { const [a, b] = await Promise.all([fetch(FX_EXTRA.icones).then(r => r.json()), fetch(FX_EXTRA.tags).then(r => r.json()).catch(() => ({}))]); ED.icones = a; ED.iconesTags = b; } catch (e) { el.innerHTML = '<p class="fx-vz">Não consegui carregar os ícones agora.</p>'; return; } }
  el.innerHTML = `<div class="ic-b"><input class="in" id="icbusca" placeholder="Buscar ícone"></div><div class="ic-g" id="icg"></div><p class="fx-vz">Clique ou arraste para a prancheta. Ícones Lucide, ${Object.keys(ED.icones).length} no total.</p>`;
  const pinta = q => {
    q = (q || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); const en = FX_PT[q] || Object.entries(FX_PT).find(([k]) => q.length > 2 && k.startsWith(q))?.[1] || q;
    const nomes = Object.keys(ED.icones).filter(n => !q || n.includes(en) || (ED.iconesTags[n] || []).some(t => t.includes(en))).sort((a, b) => !q ? (FX_IC_TOP.indexOf(b) + 1 ? FX_IC_TOP.length - FX_IC_TOP.indexOf(b) : 0) - (FX_IC_TOP.indexOf(a) + 1 ? FX_IC_TOP.length - FX_IC_TOP.indexOf(a) : 0) : (b.startsWith(en) - a.startsWith(en)) || (b.includes(en) - a.includes(en)) || a.length - b.length).slice(0, 160);
    $('#icg').innerHTML = nomes.map(n => `<button data-ic="${n}" draggable="true" title="${n}">${fxIconeSVG(n, 'currentColor', 1.75)}</button>`).join('') || '<p class="fx-vz">Nada com esse nome.</p>';
    $$('#icg [data-ic]').forEach(b => { b.onclick = () => fxIconeInsere(b.dataset.ic); b.ondragstart = e => e.dataTransfer.setData('text/icone', b.dataset.ic); });
  };
  pinta(''); const bi = $('#icbusca'); bi.oninput = () => pinta(bi.value); bi.onkeydown = e => e.stopPropagation();
}
function fxIconeSVG(n, cor, sw) { const nodes = ED.icones[n] || []; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${cor}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${nodes.map(([t, a]) => `<${t} ${Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`).join('')}</svg>`; }
function fxIconeInsere(n, p) {
  const c = ED.canvas; p = p || fxCentroTela(); const f = fxFrameEm(p); const cor = f ? (fxClaro(typeof f.fill === 'string' ? f.fill : '#fff') ? '#111111' : '#FFFFFF') : '#EDEDED';
  fabric.loadSVGFromString(fxIconeSVG(n, cor, 2), (objs, opts) => { const g = fabric.util.groupSVGElements(objs, opts); const t = f ? Math.round(Math.min(f.getScaledWidth(), f.getScaledHeight()) / 8) : 96; g.set({ nome: n, strokeUniform: false }); g.scaleToWidth(t); g.set({ left: p.x - g.getScaledWidth() / 2, top: p.y - g.getScaledHeight() / 2 }); c.add(g); if (ED.tool !== 'select') fxFerramenta('select'); c.setActiveObject(g); c.requestRenderAll(); });
}
/* mudar a cor e a espessura de um ícone (grupo de traços) */
function fxGrupoTracoHTML(o) { const fs = o.getObjects(); if (!fs.length || !fs.every(x => x.stroke && (!x.fill || x.fill === 'none' || x.fill === ''))) return ''; return `<div class="fx-h">Ícone</div><div class="pp"><label class="pc"><span>Cor do traço</span><span class="cw"><input type="color" data-icor value="${fxHex(fs[0].stroke)}"></span></label><label class="sl"><span>Espessura<b>${num(fs[0].strokeWidth, 1)}</b></span><input type="range" min="0.5" max="4" step="0.25" data-isw value="${fs[0].strokeWidth}"></label></div>`; }
function fxLigaGrupoTraco(o) { const c = ED.canvas; $$('[data-icor]').forEach(i => i.oninput = () => { o.getObjects().forEach(x => x.set('stroke', i.value)); o.dirty = true; c.requestRenderAll(); fxSalva(); }); $$('[data-isw]').forEach(i => i.oninput = () => { o.getObjects().forEach(x => x.set('strokeWidth', +i.value)); i.previousElementSibling.querySelector('b').textContent = i.value; o.dirty = true; c.requestRenderAll(); fxSalva(); }); }

/* ---------- vídeo ---------- */
function fxCriaVideoEl(src, loop, mudo) {
  return new Promise((ok, no) => { const v = document.createElement('video'); v.crossOrigin = 'anonymous'; v.muted = mudo !== false; v.loop = loop !== false; v.playsInline = true; v.preload = 'auto'; v.src = src;
    v.addEventListener('loadeddata', () => { v.width = v.videoWidth; v.height = v.videoHeight; v.play().catch(() => { }); ok(v); }, { once: true }); v.addEventListener('error', () => no(new Error('vídeo não carregou')), { once: true }); });
}
function fxVideoLoop() {
  if (!ED || ED.rafV) return; let ult = 0;
  const passo = t => { if (!ED) return; const vs = ED.canvas.getObjects().filter(o => o.type === 'video'); if (!vs.length) { ED.rafV = 0; return; } if (t - ult > 33 && vs.some(o => !o._element.paused)) { ult = t; ED.canvas.requestRenderAll(); } ED.rafV = requestAnimationFrame(passo); };
  ED.rafV = requestAnimationFrame(passo);
}
async function fxSobe(file, pasta) {
  try {
    const uid = S.user && S.user.id; if (!uid || !sb.storage) throw new Error('sem conta');
    const ext = (file.name.split('.').pop() || 'bin').toLowerCase(); const nome = `${uid}/${pasta || 'arquivos'}/${Date.now()}-${fxNomeArq(file.name.replace(/\.\w+$/, ''))}.${ext}`;
    const { error } = await sb.storage.from('mesa').upload(nome, file, { contentType: file.type || undefined, upsert: false }); if (error) throw error;
    return sb.storage.from('mesa').getPublicUrl(nome).data.publicUrl;
  } catch (e) { console.warn('upload', e); toast('Não consegui guardar o arquivo na nuvem (' + (e.message || e) + '). Ele fica só nesta sessão.'); return URL.createObjectURL(file); }
}
async function fxVideo(file, pos) {
  const c = ED.canvas; const p = pos || fxCentroTela(); if (file.size > 50 * 1024 * 1024) return toast('Vídeo grande demais: o limite é 50 MB. Exporte em 1080p ou corte o trecho.');
  toast('Subindo o vídeo...'); const url = await fxSobe(file, 'videos');
  try {
    const el = await fxCriaVideoEl(url, true, true); const v = new fabric.Video(el, { videoSrc: url, nome: file.name.replace(/\.\w+$/, ''), loop: true, mudo: true });
    const f = fxFrameEm(p); const max = f ? Math.min(f.getScaledWidth(), f.getScaledHeight()) : 900; if (v.width > max) v.scaleToWidth(max);
    v.set({ left: p.x - v.getScaledWidth() / 2, top: p.y - v.getScaledHeight() / 2 }); c.add(v); c.setActiveObject(v); c.requestRenderAll(); fxVideoLoop(); toast('Vídeo na tela. Ele roda em loop, sem som.');
  } catch (e) { toast('Esse vídeo não abriu no navegador. Use MP4 (H.264) ou WebM.'); }
}
function fxVideoHTML(o) { const v = o._element; return `<div class="fx-h">Vídeo</div><div class="pp"><div class="tbt"><button data-vd="play">${fxi(v.paused ? '<path d="M7 4v16l13-8z"/>' : '<path d="M7 4h3v16H7zM14 4h3v16h-3z"/>')}<span>${v.paused ? 'Tocar' : 'Pausar'}</span></button><button data-vd="som">${fxi(v.muted ? '<path d="M4 9v6h4l5 4V5L8 9zM17 9l4 6M21 9l-4 6"/>' : '<path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>')}<span>${v.muted ? 'Ligar o som' : 'Tirar o som'}</span></button><button data-vd="inicio">${fxi('<path d="M6 5v14M18 5 8 12l10 7z"/>')}<span>Voltar ao início</span></button></div><label class="ck"><input type="checkbox" data-vd-loop ${o.loop !== false ? 'checked' : ''}> Repetir sem parar</label></div>`; }
function fxLigaVideo(o) { const v = o._element; $$('[data-vd]').forEach(b => b.onclick = () => { const a = b.dataset.vd; if (a === 'play') v.paused ? v.play() : v.pause(); if (a === 'som') { v.muted = !v.muted; o.mudo = v.muted; fxSalva(); } if (a === 'inicio') v.currentTime = 0; fxVideoLoop(); ED.canvas.requestRenderAll(); fxProps(); }); $$('[data-vd-loop]').forEach(i => i.onchange = () => { v.loop = i.checked; o.loop = i.checked; fxSalva(); }); }

/* ---------- arquivo .mesa (salvar no computador e abrir de volta) ---------- */
function fxSalvaArquivo() { const paginas = fxPaginasGrava(); const d = { formato: 'mesa-criativa', versao: 3, titulo: ED.it.titulo, paginas }; fxBaixa(URL.createObjectURL(new Blob([JSON.stringify(d)], { type: 'application/json' })), fxNomeArq(ED.it.titulo) + '.mesa'); toast('Arquivo .mesa salvo. Abra de volta pelo botão Abrir.'); }
async function fxAbreArquivo(file) {
  try { const d = JSON.parse(await file.text()); if (d.formato !== 'mesa-criativa' || !Array.isArray(d.paginas)) throw new Error('não é um arquivo da Mesa');
    fxPaginasGrava(); const vazio = ED.paginas.length === 1 && !ED.canvas.getObjects().length; if (vazio) { ED.paginas = []; ED.pag = -1; } const base = ED.paginas.length; d.paginas.forEach((p, i) => ED.paginas.push({ id: 'p' + Date.now() + i, nome: (d.paginas.length > 1 ? p.nome : d.titulo || p.nome) || 'Importado', fabric: p.fabric, guias: p.guias || [] }));
    fxPaginaVai(base, true); toast(`${d.paginas.length} página${d.paginas.length > 1 ? 's' : ''} importada${d.paginas.length > 1 ? 's' : ''}.`);
  } catch (e) { toast('Não consegui abrir: ' + e.message); }
}

/* ---------- painel esquerdo: abas ---------- */
function fxAbasLiga() {
  $$('[data-lt]').forEach(b => b.onclick = () => { $$('[data-lt]').forEach(x => x.classList.toggle('on', x === b)); const ic = b.dataset.lt === 'icones'; $('#fxlayers').hidden = ic; $('#fxicones').hidden = !ic; if (ic) fxIconesAbre(); });
}
