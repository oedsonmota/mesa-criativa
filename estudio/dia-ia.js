/* Mesa Criativa · Tarefas com prioridade e tags, e "Organizar meu dia" com a IA conectada.
   A IA lê a agenda do dia, as atas recentes, as cobranças e as tarefas abertas, e propõe o checklist. Nada entra sem você revisar. */
const PRIO = { alta: ['Alta', 'var(--bad)', 0], media: ['Média', 'var(--ac)', 1], baixa: ['Baixa', 'var(--mut)', 2] };
const prioDe = t => ((t.dados || {}).prioridade) || '';
const tagsDe = t => (t.dados || {}).tags || [];
const tagsTodas = () => [...new Set(itens('tarefa').flatMap(tagsDe))].sort();

modalTarefa = function (t, base) {
  t = t || { titulo: '', status: 'a_fazer', data: null, cliente_id: null, projeto_id: null, dados: {}, ...(base || {}) };
  t.dados = t.dados || {};
  modal(`<h2>${t.id ? 'Tarefa' : 'Nova tarefa'}</h2><p class="sub">${t.id ? 'Criada em ' + dataBR(t.created_at) + ((t.dados.origem === 'ia') ? ' · sugerida pela IA' : '') : 'Escreva como um verbo: "Enviar o KV", "Ajustar o manual".'}</p>
  <label class="f"><span>Tarefa</span><input class="in" name="titulo" required value="${esc(t.titulo)}" autofocus></label>
  <div class="three"><label class="f"><span>Prazo</span><input class="in" type="date" name="data" value="${t.data || ''}"></label><label class="f"><span>Situação</span><select class="in" name="status">${[['a_fazer', 'Para fazer'], ['fazendo', 'Fazendo'], ['feito', 'Feito']].map(([k, n]) => `<option value="${k}" ${t.status === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  <label class="f"><span>Prioridade</span><select class="in" name="prioridade"><option value="">Normal</option>${Object.entries(PRIO).map(([k, [n]]) => `<option value="${k}" ${prioDe(t) === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
  <div class="two"><label class="f"><span>Cliente</span><select class="in" name="cliente_id">${optsClientes(t.cliente_id)}</select></label><label class="f"><span>Projeto</span><select class="in" name="projeto_id">${optsProjetos(t.projeto_id)}</select></label></div>
  <label class="f"><span>Tags</span><input class="in" name="tags" list="tfTags" value="${esc(tagsDe(t).join(', '))}" placeholder="Ex.: criação, financeiro, urgente"><datalist id="tfTags">${tagsTodas().map(x => `<option value="${esc(x)}">`).join('')}</datalist></label>
  ${itens('membro').length ? `<label class="f"><span>Responsável</span><select class="in" name="resp"><option value="">Eu</option>${itens('membro').map(m => `<option value="${m.id}" ${m.id === t.dados.resp ? 'selected' : ''}>${esc(m.titulo)}</option>`).join('')}</select></label>` : ''}
  <label class="f"><span>Anotações</span><textarea class="in" name="notas" rows="3">${esc(t.dados.notas || '')}</textarea></label>
  <div class="acts" style="justify-content:space-between">${t.id ? `<button class="btn ghost" type="button" id="del" style="color:var(--bad)">${ic('trash')}Excluir</button>` : '<span></span>'}<div class="row"><button class="btn" data-x>Cancelar</button><button class="btn pri">Salvar</button></div></div>`, async d => {
    const p = d.projeto_id ? proj(d.projeto_id) : null;
    const tags = [...new Set((d.tags || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean))].slice(0, 8);
    const o = { titulo: d.titulo, data: d.data || null, status: d.status, cliente_id: d.cliente_id || (p && p.cliente_id) || null, projeto_id: d.projeto_id || null, dados: { ...t.dados, notas: d.notas || '', resp: d.resp || '', prioridade: d.prioridade || '', tags } };
    if (t.id) { Object.assign(t, o); await salvaItem(t, true); } else if (!await criaItem({ tipo: 'tarefa', ...o })) return;
    fecha(); render(); toast('Tarefa salva.');
  });
  const del = $('#del'); if (del) del.onclick = async () => { await apagaItem(t.id); fecha(); render(); };
};
A.novaTarefa = () => modalTarefa(null, { cliente_id: S.filtroCli || null });
A.verTarefa = el => { const t = item(el.dataset.id); if (t) modalTarefa(t); };
// clicar na bandeira troca a prioridade: normal → alta → média → baixa
A.tfPrio = el => { const t = item(el.dataset.id); if (!t) return; const ord = ['', 'alta', 'media', 'baixa']; t.dados = { ...t.dados, prioridade: ord[(ord.indexOf(prioDe(t)) + 1) % 4] }; salvaItem(t); render(); };
S.tfTag = S.tfTag || '';
A.tfTag = el => { S.tfTag = S.tfTag === el.dataset.v ? '' : el.dataset.v; render(); };

// a lista ganha bandeira de prioridade, tags e filtro por tag; dentro de cada grupo, o mais importante sobe
DEPOIS.push(() => {
  if (S.view !== 'tarefas' || S.tfModo !== 'lista') return;
  document.querySelectorAll('.tl-r').forEach(r => {
    const id = (r.querySelector('.chk') || {}).dataset?.id; const t = id && item(id); if (!t || r.dataset.pr) return; r.dataset.pr = 1;
    const p = prioDe(t); const tags = tagsDe(t);
    if (S.tfTag && !tags.includes(S.tfTag)) { r.remove(); return; }
    r.querySelector('.chk').insertAdjacentHTML('afterend', `<button class="tl-pr ${p ? 'on' : ''}" data-a="tfPrio" data-id="${id}" title="Prioridade: ${p ? PRIO[p][0] : 'normal'} (clique para mudar)" style="--pc:${p ? PRIO[p][1] : 'var(--line2)'}"><svg viewBox="0 0 24 24"><path d="M5 21V4h11l-1.5 4L16 12H5"/></svg></button>`);
    const sp = r.querySelector('.tl-t span'); if (sp && tags.length) sp.insertAdjacentHTML('beforeend', tags.map(x => `<i class="tl-tag">#${esc(x)}</i>`).join(''));
    if (t.dados && t.dados.origem === 'ia') r.classList.add('da-ia');
  });
  document.querySelectorAll('.tl-l').forEach(l => {
    const rs = [...l.children]; if (rs.length < 2) return;
    const rk = r => { const t = item((r.querySelector('.chk') || {}).dataset?.id); return t && prioDe(t) ? PRIO[prioDe(t)][2] : 1.5; };
    rs.map((r, i) => [r, rk(r), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).forEach(([r]) => l.appendChild(r));
  });
  document.querySelectorAll('.tl-g').forEach(g => { const l = g.querySelector('.tl-l'); if (l && !l.children.length) g.remove(); else { const c = g.querySelector('.tl-h span, summary span'); if (c && l) c.textContent = l.children.length; } });
  const add = $('#tlAdd');
  if (add && !$('#diaIa')) {
    const tags = tagsTodas();
    add.insertAdjacentHTML('beforebegin', `<div class="dia-ia card" id="diaIa"><div class="dia-ia-i">${ic('spark')}</div><div><b>Organizar meu dia</b><span>${IA.pronta ? `O ${IA.nome} lê sua agenda de hoje, as atas recentes, as cobranças e as tarefas abertas, e monta o checklist com prioridade.` : 'Conecte o ChatGPT e ele monta o checklist do dia a partir da sua agenda.'}</span></div><button class="btn pri sm" data-a="${IA.pronta ? 'diaIa' : 'iaConectar'}">${IA.pronta ? 'Organizar' : 'Conectar o ChatGPT'}</button></div>
    ${tags.length ? `<div class="tl-tags-f">${tags.map(x => `<button class="chip ${S.tfTag === x ? 'on' : ''}" data-a="tfTag" data-v="${esc(x)}">#${esc(x)}</button>`).join('')}</div>` : ''}`);
  }
});

/* ---------- organizar o dia ---------- */
function contextoDoDia() {
  const h = hoje(), am = addDias(h, 1);
  const nomeCli = id => id ? ((cli(id) || {}).nome || '') : '';
  const ev = itens('evento').filter(e => e.data === h || e.data === am).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora)).map(e => ({
    dia: e.data === h ? 'hoje' : 'amanhã', hora: e.hora || 'dia todo', fim: (e.dados || {}).fim || '', titulo: e.titulo, cliente: nomeCli(e.cliente_id),
    convidados: ((e.dados || {}).convidados || []).map(c => c.nome || c.email).slice(0, 8), notas: ((e.dados || {}).descricao || '').replace(/<[^>]+>/g, ' ').slice(0, 500) }));
  const atas = itens('reuniao').filter(r => (r.dados || {}).ata && (r.dados.fim || r.created_at || '') >= addDias(h, -3)).slice(-4).map(r => ({ titulo: r.titulo, ata: r.dados.ata.slice(0, 1800) }));
  const tarefas = itens('tarefa').filter(t => t.status !== 'feito').slice(0, 80).map(t => ({ id: t.id, titulo: t.titulo, prazo: t.data || '', cliente: nomeCli(t.cliente_id), prioridade: prioDe(t), tags: tagsDe(t) }));
  const cob = (S.cobrancas || []).filter(b => b.status === 'aberta' && b.vencimento && b.vencimento <= addDias(h, 3)).map(b => ({ valor: b.valor, vencimento: b.vencimento, cliente: nomeCli((proj(b.projeto_id) || {}).cliente_id) }));
  const prazos = (S.projetos || []).filter(p => p.prazo && p.prazo <= addDias(h, 5) && !['concluido', 'recusada'].includes(p.status)).map(p => ({ projeto: p.titulo, prazo: p.prazo, cliente: nomeCli(p.cliente_id) }));
  return { hoje: h, diaDaSemana: new Date(h + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long' }), agenda: ev, atasRecentes: atas, tarefasAbertas: tarefas, cobrancasVencendo: cob, prazosDeProjeto: prazos, clientes: (S.clientes || []).map(c => c.nome).slice(0, 60), tagsUsadas: tagsTodas() };
}
A.diaIa = async () => {
  if (!IA.pronta) return A.iaConectar();
  modal(`<h2>${ic('spark')} Organizando o seu dia</h2><p class="sub">O ${IA.nome} está lendo a agenda, as atas e as tarefas...</p><div class="dia-load"><i></i><i></i><i></i></div><div class="acts"><button class="btn" data-x>Cancelar</button></div>`, () => fecha());
  let r;
  try {
    r = await IA.pede(`Você é o assistente operacional de um profissional criativo (designer, estúdio de marca). Responda só com JSON válido, em português do Brasil.
Monte o checklist do dia dele a partir do contexto. Regras:
- Tarefas concretas, começando por verbo, curtas (até 70 caracteres). Ex.: "Preparar pauta da call com a Loja X".
- Para cada reunião de hoje, pense no que fazer antes (preparar) e depois (enviar ata, proposta ou follow-up), só se fizer sentido.
- Use as atas recentes para tirar próximos passos combinados que ainda não viraram tarefa.
- Cobranças vencendo viram tarefa de lembrar o cliente.
- Não repita tarefas que já existem em tarefasAbertas (compare pelo sentido). Para essas, você pode só ajustar prioridade, tags ou prazo.
- prioridade: "alta", "media" ou "baixa". No máximo 3 tarefas "alta" no dia.
- tags: 1 ou 2, minúsculas, de preferência das tagsUsadas (ex.: "reunião", "proposta", "financeiro", "criação", "follow-up").
- cliente: nome exato da lista clientes, ou "".
Formato: {"resumo":"2 frases sobre o dia","novas":[{"titulo":"","prioridade":"","tags":[],"cliente":"","quando":"hoje|amanha","motivo":"até 12 palavras"}],"ajustes":[{"id":"","prioridade":"","tags":[],"prazo":"AAAA-MM-DD ou vazio","motivo":""}]}
Máximo de 10 novas e 10 ajustes.`, JSON.stringify(contextoDoDia()), { json: true });
  } catch (e) { fecha(); return toast(e.message); }
  if (!$('#modal .ov')) return; // cancelou
  const novas = (r.novas || []).filter(n => n && n.titulo).slice(0, 10);
  const ajustes = (r.ajustes || []).filter(a => a && item(a.id)).slice(0, 10);
  const pr = p => PRIO[p] ? `<i class="dia-p" style="--pc:${PRIO[p][1]}">${PRIO[p][0]}</i>` : '';
  modal(`<h2>${ic('spark')} Seu dia</h2><p class="sub">${esc(r.resumo || 'Aqui está o que a IA sugere para hoje.')}</p>
  ${novas.length ? `<div class="sec-t">Tarefas novas</div><div class="dia-lst">${novas.map((n, i) => `<label class="dia-it"><input type="checkbox" name="n${i}" checked><div><b>${esc(n.titulo)}</b><span>${pr(n.prioridade)}${(n.tags || []).map(x => `<i class="tl-tag">#${esc(x)}</i>`).join('')}${n.cliente ? `<em>${esc(n.cliente)}</em>` : ''}${n.quando === 'amanha' ? '<em>amanhã</em>' : ''}${n.motivo ? `<small>${esc(n.motivo)}</small>` : ''}</span></div></label>`).join('')}</div>` : ''}
  ${ajustes.length ? `<div class="sec-t" style="margin-top:14px">Ajustes nas tarefas que já existem</div><div class="dia-lst">${ajustes.map((a, i) => `<label class="dia-it"><input type="checkbox" name="a${i}" checked><div><b>${esc(item(a.id).titulo)}</b><span>${pr(a.prioridade)}${(a.tags || []).map(x => `<i class="tl-tag">#${esc(x)}</i>`).join('')}${a.prazo ? `<em>prazo ${esc(prazoTxt(a.prazo))}</em>` : ''}${a.motivo ? `<small>${esc(a.motivo)}</small>` : ''}</span></div></label>`).join('')}</div>` : ''}
  ${!novas.length && !ajustes.length ? '<p class="mut">Nada novo para sugerir: suas tarefas já cobrem o dia.</p>' : ''}
  <div class="acts"><button class="btn" data-x>Descartar</button>${novas.length || ajustes.length ? '<button class="btn pri">Aplicar marcadas</button>' : ''}</div>`, async f => {
    const h = hoje(); const acha = nome => { const c = (S.clientes || []).find(x => x.nome.toLowerCase() === String(nome || '').toLowerCase()); return c ? c.id : null; };
    const limpa = (p, tags) => ({ prioridade: PRIO[p] ? p : '', tags: [...new Set((tags || []).map(x => String(x).trim().toLowerCase().slice(0, 24)).filter(Boolean))].slice(0, 3) });
    let n = 0;
    for (const [i, x] of novas.entries()) { if (!f['n' + i]) continue; if (await criaItem({ tipo: 'tarefa', titulo: String(x.titulo).slice(0, 140), status: 'a_fazer', data: x.quando === 'amanha' ? addDias(h, 1) : h, cliente_id: acha(x.cliente), dados: { ...limpa(x.prioridade, x.tags), origem: 'ia', notas: x.motivo ? 'Sugerida pela IA: ' + x.motivo : '' } })) n++; }
    for (const [i, a] of ajustes.entries()) { if (!f['a' + i]) continue; const t = item(a.id); const l = limpa(a.prioridade, a.tags); t.dados = { ...t.dados, ...(l.prioridade ? { prioridade: l.prioridade } : {}), ...(l.tags.length ? { tags: [...new Set([...tagsDe(t), ...l.tags])].slice(0, 6) } : {}) }; if (/^\d{4}-\d{2}-\d{2}$/.test(a.prazo || '')) t.data = a.prazo; await salvaItem(t, true); n++; }
    fecha(); S.tfModo = 'lista'; render(); toast(n ? 'Dia organizado.' : 'Nada aplicado.');
  });
};
