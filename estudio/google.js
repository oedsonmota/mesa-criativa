/* Mesa Criativa · Agenda conectada ao Google Agenda, nos dois sentidos.
   O que entra no Google aparece aqui; o que você marca aqui vai para o Google (com link do Meet, se quiser).
   Os tokens ficam só no servidor (função mesa-google). */
const GA = { contas: [], ok: null, sincronizando: false, ultimo: 0 };
I.google = '<path d="M21 12.2c0-.7-.1-1.3-.2-1.9H12v3.6h5.1a4.4 4.4 0 0 1-1.9 2.9v2.4h3.1c1.8-1.7 2.7-4.1 2.7-7Z"/><path d="M12 21.5c2.6 0 4.7-.9 6.3-2.3l-3.1-2.4c-.9.6-2 .9-3.2.9-2.5 0-4.6-1.7-5.3-3.9H3.5v2.5A9.5 9.5 0 0 0 12 21.5Z"/><path d="M6.7 13.8a5.7 5.7 0 0 1 0-3.6V7.7H3.5a9.5 9.5 0 0 0 0 8.6l3.2-2.5Z"/><path d="M12 6.3c1.4 0 2.6.5 3.6 1.4l2.7-2.7A9.5 9.5 0 0 0 3.5 7.7l3.2 2.5C7.4 8 9.5 6.3 12 6.3Z"/>';
I.sync = '<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4"/>';
I.video = '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>';

const gaCor = email => { if (!email) return '#6E8BFF'; try { if (typeof rnInfo === 'function') return rnInfo(email).cor; } catch (e) {} return /@gmail\.com$/i.test(email) ? '#F5C542' : /geniodesk/i.test(email) ? '#FF6A2B' : '#6E8BFF'; };
const gaNome = email => { try { if (typeof rnInfo === 'function') return rnInfo(email).nome; } catch (e) {} return email.split('@')[0]; };
const corEvento = e => (e.dados || {}).gconta ? gaCor(e.dados.gconta) : '#6E8BFF';

async function gaChama(a, extra = {}) {
  const { data, error } = await sb.functions.invoke('mesa-google', { body: { a, ...extra } });
  if (error) { let m = ''; try { m = (await error.context.json()).erro; } catch (e) {} throw new Error(m || 'O Google Agenda não respondeu.'); }
  return data;
}
async function gaContas() {
  const { data, error } = await sb.rpc('est_google_contas');
  GA.ok = !error; GA.contas = error ? [] : (data || []); return GA.contas;
}
async function gaRecarregaEventos() {
  const { data, error } = await sb.from('est_itens').select('*').eq('tipo', 'evento'); if (error || !data) return;
  const ant = JSON.stringify(itens('evento').map(e => [e.id, e.updated_at]).sort());
  S.itens = S.itens.filter(i => i.tipo !== 'evento').concat(data);
  if (ant !== JSON.stringify(data.map(e => [e.id, e.updated_at]).sort()) && ['agenda', 'inicio', 'tarefas'].includes(S.view) && !document.querySelector('#modal .ov') && !(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) render();
}
async function gaSync(avisar) {
  if (GA.sincronizando || !GA.contas.length) return; GA.sincronizando = true; gaPinta();
  try {
    const r = await gaChama('sync'); const er = (r.contas || []).find(c => c.erro);
    if (er && avisar !== false) toast(er.erro);
    GA.ultimo = Date.now(); await gaContas(); await gaRecarregaEventos();
    if (avisar) toast('Agenda sincronizada com o Google.');
  } catch (e) { if (avisar) toast(e.message); }
  GA.sincronizando = false; gaPinta();
}
// volta do Google (google.html guardou o código nesta aba)
async function gaVolta() {
  let v = null; try { v = JSON.parse(sessionStorage.getItem('mesa-g-volta') || 'null'); sessionStorage.removeItem('mesa-g-volta'); } catch (e) {}
  if (!v) return;
  if (v.erro || !v.code) return toast(v.erro === 'access_denied' ? 'Conexão com o Google cancelada.' : 'O Google não concluiu a conexão.');
  toast('Conectando o Google Agenda...');
  try { const r = await gaChama('troca', { code: v.code, state: v.state }); await gaContas(); await gaRecarregaEventos(); GA.ultimo = Date.now(); render(); toast(`Google Agenda conectado: ${r.email}.`); }
  catch (e) { toast(e.message); }
}
DEPOIS.push(() => {
  if (window.__gaIni) return; window.__gaIni = true;
  setTimeout(async () => { await gaContas(); await gaVolta(); if (GA.contas.length) gaSync(false); if (S.view === 'agenda') render(); }, 900);
  setInterval(() => { if (!document.hidden && GA.contas.length) gaSync(false); }, 90e3);
  addEventListener('focus', () => { if (GA.contas.length && Date.now() - GA.ultimo > 20e3) gaSync(false); });
});
function gaPinta() { const b = $('#gaSyncBt'); if (b) b.classList.toggle('girando', GA.sincronizando); const t = $('#gaQuando'); if (t) t.textContent = gaQuando(); }
function gaQuando() {
  if (GA.sincronizando) return 'Sincronizando...';
  const t = GA.ultimo || Math.max(0, ...GA.contas.map(c => c.ultimo_sync ? +new Date(c.ultimo_sync) : 0)); if (!t) return '';
  const s = Math.round((Date.now() - t) / 1000); return s < 60 ? 'Sincronizado agora' : s < 3600 ? `Sincronizado há ${Math.round(s / 60)} min` : 'Sincronizado há mais de 1 h';
}

A.gaConectar = async () => {
  try { const { url } = await gaChama('url'); location.href = url; }
  catch (e) { toast(e.message); }
};
A.gaSync = () => gaSync(true);
A.gaContas = () => {
  modal(`<h2>${ic('google')} Google Agenda</h2><p class="sub">O que entra no Google aparece na Mesa e o que você marca na Mesa vai para o Google. Atualiza sozinho a cada minuto e meio e quando você volta para a aba.</p>
  <div class="ga-lst">${GA.contas.map(c => `<div class="ga-c"><i style="background:${gaCor(c.email)}"></i><div><b>${esc(gaNome(c.email))}</b><span>${esc(c.email)}</span></div><button class="btn ghost sm" type="button" data-sai="${esc(c.email)}" style="color:var(--bad)">Desconectar</button></div>`).join('') || '<p class="small mut">Nenhuma conta conectada ainda.</p>'}</div>
  <p class="small mut">A cor de cada conta é a mesma das Reuniões. Para trocar o nome ou a cor, use "Editar etiqueta" em Reuniões.</p>
  <div class="acts"><button class="btn" data-x>Fechar</button><button class="btn pri" type="button" id="gaMais">${ic('plus')}${GA.contas.length ? 'Conectar outra conta' : 'Conectar o Google Agenda'}</button></div>`, () => fecha());
  $('#gaMais').onclick = A.gaConectar;
  document.querySelectorAll('[data-sai]').forEach(b => b.onclick = async () => {
    const em = b.dataset.sai; if (!confirm(`Desconectar ${em}? Os eventos dessa conta saem da Mesa (continuam no Google).`)) return;
    b.disabled = true; try { await gaChama('desligar', { conta: em }); await gaContas(); S.itens = S.itens.filter(i => !(i.tipo === 'evento' && (i.dados || {}).gconta === em)); fecha(); render(); toast('Conta desconectada.'); } catch (e) { b.disabled = false; toast(e.message); }
  });
};

/* ---------- compromisso: criar e editar, com Google ---------- */
modalEvento = function (e, dia, hora) {
  e = e || { titulo: '', data: dia || hoje(), hora: hora || '', cliente_id: null, dados: {} };
  const d = e.dados || {}; const novo = !e.id;
  const agendaPadrao = d.gconta || (novo ? (localStorage.getItem('mesa-ga-padrao') || (GA.contas[0] || {}).email || '') : '');
  const doGoogle = !!d.gid;
  modal(`<h2>${novo ? 'Novo' : 'Editar'} compromisso</h2><p class="sub">${doGoogle ? `${ic('google')} Do Google Agenda · ${esc(d.gconta)}` : 'Reunião, call, entrega, gravação.'}</p>
  <label class="f"><span>O que é</span><input class="in" name="titulo" required value="${esc(e.titulo)}" placeholder="Ex.: Call de apresentação" autofocus></label>
  <div class="three"><label class="f"><span>Dia</span><input class="in" type="date" name="data" required value="${e.data || ''}"></label><label class="f"><span>Começa</span><input class="in" type="time" name="hora" value="${esc(e.hora || '')}"></label><label class="f"><span>Termina</span><input class="in" type="time" name="fim" value="${esc(d.fim || '')}"></label></div>
  <div class="two"><label class="f"><span>Cliente</span><select class="in" name="cliente_id">${optsClientes(e.cliente_id)}</select></label>
  <label class="f"><span>Agenda</span><select class="in" name="gconta" ${doGoogle ? 'disabled' : ''}><option value="">Só na Mesa</option>${GA.contas.map(c => `<option value="${esc(c.email)}" ${agendaPadrao === c.email ? 'selected' : ''}>Google · ${esc(gaNome(c.email))}</option>`).join('')}</select></label></div>
  ${d.link ? `<label class="f"><span>Link da reunião</span><div class="row"><input class="in" type="url" name="link" value="${esc(d.link)}"><a class="btn sm" href="${esc(d.link)}" target="_blank" rel="noopener">${ic('video')}Entrar</a></div></label>`
    : `<label class="f"><span>Link da reunião</span><input class="in" type="url" name="link" value="" placeholder="https://meet.google.com/..."></label>${GA.contas.length ? `<label class="ga-chk"><input type="checkbox" name="meet" ${novo ? 'checked' : ''}> Criar o link do Google Meet automaticamente</label>` : ''}`}
  <label class="f"><span>Convidados</span><input class="in" name="conv" placeholder="email@cliente.com, outro@email.com" value=""><small class="mut">${(d.convidados || []).length ? 'Já na reunião: ' + d.convidados.map(c => esc(c.nome || c.email)).join(', ') : 'Com uma agenda do Google escolhida, eles recebem o convite.'}</small></label>
  <label class="f"><span>Anotações</span><textarea class="in" name="descricao" rows="3" placeholder="Pauta, contexto, o que levar">${esc(d.descricao || '')}</textarea></label>
  <div class="acts" style="justify-content:space-between">${e.id ? `<button class="btn ghost" type="button" id="del" style="color:var(--bad)">${ic('trash')}Excluir</button>` : '<span></span>'}<div class="row"><button class="btn" data-x>Cancelar</button><button class="btn pri" id="evOk">Salvar</button></div></div>`, async f => {
    const conta = doGoogle ? d.gconta : (f.gconta || '');
    const conv = (f.conv || '').split(/[,;\s]+/).map(x => x.trim().toLowerCase()).filter(x => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x));
    const dados = { ...d, link: f.link || d.link || '', fim: f.fim || '', descricao: f.descricao || '' };
    if (conv.length) dados.convidadosNovos = [...new Set([...(d.convidados || []).map(c => c.email), ...conv])];
    if (conta) dados.gconta = conta;
    const o = { titulo: f.titulo, data: f.data, hora: f.hora || '', cliente_id: f.cliente_id || null, dados };
    const bt = $('#evOk'); if (bt) { bt.disabled = true; bt.textContent = conta ? 'Enviando ao Google...' : 'Salvando...'; }
    let it = e;
    if (e.id) { Object.assign(e, o); await salvaItem(e, true); } else { it = await criaItem({ tipo: 'evento', ...o }); if (!it) { if (bt) bt.disabled = false; return; } }
    if (novo && conta) try { localStorage.setItem('mesa-ga-padrao', conta); } catch (x) {}
    if (conta) {
      try { const r = await gaChama('salvar', { id: it.id, conta, meet: !!f.meet && !d.link && !f.link }); it.dados = r.dados; }
      catch (x) { fecha(); render(); return toast('Salvo na Mesa, mas o Google recusou: ' + x.message); }
    }
    fecha(); render(); toast(conta ? 'Salvo na Mesa e no Google Agenda.' : 'Agenda atualizada.');
  });
  const del = $('#del'); if (del) del.onclick = async () => {
    if (d.gid && !confirm('Excluir também do Google Agenda? Os convidados recebem o cancelamento.')) return;
    if (d.gid) { try { await gaChama('apagar', { gid: d.gid, conta: d.gconta }); } catch (x) { return toast(x.message); } }
    await apagaItem(e.id); fecha(); render(); toast('Compromisso excluído.');
  };
};
A.diaNovo = el => modalEvento(null, el.dataset.d, el.dataset.h || '');
A.novoEvento = () => modalEvento();
A.verEvento = el => { const e = item(el.dataset.id); if (e) modalEvento(e); };

/* ---------- agenda: semana (padrão) e mês ---------- */
const agMes0 = VIEWS.agenda;
S.agModo = (() => { try { return localStorage.getItem('mesa-ag-modo') || 'semana'; } catch (e) { return 'semana'; } })();
const segDe = d => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x.toISOString().slice(0, 10); };
S.agSem = S.agSem || segDe(hoje());
const H0 = 6, H1 = 24, PX = 52;
const minDe = h => { const [a, b] = (h || '0:0').split(':').map(Number); return a * 60 + (b || 0); };

function agBarra() {
  const cs = GA.contas;
  return `<div class="ag-bar">
    <div class="seg2"><a class="${S.agModo === 'semana' ? 'on' : ''}" data-a="agModo" data-v="semana">Semana</a><a class="${S.agModo === 'mes' ? 'on' : ''}" data-a="agModo" data-v="mes">Mês</a></div>
    <div class="ag-g">${cs.length ? `<button class="ag-contas" data-a="gaContas" title="Contas do Google">${cs.map(c => `<i style="background:${gaCor(c.email)}" title="${esc(c.email)}"></i>`).join('')}<span>${ic('google')}${cs.length === 1 ? esc(gaNome(cs[0].email)) : cs.length + ' contas'}</span></button><span class="small mut" id="gaQuando">${gaQuando()}</span><button class="btn sm ghost ${GA.sincronizando ? 'girando' : ''}" id="gaSyncBt" data-a="gaSync" title="Sincronizar agora">${ic('sync')}</button>`
      : GA.ok === false ? '' : `<button class="btn sm" data-a="gaConectar">${ic('google')}Conectar o Google Agenda</button>`}</div>
  </div>`;
}
VIEWS.agenda = () => {
  if (S.agModo === 'mes') return agMes0().replace('<div class="agw">', agBarra() + '<div class="agw">');
  const dias = [...Array(7)].map((_, i) => addDias(S.agSem, i));
  const ev = itens('evento').filter(e => e.data >= dias[0] && e.data <= dias[6]);
  const tf = itens('tarefa').filter(t => t.data >= dias[0] && t.data <= dias[6] && t.status !== 'feito');
  const fim = new Date(dias[6] + 'T12:00:00'), ini = new Date(dias[0] + 'T12:00:00');
  const titulo = ini.getMonth() === fim.getMonth() ? `${ini.getDate()} a ${fim.getDate()} de ${fim.toLocaleDateString('pt-BR', { month: 'long' })}` : `${ini.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })} a ${fim.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}`;
  const agora = new Date(); const nowMin = agora.getHours() * 60 + agora.getMinutes();
  const bloco = (e, col) => {
    const d = e.dados || {}; const a = Math.max(minDe(e.hora), H0 * 60); let b = d.fim && d.fim > e.hora ? minDe(d.fim) : minDe(e.hora) + 60; b = Math.min(Math.max(b, a + 25), H1 * 60);
    const passou = e.data < hoje() || (e.data === hoje() && b < nowMin);
    return `<div class="ag-ev ${passou ? 'passou' : ''}" data-a="verEvento" data-id="${e.id}" data-ev="${e.id}" style="--c:${corEvento(e)};top:${(a - H0 * 60) / 60 * PX}px;height:${(b - a) / 60 * PX - 2}px;left:calc(${col.i} * 100% / ${col.n});width:calc(100% / ${col.n} - 3px)"><b>${esc(e.titulo)}</b><span>${esc(e.hora)}${d.fim ? '–' + esc(d.fim) : ''}${d.link ? ' · ' + ic('video') : ''}${e.cliente_id ? ' · ' + esc((cli(e.cliente_id) || {}).nome || '') : ''}</span><i class="ag-rs" title="Arraste para mudar a duração"></i></div>`;
  };
  // eventos que se cruzam no mesmo dia dividem a largura
  const colunas = l => { const s = l.slice().sort((x, y) => minDe(x.hora) - minDe(y.hora)); const out = new Map(); let grupo = [], fimG = -1; const fecha = () => { const cols = []; grupo.forEach(e => { let k = cols.findIndex(f => f <= minDe(e.hora)); const fe = (e.dados || {}).fim && e.dados.fim > e.hora ? minDe(e.dados.fim) : minDe(e.hora) + 60; if (k < 0) { k = cols.length; cols.push(fe); } else cols[k] = fe; out.set(e.id, { i: k }); }); grupo.forEach(e => out.get(e.id).n = cols.length); grupo = []; };
    s.forEach(e => { const fe = (e.dados || {}).fim && e.dados.fim > e.hora ? minDe(e.dados.fim) : minDe(e.hora) + 60; if (minDe(e.hora) >= fimG && grupo.length) { fecha(); fimG = -1; } grupo.push(e); fimG = Math.max(fimG, fe); }); if (grupo.length) fecha(); return out; };
  return intro('Agenda', GA.contas.length ? 'Sua semana, sincronizada com o Google Agenda. Clique num horário livre para marcar.' : 'Sua semana num lugar só. Conecte o Google Agenda para tudo aparecer aqui sozinho.') + agBarra() + `
  <div class="card ag-sem rise">
    <div class="ag-top"><div class="row"><button class="btn sm" data-a="agSem" data-v="-7">${ic('left')}</button><button class="btn sm" data-a="agSem" data-v="0">Hoje</button><button class="btn sm" data-a="agSem" data-v="7">${ic('left', 'transform:scaleX(-1)')}</button></div><b>${titulo}</b><span></span></div>
    <div class="ag-head"><div></div>${dias.map(d => { const x = new Date(d + 'T12:00:00'); return `<div class="${d === hoje() ? 'hj' : ''}"><span>${x.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</span><b>${x.getDate()}</b></div>`; }).join('')}</div>
    <div class="ag-dia-todo"><div class="small mut">dia todo</div>${dias.map(d => `<div>${ev.filter(e => e.data === d && !e.hora).map(e => `<div class="ag-pill" data-a="verEvento" data-id="${e.id}" style="--c:${corEvento(e)}">${esc(e.titulo)}</div>`).join('')}${tf.filter(t => t.data === d).map(t => `<div class="ag-pill tf" data-a="verTarefa" data-id="${t.id}">${ic('task')}${esc(t.titulo)}</div>`).join('')}</div>`).join('')}</div>
    <div class="ag-scroll" id="agScroll"><div class="ag-grid" style="height:${(H1 - H0) * PX}px">
      <div class="ag-horas">${[...Array(H1 - H0)].map((_, i) => `<span style="top:${i * PX}px">${String(H0 + i).padStart(2, '0')}:00</span>`).join('')}</div>
      ${dias.map(d => { const l = ev.filter(e => e.data === d && e.hora); const cs = colunas(l); return `<div class="ag-col ${d === hoje() ? 'hj' : ''}" data-d="${d}">${[...Array((H1 - H0) * 2)].map((_, i) => `<div class="ag-slot" data-d="${d}" data-h="${String(H0 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}"></div>`).join('')}${l.map(e => bloco(e, cs.get(e.id) || { i: 0, n: 1 })).join('')}${d === hoje() && nowMin >= H0 * 60 ? `<div class="ag-agora" style="top:${(nowMin - H0 * 60) / 60 * PX}px"></div>` : ''}</div>`; }).join('')}
    </div></div>
  </div>`;
};
Object.assign(A, {
  agModo: el => { S.agModo = el.dataset.v; try { localStorage.setItem('mesa-ag-modo', S.agModo); } catch (e) {} render(); },
  agSem: el => { const v = +el.dataset.v; S.agSem = v ? addDias(S.agSem, v) : segDe(hoje()); render(); }
});
// a semana abre na hora certa: perto de agora (ou das 8h)
DEPOIS.push(() => {
  if (S.view !== 'agenda') return;
  const sc = $('#agScroll'); if (sc && !sc.dataset.ok) { sc.dataset.ok = 1; const h = new Date().getHours(); const alvo = h >= 8 && h <= 19 ? h - 1 : 8; sc.style.scrollBehavior = 'auto'; sc.scrollTop = Math.max(0, (alvo - H0) * PX); sc.style.scrollBehavior = ''; }
  // no mês, as reuniões do Google ganham a cor da conta
  document.querySelectorAll('.calg .ch.ev').forEach(c => { const e = item(c.dataset.id); if (e && (e.dados || {}).gconta) c.style.setProperty('--evc', gaCor(e.dados.gconta)); });
});

/* ---------- criar e mexer direto na grade, como no Google Agenda ----------
   Clique ou arraste num horário livre: aparece só o campo do nome. Enter salva (na Mesa e no Google).
   Arraste um evento para mudar dia e hora; puxe a borda de baixo para mudar a duração. Tudo vai para o Google. */
const AG_PASSO = 15;
const agMin = (col, y) => { const r = col.getBoundingClientRect(); const m = H0 * 60 + (y - r.top) / PX * 60; return Math.max(H0 * 60, Math.min(H1 * 60, Math.round(m / AG_PASSO) * AG_PASSO)); };
const agHHMM = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
let AGD = null, agSemClique = 0;
function agFechaPop() { const p = $('#agPop'); if (p) p.remove(); document.querySelectorAll('.ag-novo').forEach(x => x.remove()); }
function agPop(col, d, ini, fim) {
  agFechaPop();
  const cor = gaCor(localStorage.getItem('mesa-ga-padrao') || (GA.contas[0] || {}).email || '');
  const bl = document.createElement('div'); bl.className = 'ag-ev ag-novo'; bl.style.cssText = `--c:${cor};top:${(ini - H0 * 60) / 60 * PX}px;height:${(fim - ini) / 60 * PX - 2}px;left:0;width:calc(100% - 3px)`;
  bl.innerHTML = `<b>(sem título)</b><span>${agHHMM(ini)}–${agHHMM(fim)}</span>`; col.appendChild(bl);
  const conta = localStorage.getItem('mesa-ga-padrao') || (GA.contas[0] || {}).email || '';
  const pop = document.createElement('form'); pop.id = 'agPop'; pop.className = 'ag-pop';
  const dt = new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  pop.innerHTML = `<input class="ag-pop-t" name="t" placeholder="Adicionar título" autocomplete="off" maxlength="200">
    <div class="ag-pop-q">${ic('clock')}<span>${dt} · ${agHHMM(ini)}–${agHHMM(fim)}</span></div>
    ${GA.contas.length ? `<div class="ag-pop-q"><i style="background:${cor}"></i><select name="c"><option value="">Só na Mesa</option>${GA.contas.map(c => `<option value="${esc(c.email)}" ${c.email === conta ? 'selected' : ''}>${esc(gaNome(c.email))}</option>`).join('')}</select></div>
    <label class="ag-pop-q ag-pop-m"><input type="checkbox" name="m">${ic('video')}<span>Com link do Meet</span></label>` : ''}
    <div class="ag-pop-a"><button type="button" class="btn ghost sm" id="agMais">Mais opções</button><button class="btn pri sm">Salvar</button></div>`;
  document.body.appendChild(pop);
  const r = bl.getBoundingClientRect(); const w = 300;
  let x = r.right + 10; if (x + w > innerWidth - 12) x = r.left - w - 10; if (x < 12) x = Math.max(12, (innerWidth - w) / 2);
  pop.style.left = x + 'px'; pop.style.top = Math.max(12, Math.min(r.top, innerHeight - pop.offsetHeight - 12)) + 'px';
  const t = pop.t; t.focus();
  t.oninput = () => { bl.querySelector('b').textContent = t.value || '(sem título)'; };
  if (pop.c) pop.c.onchange = () => { const c = gaCor(pop.c.value); bl.style.setProperty('--c', c); pop.querySelector('.ag-pop-q i').style.background = c; };
  pop.querySelector('#agMais').onclick = () => { const v = t.value; if (pop.c) try { localStorage.setItem('mesa-ga-padrao', pop.c.value); } catch (x) {} agFechaPop(); modalEvento({ titulo: v, data: d, hora: agHHMM(ini), cliente_id: null, dados: { fim: agHHMM(fim) } }); };
  pop.onkeydown = e => { if (e.key === 'Escape') agFechaPop(); };
  pop.onsubmit = async e => {
    e.preventDefault(); const nome = t.value.trim() || '(sem título)'; const ct = pop.c ? pop.c.value : ''; const meet = pop.m && pop.m.checked;
    agFechaPop();
    const it = await criaItem({ tipo: 'evento', titulo: nome, data: d, hora: agHHMM(ini), dados: { fim: agHHMM(fim), ...(ct ? { gconta: ct } : {}) } }); if (!it) return;
    try { localStorage.setItem('mesa-ga-padrao', ct); } catch (x) {}
    render(); toast(ct ? 'Salvo. Enviando ao Google...' : 'Salvo na agenda.');
    if (ct) { try { const r = await gaChama('salvar', { id: it.id, conta: ct, meet }); it.dados = r.dados; render(); toast('Salvo no Google Agenda.'); } catch (x) { toast('Salvo na Mesa, mas o Google recusou: ' + x.message); } }
  };
}
// salva uma mudança de horário feita arrastando, e manda para o Google
async function agMudou(e) {
  await salvaItem(e, true); render();
  if ((e.dados || {}).gconta) { try { const r = await gaChama('salvar', { id: e.id, conta: e.dados.gconta }); e.dados = r.dados; toast('Atualizado no Google Agenda.'); } catch (x) { toast('Mudou na Mesa, mas o Google recusou: ' + x.message); } }
}
DEPOIS.push(() => {
  const g = $('.ag-grid'); if (!g || g.dataset.arr) return; g.dataset.arr = 1;
  const colDe = x => [...g.querySelectorAll('.ag-col')].find(c => { const r = c.getBoundingClientRect(); return x >= r.left && x < r.right; });
  g.addEventListener('pointerdown', ev => {
    if (ev.button !== 0) return;
    const evEl = ev.target.closest('.ag-ev:not(.ag-novo)'); const col = ev.target.closest('.ag-col');
    if (!col) return;
    if (evEl) {
      const e = item(evEl.dataset.ev); if (!e) return;
      AGD = { modo: ev.target.classList.contains('ag-rs') ? 'dura' : 'move', e, el: evEl, x0: ev.clientX, y0: ev.clientY, ini: minDe(e.hora), fim: (e.dados || {}).fim && e.dados.fim > e.hora ? minDe(e.dados.fim) : minDe(e.hora) + 60, d0: e.data, moveu: false, pid: ev.pointerId };
    } else {
      if (ev.pointerType === 'touch') return; // no celular, o toque abre o mesmo campo no pointerup
      agFechaPop(); const m = agMin(col, ev.clientY);
      AGD = { modo: 'novo', col, d: col.dataset.d, a: m, b: m + AG_PASSO, moveu: false, y0: ev.clientY };
      const bl = document.createElement('div'); bl.className = 'ag-ev ag-novo'; bl.style.cssText = `--c:${gaCor(localStorage.getItem('mesa-ga-padrao') || (GA.contas[0] || {}).email || '')};left:0;width:calc(100% - 3px)`; col.appendChild(bl); AGD.bl = bl;
      const pinta = () => { const a = Math.min(AGD.a, AGD.b), b = Math.max(AGD.a, AGD.b); bl.style.top = (a - H0 * 60) / 60 * PX + 'px'; bl.style.height = (b - a) / 60 * PX - 2 + 'px'; bl.innerHTML = `<span>${agHHMM(a)}–${agHHMM(b)}</span>`; }; AGD.pinta = pinta; pinta();
    }
    g.setPointerCapture(ev.pointerId); ev.preventDefault();
  });
  g.addEventListener('pointermove', ev => {
    if (!AGD) return;
    if (AGD.modo === 'novo') { const m = agMin(AGD.col, ev.clientY); if (Math.abs(ev.clientY - AGD.y0) > 4) AGD.moveu = true; AGD.b = m === AGD.a ? m + AG_PASSO : m; AGD.pinta(); return; }
    const dy = ev.clientY - AGD.y0, dx = ev.clientX - AGD.x0; if (!AGD.moveu && Math.hypot(dx, dy) < 5) return; AGD.moveu = true; AGD.el.classList.add('arrastando');
    const dm = Math.round(dy / PX * 60 / AG_PASSO) * AG_PASSO;
    if (AGD.modo === 'dura') { const f = Math.max(AGD.ini + AG_PASSO, Math.min(H1 * 60, AGD.fim + dm)); AGD.nf = f; AGD.el.style.height = (f - AGD.ini) / 60 * PX - 2 + 'px'; AGD.el.querySelector('span').textContent = `${agHHMM(AGD.ini)}–${agHHMM(f)}`; return; }
    const dur = AGD.fim - AGD.ini; const ni = Math.max(H0 * 60, Math.min(H1 * 60 - dur, AGD.ini + dm)); const c = colDe(ev.clientX);
    AGD.ni = ni; AGD.nd = c ? c.dataset.d : AGD.d0;
    if (c && AGD.el.parentNode !== c) c.appendChild(AGD.el);
    AGD.el.style.top = (ni - H0 * 60) / 60 * PX + 'px'; AGD.el.style.left = '0'; AGD.el.style.width = 'calc(100% - 3px)';
    AGD.el.querySelector('span').textContent = `${agHHMM(ni)}–${agHHMM(ni + dur)}`;
  });
  const solta = ev => {
    if (!AGD) return; const D = AGD; AGD = null;
    if (D.modo === 'novo') {
      const a = Math.min(D.a, D.b), b0 = Math.max(D.a, D.b); const b = D.moveu ? b0 : a + 60; D.bl.remove();
      return agPop(D.col, D.d, a, Math.min(b, H1 * 60));
    }
    if (!D.moveu) return; // foi um clique: o data-a abre o evento
    agSemClique = Date.now();
    const e = D.e; e.dados = { ...e.dados };
    if (D.modo === 'dura' && D.nf) { e.dados.fim = agHHMM(D.nf); }
    if (D.modo === 'move' && D.ni !== undefined) { const dur = D.fim - D.ini; e.hora = agHHMM(D.ni); e.dados.fim = agHHMM(D.ni + dur); e.data = D.nd || e.data; }
    agMudou(e);
  };
  g.addEventListener('pointerup', ev => {
    // no celular: toque num horário livre abre o campo rápido
    if (!AGD && ev.pointerType === 'touch') { const col = ev.target.closest('.ag-col'); if (col && !ev.target.closest('.ag-ev')) { const m = Math.floor(agMin(col, ev.clientY) / 30) * 30; agPop(col, col.dataset.d, m, m + 60); } return; }
    solta(ev);
  });
  g.addEventListener('pointercancel', () => { if (AGD && AGD.bl) AGD.bl.remove(); AGD = null; });
  // o clique que encerra um arrasto não abre o evento
  g.addEventListener('click', ev => { if (Date.now() - agSemClique < 300) { ev.stopPropagation(); ev.preventDefault(); } }, true);
});
document.addEventListener('pointerdown', ev => { const p = $('#agPop'); if (p && !p.contains(ev.target) && !ev.target.closest('.ag-grid')) agFechaPop(); });
