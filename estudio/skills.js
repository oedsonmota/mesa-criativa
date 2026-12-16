/* Mesa Criativa · Skills e prompts: guarda arquivos de skill (SKILL.md, .zip, .skill) e prompts que você reusa */
Object.assign(I, {
  bolt: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
  quote: '<path d="M7 7h4v4H8v3M14 7h4v4h-3v3"/>',
  pin: '<path d="M9 4h6l-1 6 4 3H6l4-3zM12 13v7"/>',
});
NAV.splice(NAV.findIndex(n => n[0] === 'formularios') + 1, 0, ['skills', 'Skills', 'bolt', 'Criação']);
S.sk = S.sk || { tipo: 'tudo', pasta: '', q: '' };

const SK_TXT_MAX = 400000;
const skDe = () => itens('skill');
const skPastas = () => [...new Set(skDe().map(s => (s.dados || {}).pasta).filter(Boolean))].sort((a, b) => a.localeCompare(b));
const skTam = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
// lê o cabeçalho do SKILL.md (name / description)
function skFront(txt) {
  const m = (txt || '').match(/^---\s*\n([\s\S]*?)\n---/); const o = {};
  if (m) m[1].split('\n').forEach(l => { const k = l.match(/^(\w[\w-]*):\s*(.*)$/); if (k) o[k[1]] = k[2].replace(/^["']|["']$/g, '').trim(); });
  return o;
}
let JSZIP_P = null;
const skZip = () => JSZIP_P || (JSZIP_P = new Promise((ok, err) => { if (window.JSZip) return ok(window.JSZip); const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js'; s.onload = () => ok(window.JSZip); s.onerror = err; document.head.appendChild(s); }));

VIEWS.skills = () => {
  const f = S.sk; const q = f.q.trim().toLowerCase();
  const todos = skDe();
  const xs = todos.filter(s => { const d = s.dados || {}; return (f.tipo === 'tudo' || d.tipo === f.tipo) && (!f.pasta || d.pasta === f.pasta) && (!q || [s.titulo, d.descricao, d.texto, (d.tags || []).join(' ')].join(' ').toLowerCase().includes(q)); })
    .sort((a, b) => (!!(b.dados || {}).fixo) - (!!(a.dados || {}).fixo) || (b.updated_at || '').localeCompare(a.updated_at || ''));
  const nS = todos.filter(s => s.dados.tipo === 'skill').length, nP = todos.length - nS;
  const pastas = skPastas();
  return `<div class="head"><div><h1>Skills e prompts</h1><p>Suas skills do Claude e os prompts que você reusa, num lugar só. Arraste arquivos para cá.</p></div>
    <div class="row" style="align-self:center"><button class="btn" data-a="skPrompt">${ic('quote')}Novo prompt</button><label class="btn pri">${ic('plus')}Enviar skill<input type="file" id="skArq" accept=".md,.zip,.skill,.txt" multiple hidden></label></div></div>
  <div class="sk-bar"><div class="seg2" style="margin:0"><a class="${f.tipo === 'tudo' ? 'on' : ''}" data-a="skTipo" data-v="tudo">Tudo <span class="mut">${todos.length}</span></a><a class="${f.tipo === 'skill' ? 'on' : ''}" data-a="skTipo" data-v="skill">${ic('bolt')}Skills <span class="mut">${nS}</span></a><a class="${f.tipo === 'prompt' ? 'on' : ''}" data-a="skTipo" data-v="prompt">${ic('quote')}Prompts <span class="mut">${nP}</span></a></div>
    <input class="in sm sk-bus" id="skQ" placeholder="Buscar" value="${esc(f.q)}"></div>
  ${pastas.length ? `<div class="rn-ch" style="margin-top:12px"><a class="${!f.pasta ? 'on' : ''}" data-a="skPasta" data-v="">Todas as pastas</a>${pastas.map(p => `<a class="${f.pasta === p ? 'on' : ''}" data-a="skPasta" data-v="${esc(p)}">${ic('folder')}${esc(p)} <span>${todos.filter(s => s.dados.pasta === p).length}</span></a>`).join('')}</div>` : ''}
  ${xs.length ? `<div class="sk-g">${xs.map((s, i) => { const d = s.dados || {}; const sk = d.tipo === 'skill';
    return `<div class="card sk-c rise" style="animation-delay:${Math.min(i, 12) * .03}s" data-a="skAbre" data-id="${s.id}">
      <div class="sk-top"><span class="sk-i ${sk ? 'sk' : 'pr'}">${ic(sk ? 'bolt' : 'quote')}</span>${d.fixo ? `<span class="sk-fx" title="Fixado">${ic('pin')}</span>` : ''}${d.pasta ? `<span class="sk-p">${esc(d.pasta)}</span>` : ''}</div>
      <b>${esc(s.titulo)}</b><p>${esc((d.descricao || d.texto || '').slice(0, 170)) || '<span class="mut2">Sem descrição</span>'}</p>
      <div class="sk-f">${(d.tags || []).slice(0, 3).map(t => `<span class="tag"><span>${esc(t)}</span></span>`).join('')}<span style="flex:1"></span>${d.arquivo ? `<span class="mut small">${esc((d.arquivo.nome.split('.').pop() || '').toUpperCase())} · ${skTam(d.arquivo.tam || 0)}</span>` : ''}
        <button class="btn ghost sm" data-a="skCopia" data-id="${s.id}" title="Copiar">${ic('copy')}</button></div></div>`; }).join('')}</div>`
    : `<div class="card empty sk-vazio" style="padding:48px 24px;text-align:center">${todos.length ? 'Nada encontrado com esse filtro.' : `<b style="display:block;color:var(--ink);font-size:15px;margin-bottom:6px">Guarde aqui suas skills e prompts</b>Arraste um SKILL.md, um .zip ou um .skill para esta página, ou crie um prompt. A Mesa lê o nome e a descrição sozinha.`}</div>`}`;
};

async function skSobe(files) {
  const lista = [...files].filter(f => /\.(md|zip|skill|txt)$/i.test(f.name)); if (!lista.length) return toast('Envie um .md, .zip ou .skill.');
  let n = 0;
  for (const f of lista) {
    if (f.size > 50e6) { toast(`${f.name} passa de 50 MB.`); continue; }
    toast(`Guardando ${f.name}...`);
    let txt = '', nome = f.name.replace(/\.(md|zip|skill|txt)$/i, ''), arquivos = [];
    try {
      if (/\.(md|txt)$/i.test(f.name)) txt = await f.text();
      else { const Z = await skZip(); const z = await Z.loadAsync(f); arquivos = Object.keys(z.files).filter(k => !z.files[k].dir).slice(0, 200); const md = arquivos.find(k => /(^|\/)SKILL\.md$/i.test(k)); if (md) txt = await z.files[md].async('string'); }
    } catch (e) { }
    const fm = skFront(txt);
    const caminho = `${S.user.id}/skills/${Date.now()}-${f.name.replace(/[^\w.\-]+/g, '_')}`;
    const { error } = await sb.storage.from('mesa').upload(caminho, f, { upsert: false, contentType: f.type || 'application/octet-stream' });
    if (error) { toast(erro(error)); continue; }
    const url = sb.storage.from('mesa').getPublicUrl(caminho).data.publicUrl;
    const it = await criaItem({ tipo: 'skill', titulo: (fm.name || nome).slice(0, 120), dados: { tipo: 'skill', descricao: (fm.description || '').slice(0, 1200), conteudo: txt.length <= SK_TXT_MAX ? txt : txt.slice(0, SK_TXT_MAX), arquivo: { url, nome: f.name, tam: f.size, caminho }, arquivos, pasta: S.sk.pasta || '', tags: [] } });
    if (it) n++;
  }
  if (n) { render(); toast(n === 1 ? 'Skill guardada.' : `${n} skills guardadas.`); }
}

function skEditor(s) {
  const novo = !s; const d = (s && s.dados) || { tipo: 'prompt', tags: [] }; const sk = d.tipo === 'skill';
  const pastas = skPastas();
  modal(`<h2>${novo ? 'Novo prompt' : esc(s.titulo)}</h2>${sk && d.arquivo ? `<p class="sub">${esc(d.arquivo.nome)} · ${skTam(d.arquivo.tam || 0)}${(d.arquivos || []).length ? ` · ${d.arquivos.length} arquivos dentro` : ''}</p>` : '<p class="sub">Escreva uma vez, copie quando precisar.</p>'}
    <label class="f"><span>Nome</span><input class="in" name="titulo" required value="${esc(s ? s.titulo : '')}" ${novo ? 'autofocus' : ''} placeholder="Ex.: Briefing de marca para e-commerce"></label>
    ${sk ? `<label class="f"><span>Descrição</span><textarea class="in" name="descricao" rows="3">${esc(d.descricao || '')}</textarea></label>` : `<label class="f"><span>Prompt</span><textarea class="in sk-tx" name="texto" rows="10" required placeholder="Cole ou escreva o prompt. Use {cliente}, {produto}... para marcar o que muda.">${esc(d.texto || '')}</textarea></label>`}
    <div class="two"><label class="f"><span>Pasta</span><input class="in" name="pasta" list="skPastas" value="${esc(d.pasta || '')}" placeholder="Ex.: GenioDesk, Marca, Social"><datalist id="skPastas">${pastas.map(p => `<option value="${esc(p)}">`).join('')}</datalist></label>
    <label class="f"><span>Etiquetas (separe por vírgula)</span><input class="in" name="tags" value="${esc((d.tags || []).join(', '))}" placeholder="copy, imagem, ads"></label></div>
    ${sk && d.conteudo ? `<details class="sk-ver"><summary>Ver o SKILL.md</summary><pre>${esc(d.conteudo)}</pre></details>` : ''}
    <label class="tog"><input type="checkbox" name="fixo" ${d.fixo ? 'checked' : ''}><span></span><b>Fixar no topo</b></label>
    <div class="acts" style="justify-content:space-between"><div class="row" style="gap:6px">${!novo ? `<button type="button" class="btn ghost" id="skDel">${ic('trash')}Apagar</button>` : ''}${sk && d.arquivo ? `<a class="btn" href="${esc(d.arquivo.url)}" download="${esc(d.arquivo.nome)}" target="_blank" rel="noopener">${ic('down')}Baixar</a>` : ''}${!novo ? `<button type="button" class="btn" id="skCp">${ic('copy')}Copiar</button>` : ''}</div>
      <div class="row" style="gap:6px"><button class="btn" data-x>Cancelar</button><button class="btn pri">Salvar</button></div></div>`, async v => {
    const dados = Object.assign({}, d, { pasta: String(v.pasta || '').trim().slice(0, 40), tags: String(v.tags || '').split(',').map(t => t.trim()).filter(Boolean).slice(0, 12), fixo: !!v.fixo });
    if (sk) dados.descricao = String(v.descricao || '').trim(); else dados.texto = String(v.texto || '');
    if (novo) { if (await criaItem({ tipo: 'skill', titulo: v.titulo.trim(), dados })) { fecha(); render(); toast('Prompt guardado.'); } return; }
    s.titulo = v.titulo.trim(); s.dados = dados; await salvaItem(s); fecha(); render(); toast('Salvo.');
  });
  const cp = $('#skCp'); if (cp) cp.onclick = () => A.skCopia({ dataset: { id: s.id } });
  const del = $('#skDel'); if (del) del.onclick = async () => {
    if (!confirm(`Apagar "${s.titulo}"?${sk ? ' O arquivo também sai da Mesa.' : ''}`)) return;
    if (d.arquivo && d.arquivo.caminho) { try { await sb.storage.from('mesa').remove([d.arquivo.caminho]); } catch (e) { } }
    await apagaItem(s.id); fecha(); render(); toast('Apagado.');
  };
}

Object.assign(A, {
  skTipo: el => { S.sk.tipo = el.dataset.v; render(); },
  skPasta: el => { S.sk.pasta = el.dataset.v; render(); },
  skPrompt: () => skEditor(null),
  skAbre: el => { const s = item(el.dataset.id); if (s) skEditor(s); },
  skCopia: async el => {
    const s = item(el.dataset.id); if (!s) return; const d = s.dados || {};
    const t = d.tipo === 'skill' ? (d.conteudo || d.arquivo && d.arquivo.url || '') : (d.texto || '');
    if (!t) return toast('Nada para copiar.'); await copiar(t); toast(d.tipo === 'skill' ? (d.conteudo ? 'SKILL.md copiado.' : 'Link do arquivo copiado.') : 'Prompt copiado.');
  },
});
// o botão de copiar no cartão não abre o cartão
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.sk-c [data-a="skCopia"]'); if (b) e.stopPropagation(); }, true);

DEPOIS.push(() => {
  if (S.view !== 'skills') return;
  const a = $('#skArq'); if (a) a.onchange = () => { skSobe(a.files); a.value = ''; };
  const q = $('#skQ'); if (q) { q.oninput = () => { S.sk.q = q.value; const p = q.selectionStart; render(); const n = $('#skQ'); if (n) { n.focus(); n.setSelectionRange(p, p); } }; }
});
// arrastar arquivos para a página
document.addEventListener('dragover', e => { if (S.view === 'skills' && e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); document.body.classList.add('sk-drop'); } });
document.addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('sk-drop'); });
document.addEventListener('drop', e => { document.body.classList.remove('sk-drop'); if (S.view === 'skills' && e.dataTransfer && e.dataTransfer.files.length) { e.preventDefault(); skSobe(e.dataTransfer.files); } });
