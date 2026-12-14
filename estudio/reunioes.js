/* Mesa Criativa · Reuniões: transcrições do Google Meet que a extensão "Notas do Meet" guarda no seu Chrome */

const EXT_ID = 'jallhejcfkkbgdkjhgnljaekmeihlmak';
I.mic = '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>';
PAI.reuniao = 'reunioes';
const ext = m => new Promise(ok => { try { if (!window.chrome || !chrome.runtime || !chrome.runtime.sendMessage) return ok(null); chrome.runtime.sendMessage(EXT_ID, m, r => { if (chrome.runtime.lastError) return ok(null); ok(r || null); }); } catch (e) { ok(null); } });
let EXT_OK = null, EXT_CONTA = false, IMPORTANDO = false;
// busca na conta as reuniões que a extensão mandou
async function atualizaReunioes() {
  const { data, error } = await sb.from('est_itens').select('*').eq('tipo', 'reuniao'); if (error || !data) return;
  let novas = 0, mudou = false;
  for (const x of data) { const i = (S.itens || []).findIndex(y => y.id === x.id); if (i < 0) { S.itens.push(x); novas++; mudou = true; } else if (S.itens[i].updated_at !== x.updated_at && !(S.view === 'reuniao' && S.id === x.id && document.activeElement && document.activeElement.closest && document.activeElement.closest('.rn-cab'))) { S.itens[i] = x; mudou = true; } }
  if (novas) toast(novas === 1 ? 'Uma reunião nova chegou.' : `${novas} reuniões novas chegaram.`);
  if (mudou && ['reunioes', 'inicio', 'reuniao'].includes(S.view) && !(document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName))) render();
}

async function importaReunioes(silencio) {
  if (IMPORTANDO) return; IMPORTANDO = true;
  try {
    const p = await ext({ tipo: 'ping' }); const antes = EXT_OK; EXT_OK = !!(p && p.ok); if (!EXT_OK) { if (antes !== EXT_OK && S.view === 'reunioes') render(); return; }
    // liga a extensão à conta: a partir daí ela manda as reuniões direto para a Mesa, mesmo com a Mesa fechada
    if (!p.conectada || p.user !== S.user.id) {
      if (localStorage.getItem('mesa-rn-off') !== '1') { const { data: chave } = await sb.rpc('est_ext_nova_chave', { p_nome: 'Este Chrome' }); const md = S.user.user_metadata || {};
        if (chave) { const r = await ext({ tipo: 'conectar', chave, user: S.user.id, nome: (md.full_name || md.name || '').trim().split(/\s+/)[0] }); if (r && r.ok) { p.conectada = true; p.user = S.user.id; } } }
    }
    EXT_CONTA = !!p.conectada;
    if (EXT_CONTA) { await atualizaReunioes(); if (antes !== EXT_OK && S.view === 'reunioes') render(); return; }
    const l = await ext({ tipo: 'listar' }); const novas = ((l && l.reunioes) || []).filter(r => !r.importada && r.fim && !itens('reuniao').some(i => (i.dados || {}).extId === r.id));
    let n = 0;
    for (const r of novas) {
      const full = await ext({ tipo: 'pegar', id: r.id }); const x = full && full.reuniao; if (!x) continue;
      const md = (S.user && S.user.user_metadata) || {}; const eu = (md.full_name || md.name || '').trim().split(/\s+/)[0];
      if (eu) { (x.falas || []).forEach(f => { if (f.nome === 'Você') f.nome = eu; }); (x.chat || []).forEach(c => { if (c.nome === 'Você') c.nome = eu; }); }
      const pessoas = [...new Set((x.falas || []).map(f => f.nome))];
      const it = await criaItem({ user_id: S.user.id, tipo: 'reuniao', titulo: x.titulo || x.codigo, data: x.inicio.slice(0, 10), hora: new Date(x.inicio).toTimeString().slice(0, 5), status: 'nova', dados: { extId: x.id, codigo: x.codigo, inicio: x.inicio, fim: x.fim, pessoas, falas: x.falas || [], chat: x.chat || [] } });
      if (it) { n++; await ext({ tipo: 'importada', ids: [x.id] }); }
    }
    if (n) { if (!silencio || S.view === 'reunioes') toast(n === 1 ? 'Uma reunião nova chegou da extensão.' : `${n} reuniões novas chegaram da extensão.`); if (['reunioes', 'inicio'].includes(S.view)) render(); }
    else if (antes !== EXT_OK && S.view === 'reunioes') render();
  } finally { IMPORTANDO = false; }
}
DEPOIS.push(() => { if (!window.__rimp) { window.__rimp = true; setTimeout(() => importaReunioes(true), 1500); setInterval(() => { if (!document.hidden) importaReunioes(true); }, 60000); } });
addEventListener('focus', () => importaReunioes(true));

const durTxt = (a, b) => { if (!a || !b) return ''; const m = Math.max(1, Math.round((new Date(b) - new Date(a)) / 60000)); return m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${m} min`; };
const horaTxt = t => t ? new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
const corPessoa = n => { let h = 0; for (const ch of String(n)) h = (h * 31 + ch.charCodeAt(0)) % 360; return `hsl(${h} 55% 62%)`; };

// ---------- separar por conta ----------
// cada reunião sabe de qual e-mail do Google veio (quando a extensão consegue ler) e de qual Chrome (chave)
let RN_CHAVES = null;
async function rnChaves() { if (RN_CHAVES) return RN_CHAVES; try { const { data } = await sb.from('est_ext_chaves').select('id,nome,criada'); RN_CHAVES = data || []; } catch (e) { RN_CHAVES = []; } return RN_CHAVES; }
const rnGrupo = r => { const d = r.dados || {}; return d.conta ? d.conta : d.origem ? 'o:' + d.origem : ''; };
// nome e cor de cada conta: Gmail amarelo, GenioDesk laranja; dá para trocar em "Editar etiqueta"
const RN_CORES = [['#F5C542', 'Amarelo'], ['#FF6A2B', 'Laranja'], ['#4F8BFF', 'Azul'], ['#3DD68C', 'Verde'], ['#A78BFA', 'Roxo'], ['#F472B6', 'Rosa'], ['#9CA3AF', 'Cinza']];
const rnEtq = () => { try { return JSON.parse(localStorage.getItem('mesa-rn-contas') || '{}'); } catch (e) { return {}; } };
function rnInfo(g) {
  const e = rnEtq()[g || '-'];
  let nome, cor;
  if (!g) { nome = 'Sem conta'; cor = '#6B7280'; }
  else if (g.startsWith('o:')) { const k = (RN_CHAVES || []).find(x => x.id === g.slice(2)); nome = k && k.nome && k.nome !== 'Este Chrome' && k.nome !== 'Outra conta' ? k.nome : 'Outro Chrome'; cor = '#9CA3AF'; }
  else if (/@gmail\.com$/.test(g)) { nome = 'Gmail'; cor = '#F5C542'; }
  else if (/geniodesk/i.test(g)) { nome = 'GenioDesk'; cor = '#FF6A2B'; }
  else { const d = g.split('@')[1].split('.')[0]; nome = d.charAt(0).toUpperCase() + d.slice(1); cor = '#4F8BFF'; }
  return { nome: (e && e.nome) || nome, cor: (e && e.cor) || cor, email: g && !g.startsWith('o:') ? g : '' };
}
const rnNome = g => rnInfo(g).nome;
// área da reunião (para os agentes de IA saberem de quem é): escolhida na reunião ou deduzida pela conta do Google
const RN_AREAS = ['GenioDesk', 'Elohim', 'Infinity', 'Attom', 'Pessoal'];
const rnArea = r => { const d = r.dados || {}; if (d.area) return d.area; const c = String(d.conta || '').toLowerCase(); return /geniodesk/.test(c) ? 'GenioDesk' : /infinity/.test(c) ? 'Infinity' : /elohim/.test(c) ? 'Elohim' : /attom/.test(c) ? 'Attom' : ''; };
const rnCor = g => rnInfo(g).cor;

VIEWS.reunioes = () => {
  if (RN_CHAVES === null) rnChaves().then(() => S.view === 'reunioes' && render());
  const todas = itens('reuniao').slice().sort((a, b) => ((b.dados || {}).inicio || '').localeCompare((a.dados || {}).inicio || ''));
  const grupos = [...new Set(todas.map(rnGrupo))].sort((a, b) => (a === '') - (b === '') || rnNome(a).localeCompare(rnNome(b)));
  if (S.rnFiltro !== undefined && S.rnFiltro !== '*' && !grupos.includes(S.rnFiltro)) S.rnFiltro = '*';
  const rs = !S.rnFiltro || S.rnFiltro === '*' ? todas : todas.filter(r => rnGrupo(r) === S.rnFiltro);
  const chips = grupos.length > 1 ? `<div class="rn-ch"><a class="${!S.rnFiltro || S.rnFiltro === '*' ? 'on' : ''}" data-a="rnFil" data-v="*">Todas <span>${todas.length}</span></a>${grupos.map(g => `<a class="${S.rnFiltro === g ? 'on' : ''}" data-a="rnFil" data-v="${esc(g)}" title="${esc(rnInfo(g).email)}"><i style="background:${rnCor(g)}"></i>${esc(rnNome(g))} <span>${todas.filter(r => rnGrupo(r) === g).length}</span></a>`).join('')}${S.rnFiltro && S.rnFiltro !== '*' ? `<a data-a="rnRenomeia" class="rn-ren">${ic('pen')}Editar etiqueta</a>` : ''}</div>` : '';
  const instala = `<div class="card rn-inst"><div class="rn-ic">${ic('mic')}</div><div style="flex:1"><h3>Instale a extensão Notas do Meet</h3><p>Ela liga as legendas do Meet só na sua tela e guarda tudo o que cada pessoa fala e o chat. Ninguém na reunião vê, não entra robô e não grava áudio. Quando a reunião termina, a transcrição aparece aqui sozinha.</p>
    <ol><li><a class="lnkp" href="../extensao/mesa-notas.zip" download>Baixe a extensão</a> e abra o arquivo .zip (vira uma pasta).</li><li>No Chrome, abra <b>chrome://extensions</b> e ligue o <b>Modo do desenvolvedor</b>, no canto de cima.</li><li>Clique em <b>Carregar sem compactação</b> e escolha a pasta <b>mesa-notas</b>.</li><li>Volte aqui e recarregue a página.</li></ol></div></div>`;
  return `<div class="head"><div><h1>Reuniões</h1><p>Transcrições do Google Meet com o nome de quem falou e o chat.</p></div><button class="btn sm" data-a="rnMcp" title="Deixa agentes como o OpenBot e o Claude lerem suas reuniões">${ic('spark')}Agentes de IA</button>${EXT_OK ? (EXT_CONTA ? `<div class="rn-st"><span class="rn-ok">${ic('check')}Ligada à sua conta</span><a data-a="rnOutro">Usar em outra conta</a><a data-a="rnDesliga">Desligar</a></div>` : `<div class="rn-st"><span class="rn-ok">${ic('check')}Extensão instalada</span><a data-a="rnLiga">Ligar à conta</a></div>`) : ''}</div>
  ${EXT_OK === false || EXT_OK === null && !rs.length ? instala : ''}
  ${EXT_OK === false ? `<div class="card rn-out"><div style="flex:1"><b>Usa o Meet em outra conta ou outro perfil do Chrome?</b><span>Ex.: o e-mail da empresa. Gere um link para ligar a extensão de lá a esta Mesa.</span></div><button class="btn sm" data-a="rnOutro">Gerar link</button></div>` : ''}
  ${chips}
  ${rs.length ? `<div class="rn-l">${rs.map((r, i) => { const d = r.dados || {}; const c = r.cliente_id ? cli(r.cliente_id) : null; return `<a class="card rn-c rise" style="animation-delay:${i * .03}s;--c:${rnCor(rnGrupo(r))}" href="#/reuniao/${r.id}"><div class="rn-d"><b>${new Date(d.inicio || r.created_at).toLocaleDateString('pt-BR', { day: '2-digit' })}</b><span>${new Date(d.inicio || r.created_at).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</span></div><div class="rn-t"><b>${esc(r.titulo)}</b><span>${grupos.length > 1 ? `<em class="rn-tg" style="--c:${rnCor(rnGrupo(r))}" title="${esc(rnInfo(rnGrupo(r)).email)}">${esc(rnNome(rnGrupo(r)))}</em>` : ''}${[rnArea(r), d.tema ? esc(d.tema) : '', horaTxt(d.inicio), durTxt(d.inicio, d.fim), `${(d.falas || []).length} falas`, (d.chat || []).length ? `${d.chat.length} no chat` : '', c ? esc(c.nome) : ''].filter(Boolean).join(' · ')}</span></div><div class="rn-p">${(d.pessoas || []).slice(0, 4).map(p => `<i style="background:${corPessoa(p)}" title="${esc(p)}">${esc(p[0] || '?')}</i>`).join('')}</div>${r.status === 'nova' ? '<span class="rn-nova">Nova</span>' : ''}</a>`; }).join('')}</div>`
    : EXT_OK ? `<div class="card empty" style="padding:44px 24px;line-height:1.55"><b style="color:var(--tx,#fff);display:block;margin-bottom:6px;font-size:15px">Nenhuma reunião ainda</b>Entre numa chamada do Google Meet. A extensão guarda tudo sozinha e a transcrição aparece aqui.</div>` : ''}
  ${EXT_OK && rs.length ? `<details class="rn-aj"><summary>Como funciona</summary><p class="small mut">A extensão liga as legendas automáticas do Meet só na sua tela e copia o texto, com o nome de quem falou. Elas ficam escondidas, ninguém vê nada. Se a legenda sair em outro idioma, a extensão troca para português sozinha, e religa a legenda se ela desligar. Quando você sai da chamada, a reunião aparece aqui.</p></details>` : ''}`;
};

VIEWS.reuniao = () => {
  const r = item(S.id); if (!r) return `<div class="empty">Reunião não encontrada. <a href="#/reunioes">Voltar</a></div>`;
  const d = r.dados || {}; const aba = S.rnAba || 'fala'; const q = (S.rnBusca || '').trim().toLowerCase();
  if (r.status === 'nova') { r.status = 'lida'; salvaItem(r, true); }
  const falas = (d.falas || []).filter(f => !q || (f.nome + ' ' + f.texto).toLowerCase().includes(q));
  const marca = t => q ? esc(t).replace(new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'), '<mark>$1</mark>') : esc(t);
  return `<div class="head"><div style="min-width:0;flex:1"><input class="rn-tit" id="rnTit" value="${esc(r.titulo)}"><p>${new Date(d.inicio || r.created_at).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })} · ${horaTxt(d.inicio)}${d.fim ? ' às ' + horaTxt(d.fim) : ''} · ${durTxt(d.inicio, d.fim)}</p></div>
    <div class="row" style="align-self:center"><button class="btn" data-a="rnCopia">${ic('copy')}Copiar</button><button class="btn" data-a="rnBaixa">${ic('down')}Baixar .txt</button><button class="btn pri" data-a="rnAta">${ic('spark')}Fazer a ata</button></div></div>
  <div class="rn-meta"><div class="rn-pess">${(d.pessoas || []).map(p => `<span><i style="background:${corPessoa(p)}">${esc(p[0] || '?')}</i>${esc(p)}</span>`).join('')}</div>
    <div class="row"><select class="in sm" id="rnConta" title="Conta da reunião">${(() => { const g = rnGrupo(r); const gs = [...new Set(itens('reuniao').map(rnGrupo).filter(Boolean).concat(g ? [g] : []))]; return `<option value="">Sem conta</option>${gs.map(x => `<option value="${esc(x)}" ${x === g ? 'selected' : ''}>${esc(rnNome(x))}</option>`).join('')}<option value="+">Outro e-mail...</option>`; })()}</select><select class="in sm" id="rnCli"><option value="">Sem cliente</option>${S.clientes.map(c => `<option value="${c.id}" ${c.id === r.cliente_id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select><select class="in sm" id="rnProj"><option value="">Sem projeto</option>${S.projetos.filter(p => !r.cliente_id || p.cliente_id === r.cliente_id).map(p => `<option value="${p.id}" ${p.id === r.projeto_id ? 'selected' : ''}>${esc(p.titulo)}</option>`).join('')}</select></div></div>
  <div class="rn-ctx"><label><span>Tema</span><input class="in sm" id="rnTema" maxlength="160" placeholder="Do que foi a reunião? Ex.: briefing do Natal" value="${esc(d.tema || '')}"></label><label><span>Área</span><select class="in sm" id="rnArea">${(() => { const atual = rnArea(r); const ops = [...new Set(RN_AREAS.concat(atual ? [atual] : []))]; return `<option value="">Sem área</option>${ops.map(a => `<option ${a === atual ? 'selected' : ''}>${esc(a)}</option>`).join('')}<option value="+">Outra...</option>`; })()}</select></label><label><span>Quem marcou</span><input class="in sm" id="rnOrg" maxlength="120" placeholder="e-mail de quem marcou" value="${esc(d.organizador || '')}"></label></div>
  ${d.ata ? `<div class="card rn-ata"><div class="sec-t" style="display:flex;justify-content:space-between">Ata<button class="btn ghost sm" data-a="rnCopiaAta">${ic('copy')}Copiar ata</button></div><div class="rn-ata-t">${esc(d.ata)}</div></div>` : ''}
  <div class="tabs"><a class="${aba === 'fala' ? 'on' : ''}" data-a="rnAba" data-v="fala">Transcrição <span class="mut">${(d.falas || []).length}</span></a><a class="${aba === 'chat' ? 'on' : ''}" data-a="rnAba" data-v="chat">Chat <span class="mut">${(d.chat || []).length}</span></a><span style="flex:1"></span><input class="in sm rn-bus" id="rnBus" placeholder="Buscar na reunião" value="${esc(S.rnBusca || '')}"></div>
  <div class="card rn-tx">${aba === 'fala' ? (falas.length ? falas.map(f => `<div class="rn-f"><div class="rn-fh"><i style="background:${corPessoa(f.nome)}"></i><b>${esc(f.nome)}</b><span>${horaTxt(f.t0)}</span></div><p>${marca(f.texto)}</p></div>`).join('') : `<p class="mut">${q ? 'Nada com essa palavra.' : 'Sem falas registradas. Confira se as legendas do Meet estavam ligadas.'}</p>`)
    : ((d.chat || []).length ? d.chat.map(c => `<div class="rn-f"><div class="rn-fh"><i style="background:${corPessoa(c.nome)}"></i><b>${esc(c.nome)}</b><span>${horaTxt(c.t)}</span></div><p>${esc(c.texto).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')}</p></div>`).join('') : '<p class="mut">Ninguém escreveu no chat.</p>')}</div>
  <p class="small mut" style="margin-top:14px"><a data-a="rnApaga" style="cursor:pointer">Apagar esta reunião</a></p>`;
};
const txtReuniao = r => { const d = r.dados || {}; return `${r.titulo}\n${new Date(d.inicio).toLocaleString('pt-BR')} · ${durTxt(d.inicio, d.fim)}\nParticipantes: ${(d.pessoas || []).join(', ')}\n\n` + (d.falas || []).map(f => `[${horaTxt(f.t0)}] ${f.nome}: ${f.texto}`).join('\n') + ((d.chat || []).length ? `\n\nCHAT\n` + d.chat.map(c => `[${horaTxt(c.t)}] ${c.nome}: ${c.texto}`).join('\n') : ''); };
Object.assign(A, {
  rnAba: el => { S.rnAba = el.dataset.v; render(); },
  rnCopia: async () => { await copiar(txtReuniao(item(S.id))); toast('Transcrição copiada.'); },
  rnCopiaAta: async () => { await copiar(item(S.id).dados.ata); toast('Ata copiada.'); },
  rnBaixa: () => { const r = item(S.id); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txtReuniao(r)], { type: 'text/plain;charset=utf-8' })); a.download = (r.titulo || 'reuniao').replace(/[^\wÀ-ú -]+/g, '').trim() + '.txt'; a.click(); },
  rnApaga: async () => { const r = item(S.id); if (!confirm(`Apagar a reunião "${r.titulo}"? A transcrição sai da Mesa.`)) return; await apagaItem(r.id); ext({ tipo: 'apagar', ids: [(r.dados || {}).extId] }); location.hash = '#/reunioes'; },
  rnAta: async () => {
    const r = item(S.id); const k = (() => { try { return localStorage.getItem('mesa-gkey') || ''; } catch (e) { return ''; } })();
    const pedido = `Faça a ata desta reunião em português, em texto simples, com: participantes; resumo em 3 a 5 frases; decisões tomadas; tarefas (quem faz, o quê e prazo, se foi dito); pontos em aberto; próximos passos. Seja fiel ao que foi falado, não invente nada.\n\n${txtReuniao(r)}`;
    if (!k) { await copiar(pedido); return modal(`<h2>Fazer a ata</h2><p class="sub">Copiei a transcrição com o pedido da ata. Cole no Claude e ele devolve a ata pronta.</p><p class="small mut">Se quiser que a Mesa faça a ata sozinha, cole uma chave do Google AI Studio no painel IA Google do Canvas: a Mesa passa a usar essa chave aqui também.</p><div class="acts"><button class="btn pri" data-x>Entendi</button></div>`, () => fecha()); }
    toast('Fazendo a ata...');
    try {
      const resp = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': k }, body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: pedido }] }] }) });
      const j = await resp.json(); const t = j.candidates && j.candidates[0] && j.candidates[0].content.parts.map(p => p.text || '').join('').trim();
      if (!t) throw new Error((j.error && j.error.message) || 'sem resposta');
      r.dados = { ...r.dados, ata: t }; await salvaItem(r); render(); toast('Ata pronta.');
    } catch (e) { await copiar(pedido); toast('O Google não respondeu. Copiei a transcrição com o pedido: cole no Claude.'); }
  }
});
DEPOIS.push(() => {
  if (S.view !== 'reuniao') return; const r = item(S.id); if (!r) return;
  const t = $('#rnTit'); if (t) { t.onkeydown = e => { if (e.key === 'Enter') t.blur(); }; t.onchange = () => { r.titulo = t.value.trim() || r.titulo; salvaItem(r); }; }
  const c = $('#rnCli'); if (c) c.onchange = () => { r.cliente_id = c.value || null; if (r.projeto_id && proj(r.projeto_id) && proj(r.projeto_id).cliente_id !== r.cliente_id) r.projeto_id = null; salvaItem(r); render(); };
  const p = $('#rnProj'); if (p) p.onchange = () => { r.projeto_id = p.value || null; if (r.projeto_id && !r.cliente_id) r.cliente_id = proj(r.projeto_id).cliente_id; salvaItem(r); render(); };
  const tm = $('#rnTema'); if (tm) { tm.onkeydown = e => { if (e.key === 'Enter') tm.blur(); }; tm.onchange = () => { r.dados = { ...r.dados, tema: tm.value.trim() }; salvaItem(r); }; }
  const og = $('#rnOrg'); if (og) { og.onkeydown = e => { if (e.key === 'Enter') og.blur(); }; og.onchange = () => { const v = og.value.trim().toLowerCase(); if (v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) return toast('Confira o e-mail.'); r.dados = { ...r.dados, organizador: v }; salvaItem(r); }; }
  const ar = $('#rnArea'); if (ar) ar.onchange = () => { let v = ar.value; if (v === '+') { v = (prompt('Nome da área (ex.: um cliente ou projeto):') || '').trim().slice(0, 40); if (!v) { render(); return; } } r.dados = { ...r.dados, area: v }; if (!v) delete r.dados.area; salvaItem(r); render(); };
  const b = $('#rnBus'); if (b) { b.oninput = () => { S.rnBusca = b.value; clearTimeout(window.__rb); window.__rb = setTimeout(() => { const pos = b.selectionStart; render(); const nb = $('#rnBus'); if (nb) { nb.focus(); nb.setSelectionRange(pos, pos); } }, 250); }; }
});

Object.assign(A, {
  rnDesliga: async () => { if (!confirmaRn('Desligar a extensão da sua conta? As próximas reuniões ficam só no seu Chrome até você ligar de novo.')) return; await sb.rpc('est_ext_desligar'); await ext({ tipo: 'desconectar' }); localStorage.setItem('mesa-rn-off', '1'); EXT_CONTA = false; render(); toast('Extensão desligada da conta.'); },
  rnLiga: async () => { localStorage.removeItem('mesa-rn-off'); await importaReunioes(true); render(); if (EXT_CONTA) toast('Pronto. As reuniões vão direto para a sua conta.'); }
});
function confirmaRn(t) { return window.confirm(t); }

// liga a extensão de outro perfil do Chrome (ex.: o e-mail da empresa) a esta mesma conta da Mesa
A.rnOutro = async () => {
  const { data: chave, error } = await sb.rpc('est_ext_nova_chave', { p_nome: 'Outra conta' }); if (error || !chave) return toast(error ? erro(error) : 'Não consegui gerar o link.');
  const md = S.user.user_metadata || {}; const nome = (md.full_name || md.name || '').trim().split(/\s+/)[0];
  const link = new URL('conectar.html', location.href).href + '#' + new URLSearchParams({ k: chave, u: S.user.id, n: nome }).toString();
  modal(`<h2>Usar em outra conta</h2><p class="sub">Para as reuniões que você faz com outro e-mail, como o da empresa, caírem aqui nesta Mesa.</p>
    <ol class="rn-pass"><li>No Chrome do outro e-mail (outro perfil), instale a extensão: <a class="lnkp" href="../extensao/mesa-notas.zip" download>baixar</a>.</li><li>Abra este link <b>nesse mesmo Chrome</b>:</li></ol>
    <div class="pc-pw"><input class="in" id="rnLk" value="${esc(link)}" readonly><button class="btn sm" type="button" id="rnCp">${ic('copy')}Copiar</button></div>
    <p class="small mut" style="margin-top:12px">Pronto. Dali em diante, as reuniões feitas lá aparecem aqui. Se você usa as duas contas no mesmo Chrome, não precisa disso: a extensão já pega o Meet de qualquer conta. O link só serve para gravar reuniões. Não abre sua Mesa e pode ser desligado em "Desligar".</p>
    <div class="acts"><button class="btn pri" data-x>Fechar</button></div>`, () => fecha());
  $('#rnCp').onclick = async () => { await copiar(link); toast('Link copiado.'); };
};

A.rnRenomeia = () => {
  const g = S.rnFiltro; if (!g || g === '*') return; const inf = rnInfo(g);
  modal(`<h2>Etiqueta da conta</h2><p class="sub">${inf.email ? esc(inf.email) : 'Reuniões gravadas por esse Chrome'}</p>
    <label class="f"><span>Nome</span><input class="in" name="nome" value="${esc(inf.nome)}" maxlength="40" required autofocus></label>
    <div class="f"><span class="pc-lb">Cor</span><div class="pc-cores">${RN_CORES.map(([c, n]) => `<label title="${n}" style="cursor:pointer"><input type="radio" name="cor" value="${c}" ${c.toLowerCase() === inf.cor.toLowerCase() ? 'checked' : ''} hidden><i class="rn-sw" style="background:${c}"></i></label>`).join('')}</div></div>
    <div class="acts"><button class="btn" data-x>Cancelar</button><button class="btn pri">Salvar</button></div>`, async d => {
    const e = rnEtq(); e[g] = { nome: String(d.nome || '').trim().slice(0, 40) || inf.nome, cor: d.cor || inf.cor }; localStorage.setItem('mesa-rn-contas', JSON.stringify(e));
    if (g.startsWith('o:')) { try { await sb.from('est_ext_chaves').update({ nome: e[g].nome }).eq('id', g.slice(2)); } catch (x) { } const k = (RN_CHAVES || []).find(x => x.id === g.slice(2)); if (k) k.nome = e[g].nome; }
    fecha(); render(); toast('Etiqueta salva.');
  });
};
A.rnFil = el => { S.rnFiltro = el.dataset.v; render(); };
DEPOIS.push(() => {
  const sc = $('#rnConta'); if (!sc || S.view !== 'reuniao') return;
  sc.onchange = async () => {
    const r = item(S.id); if (!r) return; let v = sc.value;
    if (v === '+') { v = (prompt('E-mail da conta desta reunião:') || '').trim().toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { render(); return toast('Confira o e-mail.'); } }
    r.dados = Object.assign({}, r.dados);
    if (!v) { delete r.dados.conta; delete r.dados.origem; } else if (v.startsWith('o:')) { delete r.dados.conta; r.dados.origem = v.slice(2); } else r.dados.conta = v;
    await salvaItem(r); render(); toast('Conta da reunião atualizada.');
  };
});

// ---------- agentes de IA (servidor MCP da Mesa) ----------
// gera uma chave só de leitura das reuniões para um agente (OpenBot, Claude etc.); a chave aparece uma vez só
const RN_MCP_URL = 'https://wymujobqugqukpigmulr.supabase.co/functions/v1/mesa-mcp';
A.rnMcp = () => {
  modal(`<h2>Agentes de IA</h2><p class="sub">Deixa um agente (OpenBot, Claude e outros) ler suas reuniões, com tema, área, quem marcou e a transcrição. Ele só lê: não muda nem apaga nada.</p>
    <label class="f"><span>Nome do agente</span><input class="in" name="nome" value="OpenBot" maxlength="60" required autofocus></label>
    <div class="acts"><button class="btn" data-x>Cancelar</button><button class="btn pri">Gerar chave</button></div>`, async d => {
    const { data: chave, error } = await sb.rpc('est_mcp_nova_chave', { p_nome: String(d.nome || '').trim() });
    if (error || !chave) return toast(error ? erro(error) : 'Não consegui gerar a chave.');
    fecha();
    modal(`<h2>Pronto: conecte o agente</h2><p class="sub">Copie agora. A chave não aparece de novo.</p>
      <label class="f"><span>Endereço (URL do servidor MCP)</span><div class="pc-pw"><input class="in" id="mcpUrl" value="${esc(RN_MCP_URL)}" readonly><button class="btn sm" type="button" id="mcpCpU">${ic('copy')}Copiar</button></div></label>
      <label class="f"><span>Chave (cabeçalho Authorization: Bearer)</span><div class="pc-pw"><input class="in" id="mcpKey" value="${esc(chave)}" readonly><button class="btn sm" type="button" id="mcpCpK">${ic('copy')}Copiar</button></div></label>
      <p class="small mut" style="margin-top:12px">No OpenBot: Loja › Adicionar personalizado › servidor remoto (HTTP). Cole o endereço e, em cabeçalhos, <b>Authorization</b> = <b>Bearer</b> + a chave. Para cortar o acesso, gere outra chave e apague a antiga no Supabase, ou fale comigo.</p>
      <div class="acts"><button class="btn pri" data-x>Fechar</button></div>`, () => fecha());
    $('#mcpCpU').onclick = async () => { await copiar(RN_MCP_URL); toast('Endereço copiado.'); };
    $('#mcpCpK').onclick = async () => { await copiar(chave); toast('Chave copiada.'); };
  });
};
