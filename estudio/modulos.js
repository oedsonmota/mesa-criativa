/* Mesa Criativa · áreas do estúdio: agenda, tarefas, documentos, biblioteca, quadros, canvas,
   formulários, brand hub, finanças (gastos), processo, equipe, configurações e agente */

Object.assign(I, {
  cal: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  task: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m8 12.5 2.8 2.8L16.5 9"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  grid: '<rect x="3" y="3" width="7.5" height="9" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="5" rx="1.5"/><rect x="13.5" y="11" width="7.5" height="10" rx="1.5"/><rect x="3" y="15" width="7.5" height="6" rx="1.5"/>',
  pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
  form: '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  gem: '<path d="M6 3h12l3 6-9 12L3 9z"/><path d="M3 9h18M9 3l3 18 3-18"/>',
  steps: '<circle cx="5" cy="12" r="2.5"/><circle cx="12" cy="12" r="2.5"/><circle cx="19" cy="12" r="2.5"/><path d="M7.5 12h2M14.5 12h2"/>',
  team: '<circle cx="8" cy="9" r="3"/><circle cx="17" cy="10" r="2.5"/><path d="M2.5 19c.6-3 2.9-4.8 5.5-4.8S12.9 16 13.5 19M14 15.3c2.6-.5 5.4.8 6.5 3.7"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', send: '<path d="M4 12 20 4l-5 16-3-7z"/><path d="m12 13 8-9"/>',
  img: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
  note: '<path d="M5 3h10l4 4v14H5z"/><path d="M15 3v4h4"/>', drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>', down: '<path d="M12 4v12M6 11l6 6 6-6M5 20h14"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>', bold: '<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z"/>', ital: '<path d="M10 5h8M6 19h8M14 5l-4 14"/>',
  list: '<path d="M9 7h11M9 12h11M9 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01"/>', h: '<path d="M5 5v14M15 5v14M5 12h10M19 12v7"/>', print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z"/>'
});

/* ---------- dados genéricos ---------- */
S.itens = S.itens || [];
const itens = t => (S.itens || []).filter(i => i.tipo === t);
const item = id => (S.itens || []).find(i => i.id === id);
async function criaItem(o) {
  const { data, error } = await sb.from('est_itens').insert(o).select().single();
  if (error) { toast('Não salvou: ' + erro(error)); return null; }
  S.itens.push(data); return data;
}
const tSalva = {};
function salvaItem(it, agora) {
  clearTimeout(tSalva[it.id]);
  const vai = async () => { const { id, user_id, token, created_at, ...resto } = it; resto.updated_at = it.updated_at = new Date().toISOString(); const { error } = await sb.from('est_itens').update(resto).eq('id', id); const s = $('#saved'); if (s) s.textContent = error ? 'Não salvou' : 'Salvo'; if (error) toast('Não salvou: ' + erro(error)); };
  const s = $('#saved'); if (s) s.textContent = 'Salvando...';
  if (agora) return vai(); tSalva[it.id] = setTimeout(vai, 700);
}
async function apagaItem(id) { const { error } = await sb.from('est_itens').delete().eq('id', id); if (error) return toast(erro(error)); S.itens = S.itens.filter(i => i.id !== id); }
const addDias = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const prazoTxt = d => { if (!d) return ''; const h = hoje(); if (d === h) return 'Hoje'; if (d === addDias(h, 1)) return 'Amanhã'; if (d === addDias(h, -1)) return 'Ontem'; return new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', ''); };
const prazoCor = (d, feito) => !d || feito ? 'var(--mut2)' : d < hoje() ? 'var(--bad)' : d <= addDias(hoje(), 1) ? 'var(--ac)' : 'var(--mut)';
const optsClientes = sel => `<option value="">Sem cliente</option>` + S.clientes.map(c => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${esc(c.nome)}${c.empresa && c.empresa !== c.nome ? ' · ' + esc(c.empresa) : ''}</option>`).join('');
const optsProjetos = (sel, cid) => `<option value="">Sem projeto</option>` + S.projetos.filter(p => !cid || p.cliente_id === cid).map(p => `<option value="${p.id}" ${p.id === sel ? 'selected' : ''}>${esc(p.titulo)}</option>`).join('');
const tagCli = id => { const c = cli(id); return c.id ? `<span class="tag"><i style="background:${corDe(c.id)}"></i><span>${esc(c.empresa || c.nome)}</span></span>` : '<span class="tag"><span class="mut2">Sem cliente</span></span>'; };
const intro = (t, p, extra) => `<div class="head"><div><h1>${t}</h1><p>${p}</p></div>${extra || ''}</div>`;
const vazio = (icone, titulo, texto, botoes, dicas) => `<div class="card vazio rise"><div class="vz-ic">${ic(icone)}</div><h3>${titulo}</h3><p>${texto}</p><div class="row" style="justify-content:center">${botoes || ''}</div>${dicas ? `<div class="dicas">${dicas.map(d => `<div>${ic('check')}<span>${d}</span></div>`).join('')}</div>` : ''}</div>`;
const sanitiza = html => { const d = new DOMParser().parseFromString('<div>' + (html || '') + '</div>', 'text/html'); d.querySelectorAll('script,style,iframe,object,embed').forEach(n => n.remove()); d.querySelectorAll('*').forEach(n => [...n.attributes].forEach(a => { if (/^on/i.test(a.name) || (/^(href|src)$/i.test(a.name) && /^\s*javascript:/i.test(a.value))) n.removeAttribute(a.name); })); return d.body.firstChild.innerHTML; };
function comprimeImagem(file, max = 900) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .82)); }; im.onerror = rej; im.src = r.result; }; r.onerror = rej; r.readAsDataURL(file); });
}

/* ---------- navegação nova ---------- */
NAV.splice(0, NAV.length,
  ['inicio', 'Início', 'home', ''], ['agenda', 'Agenda', 'cal', ''], ['tarefas', 'Tarefas', 'task', ''],
  ['clientes', 'Clientes', 'users', 'Clientes'], ['projetos', 'Propostas e projetos', 'doc', 'Clientes'], ['cobrancas', 'Finanças', 'wallet', 'Clientes'],
  ['documentos', 'Documentos', 'note', 'Criação'], ['biblioteca', 'Biblioteca', 'folder', 'Criação'], ['quadros', 'Quadros', 'grid', 'Criação'], ['canvas', 'Canvas', 'pen', 'Criação'], ['formularios', 'Formulários', 'form', 'Criação'], ['marca', 'Brand Hub', 'gem', 'Criação'],
  ['processo', 'Processo', 'steps', 'Estúdio'], ['equipe', 'Equipe', 'team', 'Estúdio'], ['estudio', 'Configurações', 'gear', 'Estúdio']);
MOB.splice(0, MOB.length, 'inicio', 'tarefas', 'clientes', 'projetos');
Object.assign(PAI, { doc: 'documentos', quadro: 'quadros', tela: 'canvas', form: 'formularios' });
Object.assign(ACAO, { agenda: ['novoEvento', 'Novo evento'], tarefas: ['novaTarefa', 'Nova tarefa'], documentos: ['novoDoc', 'Novo documento'], biblioteca: ['novoArquivo', 'Adicionar arquivo'], quadros: ['novoQuadro', 'Novo quadro'], canvas: ['novoCanvas', 'Novo canvas'], formularios: ['novoForm', 'Novo formulário'], equipe: ['novoMembro', 'Adicionar pessoa'], cobrancas: ['novoGasto', 'Lançar gasto'] });
Object.assign(CONT, { tarefas: () => itens('tarefa').filter(t => t.status !== 'feito' && t.data && t.data <= hoje()).length || '', formularios: () => itens('resposta').filter(r => r.status === 'nova').length || '' });

/* ---------- início: agenda de hoje ---------- */
VIEWS.inicio = () => {
  const h = hoje(); const ev = itens('evento').filter(e => e.data === h).sort((a, b) => (a.hora || '').localeCompare(b.hora || ''));
  const tf = itens('tarefa').filter(t => t.status !== 'feito' && t.data && t.data <= h);
  const resp = itens('resposta').filter(r => r.status === 'nova');
  const extra = `<div class="duo" style="margin-top:24px">
    <div><div class="sec-t">Agenda de hoje</div><div class="card list">${ev.length ? ev.map(e => `<div class="li" data-a="verEvento" data-id="${e.id}"><div class="ic" style="background:var(--info-soft);color:var(--info)">${ic('cal')}</div><div class="tx"><b>${esc(e.titulo)}</b><span>${esc(e.hora || 'Dia todo')}${e.cliente_id ? ' · ' + esc(cli(e.cliente_id).nome) : ''}</span></div>${e.dados.link ? `<a class="btn sm" href="${esc(e.dados.link)}" target="_blank" rel="noopener">Entrar</a>` : ''}</div>`).join('') : `<div class="empty small">Nenhum compromisso hoje. <a href="#/agenda">Abrir agenda</a></div>`}</div></div>
    <div><div class="sec-t">Tarefas para hoje</div><div class="card list">${tf.length ? tf.map(t => `<div class="li"><button class="chk ${t.status === 'feito' ? 'on' : ''}" data-a="checaTarefa" data-id="${t.id}">${ic('check')}</button><div class="tx" data-a="verTarefa" data-id="${t.id}" style="cursor:pointer"><b>${esc(t.titulo)}</b><span style="color:${prazoCor(t.data)}">${prazoTxt(t.data)}${t.cliente_id ? ' · ' + esc(cli(t.cliente_id).nome) : ''}</span></div></div>`).join('') : `<div class="empty small">Nada vencendo hoje. <a href="#/tarefas">Ver tarefas</a></div>`}</div></div></div>
    ${resp.length ? `<div class="sec-t" style="margin-top:24px">Briefings recebidos</div><div class="card list">${resp.map(r => `<div class="li"><div class="ic" style="background:var(--ok-soft);color:var(--ok)">${ic('form')}</div><div class="tx"><b>Nova resposta: ${esc(r.titulo)}</b><span>${dataBR(r.created_at)}</span></div><a class="btn sm" href="#/form/${r.dados.form}/respostas">Ler</a></div>`).join('')}</div>` : ''}`;
  return vInicio() + extra;
};

/* ---------- agenda ---------- */
S.mes = S.mes || hoje().slice(0, 7);
VIEWS.agenda = () => {
  const [y, m] = S.mes.split('-').map(Number); const ini0 = new Date(y, m - 1, 1); const dow = (ini0.getDay() + 6) % 7;
  const dias = []; for (let i = -dow; i < 42 - dow; i++) { const d = new Date(y, m - 1, 1 + i); dias.push(d.toISOString().slice(0, 10)); }
  const nomeMes = (n => n[0].toUpperCase() + n.slice(1))(ini0.toLocaleDateString('pt-BR', { month: 'long' })) + ' de ' + y;
  const chips = d => [
    ...itens('evento').filter(e => e.data === d).map(e => `<div class="ch ev" data-a="verEvento" data-id="${e.id}">${e.hora ? `<b>${esc(e.hora)}</b> ` : ''}${esc(e.titulo)}</div>`),
    ...itens('tarefa').filter(t => t.data === d).map(t => `<div class="ch tf ${t.status === 'feito' ? 'ok' : ''}" data-a="verTarefa" data-id="${t.id}">${esc(t.titulo)}</div>`),
    ...S.cobrancas.filter(b => b.vencimento === d && b.status === 'aberta').map(b => `<div class="ch cb" data-a="abrir" data-id="${b.projeto_id}">${brl(b.valor)} · ${esc(cli((proj(b.projeto_id) || {}).cliente_id).nome || '')}</div>`)
  ].join('');
  const prox = [...itens('evento').filter(e => e.data >= hoje() && e.data <= addDias(hoje(), 7)).map(e => [e.data, e.hora, 'ev', e]), ...itens('tarefa').filter(t => t.status !== 'feito' && t.data && t.data >= hoje() && t.data <= addDias(hoje(), 7)).map(t => [t.data, '', 'tf', t])].sort((a, b) => (a[0] + a[1]).localeCompare(b[0] + b[1]));
  return intro('Agenda', 'Reuniões, prazos de tarefas e vencimentos de cobrança num calendário só. Clique num dia para marcar algo.') + `
  <div class="agw"><div class="card cal rise">
    <div class="calh"><div class="row"><button class="btn sm" data-a="mesAnt">${ic('left')}</button><button class="btn sm" data-a="mesHoje">Hoje</button><button class="btn sm" data-a="mesProx">${ic('left', 'transform:scaleX(-1)')}</button></div><b>${nomeMes}</b><div class="leg"><span><i style="background:var(--info)"></i>Reunião</span><span><i style="background:var(--ac)"></i>Tarefa</span><span><i style="background:var(--ok)"></i>Cobrança</span></div></div>
    <div class="calg">${['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map(d => `<div class="dw">${d}</div>`).join('')}${dias.map(d => `<div class="dia ${d.slice(0, 7) !== S.mes ? 'fora' : ''} ${d === hoje() ? 'hj' : ''}" data-a="diaNovo" data-d="${d}"><span class="n">${+d.slice(8)}</span>${chips(d)}</div>`).join('')}</div>
  </div>
  <div class="card list rise" style="--d:2;align-self:start"><div class="sec-t" style="padding:14px 14px 0">Próximos 7 dias</div>${prox.length ? prox.map(([d, h, k, o]) => `<div class="li" data-a="${k === 'ev' ? 'verEvento' : 'verTarefa'}" data-id="${o.id}" style="cursor:pointer"><div class="ic" style="background:${k === 'ev' ? 'var(--info-soft);color:var(--info)' : 'var(--ac-soft);color:var(--ac)'}">${ic(k === 'ev' ? 'cal' : 'task')}</div><div class="tx"><b>${esc(o.titulo)}</b><span>${prazoTxt(d)}${h ? ' · ' + esc(h) : ''}</span></div></div>`).join('') : '<div class="empty small">Semana livre.</div>'}</div></div>`;
};
function modalEvento(e, dia) {
  e = e || { titulo: '', data: dia || hoje(), hora: '', cliente_id: null, dados: {} };
  modal(`<h2>${e.id ? 'Editar' : 'Novo'} compromisso</h2><p class="sub">Reunião, call, entrega, gravação.</p>
  <label class="f"><span>O que é</span><input class="in" name="titulo" required value="${esc(e.titulo)}" placeholder="Ex.: Call de apresentação" autofocus></label>
  <div class="two"><label class="f"><span>Dia</span><input class="in" type="date" name="data" required value="${e.data || ''}"></label><label class="f"><span>Hora</span><input class="in" type="time" name="hora" value="${esc(e.hora || '')}"></label></div>
  <label class="f"><span>Cliente</span><select class="in" name="cliente_id">${optsClientes(e.cliente_id)}</select></label>
  <label class="f"><span>Link da reunião</span><input class="in" type="url" name="link" value="${esc(e.dados.link || '')}" placeholder="https://meet.google.com/..."></label>
  <div class="acts" style="justify-content:space-between">${e.id ? `<button class="btn ghost" type="button" id="del" style="color:var(--bad)">${ic('trash')}Excluir</button>` : '<span></span>'}<div class="row"><button class="btn" data-x>Cancelar</button><button class="btn pri">Salvar</button></div></div>`, async d => {
    const o = { titulo: d.titulo, data: d.data, hora: d.hora || '', cliente_id: d.cliente_id || null, dados: { ...e.dados, link: d.link || '' } };
    if (e.id) { Object.assign(e, o); await salvaItem(e, true); } else if (!await criaItem({ tipo: 'evento', ...o })) return;
    fecha(); render(); toast('Agenda atualizada.');
  });
  const del = $('#del'); if (del) del.onclick = async () => { await apagaItem(e.id); fecha(); render(); };
}

/* ---------- tarefas ---------- */
S.filtroCli = S.filtroCli || '';
VIEWS.tarefas = () => {
  const cols = [['a_fazer', 'Para fazer', '#6B6B6B'], ['fazendo', 'Fazendo', '#FF6A2B'], ['feito', 'Feito', '#46C072']];
  const ts = itens('tarefa').filter(t => !S.filtroCli || t.cliente_id === S.filtroCli);
  const membros = itens('membro');
  return intro('Tarefas', 'Tudo que o estúdio tem para fazer. Arraste entre as colunas, marque o círculo quando terminar.', `<select class="in" id="fcli" style="width:auto;min-width:180px">${optsClientes(S.filtroCli).replace('Sem cliente', 'Todos os clientes')}</select>`) + `
  <div class="kan" style="--cols:3">${cols.map(([k, n, c]) => { const l = ts.filter(t => (t.status || 'a_fazer') === k).sort((a, b) => (a.data || '9').localeCompare(b.data || '9')); return `<div class="col" data-colt="${k}" style="--c:${c}"><h4><i></i>${n} <span>${l.length}</span></h4>
    ${k === 'a_fazer' ? `<form class="qadd" data-qadd="1"><input class="in" name="t" placeholder="+ Nova tarefa e Enter" autocomplete="off"></form>` : ''}
    ${l.map(t => { const m = membros.find(x => x.id === (t.dados || {}).resp); return `<div class="kc tk ${k === 'feito' ? 'feito' : ''}" draggable="true" data-dragt="${t.id}"><div class="tkh"><button class="chk ${k === 'feito' ? 'on' : ''}" data-a="checaTarefa" data-id="${t.id}">${ic('check')}</button><b data-a="verTarefa" data-id="${t.id}">${esc(t.titulo)}</b>${m ? `<span class="av2" style="background:${corDe(m.id)}" title="${esc(m.titulo)}">${esc(ini(m.titulo))}</span>` : ''}</div><div class="meta">${tagCli(t.cliente_id)}${t.data ? `<span style="color:${prazoCor(t.data, k === 'feito')}">${ic('cal', 'width:12px;height:12px;vertical-align:-1px')} ${prazoTxt(t.data)}</span>` : ''}</div>${t.projeto_id ? `<div class="foot"><span>${esc((proj(t.projeto_id) || {}).titulo || '')}</span></div>` : ''}</div>`; }).join('')}</div>`; }).join('')}</div>`;
};
function modalTarefa(t, base) {
  t = t || { titulo: '', status: 'a_fazer', data: null, cliente_id: null, projeto_id: null, dados: {}, ...(base || {}) };
  modal(`<h2>${t.id ? 'Tarefa' : 'Nova tarefa'}</h2><p class="sub">${t.id ? 'Criada em ' + dataBR(t.created_at) : 'Escreva como um verbo: "Enviar o KV", "Ajustar o manual".'}</p>
  <label class="f"><span>Tarefa</span><input class="in" name="titulo" required value="${esc(t.titulo)}" autofocus></label>
  <div class="two"><label class="f"><span>Prazo</span><input class="in" type="date" name="data" value="${t.data || ''}"></label><label class="f"><span>Situação</span><select class="in" name="status">${[['a_fazer', 'Para fazer'], ['fazendo', 'Fazendo'], ['feito', 'Feito']].map(([k, n]) => `<option value="${k}" ${t.status === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
  <div class="two"><label class="f"><span>Cliente</span><select class="in" name="cliente_id">${optsClientes(t.cliente_id)}</select></label><label class="f"><span>Projeto</span><select class="in" name="projeto_id">${optsProjetos(t.projeto_id)}</select></label></div>
  ${itens('membro').length ? `<label class="f"><span>Responsável</span><select class="in" name="resp"><option value="">Eu</option>${itens('membro').map(m => `<option value="${m.id}" ${m.id === t.dados.resp ? 'selected' : ''}>${esc(m.titulo)}</option>`).join('')}</select></label>` : ''}
  <label class="f"><span>Anotações</span><textarea class="in" name="notas" rows="3">${esc(t.dados.notas || '')}</textarea></label>
  <div class="acts" style="justify-content:space-between">${t.id ? `<button class="btn ghost" type="button" id="del" style="color:var(--bad)">${ic('trash')}Excluir</button>` : '<span></span>'}<div class="row"><button class="btn" data-x>Cancelar</button><button class="btn pri">Salvar</button></div></div>`, async d => {
    const p = d.projeto_id ? proj(d.projeto_id) : null;
    const o = { titulo: d.titulo, data: d.data || null, status: d.status, cliente_id: d.cliente_id || (p && p.cliente_id) || null, projeto_id: d.projeto_id || null, dados: { ...t.dados, notas: d.notas || '', resp: d.resp || '' } };
    if (t.id) { Object.assign(t, o); await salvaItem(t, true); } else if (!await criaItem({ tipo: 'tarefa', ...o })) return;
    fecha(); render(); toast('Tarefa salva.');
  });
  const del = $('#del'); if (del) del.onclick = async () => { await apagaItem(t.id); fecha(); render(); };
}

/* ---------- documentos ---------- */
const MODELOS_DOC = {
  branco: ['Documento em branco', ''],
  briefing: ['Briefing', '<h2>Sobre o negócio</h2><p>O que vende, para quem, há quanto tempo.</p><h2>O problema</h2><p>Por que o cliente procurou o estúdio agora.</p><h2>Público</h2><p></p><h2>Concorrentes e referências</h2><ul><li></li></ul><h2>O que não pode faltar</h2><p></p><h2>Prazo e verba</h2><p></p>'],
  ata: ['Ata de reunião', '<h2>Quem participou</h2><p></p><h2>O que foi decidido</h2><ul><li></li></ul><h2>Próximos passos</h2><ul><li>Quem faz o quê, até quando</li></ul>'],
  contrato: ['Contrato de prestação de serviço', '<h2>1. Partes</h2><p>CONTRATANTE: [nome, CPF/CNPJ]. CONTRATADO: [seu nome ou empresa, CNPJ].</p><h2>2. Objeto</h2><p>Prestação de serviços de [identidade visual / design], conforme a proposta aceita.</p><h2>3. Prazo</h2><p>[x semanas] a partir do pagamento da entrada e do envio das informações pelo contratante.</p><h2>4. Valor e pagamento</h2><p>R$ [valor], pago via Pix: [entrada]% no aceite e o saldo na entrega.</p><h2>5. Ajustes</h2><p>Estão incluídas [2] rodadas de ajuste por etapa. Ajustes extras são orçados à parte.</p><h2>6. Direitos</h2><p>Após a quitação, os direitos de uso das peças finais passam ao contratante. O contratado pode usar o projeto em portfólio.</p><h2>7. Cancelamento</h2><p>Em caso de cancelamento, o valor da entrada não é devolvido.</p><p><br></p><p>Este modelo é um ponto de partida. Revise com um advogado antes de usar.</p>'],
  pauta: ['Pauta de conteúdo', '<h2>Semana</h2><ul><li>Seg: </li><li>Qua: </li><li>Sex: </li></ul><h2>Ganchos</h2><ul><li></li></ul>']
};
VIEWS.documentos = () => {
  const ds = itens('documento').sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  return intro('Documentos', 'Briefings, atas, contratos e roteiros. Ligue a um projeto e compartilhe na sala do cliente para ele ler e comentar.') +
    (ds.length ? `<div class="gridc">${ds.map(d => `<a class="card dc rise" href="#/doc/${d.id}"><div class="dct">${ic('note')}${d.publico ? '<span class="chip info">Na sala</span>' : ''}</div><b>${esc(d.titulo || 'Sem título')}</b><p>${esc((d.dados.html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 120))}</p><div class="meta">${tagCli(d.cliente_id)}<span>${dataBR(d.updated_at)}</span></div>${(d.dados.comentarios || []).length ? `<div class="foot"><span>${ic('chat', 'width:12px;height:12px;vertical-align:-1px')} ${(d.dados.comentarios || []).length} comentário(s)</span></div>` : ''}</a>`).join('')}</div>`
      : vazio('note', 'Seus documentos ficam aqui', 'Comece por um modelo: briefing, ata, contrato ou pauta. Tudo salva sozinho.', `<button class="btn pri" data-a="novoDoc">${ic('plus')}Novo documento</button>`, ['Modelos prontos em português', 'Liga ao cliente e ao projeto', 'O cliente lê e comenta pela sala', 'Exporta em PDF']));
};
function modalNovoDoc(base) {
  modal(`<h2>Novo documento</h2><p class="sub">Escolha um ponto de partida.</p><div class="tpls">${Object.entries(MODELOS_DOC).map(([k, [n]]) => `<button type="button" class="tpl" data-k="${k}">${ic(k === 'branco' ? 'plus' : 'note')}<span>${n}</span></button>`).join('')}</div>`, async () => { });
  $$('.tpl').forEach(b => b.onclick = async () => { const [n, h] = MODELOS_DOC[b.dataset.k]; const d = await criaItem({ tipo: 'documento', titulo: b.dataset.k === 'branco' ? 'Sem título' : n, dados: { html: h }, ...(base || {}) }); if (d) { fecha(); ir('doc/' + d.id); } });
}
VIEWS.doc = () => {
  const d = item(S.id); if (!d) return `<div class="empty">Documento não encontrado. <a href="#/documentos">Voltar</a></div>`;
  const com = d.dados.comentarios || [];
  return `<div class="ed"><div>
    <input class="titlein" id="dtit" value="${esc(d.titulo)}" placeholder="Título">
    <div class="row" style="margin:8px 0 14px"><span class="saved" id="saved">Salvo</span></div>
    <div class="card"><div class="tbar">${[['bold', 'bold', 'Negrito'], ['italic', 'ital', 'Itálico'], ['h2', 'h', 'Título'], ['insertUnorderedList', 'list', 'Lista'], ['link', 'link', 'Link']].map(([c, i, t]) => `<button class="btn ghost sm" data-cmd="${c}" title="${t}">${ic(i)}</button>`).join('')}<span style="flex:1"></span><button class="btn ghost sm" data-a="imprimeDoc">${ic('print')}PDF</button></div>
    <div class="docbody" id="dbody" contenteditable="true" data-ph="Escreva aqui...">${sanitiza(d.dados.html || '')}</div></div></div>
  <div class="aside">
    <div class="card"><div class="sec-t">Ligado a</div><label class="f"><span>Cliente</span><select class="in" id="dcli">${optsClientes(d.cliente_id)}</select></label><label class="f"><span>Projeto</span><select class="in" id="dproj">${optsProjetos(d.projeto_id, d.cliente_id)}</select></label>
      <label class="tog"><input type="checkbox" id="dpub" ${d.publico ? 'checked' : ''} ${d.projeto_id ? '' : 'disabled'}><span></span>Mostrar na sala do cliente</label>${d.projeto_id ? '' : '<p class="small mut" style="margin:6px 0 0">Ligue a um projeto para compartilhar.</p>'}</div>
    <div class="card"><div class="sec-t">Comentários</div>${thread(com)}<form id="fcom"><textarea class="in" name="t" rows="2" placeholder="Responder ou anotar..." required></textarea><button class="btn sm" style="margin-top:8px">${ic('send')}Comentar</button></form></div>
    <button class="btn ghost" data-a="apagaDoc" style="color:var(--bad)">${ic('trash')}Excluir documento</button>
  </div></div>`;
};
const thread = com => com.length ? `<div class="thr">${com.map(c => `<div class="cm ${c.cliente ? 'cli' : ''}"><b>${esc(c.nome)}</b><span>${new Date(c.em).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span><p>${esc(c.texto)}</p></div>`).join('')}</div>` : '<p class="small mut" style="margin:0 0 10px">Nenhum comentário ainda. O que o cliente escrever pela sala aparece aqui.</p>';

/* ---------- biblioteca ---------- */
const tipoArq = u => { u = (u || '').toLowerCase(); if (/^data:image|\.(png|jpe?g|gif|webp|svg)(\?|$)/.test(u)) return ['img', 'Imagem']; if (/figma\.com/.test(u)) return ['pen', 'Figma']; if (/drive\.google|docs\.google/.test(u)) return ['folder', 'Google Drive']; if (/\.pdf(\?|$)/.test(u)) return ['note', 'PDF']; if (/canva\.com/.test(u)) return ['grid', 'Canva']; if (/dropbox|wetransfer/.test(u)) return ['down', 'Download']; return ['link', 'Link']; };
VIEWS.biblioteca = () => {
  const as = itens('arquivo').filter(a => !S.filtroCli || a.cliente_id === S.filtroCli).sort((a, b) => b.created_at.localeCompare(a.created_at));
  return intro('Biblioteca', 'Os arquivos finais e as referências de cada cliente: links do Drive, Figma, Canva, PDFs e imagens. Arraste uma imagem para a página para guardar.', `<select class="in" id="fcli" style="width:auto;min-width:180px">${optsClientes(S.filtroCli).replace('Sem cliente', 'Todos os clientes')}</select>`) +
    (as.length ? `<div class="gridc lib">${as.map(a => { const [i, n] = tipoArq(a.dados.url); return `<div class="card la rise">${i === 'img' ? `<div class="th" style="background-image:url('${esc(a.dados.url)}')"></div>` : `<div class="th ic2">${ic(i)}<span>${n}</span></div>`}<div class="lb"><b>${esc(a.titulo)}</b><div class="meta">${tagCli(a.cliente_id)}</div><div class="row" style="margin-top:10px"><a class="btn sm" href="${esc(a.dados.url)}" target="_blank" rel="noopener">${ic('ext')}Abrir</a><button class="btn sm ghost" data-a="copiaLink" data-id="${a.id}">${ic('copy')}</button><button class="btn sm ghost" data-a="apagaArq" data-id="${a.id}">${ic('trash')}</button></div></div></div>`; }).join('')}</div>`
      : vazio('folder', 'Nada guardado ainda', 'Cole o link de uma pasta do Drive, de um arquivo do Figma ou de um PDF. Ou arraste uma imagem para cá.', `<button class="btn pri" data-a="novoArquivo">${ic('plus')}Adicionar arquivo</button>`, ['Organizado por cliente', 'Reconhece Drive, Figma, Canva e PDF', 'Imagens com prévia', 'Copia o link com um clique']));
};
function modalArquivo() {
  modal(`<h2>Adicionar à biblioteca</h2><p class="sub">Um link ou uma imagem do seu computador.</p>
  <label class="f"><span>Nome</span><input class="in" name="titulo" required placeholder="Ex.: Manual da marca final" autofocus></label>
  <label class="f"><span>Link</span><input class="in" name="url" type="url" placeholder="https://"><small>Ou escolha uma imagem abaixo.</small></label>
  <label class="f"><span>Imagem</span><input class="in" name="arq" type="file" accept="image/*" style="padding-top:8px"></label>
  <label class="f"><span>Cliente</span><select class="in" name="cliente_id">${optsClientes(S.filtroCli)}</select></label>
  <div class="acts"><button class="btn" data-x>Cancelar</button><button class="btn pri">Guardar</button></div>`, async (d, f) => {
    let url = d.url; const file = f.querySelector('[name=arq]').files[0];
    if (file) url = await comprimeImagem(file, 1200); if (!url) return toast('Coloque um link ou escolha uma imagem.');
    if (await criaItem({ tipo: 'arquivo', titulo: d.titulo, cliente_id: d.cliente_id || null, dados: { url } })) { fecha(); render(); toast('Guardado na biblioteca.'); }
  });
}

/* ---------- quadros (moodboards) ---------- */
VIEWS.quadros = () => {
  const qs = itens('quadro').sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  return intro('Quadros', 'Moodboards e referências visuais. Compartilhe com o cliente na sala do projeto e receba os comentários aqui.') +
    (qs.length ? `<div class="gridc">${qs.map(q => { const imgs = (q.dados.cards || []).filter(c => c.tipo === 'img').slice(0, 4); return `<a class="card qd rise" href="#/quadro/${q.id}"><div class="mos">${imgs.length ? imgs.map(c => `<i style="background-image:url('${esc(c.url)}')"></i>`).join('') : `<i class="vz">${ic('grid')}</i>`}</div><div class="lb"><b>${esc(q.titulo)}</b><div class="meta">${tagCli(q.cliente_id)}<span>${(q.dados.cards || []).length} itens</span></div>${q.publico ? '<div class="foot"><span class="chip info">Na sala do cliente</span></div>' : ''}</div></a>`; }).join('')}</div>`
      : vazio('grid', 'Monte o primeiro moodboard', 'Junte imagens, notas e cores num quadro. Arraste imagens do computador ou cole links.', `<button class="btn pri" data-a="novoQuadro">${ic('plus')}Novo quadro</button>`, ['Imagens, notas e paletas', 'Arraste e solte arquivos', 'O cliente comenta pela sala', 'Um por projeto ou por ideia']));
};
VIEWS.quadro = () => {
  const q = item(S.id); if (!q) return `<div class="empty">Quadro não encontrado. <a href="#/quadros">Voltar</a></div>`;
  const cards = q.dados.cards || [];
  return `<div class="ed"><div>
    <input class="titlein" id="qtit" value="${esc(q.titulo)}"><div class="row" style="margin:8px 0 14px"><span class="saved" id="saved">Salvo</span></div>
    <div class="row" style="margin-bottom:14px"><button class="btn sm" data-a="qImg">${ic('img')}Imagem</button><button class="btn sm" data-a="qNota">${ic('note')}Nota</button><button class="btn sm" data-a="qCor">${ic('drop')}Cor</button><span class="small mut">ou arraste imagens para cá</span></div>
    <div class="masonry" id="qzone">${cards.length ? cards.map((c, i) => `<div class="mc ${c.tipo} rise" style="--d:${Math.min(i, 10)}">${c.tipo === 'img' ? `<img src="${esc(c.url)}" alt="" loading="lazy">` : c.tipo === 'cor' ? `<div class="sw2" style="background:${esc(c.cor)}"></div><div class="cap">${esc(c.cor.toUpperCase())}</div>` : `<p>${esc(c.texto)}</p>`}${c.legenda ? `<div class="cap">${esc(c.legenda)}</div>` : ''}<button class="x" data-a="qTira" data-i="${i}" title="Tirar">${ic('trash')}</button></div>`).join('') : `<div class="drop">${ic('img')}<span>Arraste imagens para cá</span></div>`}</div></div>
  <div class="aside">
    <div class="card"><div class="sec-t">Ligado a</div><label class="f"><span>Cliente</span><select class="in" id="qcli">${optsClientes(q.cliente_id)}</select></label><label class="f"><span>Projeto</span><select class="in" id="qproj">${optsProjetos(q.projeto_id, q.cliente_id)}</select></label>
      <label class="tog"><input type="checkbox" id="qpub" ${q.publico ? 'checked' : ''} ${q.projeto_id ? '' : 'disabled'}><span></span>Mostrar na sala do cliente</label></div>
    <div class="card"><div class="sec-t">Comentários do cliente</div>${thread(q.dados.comentarios || [])}<form id="fcom"><textarea class="in" name="t" rows="2" placeholder="Responder..." required></textarea><button class="btn sm" style="margin-top:8px">${ic('send')}Comentar</button></form></div>
    <button class="btn ghost" data-a="apagaQuadro" style="color:var(--bad)">${ic('trash')}Excluir quadro</button>
  </div></div>`;
};
async function qAdd(c) { const q = item(S.id); q.dados.cards = (q.dados.cards || []).concat(c); await salvaItem(q, true); render(); }

/* ---------- canvas ---------- */
const COR_NOTA = ['#2A2A2A', '#3B2A1E', '#1E2A3B', '#1E3B2A', '#3B1E2E', '#3B361E'];
VIEWS.canvas = () => {
  const cs = itens('canvas').sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  return intro('Canvas', 'Um quadro infinito para pensar: post-its, mapa de ideias, estrutura de site, fluxo de conteúdo.') +
    (cs.length ? `<div class="gridc">${cs.map(c => `<a class="card qd rise" href="#/tela/${c.id}"><div class="mini">${(c.dados.notas || []).slice(0, 12).map(n => `<i style="left:${Math.min(90, n.x / 14)}%;top:${Math.min(85, n.y / 9)}%;background:${n.cor || COR_NOTA[0]}"></i>`).join('')}</div><div class="lb"><b>${esc(c.titulo)}</b><div class="meta">${tagCli(c.cliente_id)}<span>${(c.dados.notas || []).length} notas</span></div></div></a>`).join('')}</div>`
      : vazio('pen', 'Abra um canvas em branco', 'Clique duas vezes em qualquer lugar para criar uma nota. Arraste para organizar.', `<button class="btn pri" data-a="novoCanvas">${ic('plus')}Novo canvas</button>`, ['Notas coloridas que você arrasta', 'Clique duas vezes para criar', 'Bom para brainstorm e mapa de site', 'Salva sozinho']));
};
VIEWS.tela = () => {
  const c = item(S.id); if (!c) return `<div class="empty">Canvas não encontrado. <a href="#/canvas">Voltar</a></div>`;
  return `<div class="row" style="justify-content:space-between;margin-bottom:12px"><input class="titlein" id="ctit" value="${esc(c.titulo)}" style="max-width:520px"><div class="row"><span class="saved" id="saved">Salvo</span><div class="cores">${COR_NOTA.map(k => `<button class="cdot" data-cor="${k}" style="background:${k}"></button>`).join('')}</div><button class="btn sm" data-a="cvNota">${ic('plus')}Nota</button><button class="btn sm ghost" data-a="apagaCanvas" style="color:var(--bad)">${ic('trash')}</button></div></div>
  <div class="board" id="board"><div class="plane" id="plane">${(c.dados.notas || []).map((n, i) => `<div class="pi" data-i="${i}" style="left:${n.x}px;top:${n.y}px;background:${n.cor || COR_NOTA[0]}"><div class="pt" contenteditable="true" data-i="${i}">${esc(n.t)}</div></div>`).join('')}</div><div class="hint">Duplo clique cria uma nota · arraste para mover · selecione e aperte Delete para apagar</div></div>`;
};

/* ---------- formulários ---------- */
const MODELOS_FORM = {
  marca: ['Briefing de marca', ['Nome da empresa|texto', 'O que vocês vendem e para quem?|longo', 'Por que querem mexer na marca agora?|longo', 'Quem são os concorrentes?|longo', 'Três palavras que a marca deve passar|texto', 'Marcas que você admira e por quê|longo', 'Prazo ideal|escolha|Até 1 mês;1 a 2 meses;Sem pressa']],
  site: ['Briefing de site', ['Nome da empresa|texto', 'Objetivo do site|escolha|Vender;Gerar contatos;Apresentar a empresa;Portfólio', 'Páginas que precisa|longo', 'Sites de referência|longo', 'Já tem domínio?|escolha|Sim;Não;Não sei']],
  social: ['Briefing de social media', ['Perfil no Instagram|texto', 'Objetivo nas redes|escolha|Vender;Ganhar seguidores;Autoridade;Relacionamento', 'Quem é o público?|longo', 'O que não pode aparecer?|longo', 'Frequência desejada|escolha|3 posts por semana;5 posts por semana;Todo dia']],
  branco: ['Formulário em branco', ['Seu nome|texto']]
};
VIEWS.formularios = () => {
  const fs = itens('formulario');
  return intro('Formulários', 'Briefings que o cliente responde pelo link, sem login. As respostas chegam aqui e no Início.') +
    (fs.length ? `<div class="card rise"><table class="tbl"><thead><tr><th>Formulário</th><th class="hm">Cliente</th><th>Situação</th><th class="r">Respostas</th></tr></thead><tbody>${fs.map(f => { const rs = itens('resposta').filter(r => r.dados.form === f.id); const nv = rs.filter(r => r.status === 'nova').length; return `<tr class="clk" data-a="abreForm" data-id="${f.id}" style="cursor:pointer"><td><b style="font-weight:500">${esc(f.titulo)}</b></td><td class="hm">${esc(cli(f.cliente_id).nome || '')}</td><td>${f.publico ? '<span class="chip ok">Publicado</span>' : '<span class="chip">Rascunho</span>'}</td><td class="r">${rs.length}${nv ? ` <span class="chip ac">${nv} nova${nv > 1 ? 's' : ''}</span>` : ''}</td></tr>`; }).join('')}</tbody></table></div>`
      : vazio('form', 'Mande um briefing para o cliente responder', 'Use um modelo pronto de marca, site ou social media, ou monte o seu.', `<button class="btn pri" data-a="novoForm">${ic('plus')}Novo formulário</button>`, ['Link sem login, abre no celular', 'Respostas organizadas por cliente', 'Vira documento com um clique', 'Modelos prontos em português']));
};
function modalNovoForm() {
  modal(`<h2>Novo formulário</h2><p class="sub">Comece por um modelo e ajuste as perguntas.</p><div class="tpls">${Object.entries(MODELOS_FORM).map(([k, [n]]) => `<button type="button" class="tpl" data-k="${k}">${ic('form')}<span>${n}</span></button>`).join('')}</div>`, async () => { });
  $$('.tpl').forEach(b => b.onclick = async () => { const [n, qs] = MODELOS_FORM[b.dataset.k]; const f = await criaItem({ tipo: 'formulario', titulo: n, dados: { intro: 'Responda com calma. Quanto mais detalhe, melhor o projeto.', perguntas: qs.map(q => { const [t, tipo, op] = q.split('|'); return { t, tipo, opcoes: op ? op.split(';') : [] }; }) } }); if (f) { fecha(); ir('form/' + f.id); } });
}
VIEWS.form = () => {
  const f = item(S.id); if (!f) return `<div class="empty">Formulário não encontrado. <a href="#/formularios">Voltar</a></div>`;
  const aba = location.hash.includes('/respostas') ? 'respostas' : 'perguntas';
  const rs = itens('resposta').filter(r => r.dados.form === f.id).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const url = new URL('form.html?f=' + f.token, location.href).href;
  return `<input class="titlein" id="ftit" value="${esc(f.titulo)}"><div class="row" style="margin:8px 0 16px">${f.publico ? '<span class="chip ok">Publicado</span>' : '<span class="chip">Rascunho</span>'}<span class="saved" id="saved"></span></div>
  <div class="tabs"><a href="#/form/${f.id}" class="${aba === 'perguntas' ? 'on' : ''}">Perguntas</a><a href="#/form/${f.id}/respostas" class="${aba === 'respostas' ? 'on' : ''}">Respostas (${rs.length})</a></div>
  ${aba === 'perguntas' ? `<div class="ed"><div class="card pane">
    <label class="f"><span>Mensagem de abertura</span><textarea class="in" id="fintro" rows="2">${esc(f.dados.intro || '')}</textarea></label>
    <div id="qs">${(f.dados.perguntas || []).map((q, i) => `<div class="qq"><span class="qn">${i + 1}</span><div style="flex:1;min-width:0"><input class="in" data-q="${i}" value="${esc(q.t)}"><div class="row" style="margin-top:8px"><select class="in" data-qt="${i}" style="width:auto">${[['texto', 'Resposta curta'], ['longo', 'Resposta longa'], ['escolha', 'Escolha uma opção']].map(([k, n]) => `<option value="${k}" ${q.tipo === k ? 'selected' : ''}>${n}</option>`).join('')}</select>${q.tipo === 'escolha' ? `<input class="in" data-qo="${i}" value="${esc((q.opcoes || []).join('; '))}" placeholder="Opções separadas por ;" style="flex:1;min-width:160px">` : ''}</div></div><div class="row" style="flex-direction:column;gap:2px"><button class="btn ghost sm" data-a="qSobe" data-i="${i}" title="Subir">${ic('left', 'transform:rotate(90deg)')}</button><button class="btn ghost sm" data-a="qApaga" data-i="${i}">${ic('trash')}</button></div></div>`).join('')}</div>
    <button class="btn sm" data-a="qNova" style="margin-top:10px">${ic('plus')}Pergunta</button></div>
  <div class="aside"><div class="card"><div class="sec-t">Enviar</div><label class="tog"><input type="checkbox" id="fpub" ${f.publico ? 'checked' : ''}><span></span>Publicado (aceita respostas)</label>
    ${f.publico ? `<div class="pixcode" style="margin:12px 0">${esc(url)}</div><div class="row"><button class="btn sm" data-a="copiaForm">${ic('copy')}Copiar link</button><a class="btn sm zap" target="_blank" href="${zap(cli(f.cliente_id).whatsapp, 'Oi! Para começarmos bem, responda este briefing rapidinho: ' + url)}">${ic('zap')}WhatsApp</a><a class="btn sm" href="${url}" target="_blank">${ic('eye')}Ver</a></div>` : '<p class="small mut" style="margin:8px 0 0">Publique para gerar o link.</p>'}
    <label class="f" style="margin-top:14px"><span>Cliente</span><select class="in" id="fcli2">${optsClientes(f.cliente_id)}</select></label></div>
    <button class="btn ghost" data-a="apagaForm" style="color:var(--bad)">${ic('trash')}Excluir formulário</button></div></div>`
    : rs.length ? rs.map(r => `<div class="card rise" style="padding:18px;margin-bottom:12px"><div class="row" style="justify-content:space-between;margin-bottom:10px"><b>${dataBR(r.created_at)} às ${new Date(r.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</b><div class="row">${r.status === 'nova' ? '<span class="chip ac">Nova</span>' : ''}<button class="btn sm" data-a="respDoc" data-id="${r.id}">${ic('note')}Virar documento</button><button class="btn sm ghost" data-a="respApaga" data-id="${r.id}">${ic('trash')}</button></div></div>${Object.entries(r.dados.respostas || {}).map(([k, v]) => `<div class="kv" style="display:block"><span style="display:block;margin-bottom:2px">${esc(k)}</span><div style="white-space:pre-line">${esc(v) || '<span class="mut2">Sem resposta</span>'}</div></div>`).join('')}</div>`).join('') : '<div class="card empty">Nenhuma resposta ainda. Publique e mande o link.</div>'}`;
};

/* ---------- brand hub ---------- */
VIEWS.marca = () => {
  const ps = S.projetos.filter(p => p.marca && ((p.marca.cores || []).length || (p.marca.fontes || []).length || p.marca.logo));
  return intro('Brand Hub', 'A central de marca de cada cliente: cores, tipografia, logo e regras de uso. O cliente vê na sala do projeto quando você libera.') +
    (ps.length ? `<div class="gridc">${ps.map(p => { const m = p.marca; return `<a class="card bh rise" href="#/projeto/${p.id}/marca"><div class="bhc">${(m.cores || []).slice(0, 6).map(c => `<i style="background:${esc(c)}"></i>`).join('')}</div><div class="lb"><b>${esc(cli(p.cliente_id).empresa || cli(p.cliente_id).nome || p.titulo)}</b><p class="small mut" style="margin:4px 0 0">${(m.fontes || []).map(esc).join(' · ') || 'Sem tipografia'}</p><div class="meta" style="margin-top:10px"><span>${esc(p.titulo)}</span>${m.publico ? '<span class="chip info">Na sala</span>' : ''}</div></div></a>`; }).join('')}</div>`
      : vazio('gem', 'Nenhum kit de marca ainda', 'Abra um projeto e preencha a aba Kit de marca. Ele aparece aqui e, se quiser, na sala do cliente.', `<a class="btn pri" href="#/projetos">Ir para os projetos</a>`, ['Cores com código', 'Tipografia e regras de uso', 'Link do logo e da pasta', 'Página para o cliente consultar']));
};

/* ---------- finanças: gastos ---------- */
VIEWS.cobrancas = () => {
  const mes = hoje().slice(0, 7); const gs = itens('gasto').sort((a, b) => (b.data || '').localeCompare(a.data || ''));
  const gm = gs.filter(g => (g.data || '').slice(0, 7) === mes).reduce((a, g) => a + (+g.dados.valor || 0), 0);
  const rec = S.cobrancas.filter(b => b.status === 'paga' && (b.paga_em || '').slice(0, 7) === mes).reduce((a, b) => a + +b.valor, 0);
  return vCobrancas().replace('<h1>Cobranças</h1>', '<h1>Finanças</h1>') + `
  <div class="duo" style="margin-top:22px"><div class="card rise" style="padding:18px"><div class="small mut">Gastos do mês</div><div class="num" style="font-size:24px;font-weight:500;letter-spacing:-.02em" data-conta="${gm}">${brl(gm)}</div></div>
  <div class="card rise" style="padding:18px"><div class="small mut">Sobra no mês (recebido menos gastos)</div><div class="num" style="font-size:24px;font-weight:500;letter-spacing:-.02em;color:${rec - gm >= 0 ? 'var(--ok)' : 'var(--bad)'}">${brl(rec - gm)}</div></div></div>
  <div class="row" style="justify-content:space-between;margin:22px 0 10px"><div class="sec-t" style="margin:0">Gastos</div><button class="btn sm" data-a="novoGasto">${ic('plus')}Lançar gasto</button></div>
  <div class="card rise">${gs.length ? `<div class="tblw"><table class="tbl"><thead><tr><th>Gasto</th><th class="hm">Categoria</th><th class="hm">Data</th><th class="r">Valor</th><th></th></tr></thead><tbody>${gs.map(g => `<tr><td>${esc(g.titulo)}</td><td class="hm"><span class="chip">${esc(g.dados.cat || 'Outros')}</span></td><td class="hm">${dataBR(g.data)}</td><td class="r num">${brl(g.dados.valor)}</td><td class="r"><button class="btn sm ghost" data-a="apagaGasto" data-id="${g.id}">${ic('trash')}</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty small">Lance ferramentas, freelas e impostos para ver quanto sobra de verdade.</div>'}</div>`;
};

/* ---------- processo ---------- */
VIEWS.processo = () => {
  const et = linhas(etapasPadrao()).map(l => l.split('|').map(x => (x || '').trim()));
  return intro('Processo', 'O jeito como o seu estúdio trabalha. Toda proposta nova já nasce com estas etapas, e você ajusta caso a caso.') + `
  <div class="proc big">${et.map((e, i) => `<div class="pb rise" style="--d:${i}"><div class="n">${i + 1}</div><div><b>${esc(e[0])}</b><span>${esc(e[1] || '')}</span></div></div>`).join(`<div class="seta">${ic('left', 'transform:scaleX(-1)')}</div>`)}</div>
  <div class="ed"><div class="card pane"><label class="f"><span>Etapas padrão</span><textarea class="in" id="proc" rows="8">${esc(etapasPadrao())}</textarea><small>Uma por linha, no formato Etapa | prazo.</small></label><button class="btn pri" data-a="salvaProc">Salvar processo</button></div>
  <div class="aside"><div class="card"><p class="small mut" style="margin:0">Dica: um processo claro na proposta passa segurança. O cliente vê essas etapas na sala e acompanha cada uma.</p></div></div></div>`;
};

/* ---------- equipe ---------- */
VIEWS.equipe = () => {
  const ms = itens('membro');
  const eu = `<div class="card mb rise"><span class="av2 big" style="background:var(--ac)">${esc(ini(S.studio.nome))}</span><div><b>${esc(S.studio.nome)}</b><span class="small mut">${esc(S.user.email)} · Dono</span></div><span class="chip ok">Você</span></div>`;
  return intro('Equipe', 'Freelas e parceiros do estúdio. Atribua tarefas e veja quem está com o quê.') + `<div class="gridc">${eu}${ms.map(m => { const t = itens('tarefa').filter(x => x.dados.resp === m.id && x.status !== 'feito').length; return `<div class="card mb rise"><span class="av2 big" style="background:${corDe(m.id)}">${esc(ini(m.titulo))}</span><div style="min-width:0"><b>${esc(m.titulo)}</b><span class="small mut">${esc(m.dados.funcao || 'Parceiro')}${m.dados.email ? ' · ' + esc(m.dados.email) : ''}</span><span class="small" style="display:block;margin-top:4px">${t} tarefa${t !== 1 ? 's' : ''} aberta${t !== 1 ? 's' : ''}</span></div><button class="btn sm ghost" data-a="apagaMembro" data-id="${m.id}">${ic('trash')}</button></div>`; }).join('')}</div>
  <div class="card" style="padding:16px;margin-top:16px"><p class="small mut" style="margin:0">Hoje a equipe serve para organizar quem faz o quê. O acesso de cada pessoa com o próprio login entra numa próxima versão.</p></div>`;
};

/* ---------- configurações ---------- */
VIEWS.estudio = () => vEstudio().replace('<h1>Meu estúdio</h1>', '<h1>Configurações</h1>') + `
  <div class="duo" style="margin-top:18px"><div class="card rise" style="padding:18px"><div class="sec-t">Seus dados</div><p class="small mut" style="margin:0 0 12px">Baixe tudo o que está na Mesa (clientes, projetos, cobranças, documentos) num arquivo.</p><button class="btn sm" data-a="exporta">${ic('down')}Exportar meus dados</button></div>
  <div class="card rise" style="padding:18px"><div class="sec-t">Conexões</div>${[['Claude (IA)', !!localStorage.getItem('sede_claude')], ['Google Agenda', false], ['Google Drive', false], ['WhatsApp', true]].map(([n, on]) => `<div class="kv"><span>${n}</span>${on ? '<span class="chip ok">Ligado</span>' : '<span class="chip">Em breve</span>'}</div>`).join('')}</div></div>`;

/* ---------- materiais do projeto ---------- */
window.tMateriais = P => {
  const its = (S.itens || []).filter(i => i.projeto_id === P.id && ['documento', 'quadro', 'tarefa', 'arquivo'].includes(i.tipo));
  const g = (t, n, rota, ico) => { const l = its.filter(i => i.tipo === t); return `<div class="card" style="padding:16px"><div class="row" style="justify-content:space-between;margin-bottom:8px"><div class="sec-t" style="margin:0">${n}</div><button class="btn sm" data-a="matNovo" data-t="${t}">${ic('plus')}</button></div>${l.length ? l.map(i => `<div class="kv"><a href="${rota ? '#/' + rota + '/' + i.id : esc(i.dados.url || '#')}" ${rota ? '' : 'target="_blank"'} style="font-weight:500;display:flex;gap:8px;align-items:center">${ic(ico, 'width:14px;height:14px;color:var(--mut)')}${esc(i.titulo)}</a>${i.publico ? '<span class="chip info">Na sala</span>' : t === 'tarefa' ? `<span style="color:${prazoCor(i.data, i.status === 'feito')};font-size:12px">${i.status === 'feito' ? 'Feita' : prazoTxt(i.data)}</span>` : ''}</div>`).join('') : '<p class="small mut" style="margin:0">Nada ainda.</p>'}</div>`; };
  return `<div class="duo">${g('tarefa', 'Tarefas', null, 'task').replace(/href="#"[^>]*target="_blank"/g, 'href="#/tarefas"')}${g('documento', 'Documentos', 'doc', 'note')}${g('quadro', 'Quadros', 'quadro', 'grid')}${g('arquivo', 'Arquivos', null, 'folder')}</div>`;
};

/* ---------- agente ---------- */
S.chat = S.chat || [];
function resumoEstudio() {
  const h = hoje();
  return JSON.stringify({
    hoje: h, estudio: S.studio.nome,
    clientes: S.clientes.map(c => ({ nome: c.nome, empresa: c.empresa, etapa: c.etapa, whatsapp: !!c.whatsapp })),
    projetos: S.projetos.map(p => ({ titulo: p.titulo, cliente: cli(p.cliente_id).nome, status: p.status, valor: +p.valor, etapas: (p.etapas || []).map(e => e.nome + ':' + e.status).join(', ') })),
    cobrancas_abertas: S.cobrancas.filter(b => b.status === 'aberta').map(b => ({ cliente: cli((proj(b.projeto_id) || {}).cliente_id).nome, descricao: b.descricao, valor: +b.valor, vencimento: b.vencimento, cliente_avisou_que_pagou: !!b.avisou_pago_em })),
    tarefas_abertas: itens('tarefa').filter(t => t.status !== 'feito').map(t => ({ titulo: t.titulo, prazo: t.data, cliente: cli(t.cliente_id).nome })),
    agenda_proximos_14_dias: itens('evento').filter(e => e.data >= h && e.data <= addDias(h, 14)).map(e => ({ titulo: e.titulo, dia: e.data, hora: e.hora, cliente: cli(e.cliente_id).nome })),
    gastos_do_mes: itens('gasto').filter(g => (g.data || '').slice(0, 7) === h.slice(0, 7)).map(g => ({ titulo: g.titulo, valor: +g.dados.valor }))
  });
}
function abreAgente() {
  let p = $('#agente'); if (!p) { p = document.createElement('div'); p.id = 'agente'; document.body.appendChild(p); }
  const key = localStorage.getItem('sede_claude');
  p.innerHTML = `<div class="agp"><div class="agh"><div class="row">${ic('spark', 'width:16px;height:16px;color:var(--ac)')}<b>Agente do estúdio</b></div><button class="btn ghost sm" data-a="fechaAgente">Fechar</button></div>
  <div class="agm" id="agm">${S.chat.length ? S.chat.map(m => `<div class="msg ${m.role}">${esc(m.content).replace(/\n/g, '<br>')}</div>`).join('') : `<div class="agz"><p>Pergunte sobre o seu estúdio. Eu leio seus clientes, projetos, cobranças, tarefas e agenda.</p>${['O que eu tenho para hoje?', 'Quem está me devendo?', 'Escreve uma cobrança gentil para quem está atrasado', 'Qual projeto está mais atrasado?', 'Quanto entra este mês?'].map(s => `<button class="sug" data-sug="${esc(s)}">${esc(s)}</button>`).join('')}</div>`}</div>
  ${key ? `<form class="agf" id="agf"><textarea class="in" name="q" rows="1" placeholder="Pergunte qualquer coisa..." required></textarea><button class="btn pri sm">${ic('send')}</button></form>` : `<div class="agf" style="display:block"><p class="small mut" style="margin:0 0 10px">Para o agente responder, ligue sua chave do Claude em Configurações. Ela fica só neste navegador.</p><a class="btn sm pri" href="#/estudio" data-a="fechaAgente">Ligar a IA</a></div>`}</div>`;
  p.onclick = e => { if (e.target === p) p.classList.remove('on'); };
  p.classList.add('on'); const m = $('#agm'); m.scrollTop = m.scrollHeight;
  const f = $('#agf'); if (f) { const ta = f.querySelector('textarea'); ta.focus(); ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); f.requestSubmit(); } }; f.onsubmit = e => { e.preventDefault(); pergunta(ta.value); }; }
  $$('[data-sug]').forEach(b => b.onclick = () => pergunta(b.dataset.sug));
}
async function pergunta(q) {
  q = (q || '').trim(); if (!q) return; const key = localStorage.getItem('sede_claude'); if (!key) return;
  S.chat.push({ role: 'user', content: q }); S.chat.push({ role: 'assistant', content: '...' }); abreAgente();
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify({ model: 'claude-sonnet-5-5', max_tokens: 1200, system: `Você é o assistente do estúdio criativo ${S.studio.nome}, dentro da Mesa Criativa. Responda em português do Brasil, direto, com frases curtas e sem travessão. Use só os dados abaixo; se faltar informação, diga o que falta. Valores em reais. Dados do estúdio (JSON): ${resumoEstudio()}`, messages: S.chat.slice(0, -1).slice(-12) }) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error((j.error && j.error.message) || 'erro ' + r.status);
    S.chat[S.chat.length - 1].content = (j.content || []).map(c => c.text || '').join('').trim() || 'Sem resposta.';
  } catch (e) { S.chat[S.chat.length - 1].content = 'Não consegui responder agora: ' + e.message; }
  abreAgente();
}
document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && S.user) { e.preventDefault(); const p = $('#agente'); p && p.classList.contains('on') ? p.classList.remove('on') : abreAgente(); } });

/* ---------- ações ---------- */
Object.assign(A, {
  agente: () => abreAgente(), fechaAgente: () => { const p = $('#agente'); if (p) p.classList.remove('on'); },
  menuMob: () => { modal(`<h2>Menu</h2><div class="mobnav">${NAV.map(([k, n, i]) => `<a href="#/${k}" data-x2>${ic(i)}<span>${n}</span></a>`).join('')}</div><div class="acts"><button class="btn" data-x>Fechar</button></div>`, async () => { }); $$('[data-x2]').forEach(a => a.onclick = () => setTimeout(fecha, 50)); },
  mesAnt: () => { const [y, m] = S.mes.split('-').map(Number); const d = new Date(y, m - 2, 1); S.mes = d.toISOString().slice(0, 7); render(); },
  mesProx: () => { const [y, m] = S.mes.split('-').map(Number); const d = new Date(y, m, 1); S.mes = d.toISOString().slice(0, 7); render(); },
  mesHoje: () => { S.mes = hoje().slice(0, 7); render(); },
  diaNovo: el => modalEvento(null, el.dataset.d), novoEvento: () => modalEvento(),
  verEvento: el => modalEvento(item(el.dataset.id)),
  novaTarefa: () => modalTarefa(null, { cliente_id: S.filtroCli || null }), verTarefa: el => modalTarefa(item(el.dataset.id)),
  checaTarefa: async el => { const t = item(el.dataset.id); t.status = t.status === 'feito' ? 'a_fazer' : 'feito'; document.body.classList.add('quieto'); render(); await salvaItem(t, true); if (t.status === 'feito') toast('Feito. Uma a menos.'); },
  novoDoc: () => modalNovoDoc(), imprimeDoc: () => { const d = item(S.id); const w = window.open('', '_blank'); w.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(d.titulo)}</title><style>body{font:15px/1.6 -apple-system,Helvetica,Arial,sans-serif;max-width:720px;margin:48px auto;padding:0 24px;color:#111}h1{font-size:28px;letter-spacing:-.02em}h2{font-size:18px;margin-top:28px}</style></head><body><h1>${esc(d.titulo)}</h1>${sanitiza(d.dados.html || '')}<p style="margin-top:48px;color:#888;font-size:12px">${esc(S.studio.nome)}</p></body></html>`); w.document.close(); setTimeout(() => w.print(), 300); },
  apagaDoc: async () => { if (!confirm('Excluir este documento?')) return; await apagaItem(S.id); ir('documentos'); },
  novoArquivo: () => modalArquivo(), copiaLink: async el => { await copiar(item(el.dataset.id).dados.url); toast('Link copiado.'); }, apagaArq: async el => { if (!confirm('Tirar da biblioteca?')) return; await apagaItem(el.dataset.id); render(); },
  novoQuadro: async () => { const q = await criaItem({ tipo: 'quadro', titulo: 'Novo quadro', dados: { cards: [] } }); if (q) ir('quadro/' + q.id); },
  qImg: () => { const u = prompt('Cole o link da imagem (ou arraste um arquivo para o quadro):'); if (u) qAdd({ tipo: 'img', url: u.trim() }); },
  qNota: () => { const t = prompt('Escreva a nota:'); if (t) qAdd({ tipo: 'nota', texto: t }); },
  qCor: () => { const c = prompt('Código da cor (ex.: #FF6A2B):', '#'); if (c && /^#?[0-9a-f]{3,8}$/i.test(c.trim())) qAdd({ tipo: 'cor', cor: c.trim().startsWith('#') ? c.trim() : '#' + c.trim() }); },
  qTira: async el => { const q = item(S.id); q.dados.cards.splice(+el.dataset.i, 1); await salvaItem(q, true); render(); },
  apagaQuadro: async () => { if (!confirm('Excluir este quadro?')) return; await apagaItem(S.id); ir('quadros'); },
  novoCanvas: async () => { const c = await criaItem({ tipo: 'canvas', titulo: 'Novo canvas', dados: { notas: [{ x: 80, y: 80, t: 'Clique duas vezes no fundo para criar notas', cor: '#3B2A1E' }] } }); if (c) ir('tela/' + c.id); },
  cvNota: () => { const c = item(S.id); const b = $('#board'); c.dados.notas = (c.dados.notas || []).concat({ x: b.scrollLeft + 60 + Math.random() * 80, y: b.scrollTop + 60 + Math.random() * 80, t: '', cor: S.corNota || COR_NOTA[0] }); salvaItem(c); render(); setTimeout(() => { const l = $$('.pt'); l.length && l[l.length - 1].focus(); }, 30); },
  apagaCanvas: async () => { if (!confirm('Excluir este canvas?')) return; await apagaItem(S.id); ir('canvas'); },
  novoForm: () => modalNovoForm(), abreForm: el => ir('form/' + el.dataset.id),
  qNova: () => { const f = item(S.id); f.dados.perguntas.push({ t: 'Nova pergunta', tipo: 'texto', opcoes: [] }); salvaItem(f); render(); },
  qApaga: el => { const f = item(S.id); f.dados.perguntas.splice(+el.dataset.i, 1); salvaItem(f); render(); },
  qSobe: el => { const f = item(S.id); const i = +el.dataset.i; if (!i) return; const q = f.dados.perguntas; [q[i - 1], q[i]] = [q[i], q[i - 1]]; salvaItem(f); render(); },
  copiaForm: async () => { await copiar(new URL('form.html?f=' + item(S.id).token, location.href).href); toast('Link copiado.'); },
  apagaForm: async () => { if (!confirm('Excluir este formulário? As respostas ficam guardadas.')) return; await apagaItem(S.id); ir('formularios'); },
  respDoc: async el => { const r = item(el.dataset.id); const html = Object.entries(r.dados.respostas || {}).map(([k, v]) => `<h2>${esc(k)}</h2><p>${esc(v).replace(/\n/g, '<br>')}</p>`).join(''); const d = await criaItem({ tipo: 'documento', titulo: 'Briefing · ' + r.titulo, cliente_id: r.cliente_id, dados: { html } }); if (d) { r.status = 'lida'; salvaItem(r, true); ir('doc/' + d.id); } },
  respApaga: async el => { if (!confirm('Apagar esta resposta?')) return; await apagaItem(el.dataset.id); render(); },
  novoGasto: () => modal(`<h2>Lançar gasto</h2><p class="sub">Ferramenta, freela, imposto, equipamento.</p><label class="f"><span>O que foi</span><input class="in" name="titulo" required autofocus placeholder="Ex.: Adobe CC"></label><div class="two"><label class="f"><span>Valor (R$)</span><input class="in" name="valor" required inputmode="decimal"></label><label class="f"><span>Data</span><input class="in" type="date" name="data" value="${hoje()}" required></label></div><label class="f"><span>Categoria</span><select class="in" name="cat">${['Ferramentas', 'Freelas', 'Impostos', 'Equipamento', 'Anúncios', 'Outros'].map(c => `<option>${c}</option>`).join('')}</select></label><div class="acts"><button class="btn" data-x>Cancelar</button><button class="btn pri">Lançar</button></div>`, async d => { const v = parseFloat(String(d.valor).replace(/\./g, '').replace(',', '.')); if (!(v > 0)) return toast('Valor inválido.'); if (await criaItem({ tipo: 'gasto', titulo: d.titulo, data: d.data, dados: { valor: v, cat: d.cat } })) { fecha(); render(); toast('Gasto lançado.'); } }),
  apagaGasto: async el => { if (!confirm('Apagar este gasto?')) return; await apagaItem(el.dataset.id); render(); },
  salvaProc: async () => { const v = $('#proc').value; let c = itens('config').find(i => i.titulo === 'processo'); if (c) { c.dados.etapas = v; await salvaItem(c, true); } else await criaItem({ tipo: 'config', titulo: 'processo', dados: { etapas: v } }); render(); toast('Processo salvo. As próximas propostas já saem assim.'); },
  novoMembro: () => modal(`<h2>Adicionar pessoa</h2><p class="sub">Freela ou parceiro que trabalha com você.</p><label class="f"><span>Nome</span><input class="in" name="nome" required autofocus></label><div class="two"><label class="f"><span>Função</span><input class="in" name="funcao" placeholder="Ex.: Motion designer"></label><label class="f"><span>E-mail</span><input class="in" type="email" name="email"></label></div><div class="acts"><button class="btn" data-x>Cancelar</button><button class="btn pri">Adicionar</button></div>`, async d => { if (await criaItem({ tipo: 'membro', titulo: d.nome, dados: { funcao: d.funcao, email: d.email } })) { fecha(); render(); } }),
  apagaMembro: async el => { if (!confirm('Tirar esta pessoa da equipe?')) return; await apagaItem(el.dataset.id); render(); },
  matNovo: async el => { const P = proj(S.id); const t = el.dataset.t; const base = { cliente_id: P.cliente_id, projeto_id: P.id }; if (t === 'tarefa') return modalTarefa(null, base); if (t === 'documento') return modalNovoDoc(base); if (t === 'quadro') { const q = await criaItem({ tipo: 'quadro', titulo: 'Moodboard · ' + P.titulo, dados: { cards: [] }, ...base }); if (q) ir('quadro/' + q.id); return; } const u = prompt('Cole o link do arquivo:'); if (u) { await criaItem({ tipo: 'arquivo', titulo: prompt('Nome do arquivo:', 'Arquivo') || 'Arquivo', dados: { url: u }, ...base }); render(); } },
  exporta: () => { const blob = new Blob([JSON.stringify({ estudio: S.studio, clientes: S.clientes, projetos: S.projetos, cobrancas: S.cobrancas, itens: S.itens }, null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mesa-criativa-dados.json'; a.click(); }
});

/* ---------- ligações depois de cada tela ---------- */
DEPOIS.push(() => {
  const fc = $('#fcli'); if (fc) fc.onchange = () => { S.filtroCli = fc.value; render(); };
  $$('[data-qadd]').forEach(f => f.onsubmit = async e => { e.preventDefault(); const t = f.t.value.trim(); if (!t) return; if (await criaItem({ tipo: 'tarefa', titulo: t, status: 'a_fazer', cliente_id: S.filtroCli || null })) { document.body.classList.add('quieto'); render(); const n = $('[data-qadd] input'); n && n.focus(); } });
  // documento
  if (S.view === 'doc' && item(S.id)) {
    const d = item(S.id); const b = $('#dbody');
    b.oninput = () => { d.dados.html = b.innerHTML; salvaItem(d); };
    $('#dtit').oninput = e => { d.titulo = e.target.value; salvaItem(d); };
    $$('[data-cmd]').forEach(x => x.onmousedown = e => { e.preventDefault(); const c = x.dataset.cmd; if (c === 'h2') document.execCommand('formatBlock', false, 'h2'); else if (c === 'link') { const u = prompt('Link:'); if (u) document.execCommand('createLink', false, u); } else document.execCommand(c); d.dados.html = b.innerHTML; salvaItem(d); });
    $('#dcli').onchange = e => { d.cliente_id = e.target.value || null; salvaItem(d, true); render(); };
    $('#dproj').onchange = e => { d.projeto_id = e.target.value || null; if (!d.projeto_id) d.publico = false; else d.cliente_id = proj(d.projeto_id).cliente_id; salvaItem(d, true); render(); };
    $('#dpub').onchange = e => { d.publico = e.target.checked; salvaItem(d, true); toast(d.publico ? 'Aparece na sala do cliente.' : 'Saiu da sala do cliente.'); };
  }
  // quadro
  if (S.view === 'quadro' && item(S.id)) {
    const q = item(S.id);
    $('#qtit').oninput = e => { q.titulo = e.target.value; salvaItem(q); };
    $('#qcli').onchange = e => { q.cliente_id = e.target.value || null; salvaItem(q, true); render(); };
    $('#qproj').onchange = e => { q.projeto_id = e.target.value || null; if (!q.projeto_id) q.publico = false; else q.cliente_id = proj(q.projeto_id).cliente_id; salvaItem(q, true); render(); };
    $('#qpub').onchange = e => { q.publico = e.target.checked; salvaItem(q, true); toast(q.publico ? 'O cliente vê e comenta pela sala.' : 'Saiu da sala do cliente.'); };
    const z = $('#qzone');
    z.ondragover = e => { e.preventDefault(); z.classList.add('alvo'); }; z.ondragleave = () => z.classList.remove('alvo');
    z.ondrop = async e => { e.preventDefault(); z.classList.remove('alvo'); const fs = [...e.dataTransfer.files].filter(f => f.type.startsWith('image/')).slice(0, 8); if (!fs.length) { const u = e.dataTransfer.getData('text/uri-list'); if (u) qAdd({ tipo: 'img', url: u }); return; } toast('Guardando imagens...'); const urls = []; for (const f of fs) urls.push({ tipo: 'img', url: await comprimeImagem(f) }); qAdd(urls); };
  }
  // comentários (documento e quadro)
  const fcm = $('#fcom'); if (fcm) fcm.onsubmit = async e => { e.preventDefault(); const it = item(S.id); it.dados.comentarios = (it.dados.comentarios || []).concat({ nome: S.studio.nome, texto: fcm.t.value.trim(), em: new Date().toISOString(), cliente: false }); await salvaItem(it, true); render(); };
  // canvas
  if (S.view === 'tela' && item(S.id)) {
    const c = item(S.id); const plane = $('#plane'); const board = $('#board');
    $('#ctit').oninput = e => { c.titulo = e.target.value; salvaItem(c); };
    $$('.cdot').forEach(b => { b.classList.toggle('on', (S.corNota || COR_NOTA[0]) === b.dataset.cor); b.onclick = () => { S.corNota = b.dataset.cor; const sel = $('.pi.sel'); if (sel) { c.dados.notas[+sel.dataset.i].cor = b.dataset.cor; sel.style.background = b.dataset.cor; salvaItem(c); } $$('.cdot').forEach(x => x.classList.toggle('on', x === b)); }; });
    board.ondblclick = e => { if (e.target !== board && e.target !== plane) return; const r = plane.getBoundingClientRect(); c.dados.notas = (c.dados.notas || []).concat({ x: e.clientX - r.left - 80, y: e.clientY - r.top - 30, t: '', cor: S.corNota || COR_NOTA[0] }); salvaItem(c); document.body.classList.add('quieto'); render(); setTimeout(() => { const l = $$('.pt'); l.length && l[l.length - 1].focus(); }, 30); };
    $$('.pt').forEach(t => { t.oninput = () => { c.dados.notas[+t.dataset.i].t = t.innerText; salvaItem(c); }; });
    $$('.pi').forEach(p => {
      p.onpointerdown = e => {
        $$('.pi.sel').forEach(x => x.classList.remove('sel')); p.classList.add('sel');
        if (e.target.classList.contains('pt') && document.activeElement === e.target) return;
        const i = +p.dataset.i, n = c.dados.notas[i], sx = e.clientX, sy = e.clientY, ox = n.x, oy = n.y; let moveu = false;
        const mv = ev => { const dx = ev.clientX - sx, dy = ev.clientY - sy; if (Math.abs(dx) + Math.abs(dy) > 3) { moveu = true; p.classList.add('arr'); } n.x = Math.max(0, ox + dx); n.y = Math.max(0, oy + dy); p.style.left = n.x + 'px'; p.style.top = n.y + 'px'; };
        const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); p.classList.remove('arr'); if (moveu) salvaItem(c); else p.querySelector('.pt').focus(); };
        document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); e.preventDefault();
      };
    });
  }
  // formulário
  if (S.view === 'form' && item(S.id)) {
    const f = item(S.id);
    const t = $('#ftit'); if (t) t.oninput = e => { f.titulo = e.target.value; salvaItem(f); };
    const it = $('#fintro'); if (it) it.oninput = e => { f.dados.intro = e.target.value; salvaItem(f); };
    $$('[data-q]').forEach(x => x.oninput = () => { f.dados.perguntas[+x.dataset.q].t = x.value; salvaItem(f); });
    $$('[data-qt]').forEach(x => x.onchange = () => { f.dados.perguntas[+x.dataset.qt].tipo = x.value; salvaItem(f); render(); });
    $$('[data-qo]').forEach(x => x.oninput = () => { f.dados.perguntas[+x.dataset.qo].opcoes = x.value.split(';').map(s => s.trim()).filter(Boolean); salvaItem(f); });
    const pb = $('#fpub'); if (pb) pb.onchange = async () => { f.publico = pb.checked; await salvaItem(f, true); render(); toast(f.publico ? 'Publicado. Mande o link para o cliente.' : 'Formulário fechado para respostas.'); };
    const fc2 = $('#fcli2'); if (fc2) fc2.onchange = () => { f.cliente_id = fc2.value || null; salvaItem(f, true); render(); };
    if (location.hash.includes('/respostas')) itens('resposta').filter(r => r.dados.form === f.id && r.status === 'nova').forEach(r => { r.status = 'lida'; salvaItem(r); });
  }
});
document.addEventListener('keydown', e => { if ((e.key === 'Delete' || e.key === 'Backspace') && S.view === 'tela') { const sel = $('.pi.sel'); if (sel && document.activeElement !== sel.querySelector('.pt')) { const c = item(S.id); c.dados.notas.splice(+sel.dataset.i, 1); salvaItem(c); render(); } } });
// arrastar tarefas
let arrT = null;
document.addEventListener('dragstart', e => { const k = e.target.closest && e.target.closest('[data-dragt]'); if (!k) return; arrT = k.dataset.dragt; k.classList.add('arrasta'); });
document.addEventListener('dragover', e => { const c = e.target.closest && e.target.closest('[data-colt]'); if (!c || !arrT) return; e.preventDefault(); $$('.col.alvo').forEach(x => x !== c && x.classList.remove('alvo')); c.classList.add('alvo'); });
document.addEventListener('drop', async e => { const c = e.target.closest && e.target.closest('[data-colt]'); if (!c || !arrT) return; e.preventDefault(); const t = item(arrT); arrT = null; $$('.col.alvo').forEach(x => x.classList.remove('alvo')); if (!t || t.status === c.dataset.colt) return render(); t.status = c.dataset.colt; document.body.classList.add('quieto'); render(); await salvaItem(t, true); });
document.addEventListener('dragend', () => { arrT = null; });
// rota das respostas de formulário
const rotaOrig = rota;
window.removeEventListener('hashchange', rota);
window.addEventListener('hashchange', () => { const ag = $('#agente'); if (ag) ag.classList.remove('on'); rotaOrig(); });

/* ---------- liga o app ---------- */
(async () => {
  sb.auth.onAuthStateChange((ev, session) => { if (ev === 'PASSWORD_RECOVERY') { S.user = null; S.authMode = 'nova'; render(); } });
  const { data: { session } } = await sb.auth.getSession();
  const b = $('#boot'); if (b) b.remove();
  if (/type=recovery/.test(location.hash)) { S.authMode = 'nova'; return render(); }
  if (session) await entrar(session); else render();
})();
