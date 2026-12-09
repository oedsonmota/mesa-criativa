/* Mesa Criativa · perfil por área e Conteúdo (calendário de peças e aprovação pelo cliente) */

/* ---------- perfil por área ---------- */
const AREAS = [
  ['marca', 'Designer de marca'], ['grafico', 'Designer gráfico'], ['social', 'Social media'], ['copy', 'Copywriter'],
  ['estrategia', 'Estrategista'], ['motion', 'Motion designer'], ['video', 'Editor de vídeo'], ['web', 'Web designer'], ['foto', 'Fotógrafo']
];
const ETAPAS_AREA = {
  marca: 'Imersão | 1 semana\nEstratégia | 1 semana\nCriação | 2 semanas\nApresentação | 3 dias\nAjustes e entrega | 1 semana',
  grafico: 'Briefing | 2 dias\nCriação | 1 semana\nAjustes | 3 dias\nArquivos finais | 1 dia',
  social: 'Planejamento do mês | 3 dias\nProdução | 1 semana\nAprovação | 2 dias\nAgendamento | 1 dia\nRelatório | fim do mês',
  copy: 'Briefing | 1 dia\nPesquisa | 2 dias\nPrimeira versão | 3 dias\nRevisão | 2 dias\nVersão final | 1 dia',
  estrategia: 'Diagnóstico | 1 semana\nPesquisa | 1 semana\nPosicionamento | 1 semana\nPlano de ação | 3 dias\nApresentação | 1 dia',
  motion: 'Roteiro | 2 dias\nStoryboard | 3 dias\nAnimação | 1 semana\nAjustes | 3 dias\nRender final | 1 dia',
  video: 'Roteiro e decupagem | 2 dias\nEdição | 4 dias\nCor e som | 2 dias\nAjustes | 2 dias\nEntrega | 1 dia',
  web: 'Arquitetura | 3 dias\nWireframe | 4 dias\nDesign | 1 semana\nDesenvolvimento | 2 semanas\nPublicação | 2 dias',
  foto: 'Pré-produção | 3 dias\nSessão | 1 dia\nSeleção | 2 dias\nTratamento | 4 dias\nEntrega | 1 dia'
};
const perfil = () => { const c = (S.itens || []).find(i => i.tipo === 'config' && i.titulo === 'perfil'); return (c && c.dados.areas) || []; };
window.etapasPerfil = () => { const a = perfil()[0]; return a ? ETAPAS_AREA[a] : null; };
window.areasTxt = () => perfil().map(k => (AREAS.find(a => a[0] === k) || [])[1]).filter(Boolean).join(', ').toLowerCase();
async function salvaPerfil(areas) {
  let c = (S.itens || []).find(i => i.tipo === 'config' && i.titulo === 'perfil');
  if (c) { c.dados.areas = areas; await salvaItem(c, true); } else await criaItem({ tipo: 'config', titulo: 'perfil', dados: { areas } });
}
function modalPerfil(primeira) {
  const sel = new Set(perfil());
  modal(`<h2>${primeira ? 'Com o que você trabalha?' : 'Suas áreas'}</h2><p class="sub">A Mesa se ajusta: processo padrão, modelos de documento e de briefing, e o jeito que a IA escreve. Pode marcar mais de uma.</p>
  <div class="areas">${AREAS.map(([k, n]) => `<button type="button" class="area ${sel.has(k) ? 'on' : ''}" data-k="${k}">${n}</button>`).join('')}</div>
  <div class="acts"><button class="btn" data-x>${primeira ? 'Depois' : 'Cancelar'}</button><button class="btn pri">Salvar</button></div>`, async () => {
    const areas = $$('.area.on').map(b => b.dataset.k); if (!areas.length) return toast('Marque pelo menos uma área.');
    await salvaPerfil(areas); fecha(); render(); toast('Pronto. A Mesa agora fala a sua língua.');
  });
  $$('.area').forEach(b => b.onclick = () => b.classList.toggle('on'));
}
A.perfil = () => modalPerfil(false);

/* modelos extras por área */
Object.assign(MODELOS_DOC, {
  roteiro: ['Roteiro de Reels', '<h2>Gancho (0 a 3s)</h2><p></p><h2>Desenvolvimento</h2><p></p><h2>Virada</h2><p></p><h2>Chamada</h2><p></p><h2>Texto na tela</h2><ul><li></li></ul><h2>Legenda</h2><p></p>'],
  vendas: ['Página de vendas', '<h2>Promessa</h2><p></p><h2>Para quem é</h2><ul><li></li></ul><h2>O problema</h2><p></p><h2>A solução</h2><p></p><h2>O que vem dentro</h2><ul><li></li></ul><h2>Prova</h2><p></p><h2>Oferta e garantia</h2><p></p><h2>Perguntas frequentes</h2><p></p>'],
  emails: ['Sequência de e-mails', '<h2>E-mail 1: abertura</h2><p>Assunto:</p><p></p><h2>E-mail 2: problema</h2><p>Assunto:</p><p></p><h2>E-mail 3: oferta</h2><p>Assunto:</p><p></p>'],
  diagnostico: ['Diagnóstico estratégico', '<h2>Onde a marca está</h2><p></p><h2>O que o cliente percebe</h2><p></p><h2>Concorrência</h2><p></p><h2>Riscos</h2><ul><li></li></ul><h2>Oportunidades</h2><ul><li></li></ul>'],
  persona: ['Persona', '<h2>Quem é</h2><p></p><h2>O que quer</h2><p></p><h2>O que trava a compra</h2><p></p><h2>Onde está</h2><p></p><h2>Frases que ela diria</h2><ul><li></li></ul>'],
  posicionamento: ['Posicionamento', '<h2>Para quem</h2><p></p><h2>Que problema resolve</h2><p></p><h2>Por que é diferente</h2><p></p><h2>Prova</h2><p></p><h2>Frase de posicionamento</h2><p></p>'],
  relatorio: ['Relatório mensal de redes', '<h2>Números do mês</h2><ul><li>Alcance:</li><li>Seguidores:</li><li>Engajamento:</li></ul><h2>O que funcionou</h2><p></p><h2>O que não funcionou</h2><p></p><h2>Próximo mês</h2><ul><li></li></ul>'],
  storyboard: ['Roteiro e storyboard', '<h2>Ideia</h2><p></p><h2>Cenas</h2><ol><li>Cena 1 · 0 a 2s ·</li><li>Cena 2 ·</li><li>Cena 3 ·</li></ol><h2>Trilha e som</h2><p></p><h2>Formatos de saída</h2><ul><li>9:16</li><li>1:1</li></ul>'],
  decupagem: ['Decupagem de vídeo', '<h2>Material bruto</h2><p></p><h2>Trechos escolhidos</h2><ul><li>00:00 a 00:00 ·</li></ul><h2>Ordem da edição</h2><p></p>'],
  mapasite: ['Mapa do site', '<h2>Páginas</h2><ul><li>Home</li><li>Sobre</li><li>Serviços</li><li>Contato</li></ul><h2>Objetivo de cada página</h2><p></p><h2>Conteúdo que o cliente precisa mandar</h2><ul><li></li></ul>'],
  ensaio: ['Plano de ensaio', '<h2>Objetivo das fotos</h2><p></p><h2>Local e luz</h2><p></p><h2>Lista de cenas</h2><ul><li></li></ul><h2>Figurino e objetos</h2><p></p>']
});
Object.assign(MODELOS_FORM, {
  copy: ['Briefing de copy', ['Produto ou serviço|texto', 'Para quem você vende?|longo', 'Qual a maior objeção de quem não compra?|longo', 'Tom de voz|escolha|Descontraído;Sério;Provocador;Acolhedor', 'Onde o texto vai rodar?|escolha|Instagram;Site;E-mail;Anúncio']],
  motion: ['Briefing de vídeo e motion', ['O que o vídeo precisa comunicar?|longo', 'Duração|escolha|Até 15s;30s;1 minuto;Mais de 1 minuto', 'Formatos|escolha|9:16;1:1;16:9;Todos', 'Referências (links)|longo', 'Tem trilha ou locução?|texto']],
  estrategia: ['Briefing de estratégia', ['Faturamento médio por mês|escolha|Até R$ 50 mil;R$ 50 a 200 mil;Acima de R$ 200 mil', 'Maior problema do negócio hoje|longo', 'Quem é o cliente ideal?|longo', 'Concorrentes diretos|longo', 'Meta para os próximos 12 meses|longo']],
  foto: ['Briefing de ensaio', ['Para que são as fotos?|longo', 'Local|texto', 'Quantas fotos finais?|escolha|Até 20;20 a 50;Mais de 50', 'Referências (links)|longo']]
});

/* pergunta o perfil uma vez */
DEPOIS.push(() => {
  if (S.view === 'inicio' && !perfil().length && !S.perguntouPerfil && !$('.ov')) { S.perguntouPerfil = true; setTimeout(() => modalPerfil(true), 400); }
});
const estudioOrig = VIEWS.estudio;
VIEWS.estudio = () => estudioOrig() + `<div class="card rise" style="padding:18px;margin-top:14px"><div class="row" style="justify-content:space-between"><div><div class="sec-t" style="margin:0 0 4px">Suas áreas</div><div class="small">${esc(areasTxt() || 'Nenhuma escolhida')}</div></div><button class="btn sm" data-a="perfil">Mudar</button></div></div>`;

/* ---------- conteúdo ---------- */
const ST_POST = [['ideia', 'Ideia', '#6B6B6B'], ['producao', 'Produção', '#7B95FF'], ['aprovacao', 'Com o cliente', '#E8A93C'], ['ajuste', 'Ajuste pedido', '#F2655A'], ['aprovado', 'Aprovado', '#46C072'], ['publicado', 'Publicado', '#C46BFF']];
const REDES = ['Instagram', 'TikTok', 'LinkedIn', 'YouTube', 'Facebook', 'Pinterest', 'Site', 'E-mail', 'Impresso', 'Outro'];
const FORMATOS = ['Post', 'Carrossel', 'Reels', 'Stories', 'Vídeo', 'Texto', 'Peça gráfica', 'Anúncio', 'Apresentação'];
const stPost = k => ST_POST.find(s => s[0] === k) || ST_POST[0];
S.contModo = S.contModo || 'quadro';
NAV.splice(NAV.findIndex(n => n[0] === 'documentos'), 0, ['conteudo', 'Conteúdo', 'grid', 'Criação']);
NAV.find(n => n[0] === 'quadros')[2] = 'img';
ACAO.conteudo = ['novoPost', 'Nova peça'];
CONT.conteudo = () => itens('post').filter(p => p.status === 'ajuste' || (p.status === 'aprovado' && !p.dados.visto)).length || '';
const midia1 = p => (p.dados.midia || [])[0];
const ehVideo = u => /\.(mp4|webm|mov)(\?|$)/i.test(u || '');
const thumbPost = p => { const m = midia1(p); return m ? (ehVideo(m) ? `<video src="${esc(m)}" muted></video>` : /^(data:image|https?:)/.test(m) && !/youtu|vimeo|drive\.google/.test(m) ? `<img src="${esc(m)}" alt="" loading="lazy">` : `<span class="vz">${ic('ext')}</span>`) : `<span class="vz">${ic(p.dados.formato === 'Texto' ? 'note' : 'img')}</span>`; };
VIEWS.conteudo = () => {
  const ps = itens('post').filter(p => !S.filtroCli || p.cliente_id === S.filtroCli);
  const topo = intro('Conteúdo', 'Posts, peças, vídeos e textos de cada cliente. Mande para aprovação e o cliente aprova ou pede ajuste pela sala, sem WhatsApp perdido.',
    `<div class="row"><select class="in" id="fcli" style="width:auto;min-width:170px">${optsClientes(S.filtroCli).replace('Sem cliente', 'Todos os clientes')}</select><div class="seg"><button data-a="contModo" data-m="quadro" class="${S.contModo === 'quadro' ? 'on' : ''}">Quadro</button><button data-a="contModo" data-m="calendario" class="${S.contModo === 'calendario' ? 'on' : ''}">Calendário</button></div></div>`);
  if (!itens('post').length) return topo + vazio('grid', 'Organize o que vai para o ar', 'Crie peças com data, rede, formato, legenda e arquivo. Quando estiver pronta, mande para o cliente aprovar.', `<button class="btn pri" data-a="novoPost">${ic('plus')}Nova peça</button>`, ['Calendário editorial do mês', 'Aprovação pelo cliente na sala', 'Legenda com contador de caracteres', 'Funciona para post, vídeo, texto e peça gráfica']);
  if (S.contModo === 'calendario') {
    const [y, m] = S.mes.split('-').map(Number); const ini0 = new Date(y, m - 1, 1); const dow = (ini0.getDay() + 6) % 7;
    const dias = []; for (let i = -dow; i < 42 - dow; i++) dias.push(new Date(y, m - 1, 1 + i).toISOString().slice(0, 10));
    const nome = (n => n[0].toUpperCase() + n.slice(1))(ini0.toLocaleDateString('pt-BR', { month: 'long' })) + ' de ' + y;
    return topo + `<div class="card cal rise"><div class="calh"><div class="row"><button class="btn sm" data-a="mesAnt">${ic('left')}</button><button class="btn sm" data-a="mesHoje">Hoje</button><button class="btn sm" data-a="mesProx">${ic('left', 'transform:scaleX(-1)')}</button></div><b>${nome}</b><div class="leg">${ST_POST.map(s => `<span><i style="background:${s[2]}"></i>${s[1]}</span>`).join('')}</div></div>
    <div class="calg">${['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map(d => `<div class="dw">${d}</div>`).join('')}${dias.map(d => `<div class="dia ${d.slice(0, 7) !== S.mes ? 'fora' : ''} ${d === hoje() ? 'hj' : ''}" data-a="postDia" data-d="${d}"><span class="n">${+d.slice(8)}</span>${ps.filter(p => p.data === d).map(p => `<div class="ch" style="background:${stPost(p.status)[2]}26;color:${stPost(p.status)[2]}" data-a="verPost" data-id="${p.id}">${esc(p.dados.formato || '')} · ${esc(p.titulo)}</div>`).join('')}</div>`).join('')}</div></div>`;
  }
  return topo + `<div class="kan" style="--cols:6">${ST_POST.map(([k, n, c]) => { const l = ps.filter(p => (p.status || 'ideia') === k).sort((a, b) => (a.data || '9').localeCompare(b.data || '9')); return `<div class="col" data-colp="${k}" style="--c:${c}"><h4><i></i>${n} <span>${l.length}</span></h4>${l.map(p => `<div class="kc pc" draggable="true" data-dragp="${p.id}" data-a="verPost" data-id="${p.id}"><div class="pth">${thumbPost(p)}${(p.dados.midia || []).length > 1 ? `<span class="nmid">${p.dados.midia.length}</span>` : ''}</div><b>${esc(p.titulo)}</b><div class="meta">${tagCli(p.cliente_id)}<span>${esc(p.dados.formato || '')}</span></div><div class="foot"><span>${esc(p.dados.rede || '')}</span><span style="color:${prazoCor(p.data, ['publicado', 'aprovado'].includes(k))}">${p.data ? prazoTxt(p.data) + (p.hora ? ' ' + esc(p.hora) : '') : 'Sem data'}</span></div></div>`).join('')}</div>`; }).join('')}</div>`;
};
function modalPost(p, base) {
  p = p || { titulo: '', status: 'ideia', data: null, hora: '', cliente_id: S.filtroCli || null, projeto_id: null, publico: false, dados: { rede: 'Instagram', formato: 'Post', legenda: '', midia: [] }, ...(base || {}) };
  p.dados.midia = p.dados.midia || [];
  const com = p.dados.comentarios || [];
  const url = p.projeto_id && proj(p.projeto_id) ? new URL('sala.html?t=' + proj(p.projeto_id).token, location.href).href : '';
  modal(`<h2>${p.id ? 'Peça' : 'Nova peça'}</h2><p class="sub">${p.id ? `<span class="chip" style="background:${stPost(p.status)[2]}26;color:${stPost(p.status)[2]}">${stPost(p.status)[1]}</span>` : 'Um post, um vídeo, um texto ou uma arte.'}</p>
  <label class="f"><span>Tema ou título</span><input class="in" name="titulo" required value="${esc(p.titulo)}" placeholder="Ex.: Carrossel 5 erros no home office" autofocus></label>
  <div class="three"><label class="f"><span>Rede</span><select class="in" name="rede">${REDES.map(r => `<option ${r === p.dados.rede ? 'selected' : ''}>${r}</option>`).join('')}</select></label><label class="f"><span>Formato</span><select class="in" name="formato">${FORMATOS.map(r => `<option ${r === p.dados.formato ? 'selected' : ''}>${r}</option>`).join('')}</select></label><label class="f"><span>Situação</span><select class="in" name="status">${ST_POST.map(([k, n]) => `<option value="${k}" ${k === p.status ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
  <div class="two"><label class="f"><span>Cliente</span><select class="in" name="cliente_id">${optsClientes(p.cliente_id)}</select></label><label class="f"><span>Projeto</span><select class="in" name="projeto_id">${optsProjetos(p.projeto_id)}</select><small>Precisa de projeto para o cliente aprovar pela sala.</small></label></div>
  <div class="two"><label class="f"><span>Publicação</span><input class="in" type="date" name="data" value="${p.data || ''}"></label><label class="f"><span>Hora</span><input class="in" type="time" name="hora" value="${esc(p.hora || '')}"></label></div>
  <label class="f"><span>Legenda ou texto <b class="mut2" id="cc" style="font-weight:400"></b></span><textarea class="in" name="legenda" rows="5" id="leg">${esc(p.dados.legenda || '')}</textarea></label>
  <div class="f"><span style="display:block;font-size:12.5px;font-weight:500;color:var(--ink2);margin-bottom:6px">Arquivos</span><div class="midias" id="mids">${p.dados.midia.map((m, i) => `<div class="mid">${ehVideo(m) ? `<video src="${esc(m)}" muted></video>` : /^data:image|\.(png|jpe?g|webp|gif)/i.test(m) ? `<img src="${esc(m)}">` : `<span class="small">${esc(m.slice(0, 40))}</span>`}<button type="button" data-tm="${i}">${ic('trash')}</button></div>`).join('')}<label class="mid add">${ic('plus')}<input type="file" accept="image/*" multiple hidden id="fup"></label></div>
  <input class="in" id="lnk" placeholder="Ou cole um link (vídeo, Drive, Figma) e aperte Enter" style="margin-top:8px"></div>
  ${com.length ? `<div class="sec-t" style="margin-top:6px">Retorno do cliente</div>${thread(com)}` : ''}
  <div class="acts" style="justify-content:space-between;flex-wrap:wrap">${p.id ? `<button class="btn ghost" type="button" id="del" style="color:var(--bad)">${ic('trash')}</button>` : '<span></span>'}<div class="row"><button class="btn" data-x>Cancelar</button>${p.status !== 'aprovacao' ? `<button class="btn ac" type="button" id="aprov">${ic('send')}Mandar para aprovação</button>` : `<button class="btn" type="button" id="cplk" ${url ? '' : 'disabled'}>${ic('link')}Link da sala</button>`}<button class="btn pri">Salvar</button></div></div>`, async d => { await guarda(d); fecha(); render(); toast('Peça salva.'); });
  const leg = $('#leg'), cc = $('#cc'); const conta = () => cc.textContent = leg.value.length + ' / 2.200'; leg.oninput = conta; conta();
  const redesenha = () => { $$('[data-tm]').forEach(b => b.onclick = () => { p.dados.midia.splice(+b.dataset.tm, 1); b.parentElement.remove(); }); };
  redesenha();
  $('#fup').onchange = async e => { for (const f of [...e.target.files].slice(0, 10)) { const u = await comprimeImagem(f, 1400); p.dados.midia.push(u); const div = document.createElement('div'); div.className = 'mid'; div.innerHTML = `<img src="${u}"><button type="button" data-tm="${p.dados.midia.length - 1}">${ic('trash')}</button>`; $('#mids').insertBefore(div, $('#mids .add')); } redesenha(); };
  $('#lnk').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const v = e.target.value.trim(); if (!v) return; p.dados.midia.push(v); const div = document.createElement('div'); div.className = 'mid'; div.innerHTML = ehVideo(v) ? `<video src="${esc(v)}" muted></video>` : `<span class="small">${esc(v.slice(0, 40))}</span>`; $('#mids').insertBefore(div, $('#mids .add')); e.target.value = ''; } };
  async function guarda(d) {
    const pj = d.projeto_id ? proj(d.projeto_id) : null;
    const o = { titulo: d.titulo, status: d.status, data: d.data || null, hora: d.hora || '', cliente_id: d.cliente_id || (pj && pj.cliente_id) || null, projeto_id: d.projeto_id || null, dados: { ...p.dados, rede: d.rede, formato: d.formato, legenda: d.legenda } };
    if (p.id) { Object.assign(p, o); await salvaItem(p, true); return p; }
    const n = await criaItem({ tipo: 'post', ...o }); if (n) p = n; return n;
  }
  const ap = $('#aprov'); if (ap) ap.onclick = async () => {
    const f = $('.md'); const d = Object.fromEntries(new FormData(f)); if (!d.titulo) return toast('Dê um título à peça.');
    if (!d.projeto_id) return toast('Escolha o projeto: é por ele que o cliente aprova na sala.');
    d.status = 'aprovacao'; const it = await guarda(d); if (!it) return; it.publico = true; await salvaItem(it, true);
    const pj = proj(it.projeto_id); const c = cli(it.cliente_id); const link = new URL('sala.html?t=' + pj.token, location.href).href;
    fecha(); render();
    modal(`<h2>Mandado para aprovação</h2><p class="sub">A peça já aparece na sala do projeto. Avise o cliente:</p><div class="pixcode" style="margin-bottom:14px">${esc(link)}</div><div class="acts" style="justify-content:flex-start"><a class="btn zap" target="_blank" href="${zap(c.whatsapp, `Oi, ${(c.nome || '').split(' ')[0]}! Tem peça nova para você aprovar: "${it.titulo}". É só abrir e clicar em Aprovar ou Pedir ajuste: ${link}`)}">${ic('zap')}Avisar no WhatsApp</a><button class="btn" type="button" id="cpl2">${ic('copy')}Copiar link</button></div>`, async () => { });
    $('#cpl2').onclick = async () => { await copiar(link); toast('Link copiado.'); };
  };
  const cp = $('#cplk'); if (cp) cp.onclick = async () => { await copiar(url); toast('Link da sala copiado.'); };
  const del = $('#del'); if (del) del.onclick = async () => { if (!confirm('Excluir esta peça?')) return; await apagaItem(p.id); fecha(); render(); };
  if (p.id && p.status === 'aprovado' && !p.dados.visto) { p.dados.visto = true; salvaItem(p); }
}
Object.assign(A, {
  novoPost: () => modalPost(), verPost: el => modalPost(item(el.dataset.id)), postDia: el => modalPost(null, { data: el.dataset.d }),
  contModo: el => { S.contModo = el.dataset.m; render(); }
});
// arrastar peças entre situações
let arrP = null;
document.addEventListener('dragstart', e => { const k = e.target.closest && e.target.closest('[data-dragp]'); if (k) { arrP = k.dataset.dragp; k.classList.add('arrasta'); } });
document.addEventListener('dragover', e => { const c = e.target.closest && e.target.closest('[data-colp]'); if (!c || !arrP) return; e.preventDefault(); $$('.col.alvo').forEach(x => x !== c && x.classList.remove('alvo')); c.classList.add('alvo'); });
document.addEventListener('drop', async e => { const c = e.target.closest && e.target.closest('[data-colp]'); if (!c || !arrP) return; e.preventDefault(); const p = item(arrP); arrP = null; $$('.col.alvo').forEach(x => x.classList.remove('alvo')); if (!p || p.status === c.dataset.colp) return render(); if (c.dataset.colp === 'aprovacao' && !p.projeto_id) { toast('Abra a peça e escolha o projeto para mandar ao cliente.'); return render(); } p.status = c.dataset.colp; if (p.status === 'aprovacao') p.publico = true; document.body.classList.add('quieto'); render(); await salvaItem(p, true); });
document.addEventListener('dragend', () => { arrP = null; });

/* aparece no Início */
const inicioOrig2 = VIEWS.inicio;
VIEWS.inicio = () => {
  const resp = itens('post').filter(p => p.status === 'ajuste' || (p.status === 'aprovado' && !p.dados.visto));
  const sem = itens('post').filter(p => p.data && p.data >= hoje() && p.data <= addDias(hoje(), 6) && p.status !== 'publicado');
  return inicioOrig2() + (resp.length || sem.length ? `<div class="duo" style="margin-top:24px">
    <div><div class="sec-t">Retorno dos clientes</div><div class="card list">${resp.length ? resp.map(p => `<div class="li" data-a="verPost" data-id="${p.id}" style="cursor:pointer"><div class="ic" style="background:${p.status === 'aprovado' ? 'var(--ok-soft);color:var(--ok)' : 'var(--bad-soft);color:var(--bad)'}">${ic(p.status === 'aprovado' ? 'check' : 'chat')}</div><div class="tx"><b>${esc(cli(p.cliente_id).nome || '')} ${p.status === 'aprovado' ? 'aprovou' : 'pediu ajuste em'} ${esc(p.titulo)}</b><span>${esc(((p.dados.comentarios || []).slice(-1)[0] || {}).texto || '')}</span></div></div>`).join('') : '<div class="empty small">Nenhum retorno novo.</div>'}</div></div>
    <div><div class="sec-t">Vai para o ar nesta semana</div><div class="card list">${sem.length ? sem.map(p => `<div class="li" data-a="verPost" data-id="${p.id}" style="cursor:pointer"><div class="ic" style="background:${stPost(p.status)[2]}26;color:${stPost(p.status)[2]}">${ic('grid')}</div><div class="tx"><b>${esc(p.titulo)}</b><span>${prazoTxt(p.data)}${p.hora ? ' ' + esc(p.hora) : ''} · ${esc(p.dados.rede || '')} · ${stPost(p.status)[1]}</span></div></div>`).join('') : '<div class="empty small">Nada agendado para esta semana.</div>'}</div></div></div>` : '');
};
