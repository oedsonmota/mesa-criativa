/* Mesa Criativa · inovações do Canvas: busca de comandos (⌘K), desdobrar uma arte em vários formatos,
   componentes (mestre e cópias que se atualizam) com kit de marca por cliente, versões e aprovação do cliente. */

FX_PROPS.push('comp', 'compMestre');
const nvId = () => Math.random().toString(36).slice(2, 9);
const nvSemAcento = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/* ================= ⌘K: busca de comandos ================= */
function nvComandos() {
  const lista = [];
  const anda = (itens, trilha) => itens.forEach(it => { if (it === '-' || it.d) return; const t = it.t.replace(/^✓ /, ''); if (it.sub) return anda(it.sub, trilha.concat(t)); lista.push({ t, onde: trilha.join(' › '), k: it.k, a: it.a }); });
  psMenuDef().forEach(([n, itens]) => anda(itens, [n]));
  FERR.forEach(f => { if (f === '|') return; lista.push({ t: f[2], onde: 'Ferramenta', k: PS_TECLA[f[0]] || '', a: () => f[0] === 'image' ? $('#fxfile').click() : fxFerramenta(f[0]) }); });
  Object.entries(PS_PAINEIS).forEach(([id, p]) => lista.push({ t: 'Painel ' + p.t, onde: 'Janela', a: () => psMostra(id) }));
  const vistos = new Set(); return lista.filter(x => { const k = x.onde + x.t; if (vistos.has(k)) return false; vistos.add(k); return true; });
}
function nvPaleta() {
  if ($('#nvpal')) return; psMenuFecha && psMenuFecha();
  const todos = nvComandos(); let achados = todos, i = 0;
  const d = document.createElement('div'); d.id = 'nvpal'; d.className = 'nv-pal';
  d.innerHTML = `<div class="nv-box"><div class="nv-in">${fxi('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>')}<input placeholder="O que você quer fazer? Ex.: remover fundo, exportar PSD, desdobrar" autocomplete="off" spellcheck="false"><kbd>esc</kbd></div><div class="nv-l"></div></div>`;
  document.body.appendChild(d); const inp = d.querySelector('input'), l = d.querySelector('.nv-l');
  const desenha = () => { l.innerHTML = achados.length ? achados.slice(0, 60).map((c, j) => `<button class="${j === i ? 'on' : ''}" data-j="${j}"><span>${esc(c.t)}</span><em>${esc(c.onde)}</em>${c.k ? `<kbd>${esc(c.k)}</kbd>` : ''}</button>`).join('') : '<p class="nv-vz">Nada com esse nome. Tente outra palavra.</p>'; const on = l.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' }); l.querySelectorAll('button').forEach(b => { b.onmousemove = () => { if (i !== +b.dataset.j) { i = +b.dataset.j; desenha(); } }; b.onclick = () => roda(achados[+b.dataset.j]); }); };
  const fecha = () => d.remove();
  const roda = c => { fecha(); if (c) setTimeout(() => c.a(), 0); };
  inp.oninput = () => { const q = nvSemAcento(inp.value).split(/\s+/).filter(Boolean); achados = !q.length ? todos : todos.map(c => { const alvo = nvSemAcento(c.t + ' ' + c.onde); if (!q.every(w => alvo.includes(w))) return null; const tt = nvSemAcento(c.t); return { c, p: (tt.startsWith(q[0]) ? 0 : tt.includes(q[0]) ? 1 : 2) + tt.length / 200 }; }).filter(Boolean).sort((a, b) => a.p - b.p).map(x => x.c); i = 0; desenha(); };
  inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') return fecha(); if (e.key === 'ArrowDown') { e.preventDefault(); i = Math.min(achados.length - 1, i + 1); desenha(); } if (e.key === 'ArrowUp') { e.preventDefault(); i = Math.max(0, i - 1); desenha(); } if (e.key === 'Enter') { e.preventDefault(); roda(achados[i]); } };
  d.onpointerdown = e => { if (e.target === d) fecha(); };
  desenha(); setTimeout(() => inp.focus(), 0);
}

/* ================= Desdobrar em formatos ================= */
const NV_FORMATOS = [['Feed quadrado', 1080, 1080], ['Feed 4:5', 1080, 1350], ['Stories e Reels', 1080, 1920], ['Paisagem 16:9', 1920, 1080], ['Link (1,91:1)', 1200, 628], ['Capa YouTube', 1280, 720], ['Retângulo médio', 300, 250], ['Banner topo', 728, 90], ['Arranha-céu', 160, 600], ['Banner celular', 320, 50], ['Pinterest 2:3', 1000, 1500], ['A4 vertical', 1240, 1754]];
function nvDesdobrar() {
  const at = ED.canvas.getActiveObject(); const fr = at && at.isFrame ? at : fxFrameEm(at ? at.getCenterPoint() : fxCentroTela());
  if (!fr) return toast('Selecione a prancheta que vai ser desdobrada.');
  const W = Math.round(fr.getScaledWidth()), H = Math.round(fr.getScaledHeight()); let marcados; try { marcados = JSON.parse(localStorage.getItem('mesa-desdobra') || 'null'); } catch (e) { }
  marcados = marcados || ['Feed quadrado', 'Stories e Reels', 'Paisagem 16:9'];
  modal(`<h2>Desdobrar em formatos</h2><p class="sub">A partir de <b>${esc(fr.nome || 'Prancheta')}</b> (${W} × ${H}). Cada formato vira uma prancheta nova ao lado, com fundo cobrindo tudo e o resto reposicionado na proporção.</p>
  <div class="nv-fm">${NV_FORMATOS.filter(f => !(f[1] === W && f[2] === H)).map(f => `<label class="nv-f"><input type="checkbox" name="f_${f[0]}" ${marcados.includes(f[0]) ? 'checked' : ''}><i style="aspect-ratio:${f[1]}/${f[2]}"></i><span>${f[0]}<em>${f[1]} × ${f[2]}</em></span></label>`).join('')}</div>
  <div class="two" style="margin-top:12px"><label class="f"><span>Outro tamanho (largura × altura)</span><input class="in" name="outro" placeholder="Ex.: 1584 × 396"></label><label class="f"><span>Margem de segurança</span><select class="in" name="margem"><option value="0.04">Normal</option><option value="0.07">Folgada</option><option value="0.02">Justa</option></select></label></div>
  <div class="acts"><button class="btn" data-x>Cancelar</button><button class="btn pri">Desdobrar</button></div>`, async dd => {
    const esc1 = NV_FORMATOS.filter(f => dd['f_' + f[0]]); const m = String(dd.outro || '').match(/(\d+)\s*[x×*]\s*(\d+)/i); if (m) esc1.push(['Personalizado', +m[1], +m[2]]);
    if (!esc1.length) return toast('Escolha pelo menos um formato.');
    try { localStorage.setItem('mesa-desdobra', JSON.stringify(esc1.map(f => f[0]))); } catch (e) { }
    fecha(); toast('Desdobrando em ' + esc1.length + ' formato' + (esc1.length > 1 ? 's' : '') + '...');
    const novos = await nvDesdobraEm(fr, esc1, +dd.margem || .04); fxEnquadra(fxLimites([fr, ...novos]), true); toast('Pronto: ' + novos.length + ' formato' + (novos.length > 1 ? 's' : '') + ' ao lado da original.');
  });
}
const nvClona = o => new Promise(ok => o.clone(cl => ok(cl), FX_PROPS));
async function nvDesdobraEm(fr, formatos, margem) {
  const c = ED.canvas; const W = fr.getScaledWidth(), H = fr.getScaledHeight(); const filhos = fxDentro(fr).filter(o => o !== fr);
  let x = Math.max(...fxFrames().map(f => f.left + f.getScaledWidth())) + 160; const y = fr.top; const novos = []; ED.acaoNome = 'Desdobrar em formatos'; ED.syncando = true;
  for (const [nome, W2, H2] of formatos) {
    const nf = await nvClona(fr); nf.set({ left: x, top: y, width: W2, height: H2, scaleX: 1, scaleY: 1, nome: `${fr.nome || 'Prancheta'} · ${nome}` }); fxFrameEstilo(nf); if (fr.grade) nf.grade = JSON.parse(JSON.stringify(fr.grade)); c.add(nf); nf.sendToBack(); novos.push(nf);
    const kx = W2 / W, ky = H2 / H, s = Math.min(kx, ky), mg = Math.min(W2, H2) * margem;
    for (const o of filhos) {
      const b = o.getBoundingRect(true, true); const cl = await nvClona(o); const fundo = b.width >= W * .85 && b.height >= H * .85;
      const fx = (b.left + b.width / 2 - fr.left) / W, fy = (b.top + b.height / 2 - fr.top) / H; let k;
      if (fundo) k = Math.max(W2 / b.width, H2 / b.height);
      else { k = s; if (o.type === 'textbox') { const dentro = Math.min(1, (W2 - mg * 2) / (b.width * k)); k *= dentro; } }
      cl.set({ scaleX: (cl.scaleX || 1) * k, scaleY: (cl.scaleY || 1) * k }); cl.setCoords(); c.add(cl);
      const nb = cl.getBoundingRect(true, true); let cx, cy;
      if (fundo) { cx = x + W2 / 2 + (fx - .5) * (nb.width - W2) * 0; cy = y + H2 / 2; }
      else {
        cx = x + fx * W2; cy = y + fy * H2;
        const minX = x + mg + nb.width / 2, maxX = x + W2 - mg - nb.width / 2, minY = y + mg + nb.height / 2, maxY = y + H2 - mg - nb.height / 2;
        cx = minX > maxX ? x + W2 / 2 : Math.min(maxX, Math.max(minX, cx)); cy = minY > maxY ? y + H2 / 2 : Math.min(maxY, Math.max(minY, cy));
      }
      cl.set({ left: cl.left + (cx - (nb.left + nb.width / 2)), top: cl.top + (cy - (nb.top + nb.height / 2)) }); cl.setCoords();
      if (cl.compMestre) cl.compMestre = false;
    }
    x += W2 + 160;
  }
  ED.syncando = false; c.requestRenderAll(); fxMuda(); return novos;
}

/* ================= Componentes ================= */
const nvMestres = () => ED.canvas.getObjects().filter(o => o.compMestre && o.comp);
const nvCopias = id => ED.canvas.getObjects().filter(o => o.comp === id && !o.compMestre);
function nvCompCria() {
  const c = ED.canvas; let o = c.getActiveObject(); if (!o) return toast('Selecione o que vai virar componente.'); if (o.isFrame) return toast('Pranchetas não viram componente. Selecione os elementos dentro dela.');
  if (o.type === 'activeSelection') { fxAcao('agrupar'); o = c.getActiveObject(); }
  if (o.comp && o.compMestre) return toast('Isso já é um componente.');
  o.comp = 'c' + nvId(); o.compMestre = true; o.nome = '❖ ' + String(o.nome || 'Componente').replace(/^❖\s*/, ''); ED.acaoNome = 'Criar componente';
  nvCompAssina(o); c.requestRenderAll(); fxMuda(); fxProps(); toast('Componente criado. Use "Inserir cópia" e, quando mudar o mestre, todas as cópias mudam junto.');
}
async function nvCompCopia(id) {
  const m = nvMestres().find(x => x.comp === id) || nvMestres()[0]; if (!m) return toast('Ainda não há componentes neste design.');
  const cl = await nvClona(m); const p = fxCentroTela(); const b = cl.getBoundingRect(true, true);
  cl.set({ compMestre: false, comp: m.comp, nome: String(m.nome).replace(/^❖\s*/, '◇ '), left: cl.left + (p.x - b.left - b.width / 2) + 24, top: cl.top + (p.y - b.top - b.height / 2) + 24 }); cl.setCoords();
  ED.acaoNome = 'Inserir cópia do componente'; ED.canvas.add(cl); ED.canvas.setActiveObject(cl); ED.canvas.requestRenderAll();
}
function nvCompSolta() { const o = ED.canvas.getActiveObject(); if (!o || !o.comp) return; o.comp = null; o.compMestre = false; o.nome = String(o.nome || '').replace(/^[❖◇]\s*/, ''); ED.acaoNome = 'Desvincular do componente'; fxMuda(); fxProps(); toast('Agora é um elemento solto.'); }
function nvCompMestreVai() { const o = ED.canvas.getActiveObject(); const m = o && nvMestres().find(x => x.comp === o.comp); if (!m) return; ED.canvas.setActiveObject(m); fxEnquadra(fxCaixa(m), true); ED.canvas.requestRenderAll(); fxProps(); }
const nvSemPosicao = o => { const j = o.toObject(FX_PROPS); ['left', 'top', 'angle', 'scaleX', 'scaleY', 'nome', 'compMestre', 'flipX', 'flipY'].forEach(k => delete j[k]); return JSON.stringify(j); };
function nvCompAssina(o) { ED.compSig = ED.compSig || {}; ED.compSig[o.comp] = nvSemPosicao(o); }
let nvSyncPend = false;
async function nvCompSync() {
  if (!ED || ED.syncando || ED.restaurando || nvSyncPend) return; ED.compSig = ED.compSig || {};
  const mudou = nvMestres().filter(m => { const s = nvSemPosicao(m); if (ED.compSig[m.comp] === undefined) { ED.compSig[m.comp] = s; return false; } return ED.compSig[m.comp] !== s; });
  if (!mudou.length) return; nvSyncPend = true; ED.syncando = true; const c = ED.canvas; let n = 0;
  for (const m of mudou) {
    ED.compSig[m.comp] = nvSemPosicao(m);
    for (const cp of nvCopias(m.comp)) {
      const cl = await nvClona(m); const i = c.getObjects().indexOf(cp); if (i < 0) continue;
      const kx = (cp.scaleX || 1) / (m.scaleX || 1), ky = (cp.scaleY || 1) / (m.scaleY || 1);
      cl.set({ left: cp.left, top: cp.top, angle: cp.angle, scaleX: (cl.scaleX || 1) * kx * (m.scaleX || 1) / (cl.scaleX || 1), scaleY: (cl.scaleY || 1) * ky * (m.scaleY || 1) / (cl.scaleY || 1), compMestre: false, comp: m.comp, nome: cp.nome, flipX: cp.flipX, flipY: cp.flipY });
      cl.set({ scaleX: cp.scaleX, scaleY: cp.scaleY }); cl.setCoords();
      const ativo = c.getActiveObject() === cp; c.remove(cp); c.insertAt(cl, i, false); if (ativo) c.setActiveObject(cl); n++;
    }
  }
  ED.syncando = false; nvSyncPend = false; c.requestRenderAll(); if (n) { ED.acaoNome = 'Atualizar cópias do componente'; fxHist(); fxCamadas(); fxSalva(); }
}

/* ================= Kit de marca por cliente ================= */
PS_PAINEIS.marca = { t: 'Marca', ic: '<path d="M4 7l8-4 8 4v10l-8 4-8-4z"/><path d="M4 7l8 4 8-4M12 11v10"/>' };
PS_PAINEIS.versoes = { t: 'Versões', ic: '<rect x="3" y="7" width="13" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-3"/>' };
const nvKitCli = () => (ED.kitCli !== undefined ? ED.kitCli : (ED.it.cliente_id || ''));
const nvKit = () => { const k = (fxEstilos().kits || {})[nvKitCli() || 'geral'] || {}; return { cores: k.cores || [], fontes: k.fontes || [], logos: k.logos || [] }; };
const nvKitSalva = muda => fxEstilosSalva(d => { d.kits = d.kits || {}; const id = nvKitCli() || 'geral'; const k = d.kits[id] || { cores: [], fontes: [], logos: [] }; muda(k); d.kits[id] = k; }).then(() => psMarcaPainel());
function psMarcaPainel() {
  const el = $('#ps-marca'); if (!el || !ED) return; const k = nvKit(); const at = ED.canvas.getActiveObject(); const cli = (S.clientes || []).find(x => x.id === nvKitCli());
  const ms = nvMestres();
  el.innerHTML = `<div class="pp nv-kit"><label class="f"><span>Kit de marca de</span><select class="in" id="nvkc"><option value="">Kit geral (seu estúdio)</option>${(S.clientes || []).map(x => `<option value="${x.id}" ${x.id === nvKitCli() ? 'selected' : ''}>${esc(x.nome)}${x.empresa ? ' · ' + esc(x.empresa) : ''}</option>`).join('')}</select></label>
  <div class="fx-sub">Cores${k.cores.length ? '' : ''}</div><div class="nv-cores">${k.cores.map((c, i) => `<button style="background:${c.v}" data-kc="${i}" title="${esc(c.nome || c.v)} · clique aplica, ⌥ clique remove"></button>`).join('')}<button class="nv-add" id="nvkca" title="Guardar a cor de frente (${ED.cor})">+</button></div>
  <div class="fx-sub">Fontes</div><div class="nv-fts">${k.fontes.map((f, i) => `<button data-kf="${i}" style="font-family:'${esc(f.familia)}';font-weight:${f.peso || 400}"><span>${esc(f.familia)}</span><em>${f.peso || 400}</em><i data-kfx="${i}" title="Remover">×</i></button>`).join('') || '<p class="mut2 small" style="margin:0">Selecione um texto e guarde a fonte dele aqui.</p>'}</div>
  <button class="btn sm nv-mini" id="nvkfa" ${at && at.type === 'textbox' ? '' : 'disabled'}>Guardar fonte do texto selecionado</button>
  <div class="fx-sub">Logos e elementos</div><div class="nv-logos">${k.logos.map((l, i) => `<button data-kl="${i}" title="Inserir ${esc(l.nome)}">${l.thumb ? `<img src="${l.thumb}" alt="">` : ''}<span>${esc(l.nome)}</span><i data-klx="${i}" title="Remover">×</i></button>`).join('') || '<p class="mut2 small" style="margin:0">Selecione o logo na área e guarde aqui. Ele entra em qualquer design desse cliente.</p>'}</div>
  <button class="btn sm nv-mini" id="nvkla" ${at && !at.isFrame ? '' : 'disabled'}>Guardar seleção no kit</button>
  <div class="fx-sub" style="margin-top:16px">Componentes deste design</div>
  <div class="nv-comps">${ms.map(m => `<div class="nv-comp"><b>${esc(String(m.nome).replace(/^❖\s*/, ''))}</b><span>${nvCopias(m.comp).length} cópia${nvCopias(m.comp).length === 1 ? '' : 's'}</span><button class="btn sm" data-cc="${m.comp}">Inserir cópia</button></div>`).join('') || '<p class="mut2 small" style="margin:0 0 8px">Transforme um elemento em componente: mudou o mestre, mudam todas as cópias.</p>'}</div>
  <div class="row" style="margin-top:8px">${at && at.comp && !at.compMestre ? '<button class="btn sm" id="nvcm">Ir para o mestre</button><button class="btn sm" id="nvcs">Desvincular</button>' : `<button class="btn sm" id="nvcc" ${at && !at.isFrame && !at.comp ? '' : 'disabled'}>Criar componente</button>`}</div></div>`;
  $('#nvkc').onchange = e => { ED.kitCli = e.target.value; psMarcaPainel(); };
  $('#nvkca').onclick = () => nvKitSalva(k => { if (!k.cores.some(c => c.v.toLowerCase() === ED.cor.toLowerCase())) k.cores.push({ v: ED.cor }); });
  el.querySelectorAll('[data-kc]').forEach(b => b.onclick = e => { const cor = k.cores[+b.dataset.kc]; if (e.altKey) return nvKitSalva(kk => kk.cores.splice(+b.dataset.kc, 1)); ED.cor = cor.v; psCoresUI(); const s = fxSelecao(); if (s.length) { s.forEach(o => { o.grad = null; o.set(e.shiftKey ? 'stroke' : 'fill', cor.v); }); ED.canvas.requestRenderAll(); fxMuda(); fxProps(); } });
  $('#nvkfa').onclick = () => { const o = ED.canvas.getActiveObject(); if (!o || o.type !== 'textbox') return; nvKitSalva(k => { if (!k.fontes.some(f => f.familia === o.fontFamily && +f.peso === +o.fontWeight)) k.fontes.push({ familia: o.fontFamily, peso: +o.fontWeight || 400 }); }); };
  el.querySelectorAll('[data-kf]').forEach(b => b.onclick = e => { if (e.target.dataset.kfx) return nvKitSalva(kk => kk.fontes.splice(+e.target.dataset.kfx, 1)); const f = k.fontes[+b.dataset.kf]; const s = fxSelecao().filter(o => o.type === 'textbox'); if (!s.length) return toast('Selecione um texto.'); fxCarregaFonte(f.familia).then(() => { s.forEach(o => { o.set({ fontFamily: f.familia, fontWeight: f.peso }); o.initDimensions(); }); ED.canvas.requestRenderAll(); fxMuda(); fxProps(); }); });
  $('#nvkla').onclick = () => { const o = ED.canvas.getActiveObject(); if (!o || o.isFrame) return; const nome = prompt('Nome para guardar no kit:', String(o.nome || 'Logo').replace(/^[❖◇]\s*/, '')); if (!nome) return; let thumb = ''; try { const b = o.getBoundingRect(true, true); thumb = fxRender({ left: b.left, top: b.top, width: b.width, height: b.height }, Math.min(1, 120 / Math.max(b.width, b.height)), 'png'); } catch (x) { } const j = o.toObject(FX_PROPS); if (JSON.stringify(j).length > 900000) return toast('Esse elemento é pesado demais para o kit. Guarde uma versão menor ou em vetor.'); nvKitSalva(k => k.logos.push({ nome, thumb, obj: j })); };
  el.querySelectorAll('[data-kl]').forEach(b => b.onclick = e => { if (e.target.dataset.klx) return nvKitSalva(kk => kk.logos.splice(+e.target.dataset.klx, 1)); const l = k.logos[+b.dataset.kl]; fabric.util.enlivenObjects([l.obj], ([o]) => { const p = fxCentroTela(); const bb = o.getBoundingRect(true, true); o.set({ left: o.left + p.x - bb.left - bb.width / 2, top: o.top + p.y - bb.top - bb.height / 2, comp: null, compMestre: false }); ED.canvas.add(o); ED.canvas.setActiveObject(o); ED.canvas.requestRenderAll(); }); });
  el.querySelectorAll('[data-cc]').forEach(b => b.onclick = () => nvCompCopia(b.dataset.cc));
  const cc = $('#nvcc'); if (cc) cc.onclick = nvCompCria; const cm = $('#nvcm'); if (cm) cm.onclick = nvCompMestreVai; const cs = $('#nvcs'); if (cs) cs.onclick = nvCompSolta;
}

/* ================= Versões e aprovação ================= */
const nvPg = () => ED.paginas[ED.pag];
const nvStatus = i => { const cs = (ED.coments || []).filter(c => !c.pai && c.pagina === i && /^(✅ Aprovado|🔁 Ajuste)/.test(c.texto || '')); const u = cs[cs.length - 1]; return u ? (/^✅/.test(u.texto) ? { ok: true, nome: u.nome } : { ok: false, nome: u.nome, txt: u.texto }) : null; };
function nvVersaoSalva() {
  const p = nvPg(); const n = (p.versoes || []).length + 1; const nome = prompt('Nome da versão:', 'Versão ' + n); if (nome === null) return;
  fxPaginasGrava(); const fs = fxFrames(); const b = fs.length ? fxLimites(fs) : fxLimites(ED.canvas.getObjects()); if (!b) return toast('A página está vazia.');
  const thumb = fxRender(b, Math.min(1, 900 / Math.max(b.width, b.height)), 'jpeg', .78); const id = 'v' + nvId();
  p.versoes = (p.versoes || []).concat({ id, nome: nome || 'Versão ' + n, em: new Date().toISOString(), thumb });
  ED.it.dados.versoesFab = { ...(ED.it.dados.versoesFab || {}), [id]: p.fabric };
  while (p.versoes.length > 8) { const v = p.versoes.shift(); delete ED.it.dados.versoesFab[v.id]; }
  fxSalvaAgora(); psVersoesPainel(); toast('Versão guardada. O cliente vê as versões lado a lado no link.');
}
function psVersoesPainel() {
  const el = $('#ps-versoes'); if (!el || !ED) return; const vs = (nvPg().versoes || []).slice().reverse();
  el.innerHTML = `<div class="pp"><button class="btn pri sm" id="nvvs" style="width:100%;justify-content:center">Guardar versão desta página</button>
  ${vs.length ? `<div class="nv-vs">${vs.map(v => `<div class="nv-v"><img src="${v.thumb}" alt=""><div><b>${esc(v.nome)}</b><span>${new Date(v.em).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></div><div class="nv-va"><button class="btn sm" data-vc="${v.id}">Comparar</button><button class="btn sm" data-vr="${v.id}">Voltar a ela</button></div></div>`).join('')}</div>` : '<p class="fx-vz" style="padding:12px 0 0">Guarde uma versão antes de cada rodada de ajuste. No link, o cliente compara a atual com as anteriores.</p>'}</div>`;
  $('#nvvs').onclick = nvVersaoSalva;
  el.querySelectorAll('[data-vc]').forEach(b => b.onclick = () => nvCompara(b.dataset.vc));
  el.querySelectorAll('[data-vr]').forEach(b => b.onclick = () => { const fab = (ED.it.dados.versoesFab || {})[b.dataset.vr]; if (!fab) return toast('Essa versão só tem a imagem guardada.'); if (!confirm('Voltar a página para essa versão? O estado atual vira uma versão antes, para você não perder nada.')) return; const p = nvPg(); fxPaginasGrava(); const id = 'v' + nvId(); const fs = fxFrames(); const bb = fs.length ? fxLimites(fs) : fxLimites(ED.canvas.getObjects()); p.versoes = (p.versoes || []).concat({ id, nome: 'Antes de voltar', em: new Date().toISOString(), thumb: bb ? fxRender(bb, Math.min(1, 900 / Math.max(bb.width, bb.height)), 'jpeg', .78) : '' }); ED.it.dados.versoesFab[id] = p.fabric; fxRestaura(JSON.stringify(fab)); setTimeout(() => { fxMuda(); psVersoesPainel(); }, 200); });
}
function nvCompara(id) {
  const v = (nvPg().versoes || []).find(x => x.id === id); if (!v) return; const fs = fxFrames(); const b = fs.length ? fxLimites(fs) : fxLimites(ED.canvas.getObjects()); const agora = b ? fxRender(b, Math.min(1, 900 / Math.max(b.width, b.height)), 'jpeg', .8) : '';
  const d = document.createElement('div'); d.className = 'nv-cmp'; d.innerHTML = `<div class="nv-cmpb"><div class="nv-cmph"><b>Comparar versões</b><button class="btn sm" data-f>Fechar</button></div><div class="nv-cmpg"><figure><img src="${v.thumb}"><figcaption>${esc(v.nome)}</figcaption></figure><figure><img src="${agora}"><figcaption>Agora</figcaption></figure></div></div>`;
  document.body.appendChild(d); const f = () => d.remove(); d.querySelector('[data-f]').onclick = f; d.onpointerdown = e => { if (e.target === d) f(); }; document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { f(); document.removeEventListener('keydown', k, true); } }, true);
}


/* ================= fotos fora do design (leve para abrir e salvar) ================= */
const NV_LIMITE = 60000; const nvSubindo = new WeakSet(); const nvUrlCache = new Map();
async function nvSobeDataUrl(src, nome) {
  if (nvUrlCache.has(src)) return nvUrlCache.get(src);
  if (!S.user || !sb.storage) return null;
  const blob = await (await fetch(src)).blob(); const ext = /png/.test(blob.type) ? 'png' : /webp/.test(blob.type) ? 'webp' : /gif/.test(blob.type) ? 'gif' : 'jpg';
  const arq = `${S.user.id}/imagens/${Date.now()}-${nvId()}.${ext}`;
  const { error } = await sb.storage.from('mesa').upload(arq, blob, { contentType: blob.type || 'image/png', upsert: false }); if (error) { console.warn('upload', error); return null; }
  const url = sb.storage.from('mesa').getPublicUrl(arq).data.publicUrl; nvUrlCache.set(src, url); return url;
}
async function nvExterna(o) {
  if (!ED || o.type !== 'image' || o.__cv || nvSubindo.has(o)) return false;
  const el = o._originalElement || o._element; const src = (el && el.src) || ''; if (!src.startsWith('data:') || src.length < NV_LIMITE) return false;
  nvSubindo.add(o);
  try {
    const url = await nvSobeDataUrl(src, o.nome); if (!url) return false;
    const im = new Image(); im.crossOrigin = 'anonymous'; await new Promise((ok, er) => { im.onload = ok; im.onerror = er; im.src = url; });
    if (!ED || o.__cv || (o._originalElement || o._element) !== el && o._originalElement !== el) return false;
    o.setElement(im, { width: o.width, height: o.height }); o._originalElement = im; o.crossOrigin = 'anonymous';
    if (o.filters && o.filters.length) o.applyFilters(); o.dirty = true; return true;
  } catch (e) { console.warn('externa', e); return false; } finally { nvSubindo.delete(o); }
}
async function nvExternaJSON(j) {
  let mudou = false; const anda = async lista => { for (const o of lista || []) { if (o.type === 'image' && typeof o.src === 'string' && o.src.startsWith('data:') && o.src.length >= NV_LIMITE) { const url = await nvSobeDataUrl(o.src, o.nome); if (url) { o.src = url; o.crossOrigin = 'anonymous'; mudou = true; } } if (o.objects) await anda(o.objects); if (o.clipPath && o.clipPath.objects) await anda(o.clipPath.objects); } };
  if (j && j.objects) await anda(j.objects); return mudou;
}
let nvExtT = 0, nvExtRodando = false;
function nvExternaTudo() {
  clearTimeout(nvExtT); nvExtT = setTimeout(async () => {
    if (!ED || nvExtRodando) return; nvExtRodando = true; const ed = ED; let mudou = false;
    try {
      const imgs = ed.canvas.getObjects().flatMap(o => o.type === 'group' ? o.getObjects() : [o]).filter(o => o.type === 'image');
      for (const o of imgs) { if (ED !== ed) break; if (await nvExterna(o)) mudou = true; }
      if (ED === ed && !ed.__migrou) { ed.__migrou = true; for (let i = 0; i < ed.paginas.length; i++) { if (i === ed.pag) continue; if (await nvExternaJSON(ed.paginas[i].fabric)) mudou = true; } const vf = ed.it.dados.versoesFab || {}; for (const k in vf) if (await nvExternaJSON(vf[k])) mudou = true; }
      if (ED === ed && mudou) { ed.canvas.requestRenderAll(); ed.hist = [JSON.stringify(fxJSON())]; ed.fut = []; if (ed.nomes) ed.nomes.set(ed.hist[0], 'Abrir'); fxSalvaAgora(); }
    } finally { nvExtRodando = false; }
  }, 1500);
}

/* ================= ligações com o resto do editor ================= */
(() => {
  // menus
  const md0 = psMenuDef; psMenuDef = function () {
    const m = md0(); const at = ED && ED.canvas.getActiveObject(); const add = (menu, pos, itens) => { const g = m.find(x => x[0] === menu); if (g) g[1].splice(pos < 0 ? g[1].length + pos + 1 : pos, 0, ...itens); };
    add('Arquivo', 4, [{ t: 'Buscar comando...', k: '⌘K', a: nvPaleta }, '-']);
    add('Arquivo', -1, ['-', { t: 'Guardar versão desta página...', a: nvVersaoSalva }, { t: 'Ver versões', a: () => psMostra('versoes') }]);
    add('Imagem', 0, [{ t: 'Desdobrar em formatos...', k: '⇧⌘D', a: nvDesdobrar }, '-']);
    add('Camada', 3, ['-', { t: 'Componente', sub: [{ t: 'Criar componente', k: '⌥⌘K', a: nvCompCria, d: !at || at.isFrame || !!at.comp }, { t: 'Inserir cópia do componente', a: () => nvCompCopia(at && at.comp), d: !nvMestres().length }, { t: 'Ir para o mestre', a: nvCompMestreVai, d: !at || !at.comp || at.compMestre }, { t: 'Desvincular cópia', a: nvCompSolta, d: !at || !at.comp }] }]);
    add('Janela', 2, [{ t: 'Kit de marca e componentes', a: () => psMostra('marca') }]);
    return m;
  };
  // histórico: sincroniza componentes depois de cada mudança
  const h0 = fxHist; fxHist = function (inicial) { const r = h0.apply(this, arguments); if (!inicial && ED && !ED.syncando) setTimeout(nvCompSync, 0); if (ED) nvExternaTudo(); return r; };
  // páginas: guarda as versões e mostra o status de aprovação
  const g0 = fxPaginasGrava; fxPaginasGrava = function () { const r = g0.apply(this, arguments); return r.map((x, i) => ({ ...x, versoes: ED.paginas[i].versoes || [] })); };
  const p0 = fxPaginas; fxPaginas = function () { p0.apply(this, arguments); if (!ED) return; $$('[data-pg]').forEach(r => { const st = nvStatus(+r.dataset.pg); if (!st) return; const s = document.createElement('em'); s.className = 'nv-st ' + (st.ok ? 'ok' : 'aj'); s.textContent = st.ok ? 'Aprovada' : 'Ajuste'; s.title = st.ok ? `Aprovada por ${st.nome}` : `${st.nome}: ${st.txt}`; r.appendChild(s); }); };
  const c0 = fxComentCarrega; fxComentCarrega = async function () { const r = await c0.apply(this, arguments); if (ED) fxPaginas(); return r; };
  // painéis novos acompanham a seleção
  const pr0 = fxProps; fxProps = function () { const r = pr0.apply(this, arguments); if (ED && window.PSL) { if (psVisivel('marca')) psMarcaPainel(); if (psVisivel('versoes')) psVersoesPainel(); } return r; };
  const pv0 = psAtualizaVisiveis; psAtualizaVisiveis = function () { pv0.apply(this, arguments); if (!ED) return; if (psVisivel('marca')) psMarcaPainel(); if (psVisivel('versoes')) psVersoesPainel(); };
  // espaço de trabalho "Design" ganha o painel Marca
  PS_ESPACOS['Design'].grupos[2].abas.push('marca'); PS_ESPACOS['Revisão com cliente'].grupos[0].abas.push('versoes');
  // botão da busca na barra de menus
  const m0 = psMonta; psMonta = function () { m0.apply(this, arguments); const cm = $('#psmb [data-fx=comentarios]'); if (cm && !$('#nvbusca')) { const b = document.createElement('button'); b.className = 'ps-busca'; b.id = 'nvbusca'; b.title = 'Buscar comando (⌘K)'; b.innerHTML = fxi('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>') + '<span>Buscar comando</span><kbd>⌘K</kbd>'; b.onclick = nvPaleta; cm.before(b); } };
  // atalhos
  document.addEventListener('keydown', e => {
    if (!ED || S.view !== 'tela') return; const at = ED.canvas.getActiveObject(); if ((at && at.isEditing) || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return; const mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
    if (mod && !e.shiftKey && !e.altKey && k === 'k') { e.preventDefault(); e.stopImmediatePropagation(); return nvPaleta(); }
    if (mod && e.altKey && k === 'k') { e.preventDefault(); e.stopImmediatePropagation(); return nvCompCria(); }
    if (mod && e.shiftKey && k === 'd') { e.preventDefault(); e.stopImmediatePropagation(); return nvDesdobrar(); }
  }, true);
})();
