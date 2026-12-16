/* Mesa Criativa · Esteira de clientes: cada cliente anda sozinho pelas etapas, a partir do que acontece na Mesa
   (reunião marcada, proposta enviada, proposta vista, aceite, pagamento, entrega). O funil manual continua ao lado. */
const ESTEIRA = [
  ['lead', 'Lead', '#6B6B6B', 'Ainda sem conversa marcada'],
  ['reuniao', 'Reunião', '#7B95FF', 'Conversa marcada ou feita'],
  ['enviada', 'Proposta enviada', '#B48CFF', 'Esperando o cliente abrir'],
  ['vista', 'Proposta vista', '#E8A93C', 'Abriu e ainda não respondeu'],
  ['fechou', 'Fechou', '#FF6A2B', 'Aceitou, falta o pagamento'],
  ['projeto', 'Em projeto', '#46C072', 'Pagou e está em produção'],
  ['entregue', 'Entregue', '#2FA36B', 'Projeto concluído'],
];
const ES_IC = { marcar: 'cal', proposta: 'doc', abrir: 'doc', cobranca: 'wallet', lembra: 'zap', follow: 'zap', cobrar: 'wallet' };
const ES_FUNIL = { lead: 'Lead', reuniao: 'Conversa', enviada: 'Proposta', vista: 'Proposta', fechou: 'Fechado', projeto: 'Fechado', entregue: 'Fechado' };
const FUNIL_RANK = { Lead: 0, Conversa: 1, Proposta: 2, Fechado: 3 };
S.esAtiv = S.esAtiv || null;
S.cliModo = (() => { try { return localStorage.getItem('mesa-cli-modo') || 'esteira'; } catch (e) { return 'esteira'; } })();

async function esCarregaAtividade() {
  const { data } = await sb.from('est_atividade').select('projeto_id,evento,created_at').in('evento', ['viu', 'aceitou', 'pagou', 'entrou']).order('created_at', { ascending: false }).limit(1000);
  S.esAtiv = data || [];
}
const esDias = iso => Math.floor((Date.now() - new Date(iso)) / 864e5);
const esQuando = iso => { const d = esDias(iso); return d <= 0 ? 'hoje' : d === 1 ? 'ontem' : `há ${d} dias`; };

// em que ponto da esteira cada cliente está, e qual é o próximo passo
function esteiraDe(c) {
  if (c.etapa === 'Perdido') return null;
  const ps = S.projetos.filter(p => p.cliente_id === c.id && p.status !== 'recusada').sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''));
  const P = ps.find(p => p.status !== 'concluido') || ps[0];
  const evs = itens('evento').filter(e => e.cliente_id === c.id).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
  const prox = evs.find(e => e.data >= hoje()); const ult = evs.filter(e => e.data < hoje()).pop();
  const reun = itens('reuniao').filter(r => r.cliente_id === c.id).pop();
  const at = ev => P && (S.esAtiv || []).find(a => a.projeto_id === P.id && a.evento === ev);
  const cobs = P ? S.cobrancas.filter(b => b.projeto_id === P.id) : [];
  const aberta = cobs.filter(b => b.status === 'aberta').sort((a, b) => (a.vencimento || '').localeCompare(b.vencimento || ''))[0];
  const paga = cobs.some(b => b.status === 'paga');
  const base = { c, P, prox, aberta };
  if (P && P.status === 'concluido') return { ...base, k: 'entregue', info: 'Projeto entregue', passo: null };
  if (P && (P.status === 'em_andamento' || P.aceite)) {
    if (paga) { const et = (P.etapas || []).find(e => e.status !== 'concluida' && e.status !== 'feito'); return { ...base, k: 'projeto', info: et ? `Etapa: ${et.nome}` : 'Em produção', passo: aberta && aberta.vencimento <= addDias(hoje(), 2) ? ['cobrar', `Lembrar parcela · ${brl(aberta.valor)}`] : null }; }
    return { ...base, k: 'fechou', info: aberta ? `${brl(aberta.valor)} · vence ${prazoTxt(aberta.vencimento) || dataBR(aberta.vencimento)}` : 'Aceitou a proposta', passo: aberta ? ['cobrar', aberta.avisou_pago_em ? 'Conferir o pagamento' : 'Mandar o Pix'] : ['cobranca', 'Criar a cobrança'] };
  }
  if (P && P.status === 'enviada') {
    const viu = at('viu') || at('entrou');
    if (viu) return { ...base, k: 'vista', info: `Viu ${esQuando(viu.created_at)}`, passo: esDias(viu.created_at) >= 2 ? ['follow', 'Fazer o follow-up'] : null };
    return { ...base, k: 'enviada', info: P.enviada_em ? `Enviada ${esQuando(P.enviada_em)}` : 'Enviada', passo: P.enviada_em && esDias(P.enviada_em) >= 2 ? ['lembra', 'Lembrar da proposta'] : null };
  }
  if (prox || ult || reun || (P && P.status === 'rascunho')) {
    if (prox) return { ...base, k: 'reuniao', info: `${prazoTxt(prox.data) || dataBR(prox.data)}${prox.hora ? ' às ' + prox.hora : ''} · ${prox.titulo}`, passo: null };
    return { ...base, k: 'reuniao', info: P ? 'Proposta em rascunho' : `Conversa ${ult ? esQuando(ult.data + 'T12:00:00') : 'feita'}`, passo: P ? ['abrir', 'Terminar a proposta'] : ['proposta', 'Fazer a proposta'] };
  }
  return { ...base, k: 'lead', info: c.origem ? `Veio por ${c.origem}` : `Entrou ${esQuando(c.created_at)}`, passo: ['marcar', 'Marcar a conversa'] };
}

// o funil manual acompanha a esteira (só avança, nunca volta sozinho, e nunca mexe em "Perdido")
let esSincr = false;
async function esSincronizaFunil(lista) {
  if (esSincr) return; esSincr = true;
  try { for (const x of lista) { const alvo = ES_FUNIL[x.k]; if (alvo && (FUNIL_RANK[alvo] ?? -1) > (FUNIL_RANK[x.c.etapa] ?? 9)) { x.c.etapa = alvo; await sb.from('est_clientes').update({ etapa: alvo }).eq('id', x.c.id); } } }
  finally { esSincr = false; }
}

const vClientesFunil = vClientes;
vClientes = function () {
  const sw = `<div class="seg2 cli-modo"><a class="${S.cliModo === 'esteira' ? 'on' : ''}" data-a="cliModo" data-v="esteira">${ic('steps')}Esteira</a><a class="${S.cliModo === 'funil' ? 'on' : ''}" data-a="cliModo" data-v="funil">${ic('grid')}Funil</a></div>`;
  if (S.cliModo !== 'esteira') { const h = vClientesFunil(); const i = h.indexOf('<div class="kan"'); return i > 0 ? h.slice(0, i) + sw + h.slice(i) : sw + h; }
  if (S.esAtiv === null) { esCarregaAtividade().then(() => S.view === 'clientes' && render()); }
  const lista = S.clientes.map(esteiraDe).filter(Boolean);
  setTimeout(() => esSincronizaFunil(lista), 0);
  const perdidos = S.clientes.filter(c => c.etapa === 'Perdido').length;
  const fazer = lista.filter(x => x.passo).length;
  const card = x => `<div class="es-c" data-a="${x.P ? 'abrir' : 'verCliente'}" data-id="${x.P ? x.P.id : x.c.id}">
      <div class="es-ch"><span class="es-av" style="background:${corDe(x.c.id)}">${esc(((x.c.nome || '?').trim()[0] || '?').toUpperCase())}</span><div><b>${esc(x.c.nome)}</b><span>${esc(x.P ? x.P.titulo : (x.c.empresa || 'Sem projeto ainda'))}</span></div></div>
      <p>${esc(x.info)}${x.P && +x.P.valor && !/R\$/.test(x.info) ? `<em>${brl(x.P.valor)}</em>` : ''}</p>
      ${x.passo ? `<button class="es-passo" data-a="esPasso" data-v="${x.passo[0]}" data-id="${x.c.id}">${ic(ES_IC[x.passo[0]] || 'zap')}${esc(x.passo[1])}</button>` : ''}
    </div>`;
  return `<div class="head"><div><h1>Clientes</h1><p>${lista.length ? `A esteira anda sozinha com o que acontece na Mesa: reunião, proposta, aceite, pagamento e entrega.${fazer ? ` <b>${fazer} ${fazer > 1 ? 'clientes pedem' : 'cliente pede'} um passo seu.</b>` : ''}` : 'Cadastre o primeiro cliente e a esteira começa a andar.'}</p></div></div>
  ${sw}
  <div class="es-wrap"><div class="es" style="grid-template-columns:${ESTEIRA.map(([k]) => lista.some(x => x.k === k) ? 'minmax(184px,1fr)' : '46px').join(' ')}">${ESTEIRA.map(([k, n, cor, sub]) => { const l = lista.filter(x => x.k === k); const v = l.reduce((a, x) => a + (+(x.P || {}).valor || 0), 0);
    if (!l.length) return `<div class="es-col vazia" style="--c:${cor}" title="${n}: ${sub}"><div class="es-l"><i></i><b>${n}</b><span>0</span></div></div>`;
    return `<div class="es-col" style="--c:${cor}"><div class="es-h"><i></i><b>${n}</b><span>${l.length}</span></div><small>${v ? brl(v) : sub}</small><div class="es-l">${l.map(card).join('')}</div></div>`; }).join('')}</div></div>
  ${perdidos ? `<p class="small mut" style="margin-top:12px">${perdidos} ${perdidos > 1 ? 'clientes marcados' : 'cliente marcado'} como perdido. Veja no Funil.</p>` : ''}`;
};
A.cliModo = el => { S.cliModo = el.dataset.v; try { localStorage.setItem('mesa-cli-modo', S.cliModo); } catch (e) {} render(); };
A.esPasso = el => {
  const c = cli(el.dataset.id); const x = esteiraDe(c); if (!x) return;
  const nome = (c.nome || '').trim().split(/\s+/)[0]; const meu = (S.studio && S.studio.nome) || '';
  const manda = txt => { if (!c.whatsapp) { copiar(txt); return toast('Esse cliente não tem WhatsApp cadastrado. Copiei a mensagem para você colar.'); } window.open(zap(c.whatsapp, txt), '_blank'); };
  const link = x.P ? salaUrl(x.P) : '';
  switch (el.dataset.v) {
    case 'marcar': return modalEvento({ titulo: `Conversa com ${c.nome}`, data: hoje(), hora: '', cliente_id: c.id, dados: {} });
    case 'proposta': return novaProposta(c.id);
    case 'abrir': S.tab = 'proposta'; return ir('projeto/' + x.P.id);
    case 'cobranca': S.tab = 'cobrancas'; return ir('projeto/' + x.P.id);
    case 'lembra': return manda(`Oi, ${nome}! Tudo bem? Passando para lembrar da proposta que te mandei. Está aqui: ${link}\nQualquer dúvida, me chama.`);
    case 'follow': return manda(`Oi, ${nome}! Vi que você abriu a proposta. Ficou alguma dúvida? Posso ajustar algum ponto para fazer sentido para você.\n${link}`);
    case 'cobrar': { const b = x.aberta; if (!b) return;
      return manda(`Oi, ${nome}! Tudo certo? Passando para lembrar ${b.vencimento < hoje() ? 'da parcela que venceu' : 'da parcela que vence'} ${prazoTxt(b.vencimento) ? prazoTxt(b.vencimento).toLowerCase() : 'em ' + dataBR(b.vencimento)}: ${brl(b.valor)}${b.descricao ? ` (${b.descricao})` : ''}.\nO Pix e o comprovante ficam aqui: ${link}\nObrigado!${meu ? '\n' + meu : ''}`); }
  }
};
// a esteira se atualiza quando o cliente mexe na sala (abriu, aceitou, pagou)
DEPOIS.push(() => { const w = document.querySelector('.es-wrap'); if (!w) return; const f = () => w.classList.toggle('mais', w.scrollWidth - w.clientWidth - w.scrollLeft > 8); f(); w.onscroll = f; });
addEventListener('focus', () => { if (S.view === 'clientes' && S.cliModo === 'esteira') esCarregaAtividade().then(() => S.view === 'clientes' && !document.querySelector('#modal .ov') && render()); });
