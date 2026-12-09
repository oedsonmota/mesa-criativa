/* Mesa Criativa · Canvas: vetor. Edição de pontos, Pathfinder (paper.js, MIT), máscara,
   texto em curvas (opentype.js, MIT) e vetorização de imagem (imagetracerjs, domínio público). */

const fxEhVetor = o => !!o && ['path', 'rect', 'ellipse', 'circle', 'polygon', 'polyline', 'triangle', 'line', 'textbox', 'i-text', 'text'].includes(o.type);
const FX_ESTILO = ['fill', 'stroke', 'strokeWidth', 'strokeDashArray', 'strokeLineCap', 'strokeLineJoin', 'strokeUniform', 'opacity', 'shadow', 'globalCompositeOperation', 'grad', 'nome'];
function fxEstilo(o) { const r = {}; FX_ESTILO.forEach(k => { if (o[k] !== undefined) r[k] = o[k]; }); if (r.fill && typeof r.fill === 'object' && !o.grad) r.fill = '#D9D9D9'; return r; }

/* ---------- edição de pontos ---------- */
function fxNosEntra(o) {
  const c = ED.canvas; if (!o) return;
  if (o.type === 'textbox') return toast('Para editar os pontos de um texto, use "Converter texto em curvas".');
  if (o.type !== 'path') { return fxConverteVetor([o]).then(n => { if (n && n[0]) fxNosEntra(n[0]); }); }
  if (ED.nos) fxNosSai(true);
  // Q vira C para ter duas alças
  let prev = null, ini = null; o.path = o.path.map(cmd => {
    let r = cmd; if (cmd[0] === 'Q' && prev) { const [, qx, qy, x, y] = cmd; r = ['C', prev.x + 2 / 3 * (qx - prev.x), prev.y + 2 / 3 * (qy - prev.y), x + 2 / 3 * (qx - x), y + 2 / 3 * (qy - y), x, y]; }
    if (r[0] === 'M') ini = { x: r[1], y: r[2] }; if (r[0] === 'Z') prev = ini; else prev = { x: r[r.length - 2], y: r[r.length - 1] }; return r;
  });
  ED.nos = { o, sel: null, arr: null, fechado: o.path.some(p => p[0] === 'Z') };
  c.discardActiveObject(); c.selection = false; c.getObjects().forEach(x => { x.__ev = x.evented; x.evented = false; });
  $$('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === 'direct'));
  c.defaultCursor = 'default'; c.requestRenderAll(); fxProps();
}
function fxNosSai(silencio) {
  const c = ED.canvas; const n = ED.nos; if (!n) return; ED.nos = null;
  c.getObjects().forEach(x => { if (x.__ev !== undefined) { x.evented = x.__ev; delete x.__ev; } });
  if (ED.tool === 'direct') { ED.tool = 'select'; $$('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === 'select')); }
  c.selection = ED.tool === 'select'; if (n.o.canvas && !silencio) c.setActiveObject(n.o); c.requestRenderAll(); fxProps();
}
const fxM = o => o.calcTransformMatrix();
function fxNoTela(o, x, y) { const p = fabric.util.transformPoint({ x: x - o.pathOffset.x, y: y - o.pathOffset.y }, fxM(o)); const c = ED.canvas, v = c.viewportTransform; return { x: p.x * v[0] + v[4], y: p.y * v[3] + v[5] }; }
function fxTelaNo(o, sx, sy) { const c = ED.canvas, v = c.viewportTransform; const p = { x: (sx - v[4]) / v[0], y: (sy - v[5]) / v[3] }; const q = fabric.util.transformPoint(p, fabric.util.invertTransform(fxM(o))); return { x: q.x + o.pathOffset.x, y: q.y + o.pathOffset.y }; }
function fxAncoras(o) { const r = []; o.path.forEach((cmd, i) => { if (cmd[0] !== 'Z') r.push({ i, x: cmd[cmd.length - 2], y: cmd[cmd.length - 1] }); }); return r; }
function fxParceiro(o, i) { // ponto final que coincide com o M do mesmo subcaminho fechado
  const p = o.path; const cmd = p[i];
  if (cmd[0] === 'M') { let j = i + 1; while (j < p.length && p[j][0] !== 'M' && p[j][0] !== 'Z') j++; if (p[j] && p[j][0] === 'Z') { const u = p[j - 1]; if (j - 1 !== i && Math.hypot(u[u.length - 2] - cmd[1], u[u.length - 1] - cmd[2]) < 0.01) return j - 1; } return null; }
  if (p[i + 1] && p[i + 1][0] === 'Z') { let j = i; while (j > 0 && p[j][0] !== 'M') j--; const m = p[j]; if (j !== i && Math.hypot(cmd[cmd.length - 2] - m[1], cmd[cmd.length - 1] - m[2]) < 0.01) return j; }
  return null;
}
function fxAlcas(o, i) { // alças de entrada e saída do ponto i
  const p = o.path, cmd = p[i], r = {};
  if (cmd[0] === 'C') r.ent = { i, k: 3 };
  let nx = i + 1; if (p[nx] && p[nx][0] === 'Z') { const par = fxParceiro(o, i); if (par !== null) nx = par + 1; }
  if (p[nx] && p[nx][0] === 'C') r.sai = { i: nx, k: 1 };
  if (cmd[0] === 'M') { const par = fxParceiro(o, i); if (par !== null && p[par][0] === 'C') r.ent = { i: par, k: 3 }; }
  return r;
}
function fxNosHit(sx, sy) {
  const n = ED.nos, o = n.o; const d = (p) => Math.hypot(p.x - sx, p.y - sy);
  if (n.sel !== null) { const al = fxAlcas(o, n.sel); for (const lado of ['ent', 'sai']) { const h = al[lado]; if (h) { const q = fxNoTela(o, o.path[h.i][h.k], o.path[h.i][h.k + 1]); if (d(q) < 7) return { tipo: 'alca', lado, h }; } } }
  for (const a of fxAncoras(o)) { if (d(fxNoTela(o, a.x, a.y)) < 7) return { tipo: 'no', i: fxParceiro(o, a.i) !== null && o.path[a.i][0] !== 'M' ? fxParceiro(o, a.i) : a.i }; }
  return null;
}
function fxNosDown(opt) {
  const c = ED.canvas, n = ED.nos, o = n.o; const e = opt.e; const r = c.upperCanvasEl.getBoundingClientRect(); const sx = e.clientX - r.left, sy = e.clientY - r.top;
  const hit = fxNosHit(sx, sy);
  if (hit && hit.tipo === 'no') { n.sel = hit.i; n.arr = { tipo: 'no', i: hit.i, s0: fxTelaNo(o, sx, sy) }; n.mudou = false; c.requestRenderAll(); fxProps(); return; }
  if (hit && hit.tipo === 'alca') { n.arr = { tipo: 'alca', ...hit }; n.mudou = false; return; }
  const seg = fxNosSegmento(sx, sy);
  if (seg) { const ni = fxNosDivide(seg.i, seg.t); n.sel = ni; n.arr = { tipo: 'no', i: ni, s0: fxTelaNo(o, sx, sy) && fxTelaNo(o, sx, sy) }; n.arr.s0 = fxTelaNo(o, sx, sy); n.mudou = true; fxNosRecalc(); c.requestRenderAll(); return; }
  const p = c.getPointer(e); const outro = fxAcha(p, x => fxEhVetor(x) && x !== o && x.type !== 'textbox');
  fxNosSai(); if (outro) fxNosEntra(outro);
}
function fxNosMove(opt) {
  const c = ED.canvas, n = ED.nos; if (!n || !n.arr) { const r = c.upperCanvasEl.getBoundingClientRect(); const h = fxNosHit(opt.e.clientX - r.left, opt.e.clientY - r.top); c.setCursor(h ? 'pointer' : fxNosSegmento(opt.e.clientX - r.left, opt.e.clientY - r.top) ? 'copy' : 'default'); return; }
  const o = n.o, e = opt.e, r = c.upperCanvasEl.getBoundingClientRect(); let q = fxTelaNo(o, e.clientX - r.left, e.clientY - r.top);
  const p = o.path;
  if (n.arr.tipo === 'no') {
    const i = n.arr.i, cmd = p[i]; const ax = cmd[cmd.length - 2], ay = cmd[cmd.length - 1];
    if (e.shiftKey && n.arr.s0) { if (Math.abs(q.x - n.arr.s0.x) > Math.abs(q.y - n.arr.s0.y)) q.y = n.arr.s0.y; else q.x = n.arr.s0.x; }
    const dx = q.x - ax, dy = q.y - ay; const move = (j, k) => { p[j][k] += dx; p[j][k + 1] += dy; };
    move(i, cmd.length - 2); const al = fxAlcas(o, i); if (al.ent) move(al.ent.i, al.ent.k); if (al.sai) move(al.sai.i, al.sai.k);
    const par = fxParceiro(o, i); if (par !== null) { const pc = p[par]; move(par, pc.length - 2); }
  } else {
    const h = n.arr.h, i = n.sel, cmd = p[i]; const ax = cmd[cmd.length - 2], ay = cmd[cmd.length - 1];
    p[h.i][h.k] = q.x; p[h.i][h.k + 1] = q.y;
    if (!e.altKey) { const al = fxAlcas(o, i); const op = n.arr.lado === 'ent' ? al.sai : al.ent; if (op) { const len = Math.hypot(p[op.i][op.k] - ax, p[op.i][op.k + 1] - ay); const d = Math.hypot(q.x - ax, q.y - ay) || 1; p[op.i][op.k] = ax - (q.x - ax) / d * len; p[op.i][op.k + 1] = ay - (q.y - ay) / d * len; } }
  }
  n.mudou = true; o.dirty = true; c.requestRenderAll();
}
function fxNosUp() { const n = ED.nos; if (!n || !n.arr) return; n.arr = null; if (n.mudou) { fxNosRecalc(); fxHist(); fxSalva(); } }
function fxNosRecalc() {
  const o = ED.nos.o; const a = fxAncoras(o)[0]; if (!a) return; const antes = fxNoTela(o, a.x, a.y); const v = ED.canvas.viewportTransform;
  const ang = o.angle, sx = o.scaleX, sy = o.scaleY; fabric.Polyline.prototype._setPositionDimensions.call(o, {}); o.set({ angle: ang, scaleX: sx, scaleY: sy });
  const depois = fxNoTela(o, a.x, a.y); o.set({ left: o.left + (antes.x - depois.x) / v[0], top: o.top + (antes.y - depois.y) / v[3] }); o.setCoords(); o.dirty = true; ED.canvas.requestRenderAll();
}
function fxPontoSeg(o, i, t) { const p = o.path, a = p[i - 1], b = p[i]; const ax = a[a.length - 2], ay = a[a.length - 1]; if (b[0] === 'L') return { x: ax + (b[1] - ax) * t, y: ay + (b[2] - ay) * t }; const u = 1 - t; return { x: u * u * u * ax + 3 * u * u * t * b[1] + 3 * u * t * t * b[3] + t * t * t * b[5], y: u * u * u * ay + 3 * u * u * t * b[2] + 3 * u * t * t * b[4] + t * t * t * b[6] }; }
function fxNosSegmento(sx, sy) {
  const o = ED.nos.o, p = o.path; let best = null;
  for (let i = 1; i < p.length; i++) { if (p[i][0] !== 'L' && p[i][0] !== 'C') continue; if (p[i - 1][0] === 'Z') continue; for (let k = 1; k < 40; k++) { const t = k / 40; const q = fxPontoSeg(o, i, t); const s = fxNoTela(o, q.x, q.y); const d = Math.hypot(s.x - sx, s.y - sy); if (d < 6 && (!best || d < best.d)) best = { i, t, d }; } }
  return best;
}
function fxNosDivide(i, t) {
  const o = ED.nos.o, p = o.path, a = p[i - 1], b = p[i]; const ax = a[a.length - 2], ay = a[a.length - 1];
  if (b[0] === 'L') { const q = { x: ax + (b[1] - ax) * t, y: ay + (b[2] - ay) * t }; p.splice(i, 0, ['L', q.x, q.y]); return i; }
  const L = (u, v) => ({ x: u.x + (v.x - u.x) * t, y: u.y + (v.y - u.y) * t });
  const P0 = { x: ax, y: ay }, P1 = { x: b[1], y: b[2] }, P2 = { x: b[3], y: b[4] }, P3 = { x: b[5], y: b[6] };
  const A = L(P0, P1), B = L(P1, P2), C2 = L(P2, P3), D = L(A, B), E = L(B, C2), F = L(D, E);
  p.splice(i, 1, ['C', A.x, A.y, D.x, D.y, F.x, F.y], ['C', E.x, E.y, C2.x, C2.y, P3.x, P3.y]); return i;
}
function fxNosDuplo(opt) {
  const n = ED.nos; const r = ED.canvas.upperCanvasEl.getBoundingClientRect(); const h = fxNosHit(opt.e.clientX - r.left, opt.e.clientY - r.top);
  if (h && h.tipo === 'no') { n.sel = h.i; fxNosAcao(fxNosTemCurva(n.sel) ? 'no-canto' : 'no-curva'); } else if (!h) fxNosSai();
}
function fxNosTemCurva(i) { const o = ED.nos.o, cmd = o.path[i], ax = cmd[cmd.length - 2], ay = cmd[cmd.length - 1]; const al = fxAlcas(o, i); return ['ent', 'sai'].some(l => al[l] && Math.hypot(o.path[al[l].i][al[l].k] - ax, o.path[al[l].i][al[l].k + 1] - ay) > 0.5); }
function fxNosAcao(a) {
  const n = ED.nos; if (!n) return; const o = n.o, p = o.path; const c = ED.canvas;
  if (a === 'no-ok') return fxNosSai();
  if (a === 'no-abre') { if (n.fechado) o.path = p.filter(x => x[0] !== 'Z'); else o.path.push(['Z']); n.fechado = !n.fechado; o.dirty = true; fxNosRecalc(); fxHist(); fxSalva(); return fxProps(); }
  if (n.sel === null) return toast('Clique num ponto primeiro.');
  if (a === 'no-apaga') return fxNosApaga();
  const i = n.sel, cmd = p[i], ax = cmd[cmd.length - 2], ay = cmd[cmd.length - 1];
  const prevA = () => { let j = i - 1; if (cmd[0] === 'M') { const par = fxParceiro(o, i); j = par !== null ? par - 1 : -1; } const q = p[j]; return q && q[0] !== 'Z' ? { x: q[q.length - 2], y: q[q.length - 1] } : null; };
  const nextIdx = () => { let j = i + 1; if (p[j] && p[j][0] === 'Z') { const par = fxParceiro(o, i); j = par !== null ? par + 1 : -1; } return p[j] && p[j][0] !== 'M' && p[j][0] !== 'Z' ? j : -1; };
  const al = fxAlcas(o, i);
  if (a === 'no-canto') { if (al.ent) { p[al.ent.i][al.ent.k] = ax; p[al.ent.i][al.ent.k + 1] = ay; } if (al.sai) { p[al.sai.i][al.sai.k] = ax; p[al.sai.i][al.sai.k + 1] = ay; } }
  if (a === 'no-curva') {
    const pa = prevA(), ni = nextIdx(); const pn = ni >= 0 ? { x: p[ni][p[ni].length - 2], y: p[ni][p[ni].length - 1] } : null;
    const de = pa || { x: ax, y: ay }, para = pn || { x: ax, y: ay }; let dx = para.x - de.x, dy = para.y - de.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const l1 = pa ? Math.hypot(ax - pa.x, ay - pa.y) / 3 : 30, l2 = pn ? Math.hypot(ax - pn.x, ay - pn.y) / 3 : 30;
    const entI = cmd[0] === 'M' ? fxParceiro(o, i) : i;
    if (entI !== null && pa) { const e = p[entI]; if (e[0] === 'L') p[entI] = ['C', pa.x, pa.y, ax - dx * l1, ay - dy * l1, ax, ay]; else { e[3] = ax - dx * l1; e[4] = ay - dy * l1; } }
    if (ni >= 0) { const s = p[ni]; const ex = s[s.length - 2], ey = s[s.length - 1]; if (s[0] === 'L') p[ni] = ['C', ax + dx * l2, ay + dy * l2, ex, ey, ex, ey]; else { s[1] = ax + dx * l2; s[2] = ay + dy * l2; } }
  }
  o.dirty = true; fxNosRecalc(); fxHist(); fxSalva(); c.requestRenderAll();
}
function fxNosApaga() {
  const n = ED.nos, o = n.o, p = o.path; if (n.sel === null) return; const i = n.sel; const c = ED.canvas;
  if (fxAncoras(o).length <= 2) { fxNosSai(true); c.remove(o); return; }
  if (p[i][0] === 'M') { const par = fxParceiro(o, i); const nx = p[i + 1]; if (nx && nx[0] !== 'Z') { p.splice(i, 2, ['M', nx[nx.length - 2], nx[nx.length - 1]]); if (par !== null) { const q = p[par - 1]; } } else p.splice(i, 1); }
  else p.splice(i, 1);
  n.sel = null; o.dirty = true; fxNosRecalc(); fxHist(); fxSalva(); fxProps(); c.requestRenderAll();
}
function fxNosDesenha(ctx) {
  const n = ED.nos, o = n.o; if (!o.canvas) { ED.nos = null; return; } const p = o.path;
  ctx.save(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#FF6A2B'; ctx.beginPath(); let ini = null, prev = null;
  p.forEach(cmd => { const T = (x, y) => fxNoTela(o, x, y); if (cmd[0] === 'M') { const q = T(cmd[1], cmd[2]); ctx.moveTo(q.x, q.y); ini = q; } else if (cmd[0] === 'L') { const q = T(cmd[1], cmd[2]); ctx.lineTo(q.x, q.y); } else if (cmd[0] === 'C') { const a = T(cmd[1], cmd[2]), b = T(cmd[3], cmd[4]), q = T(cmd[5], cmd[6]); ctx.bezierCurveTo(a.x, a.y, b.x, b.y, q.x, q.y); } else if (cmd[0] === 'Z') ctx.closePath(); });
  ctx.stroke();
  if (n.sel !== null && p[n.sel]) { const cmd = p[n.sel]; const A = fxNoTela(o, cmd[cmd.length - 2], cmd[cmd.length - 1]); const al = fxAlcas(o, n.sel); ctx.lineWidth = 1; ['ent', 'sai'].forEach(l => { const h = al[l]; if (!h) return; const q = fxNoTela(o, p[h.i][h.k], p[h.i][h.k + 1]); if (Math.hypot(q.x - A.x, q.y - A.y) < 1) return; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(q.x, q.y); ctx.stroke(); ctx.beginPath(); ctx.arc(q.x, q.y, 4, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke(); }); }
  fxAncoras(o).forEach(a => { if (p[a.i][0] !== 'M' && fxParceiro(o, a.i) !== null) return; const q = fxNoTela(o, a.x, a.y); const s = a.i === n.sel || (fxParceiro(o, a.i) === n.sel); ctx.fillStyle = s ? '#FF6A2B' : '#fff'; ctx.strokeStyle = '#FF6A2B'; ctx.lineWidth = 1.5; ctx.fillRect(q.x - 4, q.y - 4, 8, 8); ctx.strokeRect(q.x - 4, q.y - 4, 8, 8); });
  ctx.restore();
}

/* ---------- paper.js ---------- */
async function fxPaper() { await fxLib('paper'); if (!ED.ps) { ED.ps = new paper.PaperScope(); const cv = document.createElement('canvas'); cv.width = cv.height = 10; ED.ps.setup(cv); } ED.ps.activate(); ED.ps.project.clear(); return ED.ps; }
function fxParaPaper(ps, o) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg">${o.toSVG()}</svg>`;
  const item = ps.project.importSVG(svg, { expandShapes: true, insert: true });
  const paths = item.getItems({ match: it => (it instanceof ps.CompoundPath || it instanceof ps.Path) && !(it.parent instanceof ps.CompoundPath) });
  if (!paths.length) return null;
  const abs = paths.map(p => { const q = p.clone({ insert: false }); q.transform(p.parent.globalMatrix); if (q instanceof ps.Path && !q.closed && o.type !== 'line') q.closePath(); return q; });
  return abs.reduce((a, b) => a.unite(b, { insert: false }));
}
function fxDePaper(r, base, nome) {
  const d = r.pathData; if (!d || r.area !== undefined && Math.abs(r.area) < 0.5) return null;
  const est = fxEstilo(base); const o = new fabric.Path(d, { ...est, fillRule: 'evenodd', nome: nome || est.nome || 'Vetor' });
  if (!est.fill && !est.stroke) o.set('fill', '#D9D9D9'); if (est.grad) { o.grad = est.grad; fxGradiente(o); }
  return fxPathAjusta(o);
}
async function fxBooleana(op) {
  const c = ED.canvas; let sel = fxSelecao().filter(o => fxEhVetor(o) && !o.isFrame);
  if (sel.length < 2) return toast('Selecione duas ou mais formas.');
  try {
    c.discardActiveObject();
    sel = await fxTextosParaCurvas(sel);
    const ord = sel.slice().sort((a, b) => c.getObjects().indexOf(a) - c.getObjects().indexOf(b)); const base = ord[0]; const idx = c.getObjects().indexOf(base);
    const ps = await fxPaper(); const ps2 = ord.map(o => fxParaPaper(ps, o)); if (ps2.some(x => !x)) return toast('Uma das formas não pôde ser convertida.');
    const nomes = { unir: 'União', subtrair: 'Subtração', intersecao: 'Interseção', excluir: 'Exclusão', dividir: 'Divisão' }; let novos = [];
    if (op === 'dividir') {
      let pecas = [ps2[0]];
      for (let k = 1; k < ps2.length; k++) { const X = ps2[k]; const nv = []; let resto = X; pecas.forEach(P => { const a = P.intersect(X, { insert: false }), b = P.subtract(X, { insert: false }); nv.push(a, b); resto = resto.subtract(P, { insert: false }); }); nv.push(resto); pecas = nv.filter(q => Math.abs(q.area) > 0.5); }
      pecas.forEach((q, i) => { const f = fxDePaper(q, ord[Math.min(i, ord.length - 1)], 'Parte ' + (i + 1)); if (f) novos.push(f); });
    } else {
      let r = ps2[0];
      if (op === 'unir') r = ps2.reduce((a, b) => a.unite(b, { insert: false }));
      if (op === 'subtrair') { const resto = ps2.slice(1).reduce((a, b) => a.unite(b, { insert: false })); r = ps2[0].subtract(resto, { insert: false }); }
      if (op === 'intersecao') r = ps2.reduce((a, b) => a.intersect(b, { insert: false }));
      if (op === 'excluir') r = ps2.reduce((a, b) => a.exclude(b, { insert: false }));
      const f = fxDePaper(r, base, nomes[op]); if (f) novos.push(f);
    }
    ps.project.clear();
    if (!novos.length) { toast('O resultado ficou vazio. As formas precisam se sobrepor.'); return; }
    ED.restaurando = true; ord.forEach(o => c.remove(o)); novos.forEach((f, i) => c.insertAt(f, Math.min(idx + i, c.getObjects().length), false)); ED.restaurando = false;
    c.setActiveObject(novos.length === 1 ? novos[0] : new fabric.ActiveSelection(novos, { canvas: c })); c.requestRenderAll(); fxMuda(); fxProps();
  } catch (e) { ED.restaurando = false; console.error(e); toast('Não consegui combinar: ' + e.message); }
}
async function fxTextosParaCurvas(sel) { const r = []; for (const o of sel) { if (o.type === 'textbox') { const n = await fxTextoCurvas(o, true); r.push(n || o); } else r.push(o); } return r; }
async function fxConverteVetor(sel) {
  const c = ED.canvas; const out = [];
  try {
    c.discardActiveObject();
    for (const o of sel) {
      if (o.type === 'path' || o.isFrame) { out.push(o); continue; }
      if (o.type === 'textbox') { const n = await fxTextoCurvas(o); if (n) out.push(n); continue; }
      if (!fxEhVetor(o)) continue;
      const ps = await fxPaper(); const pp = fxParaPaper(ps, o); if (!pp) continue; const f = fxDePaper(pp, o); ps.project.clear(); if (!f) continue;
      if (o.type === 'line') { f.set({ fill: '', stroke: o.stroke, strokeWidth: o.strokeWidth }); }
      f.fillRule = 'nonzero'; const idx = c.getObjects().indexOf(o); ED.restaurando = true; c.remove(o); c.insertAt(f, idx, false); ED.restaurando = false; out.push(f);
    }
    if (out.length) { c.setActiveObject(out.length === 1 ? out[0] : new fabric.ActiveSelection(out, { canvas: c })); fxMuda(); fxProps(); } c.requestRenderAll();
  } catch (e) { ED.restaurando = false; toast('Não consegui converter: ' + e.message); }
  return out;
}

/* ---------- texto em curvas ---------- */
const FX_FONTE_ID = { 'Geist': ['geist-sans', 'geist'], 'Instrument Serif': ['instrument-serif'], 'DM Serif Display': ['dm-serif-display'] };
async function fxFonteBuffer(familia, peso, italico) {
  ED.fontes = ED.fontes || {}; const k = familia + peso + italico; if (ED.fontes[k]) return ED.fontes[k];
  if (window.FX_FONTES_PROPRIAS && FX_FONTES_PROPRIAS[familia]) return (ED.fontes[k] = opentype.parse(FX_FONTES_PROPRIAS[familia]));
  const ids = FX_FONTE_ID[familia] || [familia.toLowerCase().replace(/\s+/g, '-')]; const pesos = [peso, 400, 700, 500, 600, 300, 800, 900].filter((v, i, a) => a.indexOf(v) === i);
  for (const id of ids) for (const w of pesos) for (const st of italico ? ['italic', 'normal'] : ['normal']) {
    try { const r = await fetch(`https://cdn.jsdelivr.net/fontsource/fonts/${id}@latest/latin-${w}-${st}.woff`); if (!r.ok) continue; const f = opentype.parse(await r.arrayBuffer()); ED.fontes[k] = f; return f; } catch (e) { }
  }
  throw new Error('não achei o arquivo da fonte ' + familia);
}
async function fxTextoPath(o) {
  await fxLib('opentype'); const font = await fxFonteBuffer(o.fontFamily, +o.fontWeight || 400, o.fontStyle === 'italic');
  const fs = o.fontSize; let y = -o.height / 2; let d = '';
  o._textLines.forEach((chars, i) => {
    const linha = chars.join(''); const h = o.getHeightOfLine(i); const base = y + h / o.lineHeight - fs * o._fontSizeFraction;
    const x = -o.width / 2 + (o._getLineLeftOffset ? o._getLineLeftOffset(i) : 0);
    if (linha.trim()) d += font.getPath(linha, x, base, fs, { kerning: true, letterSpacing: (o.charSpacing || 0) / 1000 }).toPathData(3) + ' ';
    y += h;
  });
  if (!d.trim()) return null;
  const est = fxEstilo(o); const p = new fabric.Path(d, { ...est, stroke: o.stroke || null, strokeWidth: o.stroke ? o.strokeWidth : 0, nome: (o.text || 'Texto').slice(0, 24), fillRule: 'nonzero' });
  const centro = fabric.util.transformPoint(p.pathOffset, o.calcTransformMatrix());
  p.set({ scaleX: o.scaleX, scaleY: o.scaleY, angle: o.angle, flipX: o.flipX, flipY: o.flipY, skewX: o.skewX }); p.setPositionByOrigin(centro, 'center', 'center'); p.setCoords();
  if (o.grad) { p.grad = o.grad; fxGradiente(p); } else if (o.fill && typeof o.fill === 'object') p.set('fill', o.fill);
  return p;
}
async function fxTextoCurvas(o, silencio) {
  const c = ED.canvas;
  try {
    const p = await fxTextoPath(o); if (!p) return null;
    const idx = c.getObjects().indexOf(o); ED.restaurando = true; c.remove(o); c.insertAt(p, idx, false); ED.restaurando = false;
    if (!silencio) { c.setActiveObject(p); c.requestRenderAll(); fxMuda(); fxProps(); toast('Texto convertido em curvas.'); }
    return p;
  } catch (e) { ED.restaurando = false; toast('Não consegui converter o texto: ' + e.message); return null; }
}

/* ---------- máscara ---------- */
function fxRelativo(alvo, o) { const M = fabric.util.multiplyTransformMatrices(fabric.util.invertTransform(alvo.calcTransformMatrix()), o.calcTransformMatrix()); return fabric.util.qrDecompose(M); }
function fxMascara() {
  const c = ED.canvas; const sel = fxSelecao().filter(o => !o.isFrame); if (sel.length < 2) return toast('Selecione a forma da máscara e o que vai dentro dela.');
  c.discardActiveObject(); const ord = sel.slice().sort((a, b) => c.getObjects().indexOf(a) - c.getObjects().indexOf(b)); const m = ord[0]; let conteudo = ord.slice(1);
  let alvo = conteudo[0]; ED.restaurando = true;
  if (conteudo.length > 1 || alvo.clipPath) { const idx = c.getObjects().indexOf(conteudo[conteudo.length - 1]); conteudo.forEach(o => c.remove(o)); alvo = new fabric.Group(conteudo, { nome: 'Grupo' }); c.insertAt(alvo, idx - conteudo.length + 1, false); }
  m.clone(cl => {
    const d = fxRelativo(alvo, m); cl.set({ originX: 'center', originY: 'center', left: d.translateX, top: d.translateY, scaleX: d.scaleX, scaleY: d.scaleY, angle: d.angle, skewX: d.skewX, skewY: 0, absolutePositioned: false, opacity: 1, shadow: null });
    alvo.clipPath = cl; alvo.mascara = true; alvo.nome = 'Máscara'; alvo.dirty = true;
    const iM = c.getObjects().indexOf(m); c.remove(m); if (c.getObjects().indexOf(alvo) > iM) { } ED.restaurando = false;
    c.setActiveObject(alvo); c.requestRenderAll(); fxMuda(); fxProps(); toast('Máscara aplicada. Para soltar, botão direito > Soltar máscara.');
  }, FX_PROPS);
}
function fxSoltaMascara(o) {
  const c = ED.canvas; if (!o || !o.clipPath) return; const m = o.clipPath;
  m.clone(cl => { const M = fabric.util.multiplyTransformMatrices(o.calcTransformMatrix(), m.calcTransformMatrix()); const d = fabric.util.qrDecompose(M); cl.set({ originX: 'left', originY: 'top', scaleX: d.scaleX, scaleY: d.scaleY, angle: d.angle, skewX: d.skewX, skewY: 0, opacity: 1, nome: 'Forma da máscara' }); cl.setPositionByOrigin(new fabric.Point(d.translateX, d.translateY), 'center', 'center'); cl.setCoords();
    o.clipPath = null; o.mascara = false; o.dirty = true; c.insertAt(cl, c.getObjects().indexOf(o), false); c.setActiveObject(o); c.requestRenderAll(); fxMuda(); fxProps(); }, FX_PROPS);
}

/* ---------- vetorizar imagem ---------- */
function fxVetorizar(img) {
  if (!img || img.type !== 'image') return;
  modal(`<h2>Vetorizar imagem</h2><p class="sub">Transforma a foto ou desenho em formas vetoriais editáveis.</p>
  <div class="two"><label class="f"><span>Cores</span><select class="in" name="cores"><option value="2">2 (preto e branco)</option><option value="4">4</option><option value="8" selected>8</option><option value="16">16</option><option value="32">32</option></select></label><label class="f"><span>Detalhe</span><select class="in" name="det"><option value="20">Pouco (formas limpas)</option><option value="8" selected>Médio</option><option value="2">Muito</option></select></label></div>
  <label class="ck" style="margin-top:10px"><input type="checkbox" name="fundo" checked> Tirar o fundo (cor mais comum nas bordas)</label>
  <div class="acts"><button class="btn" data-x>Cancelar</button><button class="btn pri">Vetorizar</button></div>`, async d => {
    fecha(); toast('Vetorizando...');
    try {
      await fxLib('tracer'); const c = ED.canvas; const el = img._element; const W = img.width, H = img.height; const k = Math.min(1, 900 / Math.max(W, H));
      const cv = document.createElement('canvas'); cv.width = Math.round(W * k); cv.height = Math.round(H * k); const x = cv.getContext('2d'); x.drawImage(el, img.cropX || 0, img.cropY || 0, W, H, 0, 0, cv.width, cv.height);
      const dados = x.getImageData(0, 0, cv.width, cv.height);
      const n = +d.cores; const svg = ImageTracer.imagedataToSVG(dados, { numberofcolors: n, colorquantcycles: 3, pathomit: +d.det, ltres: 1, qtres: 1, roundcoords: 2, strokewidth: 0, linefilter: n <= 2, blurradius: 0, viewbox: true, desc: false, colorsampling: n <= 2 ? 0 : 2, pal: n <= 2 ? [{ r: 0, g: 0, b: 0, a: 255 }, { r: 255, g: 255, b: 255, a: 255 }] : undefined });
      fabric.loadSVGFromString(svg, objs => {
        let os = objs.filter(o => o && o.fill !== 'rgba(0,0,0,0)' && o.opacity !== 0);
        if (d.fundo) { const borda = fxCorBorda(dados); os = os.filter(o => { try { const cc = new fabric.Color(o.fill).getSource(); return Math.abs(cc[0] - borda[0]) + Math.abs(cc[1] - borda[1]) + Math.abs(cc[2] - borda[2]) > 30; } catch (e) { return true; } }); }
        if (!os.length) return toast('Não sobrou nada para vetorizar. Tente com mais cores.');
        const moldura = new fabric.Rect({ left: 0, top: 0, width: cv.width, height: cv.height, fill: 'rgba(0,0,0,0)', strokeWidth: 0, selectable: false });
        const g = new fabric.Group([moldura].concat(os), { nome: (img.nome || 'Imagem') + ' vetor' });
        const cx = 0, cy = 0;
        g.set({ scaleX: img.scaleX / k * (W * k / cv.width), scaleY: img.scaleY / k * (H * k / cv.height), angle: img.angle, flipX: img.flipX, flipY: img.flipY });
        g.setPositionByOrigin(fabric.util.transformPoint({ x: cx, y: cy }, img.calcTransformMatrix()), 'center', 'center'); g.setCoords();
        c.insertAt(g, c.getObjects().indexOf(img) + 1, false); img.visible = false; c.setActiveObject(g); c.requestRenderAll(); fxMuda(); fxProps();
        toast(`Pronto: ${os.length} formas. A imagem original ficou oculta nas camadas.`);
      });
    } catch (e) { toast('Não consegui vetorizar: ' + e.message); }
  });
}
function fxCorBorda(d) { const cont = {}; const W = d.width, H = d.height, px = d.data; const add = (x, y) => { const i = (y * W + x) * 4; const k = (px[i] >> 4) + ',' + (px[i + 1] >> 4) + ',' + (px[i + 2] >> 4); cont[k] = (cont[k] || 0) + 1; }; for (let x = 0; x < W; x += 2) { add(x, 0); add(x, H - 1); } for (let y = 0; y < H; y += 2) { add(0, y); add(W - 1, y); } const top = Object.entries(cont).sort((a, b) => b[1] - a[1])[0][0].split(',').map(v => v * 16 + 8); return top; }
