/* Mesa Criativa · Área do cliente (painel): contas de acesso, atividade, avisos por e-mail e aparência */

Object.assign(I, {
  key: '<circle cx="8" cy="15" r="4"/><path d="m10.8 12.2 8.7-8.7M16 6l3 3M14 8l2 2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  pal: '<path d="M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.6 0-.5-.2-.8-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5c0-4-4-7.4-9-7.4z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7.5" r="1"/><circle cx="14.5" cy="7.5" r="1"/>',
  act: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  chev: '<path d="m6 9 6 6 6-6"/>',
});
NAV.splice(NAV.findIndex(n => n[0] === 'cobrancas'), 0, ['acesso', 'Área do cliente', 'key', 'Clientes']);
S.adm = S.adm || { tab: 'contas', filtro: '' };

// chama a função do servidor que cuida das contas e dos e-mails
async function adm(b) {
  try {
    const { data, error } = await sb.functions.invoke('mesa-admin', { body: b });
    if (error) { let j = null; try { j = await error.context.json(); } catch (e) { } return j || { erro: 'O servidor não respondeu. Tente de novo em instantes.' }; }
    return data || {};
  } catch (e) { return { erro: 'Sem conexão com o servidor.' }; }
}
async function admCfg() { if (!S.adm.cfg) { const r = await adm({ acao: 'config' }); if (r && r.ok) S.adm.cfg = r; } return S.adm.cfg || { email_ligado: false, modelos: {} }; }

const ACESSO = c => c.acesso === 'bloqueado' ? ['bad', 'Bloqueado'] : c.acesso === 'ativo' ? (c.ultimo_acesso ? ['ok', 'Ativo'] : ['warn', 'Aguardando 1º acesso']) : ['', 'Sem acesso'];
const quando = t => { if (!t) return '—'; const d = (Date.now() - new Date(t)) / 60000; if (d < 2) return 'agora'; if (d < 60) return `há ${Math.round(d)} min`; if (d < 1440) return `há ${Math.round(d / 60)} h`; if (d < 2880) return 'ontem'; return new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', ''); };
const senhaNova = () => { const a = 'abcdefghjkmnpqrstuvwxyz', n = '23456789'; const r = k => k[crypto.getRandomValues(new Uint32Array(1))[0] % k.length]; let s = ''; for (let i = 0; i < 6; i++) s += r(a); return s[0].toUpperCase() + s.slice(1) + r(n) + r(n) + r(n); };
const projsDe = id => S.projetos.filter(p => p.cliente_id === id && p.status !== 'rascunho');

VIEWS.acesso = () => {
  const t = S.adm.tab; const cs = S.clientes;
  const tabs = [['contas', 'Contas', cs.filter(c => c.acesso === 'ativo').length || ''], ['atividade', 'Atividade', ''], ['emails', 'Avisos por e-mail', ''], ['aparencia', 'Aparência', '']];
  let corpo = '';
  if (t === 'contas') {
    const ativos = cs.filter(c => c.acesso === 'ativo').length, bloq = cs.filter(c => c.acesso === 'bloqueado').length;
    corpo = `<div class="pc-stats"><div class="card"><b>${ativos}</b><span>com acesso</span></div><div class="card"><b>${cs.filter(c => c.acesso === 'ativo' && !c.ultimo_acesso).length}</b><span>ainda não entraram</span></div><div class="card"><b>${bloq}</b><span>bloqueados</span></div><div class="card"><b>${cs.filter(c => !c.acesso).length}</b><span>sem acesso</span></div></div>
    ${cs.length ? `<div class="card pc-tb"><table class="tbl"><thead><tr><th>Cliente</th><th class="hm">E-mail</th><th>Acesso</th><th class="hm">Último acesso</th><th class="hm">Projetos</th><th></th></tr></thead><tbody>
    ${cs.map(c => { const [k, n] = ACESSO(c); return `<tr><td><div class="pc-cl"><i style="background:${corDe(c.id)}">${esc(ini(c.nome))}</i><div><b>${esc(c.nome)}</b>${c.empresa ? `<span>${esc(c.empresa)}</span>` : ''}</div></div></td>
      <td class="hm mut">${c.email ? esc(c.email) : '<span class="mut2">sem e-mail</span>'}</td><td><span class="chip ${k}">${n}</span></td><td class="hm mut">${c.acesso ? quando(c.ultimo_acesso) : '—'}</td><td class="hm mut">${projsDe(c.id).length}</td>
      <td class="r"><button class="btn sm ${c.acesso ? '' : 'pri'}" data-a="pcConta" data-id="${c.id}">${c.acesso ? 'Gerenciar' : `${ic('plus')}Criar acesso`}</button></td></tr>`; }).join('')}</tbody></table></div>`
      : `<div class="card empty" style="padding:44px">Cadastre um cliente primeiro. Depois é só criar o acesso dele aqui.</div>`}`;
  }
  if (t === 'atividade') {
    const xs = (S.adm.ativ || []).filter(a => !S.adm.filtro || a.cliente_id === S.adm.filtro);
    const EV = { entrou: ['out', 'entrou na área'], viu: ['eye', 'abriu o projeto'], baixou: ['down', 'baixou'], aprovou: ['check', 'aprovou'], ajuste: ['chat', 'pediu ajuste'], mensagem: ['chat', 'mandou mensagem'], aceitou: ['check', 'aceitou a proposta'], pagou: ['wallet', 'avisou que pagou'] };
    let dia = '';
    corpo = `<div class="row" style="margin-bottom:14px;gap:10px"><select class="in sm" id="pcFil" style="max-width:260px"><option value="">Todos os clientes</option>${cs.map(c => `<option value="${c.id}" ${S.adm.filtro === c.id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select><span class="mut small">Últimos 300 movimentos dos seus clientes.</span></div>
    ${S.adm.ativ === undefined ? `<div class="card empty">Carregando...</div>` : xs.length ? `<div class="card pc-at">${xs.map(a => { const c = cli(a.cliente_id) || {}; const p = proj(a.projeto_id); const [icn, txt] = EV[a.evento] || ['act', a.evento]; const d = new Date(a.created_at).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' }); const cab = d !== dia ? (dia = d, `<div class="pc-dia">${d}</div>`) : '';
      return `${cab}<div class="pc-ev"><div class="ic">${ic(icn)}</div><div class="tx"><b>${esc((c.nome || 'Cliente').split(' ')[0])}</b> ${txt}${a.detalhe && a.evento !== 'mensagem' ? ` <b>${esc(a.detalhe)}</b>` : ''}${a.evento === 'mensagem' ? `<q>${esc(a.detalhe)}</q>` : ''}<span>${p ? esc(p.titulo) + ' · ' : ''}${new Date(a.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span></div>${p ? `<a class="btn ghost sm" href="#/projeto/${p.id}">Abrir</a>` : ''}</div>`; }).join('')}</div>`
      : `<div class="card empty" style="padding:44px">Nada por aqui ainda. Quando seus clientes entrarem, abrirem arquivos ou aprovarem algo, aparece aqui.</div>`}`;
  }
  if (t === 'emails') corpo = pcEmails();
  if (t === 'aparencia') corpo = pcAparencia();
  return `<div class="head"><div><h1>Área do cliente</h1><p>Quem acessa, o que fizeram, os avisos que recebem e o visual que eles veem.</p></div><div class="row" style="align-self:center"><button class="btn" data-a="pcPreview">${ic('eye')}Ver como o cliente</button></div></div>
  <div class="tabs">${tabs.map(([k, n, x]) => `<a class="${t === k ? 'on' : ''}" data-a="pcTab" data-v="${k}">${n}${x ? ` <span class="mut">${x}</span>` : ''}</a>`).join('')}</div>${corpo}`;
};

/* ---------- avisos por e-mail ---------- */
const PC_TIPOS = [['mensagem', 'Mensagem nova sua', 'Quando você escreve na conversa do projeto. Várias mensagens seguidas viram um e-mail só.'], ['arquivo', 'Arquivo novo', 'Quando você coloca arquivos na área do cliente.'], ['etapa', 'Etapa concluída', 'Quando você marca uma etapa como concluída, pedindo o retorno do cliente.'], ['cobranca', 'Cobrança nova', 'Quando você cria uma cobrança no projeto.'], ['lembrete', 'Lembrete de pagamento', 'Dois dias antes do vencimento e no dia, se ainda estiver em aberto. Liga e desliga junto com "Cobrança nova".'], ['acesso', 'Acesso criado', 'Quando você cria o acesso e escolhe mandar por e-mail. Leva o e-mail e a senha provisória.']];
function pcEmails() {
  const cfg = S.adm.cfg; const em = S.studio.emails || {}; const at = em.ativo || {}; const md = em.modelos || {}; const ab = S.adm.aberto || '';
  if (!cfg) return `<div class="card empty">Carregando...</div>`;
  const st = cfg.email_ligado ? `<div class="pc-ok">${ic('check')}<div><b>E-mail ligado</b><span>Os avisos saem como <b>${esc(em.remetente || S.studio.nome)}</b> &lt;${esc(cfg.de)}&gt;. Quando o cliente responde, a resposta vai para ${esc(em.responder || S.studio.email || S.user.email)}.</span></div></div>`
    : `<div class="pc-ok warn">${ic('alert')}<div><b>O envio de e-mail ainda não está ligado</b><span>Os avisos ficam guardados e saem assim que o envio for ligado. Pode configurar tudo agora.</span></div></div>`;
  const mails = S.adm.mails;
  return `${st}
  <div class="card pc-box"><div class="two"><label class="f"><span>Nome que aparece como remetente</span><input class="in" id="pcRem" value="${esc(em.remetente || '')}" placeholder="${esc(S.studio.nome)}"></label><label class="f"><span>Respostas do cliente vão para</span><input class="in" id="pcResp" type="email" value="${esc(em.responder || '')}" placeholder="${esc(S.studio.email || S.user.email)}"></label></div>
  <div class="row" style="justify-content:flex-end"><button class="btn pri sm" data-a="pcSalvaRem">Salvar</button></div></div>
  <div class="sec-t" style="margin-top:22px">Quando avisar</div>
  <div class="card pc-ml">${PC_TIPOS.map(([k, n, d]) => { const m = Object.assign({}, cfg.modelos[k] || {}, md[k] || {}); const lig = k === 'acesso' ? null : at[k === 'lembrete' ? 'cobranca' : k] !== false; const mud = !!md[k];
    return `<div class="pc-mi ${ab === k ? 'on' : ''}"><div class="pc-mh"><div class="tx" data-a="pcAbre" data-v="${k}"><b>${n}${mud ? ' <span class="chip info" style="margin-left:6px">texto seu</span>' : ''}</b><span>${d}</span></div>${lig === null || k === 'lembrete' ? '' : `<label class="tog" style="margin:0" title="${lig ? 'Ligado' : 'Desligado'}"><input type="checkbox" data-pct="${k}" ${lig ? 'checked' : ''}><span></span></label>`}<i class="pc-car" data-a="pcAbre" data-v="${k}">${ic('chev')}</i></div>
    ${ab === k ? `<div class="pc-ed"><label class="f"><span>Assunto</span><input class="in" id="pcAs" value="${esc(m.assunto || '')}"></label><label class="f"><span>Texto</span><textarea class="in" id="pcTx" rows="9">${esc(m.texto || '')}</textarea></label><label class="f"><span>Texto do botão</span><input class="in" id="pcBt" value="${esc(m.botao || '')}"></label>
      <p class="small mut">Pode usar: <code>{cliente}</code> primeiro nome · <code>{projeto}</code> · <code>{estudio}</code> · <code>{itens}</code> o que mudou${k === 'acesso' ? ' · <code>{email}</code> · <code>{senha}</code>' : ''}. O botão leva direto para a área do cliente.</p>
      <div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><div class="row" style="gap:8px">${mud ? `<button class="btn ghost sm" data-a="pcRestaura" data-v="${k}">Voltar ao texto padrão</button>` : ''}<button class="btn sm" data-a="pcTeste" data-v="${k}" ${cfg.email_ligado ? '' : 'disabled'}>${ic('send')}Mandar teste para mim</button></div><button class="btn pri sm" data-a="pcSalvaMod" data-v="${k}">Salvar texto</button></div></div>` : ''}</div>`; }).join('')}</div>
  <div class="sec-t" style="margin-top:22px">Enviados recentemente</div>
  ${mails === undefined ? `<div class="card empty">Carregando...</div>` : mails.length ? `<div class="card pc-tb"><table class="tbl"><thead><tr><th>Para</th><th>Aviso</th><th class="hm">Quando</th><th>Situação</th></tr></thead><tbody>${mails.map(m => { const c = cli(m.cliente_id) || {}; const s = { enviado: ['ok', 'Enviado'], pendente: ['warn', 'Na fila'], pulado: ['', 'Não enviado'], erro: ['bad', 'Erro'] }[m.status] || ['', m.status];
    return `<tr><td><b>${esc(c.nome || m.para)}</b></td><td class="mut">${esc(m.assunto || (PC_TIPOS.find(x => x[0] === m.tipo) || [0, m.tipo === 'livre' ? 'Mensagem avulsa' : m.tipo])[1])}</td><td class="hm mut">${quando(m.enviado_em || m.created_at)}</td><td><span class="chip ${s[0]}" ${m.erro ? `title="${esc(m.erro)}"` : ''}>${s[1]}</span></td></tr>`; }).join('')}</tbody></table></div>` : `<div class="card empty" style="padding:30px">Nenhum aviso enviado ainda.</div>`}`;
}

/* ---------- aparência ---------- */
const PC_CORES = ['#FF6A2B', '#161616', '#2F5BEA', '#1C8E4A', '#C2410C', '#7C3AED', '#DB2777', '#0E7490'];
function pcAparencia() {
  const s = S.studio; const a = s.area || {}; const cor = s.cor || '#FF6A2B';
  return `<div class="pc-ap"><div class="card pc-box">
    <div class="f"><span class="pc-lb">Logo</span><div class="pc-logo">${s.logo_url ? `<img src="${esc(s.logo_url)}" alt="">` : `<div class="ph">${esc(ini(s.nome))}</div>`}<div class="row" style="gap:8px"><label class="btn sm">${ic('img')}${s.logo_url ? 'Trocar' : 'Enviar logo'}<input type="file" id="pcLogo" accept="image/png,image/jpeg,image/svg+xml,image/webp" hidden></label>${s.logo_url ? `<button class="btn ghost sm" data-a="pcTiraLogo">Tirar</button>` : ''}</div></div><p class="small mut">PNG ou SVG com fundo transparente fica melhor. Aparece no topo da área e nos e-mails.</p></div>
    <div class="f"><span class="pc-lb">Cor principal</span><div class="pc-cores">${PC_CORES.map(c => `<button class="${c.toLowerCase() === cor.toLowerCase() ? 'on' : ''}" style="background:${c}" data-a="pcCor" data-v="${c}" title="${c}"></button>`).join('')}<label class="pc-cx"><input type="color" id="pcCorX" value="${esc(cor)}"><span>Outra</span></label></div></div>
    <label class="f"><span>Título de boas-vindas</span><input class="in" id="pcBvT" value="${esc(a.titulo || '')}" placeholder="Olá, {cliente}"></label>
    <label class="f"><span>Mensagem de boas-vindas</span><textarea class="in" id="pcBv" rows="4" placeholder="Aqui você acompanha cada etapa do projeto, conversa comigo e baixa os arquivos.">${esc(a.boas_vindas || '')}</textarea></label>
    <label class="tog"><input type="checkbox" id="pcZap" ${a.esconde_whatsapp ? '' : 'checked'}><span></span><b>Mostrar botão do WhatsApp para o cliente</b></label>
    <div class="row" style="justify-content:flex-end"><button class="btn pri" data-a="pcSalvaAp">Salvar aparência</button></div></div>
    <div><div class="sec-t">Como o cliente vê</div><div class="pc-prev" style="--c:${esc(cor)}"><div class="pv-top">${s.logo_url ? `<img src="${esc(s.logo_url)}" alt="">` : `<b>${esc(s.nome)}</b>`}<span>Minha área</span></div><div class="pv-hero"><small>${esc(s.nome)}</small><h3>${esc((a.titulo || 'Olá, {cliente}').replace('{cliente}', 'Ana'))}</h3><p>${esc(a.boas_vindas || 'Aqui você acompanha cada etapa do projeto, conversa comigo e baixa os arquivos.')}</p></div><div class="pv-card"><b>Marca Ateliê Prado</b><div class="pv-bar"><i style="width:60%"></i></div><span>3 de 5 etapas · 2 arquivos novos</span><em>Abrir projeto</em></div></div></div></div>`;
}

/* ---------- conta de um cliente ---------- */
async function pcConta(id) {
  const c = cli(id); if (!c) return; const cfg = await admCfg(); const n1 = (c.nome || '').split(' ')[0];
  if (!c.acesso) {
    const senha = senhaNova();
    return modal(`<h2>Criar acesso de ${esc(n1)}</h2><p class="sub">${esc(n1)} entra com o e-mail e uma senha provisória. No primeiro acesso, escolhe a própria senha.</p>
      <label class="f"><span>E-mail do cliente</span><input class="in" name="email" type="email" required value="${esc(c.email || '')}" placeholder="cliente@empresa.com" ${c.email ? '' : 'autofocus'}></label>
      <label class="f"><span>Senha provisória</span><div class="pc-pw"><input class="in" name="senha" required minlength="8" value="${senha}" autocomplete="off"><button class="btn sm" type="button" id="pcGera">Gerar outra</button></div></label>
      <label class="tog"><input type="checkbox" name="enviar" ${cfg.email_ligado && c.email ? 'checked' : ''} ${cfg.email_ligado ? '' : 'disabled'}><span></span><b>Mandar o acesso por e-mail${cfg.email_ligado ? '' : ' <span class="mut">(e-mail ainda não ligado)</span>'}</b></label>
      <div class="acts"><button class="btn" data-x>Cancelar</button><button class="btn pri">Criar acesso</button></div>`, async d => {
      const em = String(d.email || '').trim().toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return toast('Confira o e-mail.');
      if (em !== (c.email || '').toLowerCase()) { const { error } = await sb.from('est_clientes').update({ email: em }).eq('id', c.id); if (error) return toast(erro(error)); c.email = em; }
      const r = await adm({ acao: 'criar', cliente_id: c.id, senha: d.senha, enviar: !!d.enviar }); if (r.erro) return toast(r.erro);
      c.acesso = 'ativo'; render(); pcPronto(c, r.existente ? null : d.senha, r);
    }), setTimeout(() => { const g = $('#pcGera'); if (g) g.onclick = () => { $('[name=senha]').value = senhaNova(); }; });
  }
  modal(`<div class="pc-mtop"><i style="background:${corDe(c.id)}">${esc(ini(c.nome))}</i><div><h2 style="margin:0">${esc(c.nome)}</h2><p class="sub" style="margin:2px 0 0">${esc(c.email)}</p></div><span class="chip ${ACESSO(c)[0]}" style="margin-left:auto">${ACESSO(c)[1]}</span></div>
    <div class="pc-info" id="pcInfo"><span class="mut small">Conferindo a conta...</span></div>
    <div class="pc-acs">
      <button type="button" class="pc-ac" data-pa="senha">${ic('key')}<b>Nova senha provisória</b><span>Gera outra senha e pede para trocar no próximo acesso.</span></button>
      <button type="button" class="pc-ac" data-pa="copia">${ic('zap')}<b>Mandar o link de acesso</b><span>Mensagem pronta para WhatsApp ou para copiar.</span></button>
      <button type="button" class="pc-ac" data-pa="email" ${cfg.email_ligado ? '' : 'disabled'}>${ic('mail')}<b>Escrever um e-mail</b><span>${cfg.email_ligado ? 'Sai com a sua marca, direto da Mesa.' : 'O envio de e-mail ainda não está ligado.'}</span></button>
      <button type="button" class="pc-ac" data-pa="ver">${ic('eye')}<b>Ver como ${esc(n1)}</b><span>Abre a área do jeito que o cliente vê.</span></button>
      ${c.acesso === 'bloqueado' ? `<button type="button" class="pc-ac" data-pa="reativar">${ic('check')}<b>Reativar acesso</b><span>${esc(n1)} volta a entrar com a mesma senha.</span></button>` : `<button type="button" class="pc-ac" data-pa="bloquear">${ic('lock')}<b>Bloquear acesso</b><span>Tira o acesso na hora, sem apagar nada do projeto.</span></button>`}
      <button type="button" class="pc-ac bad" data-pa="apagar">${ic('trash')}<b>Apagar acesso</b><span>Remove a conta de acesso. O projeto continua igual.</span></button>
    </div><div class="acts"><button class="btn" data-x>Fechar</button></div>`, () => { });
  adm({ acao: 'status', cliente_id: c.id }).then(r => { const el = $('#pcInfo'); if (!el) return; el.innerHTML = r.erro ? `<span class="mut small">${esc(r.erro)}</span>` : `<div><span>Último acesso</span><b>${r.entrou ? quando(r.entrou) : 'Ainda não entrou'}</b></div><div><span>Senha</span><b>${r.trocar_senha ? 'Provisória' : r.conta ? 'Escolhida pelo cliente' : '—'}</b></div><div><span>Projetos</span><b>${projsDe(c.id).length}</b></div>`; });
  $$('[data-pa]').forEach(b => b.onclick = () => pcAcao(c, b.dataset.pa));
}
function pcMsg(c, senha) {
  const p = projsDe(c.id)[0]; const url = AREA_URL() + (p ? '?t=' + encodeURIComponent(p.token) : ''); const n1 = (c.nome || '').split(' ')[0];
  return `Oi, ${n1}! Criei sua área do projeto. Por lá você acompanha as etapas, conversa comigo e baixa os arquivos.\n\n${url}\n\nE-mail: ${c.email}${senha ? `\nSenha provisória: ${senha}\n\nNo primeiro acesso você escolhe sua senha.` : '\nEntre com a senha que você já usa.'}`;
}
function pcPronto(c, senha, r) {
  const txt = pcMsg(c, senha);
  modal(`<div class="pc-feito">${ic('check')}</div><h2 style="text-align:center">Acesso ${senha ? 'pronto' : 'liberado'}</h2><p class="sub" style="text-align:center">${r && r.existente ? `${esc(c.email)} já tinha conta na Mesa. O cliente entra com a senha que já usa.` : r && r.enviado ? `Mandamos o acesso para ${esc(c.email)}.` : r && r.erroEmail ? `O e-mail não saiu (${esc(r.erroEmail)}). Mande a mensagem abaixo.` : 'Mande a mensagem abaixo para o cliente.'}</p>
    <textarea class="in" id="pcTxt" rows="8" style="font-size:13px">${esc(txt)}</textarea>
    <div class="acts">${c.whatsapp ? `<a class="btn zap" target="_blank" href="${zap(c.whatsapp, txt)}">${ic('zap')}WhatsApp</a>` : ''}<button class="btn" type="button" id="pcCp">${ic('copy')}Copiar</button><button class="btn pri" data-x>Pronto</button></div>`, () => fecha());
  $('#pcCp').onclick = async () => { await copiar($('#pcTxt').value); toast('Mensagem copiada.'); };
  const z = $('.md .zap'); if (z) $('#pcTxt').oninput = () => z.href = zap(c.whatsapp, $('#pcTxt').value);
}
async function pcAcao(c, a) {
  const n1 = (c.nome || '').split(' ')[0]; const cfg = await admCfg();
  if (a === 'copia') return pcPronto(c, null, null);
  if (a === 'ver') { fecha(); return A.pcPreview(null, c.id); }
  if (a === 'senha') {
    const senha = senhaNova();
    return modal(`<h2>Nova senha para ${esc(n1)}</h2><p class="sub">A senha atual para de funcionar. ${esc(n1)} escolhe uma nova no próximo acesso.</p>
      <label class="f"><span>Senha provisória</span><input class="in" name="senha" required minlength="8" value="${senha}" autocomplete="off"></label>
      <label class="tog"><input type="checkbox" name="enviar" ${cfg.email_ligado ? 'checked' : 'disabled'}><span></span><b>Mandar por e-mail</b></label>
      <div class="acts"><button class="btn" data-x>Cancelar</button><button class="btn pri">Trocar senha</button></div>`, async d => {
      const r = await adm({ acao: 'senha', cliente_id: c.id, senha: d.senha, enviar: !!d.enviar }); if (r.erro) return toast(r.erro); pcPronto(c, d.senha, r);
    });
  }
  if (a === 'email') {
    return modal(`<h2>E-mail para ${esc(n1)}</h2><p class="sub">Sai com a sua marca e um botão para a área do projeto. A resposta volta para o seu e-mail.</p>
      <label class="f"><span>Assunto</span><input class="in" name="assunto" required autofocus placeholder="Ex.: Novidades do projeto"></label>
      <label class="f"><span>Mensagem</span><textarea class="in" name="texto" rows="7" required placeholder="Oi, ${esc(n1)}..."></textarea></label>
      ${projsDe(c.id).length > 1 ? `<label class="f"><span>Projeto do botão</span><select class="in" name="projeto">${projsDe(c.id).map(p => `<option value="${p.id}">${esc(p.titulo)}</option>`).join('')}</select></label>` : ''}
      <div class="acts"><button class="btn" data-x>Cancelar</button><button class="btn pri">${ic('send')}Enviar</button></div>`, async d => {
      const pid = d.projeto || (projsDe(c.id)[0] || {}).id || null;
      const { error } = await sb.from('est_emails').insert({ user_id: S.user.id, cliente_id: c.id, projeto_id: pid, tipo: 'livre', dados: { assunto: d.assunto.trim(), texto: d.texto.trim() } }); if (error) return toast(erro(error));
      const r = await adm({ acao: 'enviar_fila' }); fecha(); S.adm.mails = undefined; toast(r.enviados ? 'E-mail enviado.' : 'E-mail na fila. Sai em instantes.');
    });
  }
  if (a === 'bloquear' && !confirm(`Bloquear o acesso de ${n1}? Ele para de ver o projeto na hora. Dá para reativar depois.`)) return;
  if (a === 'apagar' && !confirm(`Apagar o acesso de ${n1}? A conta de acesso some. O projeto e os arquivos continuam.`)) return;
  const r = await adm({ acao: a, cliente_id: c.id }); if (r.erro) return toast(r.erro);
  c.acesso = a === 'bloquear' ? 'bloqueado' : a === 'reativar' ? 'ativo' : ''; if (a === 'apagar') c.conta_id = null;
  fecha(); render(); toast({ bloquear: 'Acesso bloqueado.', reativar: 'Acesso reativado.', apagar: 'Acesso apagado.' }[a]);
}

/* ---------- ações ---------- */
async function pcSalvaStudio(campos) {
  const { data, error } = await sb.from('est_studios').update(campos).eq('user_id', S.user.id).select().single();
  if (error) { toast(erro(error)); return false; } S.studio = data; return true;
}
Object.assign(A, {
  pcTab: el => { S.adm.tab = el.dataset.v; render(); pcCarrega(); },
  pcConta: el => pcConta(el.dataset.id),
  pcAbre: el => { S.adm.aberto = S.adm.aberto === el.dataset.v ? '' : el.dataset.v; render(); },
  pcSalvaRem: async () => { const em = Object.assign({}, S.studio.emails || {}, { remetente: $('#pcRem').value.trim(), responder: $('#pcResp').value.trim() }); if (em.responder && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em.responder)) return toast('Confira o e-mail de resposta.'); if (await pcSalvaStudio({ emails: em })) { render(); toast('Salvo.'); } },
  pcSalvaMod: async el => { const k = el.dataset.v; const em = Object.assign({}, S.studio.emails || {}); em.modelos = Object.assign({}, em.modelos || {}, { [k]: { assunto: $('#pcAs').value.trim(), texto: $('#pcTx').value.trim(), botao: $('#pcBt').value.trim() } }); if (!em.modelos[k].assunto || !em.modelos[k].texto) return toast('Assunto e texto não podem ficar vazios.'); if (await pcSalvaStudio({ emails: em })) { render(); toast('Texto salvo.'); } },
  pcRestaura: async el => { const em = Object.assign({}, S.studio.emails || {}); em.modelos = Object.assign({}, em.modelos || {}); delete em.modelos[el.dataset.v]; if (await pcSalvaStudio({ emails: em })) { render(); toast('Texto padrão de volta.'); } },
  pcTeste: async el => { const k = el.dataset.v; el.disabled = true; const mod = $('#pcAs') ? { [k]: { assunto: $('#pcAs').value, texto: $('#pcTx').value, botao: $('#pcBt').value } } : null; const r = await adm({ acao: 'teste', tipo: k, modelos: mod }); el.disabled = false; toast(r.erro ? r.erro : `Teste enviado para ${r.para}.`); },
  pcCor: async el => { if (await pcSalvaStudio({ cor: el.dataset.v })) render(); },
  pcTiraLogo: async () => { if (await pcSalvaStudio({ logo_url: '' })) render(); },
  pcSalvaAp: async () => { const area = Object.assign({}, S.studio.area || {}, { titulo: $('#pcBvT').value.trim(), boas_vindas: $('#pcBv').value.trim(), esconde_whatsapp: !$('#pcZap').checked }); if (await pcSalvaStudio({ area })) { render(); toast('Aparência salva. O cliente já vê assim.'); } },
  pcPreview: async (el, cid) => {
    const p = (cid ? projsDe(cid) : S.projetos.filter(x => x.status !== 'rascunho').sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || '')))[0];
    if (!p) return toast('Envie uma proposta ou abra um projeto para ver a área do cliente.');
    window.open(new URL('sala.html?t=' + encodeURIComponent(p.token), location.href).href, '_blank');
  },
});
// o botão "Acesso do cliente" do projeto abre a conta do cliente
A.acessoCli = () => { const P = proj(S.id); if (!P || !P.cliente_id) return toast('Ligue um cliente ao projeto primeiro.'); pcConta(P.cliente_id); };

async function pcCarrega() {
  if (S.view !== 'acesso') return;
  const t = S.adm.tab;
  if (t === 'emails') { await admCfg(); const { data } = await sb.from('est_emails').select('id,cliente_id,tipo,status,erro,para,assunto,created_at,enviado_em').order('created_at', { ascending: false }).limit(40); S.adm.mails = data || []; }
  if (t === 'atividade') { const { data } = await sb.from('est_atividade').select('*').order('created_at', { ascending: false }).limit(300); S.adm.ativ = data || []; }
  if (t === 'contas') admCfg();
  if (S.view === 'acesso' && S.adm.tab === t && !(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) render();
}
let pcUlt = '';
DEPOIS.push(() => {
  if (S.view !== 'acesso') { pcUlt = ''; return; }
  const k = S.adm.tab; if (pcUlt !== k) { pcUlt = k; pcCarrega(); }
  const f = $('#pcFil'); if (f) f.onchange = () => { S.adm.filtro = f.value; render(); };
  $$('[data-pct]').forEach(x => x.onchange = async () => { const em = Object.assign({}, S.studio.emails || {}); em.ativo = Object.assign({}, em.ativo || {}, { [x.dataset.pct]: x.checked }); if (await pcSalvaStudio({ emails: em })) toast(x.checked ? 'Aviso ligado.' : 'Aviso desligado.'); });
  const cx = $('#pcCorX'); if (cx) cx.onchange = async () => { if (await pcSalvaStudio({ cor: cx.value })) render(); };
  const lg = $('#pcLogo'); if (lg) lg.onchange = async () => {
    const f = lg.files[0]; if (!f) return; if (f.size > 2e6) return toast('Logo de até 2 MB.');
    const caminho = `${S.user.id}/marca/logo-${Date.now()}.${(f.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '')}`;
    toast('Enviando logo...'); const { error } = await sb.storage.from('mesa').upload(caminho, f, { upsert: true, contentType: f.type }); if (error) return toast(erro(error));
    const url = sb.storage.from('mesa').getPublicUrl(caminho).data.publicUrl; if (await pcSalvaStudio({ logo_url: url })) { render(); toast('Logo atualizado.'); }
  };
});
