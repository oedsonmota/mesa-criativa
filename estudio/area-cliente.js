/* Mesa Criativa · área do cliente, do lado do estúdio: arquivos para o cliente, conversa e acesso com login */

window.NAO_LIDAS = {};
const AREA_URL = () => new URL('cliente.html', location.href).href;

/* ---------- mensagens não lidas (badge) ---------- */
async function contaNaoLidas() {
  if (!S.user) return; const { data, error } = await sb.from('est_mensagens').select('projeto_id').eq('de', 'cliente').eq('lido_estudio', false);
  if (error) return; const n = {}; (data || []).forEach(m => n[m.projeto_id] = (n[m.projeto_id] || 0) + 1);
  const mudou = JSON.stringify(n) !== JSON.stringify(window.NAO_LIDAS); window.NAO_LIDAS = n; if (mudou) marcaNav();
}
function marcaNav() {
  const total = Object.values(window.NAO_LIDAS).reduce((a, b) => a + b, 0); const a = $('.nav a[href="#/projetos"]'); if (!a) return;
  let b = a.querySelector('.msgb'); if (!total) { if (b) b.remove(); return; } if (!b) { b = document.createElement('span'); b.className = 'badge hot msgb'; b.title = 'Mensagens novas de clientes'; a.appendChild(b); } b.textContent = total;
}
setInterval(() => { if (!document.hidden) contaNaoLidas(); }, 45000);
DEPOIS.push(() => { if (!window.__nl) { window.__nl = true; contaNaoLidas(); } marcaNav(); });

/* ---------- arquivos para o cliente ---------- */
const tamTxt = n => !n ? '' : n > 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
const extDe = x => (((x.nome || '').match(/\.([a-z0-9]{2,5})$/i) || [])[1] || (x.tam ? 'arq' : 'link')).toUpperCase().slice(0, 4);
const tAnd0 = tAndamento;
tAndamento = function (P) {
  const html = tAnd0(P); const xs = P.entregas || [];
  const novo = `<div class="aside"><div class="card"><div class="sec-t" style="display:flex;justify-content:space-between;align-items:center">Arquivos para o cliente<span class="small mut" style="font-weight:400">${xs.length || ''}</span></div>
    <label class="updrop" id="dropArq"><input type="file" id="upArq" multiple hidden>${ic('down', 'transform:rotate(180deg)')}<b>Subir arquivos</b><span>Arraste aqui ou clique. Até 50 MB cada.</span></label>
    <div id="upFila"></div>
    <div class="arqL">${xs.map((e, i) => `<div class="arqI">${/^image\//.test(e.tipo || '') ? `<img src="${esc(e.thumb || e.url)}" alt="">` : `<span class="ext">${esc(extDe(e))}</span>`}<div><a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.nome)}</a><span>${[tamTxt(e.tam), e.em ? new Date(e.em).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }) : e.tam ? '' : 'Link'].filter(Boolean).join(' · ')}</span></div><button class="btn ghost sm" data-a="tiraEntrega" data-i="${i}" title="Remover">${ic('trash')}</button></div>`).join('') || '<p class="small mut" style="margin:10px 0 0">Nada enviado ainda. O cliente vê os arquivos na área dele, com login.</p>'}</div>
    <details class="lnkf"><summary>Ou adicionar um link (Drive, Dropbox...)</summary><form id="fent" style="margin-top:10px"><input class="in" name="nome" placeholder="Nome (ex.: Manual da marca)" required style="margin-bottom:8px"><input class="in" name="url" type="url" placeholder="https://" required style="margin-bottom:8px"><button class="btn sm">${ic('plus')}Adicionar link</button></form></details>
  </div>`;
  return html.replace(/<div class="aside"><div class="card"><div class="sec-t">Entregas e arquivos<\/div>[\s\S]*?<\/form>/, novo);
};
async function sobeArquivos(files) {
  const P = proj(S.id); if (!P || !files.length) return; const fila = $('#upFila'); let ok = 0;
  for (const f of files) {
    if (f.size > 50 * 1048576) { toast(`${f.name} passa de 50 MB.`); continue; }
    const linha = document.createElement('div'); linha.className = 'upI'; linha.innerHTML = `<span>${esc(f.name)}</span><i><b></b></i>`; fila && fila.appendChild(linha);
    const nome = f.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.\-]+/g, '-').slice(-80);
    const caminho = `${S.user.id}/arquivos/${P.id}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}-${nome}`;
    linha.querySelector('b').style.width = '35%';
    const { error } = await sb.storage.from('mesa').upload(caminho, f, { contentType: f.type || 'application/octet-stream', upsert: false });
    if (error) { linha.classList.add('erro'); linha.querySelector('span').textContent = `${f.name}: ${error.message}`; continue; }
    linha.querySelector('b').style.width = '100%';
    const url = sb.storage.from('mesa').getPublicUrl(caminho).data.publicUrl;
    P.entregas = (P.entregas || []).concat({ nome: f.name, url, tam: f.size, tipo: f.type || '', em: new Date().toISOString(), caminho }); ok++;
  }
  if (ok) { await salvarProj(P, ['entregas']); toast(ok === 1 ? 'Arquivo enviado. O cliente já vê na área dele.' : `${ok} arquivos enviados. O cliente já vê na área dele.`); }
  render();
}
DEPOIS.push(() => {
  const inp = $('#upArq'), dz = $('#dropArq'); if (!inp || !dz) return;
  inp.onchange = () => sobeArquivos([...inp.files]);
  dz.ondragover = e => { e.preventDefault(); dz.classList.add('alvo'); }; dz.ondragleave = () => dz.classList.remove('alvo');
  dz.ondrop = e => { e.preventDefault(); dz.classList.remove('alvo'); sobeArquivos([...e.dataTransfer.files]); };
});
// remover também apaga o arquivo do armazenamento
const tira0 = A.tiraEntrega;
A.tiraEntrega = async el => { const P = proj(S.id); const x = (P.entregas || [])[+el.dataset.i]; if (x && x.tam && !confirm(`Remover "${x.nome}"? O cliente deixa de ver este arquivo.`)) return; await tira0(el); if (x && x.caminho) sb.storage.from('mesa').remove([x.caminho]); };

/* ---------- conversa ---------- */
let tConv = 0, MSGS = [];
window.tConversa = (P, c) => `<div class="card conv">
  <div class="conv-h"><div><b>${esc(c.nome || 'Cliente')}</b><span class="small mut">${c.email ? esc(c.email) : 'Sem e-mail no cadastro: o cliente precisa de e-mail para entrar.'}</span></div><button class="btn sm" data-a="acessoCli">${ic('users')}Acesso do cliente</button></div>
  <div class="chat" id="chatE"><div class="chatv">Carregando...</div></div>
  <form class="chatf" id="fchatE"><textarea class="in" name="t" rows="1" placeholder="Escreva para ${esc((c.nome || 'o cliente').split(' ')[0])}... (Enter envia, Shift+Enter quebra linha)"></textarea><button class="btn pri">Enviar</button></form>
  <p class="small mut" style="margin:10px 2px 0">O cliente lê e responde na área dele, com login. Quando ele escrever, aparece um aviso em Projetos.</p></div>`;
async function carregaConversa(rolar) {
  const P = proj(S.id); const el = $('#chatE'); if (!P || !el) return;
  const { data, error } = await sb.from('est_mensagens').select('*').eq('projeto_id', P.id).order('created_at'); if (error) { el.innerHTML = `<div class="chatv">${esc(erro(error))}</div>`; return; }
  MSGS = data || []; const fundo = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
  el.innerHTML = MSGS.length ? MSGS.map(m => `<div class="bal ${m.de === 'estudio' ? 'eu' : 'ele'}">${esc(m.texto)}<small>${m.de === 'cliente' ? esc(m.nome) + ' · ' : ''}${new Date(m.created_at).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}${m.de === 'estudio' ? (m.lido_cliente ? ' · lida' : ' · enviada') : ''}</small></div>`).join('') : `<div class="chatv">Nenhuma mensagem ainda. Mande a primeira: o cliente vê na área dele.</div>`;
  if (rolar || fundo) el.scrollTop = el.scrollHeight;
  const ids = MSGS.filter(m => m.de === 'cliente' && !m.lido_estudio).map(m => m.id);
  if (ids.length) { await sb.from('est_mensagens').update({ lido_estudio: true }).in('id', ids); delete window.NAO_LIDAS[P.id]; marcaNav(); const tb = $('[data-tab="conversa"]'); if (tb) tb.textContent = 'Conversa'; }
}
DEPOIS.push(() => {
  clearInterval(tConv); const f = $('#fchatE'); if (!f) return;
  carregaConversa(true); tConv = setInterval(() => { if (!document.hidden && $('#chatE')) carregaConversa(); else if (!$('#chatE')) clearInterval(tConv); }, 12000);
  const ta = f.t; ta.oninput = () => { ta.style.height = 'auto'; ta.style.height = Math.min(160, ta.scrollHeight) + 'px'; };
  ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); f.requestSubmit(); } };
  f.onsubmit = async e => { e.preventDefault(); const t = ta.value.trim(); if (!t) return; const P = proj(S.id); const b = f.querySelector('button'); b.disabled = true;
    const { error } = await sb.from('est_mensagens').insert({ projeto_id: P.id, user_id: S.user.id, de: 'estudio', nome: S.studio.nome || '', texto: t, lido_estudio: true });
    b.disabled = false; if (error) return toast(erro(error)); ta.value = ''; ta.style.height = ''; carregaConversa(true); ta.focus(); };
});

/* ---------- acesso do cliente ---------- */
A.acessoCli = async () => {
  const P = proj(S.id); const c = cli(P.cliente_id) || {};
  if (!c.email) return modal(`<h2>Falta o e-mail do cliente</h2><p class="sub">O cliente entra na área dele com o e-mail do cadastro. Coloque o e-mail de ${esc(c.nome || 'cliente')} para liberar o acesso.</p><label class="f"><span>E-mail</span><input class="in" name="email" type="email" required></label><div class="acts"><button class="btn" data-x>Cancelar</button><button class="btn pri">Salvar e continuar</button></div>`, async d => {
    const em = String(d.email || '').trim().toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return toast('Confira o e-mail.');
    const { error } = await sb.from('est_clientes').update({ email: em }).eq('id', c.id); if (error) return toast(erro(error)); c.email = em; fecha(); A.acessoCli(); });
  const { data: tem } = await sb.rpc('est_cliente_tem_acesso', { p_cliente: c.id });
  const url = AREA_URL() + '?t=' + encodeURIComponent(P.token); const n1 = (c.nome || '').split(' ')[0];
  const txt = `Oi, ${n1}! Abri sua área do projeto ${P.titulo}. Por lá você acompanha as etapas, conversa comigo e baixa os arquivos.\n\n${url}\n\n${tem ? 'Entre com seu e-mail e senha.' : `É só clicar em "Criar senha" e usar o e-mail ${c.email}. Também dá para entrar com a conta Google desse e-mail.`}`;
  modal(`<h2>Acesso do cliente</h2><p class="sub">${esc(c.nome)} entra com <b>${esc(c.email)}</b> e vê todos os projetos ligados a esse e-mail: etapas, conversa, arquivos e pagamentos.</p>
    <div class="acst ${tem ? 'ok' : ''}">${tem ? `${ic('check')}Já criou o acesso` : `${ic('clock')}Ainda não criou o acesso`}</div>
    <div class="pixcode" style="margin:14px 0">${esc(url)}</div>
    <textarea class="in" id="acTxt" rows="6" style="font-size:13px">${esc(txt)}</textarea>
    <div class="acts" style="justify-content:flex-start;flex-wrap:wrap">${c.whatsapp ? `<a class="btn zap" target="_blank" href="${zap(c.whatsapp, txt)}">${ic('zap')}Mandar no WhatsApp</a>` : ''}<button class="btn" id="acCp">${ic('link')}Copiar mensagem</button><a class="btn ghost" target="_blank" href="${url}">${ic('eye')}Ver como o cliente</a></div>`, () => fecha());
  $('#acCp').onclick = async () => { await copiar($('#acTxt').value); toast('Mensagem copiada.'); };
  const z = $('.md .zap'); if (z) $('#acTxt').oninput = () => z.href = zap(c.whatsapp, $('#acTxt').value);
};
