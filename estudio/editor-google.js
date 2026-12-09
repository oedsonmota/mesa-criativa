/* Mesa Criativa · IA do Google (imagem com Nano Banana, vídeo com Gemini Omni, os mesmos modelos do Google Flow)
   e importação do Figma. As chaves ficam só neste navegador (localStorage), nunca no banco. */

const GG = { base: 'https://generativelanguage.googleapis.com/v1beta', img: 'gemini-3.1-flash-image', video: 'gemini-omni-1.2-flash' };
const ggChave = () => { try { return localStorage.getItem('mesa-gkey') || ''; } catch (e) { return ''; } };
let GG_ABA = 'imagem', GG_OCUPADO = false;

function psGoogle(modo) { if (modo === 'chave') { GG_ABA = 'chave'; } else GG_ABA = modo; psMostra('google'); psGooglePainel(); }
function psGooglePainel() {
  const el = $('#ps-google'); if (!el || !ED) return; const k = ggChave(); const at = ED.canvas.getActiveObject(); const img = at && at.type === 'image';
  if (!k || GG_ABA === 'chave') {
    el.innerHTML = `<div class="pp gg"><p class="gg-t">Gere imagens e vídeos com os modelos do Google Flow sem sair da Mesa.</p>
    <ol class="gg-passos"><li>Abra o <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a> e entre com sua conta Google.</li><li>Clique em <b>Create API key</b> e copie a chave.</li><li>Cole aqui. Ela fica só neste navegador.</li></ol>
    <label class="f"><span>Chave do Google AI Studio</span><input class="in" type="password" id="ggk" value="${esc(k)}" placeholder="AIza..." autocomplete="off"></label>
    <div class="row" style="margin-top:10px"><button class="btn pri sm" id="ggok">Salvar chave</button>${k ? '<button class="btn sm" id="ggtira">Apagar chave</button>' : ''}</div>
    <p class="mut2 small" style="margin:12px 0 0">O Google cobra direto na sua conta: imagem custa centavos, vídeo em 720p sai perto de US$ 0,07 por segundo.</p></div>`;
    $('#ggk').onkeydown = e => e.stopPropagation();
    $('#ggok').onclick = () => { const v = $('#ggk').value.trim(); if (!/^[\w-]{20,}$/.test(v)) return toast('Essa chave não parece certa. Ela começa com AIza.'); try { localStorage.setItem('mesa-gkey', v); } catch (e) { } GG_ABA = 'imagem'; psGooglePainel(); toast('Chave salva neste navegador.'); };
    const t = $('#ggtira'); if (t) t.onclick = () => { try { localStorage.removeItem('mesa-gkey'); } catch (e) { } psGooglePainel(); };
    return;
  }
  const aspectos = GG_ABA === 'video' ? ['9:16', '16:9'] : ['1:1', '4:5', '9:16', '16:9', '3:4', '4:3'];
  const asp = ED.ggAsp && aspectos.includes(ED.ggAsp) ? ED.ggAsp : aspectos[0];
  el.innerHTML = `<div class="pp gg"><div class="seg2 gg-abas">${[['imagem', 'Gerar imagem'], ['editar', 'Editar imagem'], ['video', 'Gerar vídeo']].map(([a, n]) => `<button data-gga="${a}" class="${GG_ABA === a ? 'on' : ''}">${n}</button>`).join('')}</div>
  ${GG_ABA === 'editar' && !img ? '<p class="fx-vz" style="padding:14px 0 0">Selecione uma imagem na área e diga o que mudar: "troque o fundo por uma praia", "deixe a luz de fim de tarde".</p>' : `
  <label class="f"><span>${GG_ABA === 'editar' ? 'O que mudar na imagem selecionada' : GG_ABA === 'video' ? 'Descreva a cena, o movimento e a câmera' : 'Descreva a imagem'}</span><textarea class="in" id="ggp" rows="5" placeholder="${GG_ABA === 'video' ? 'Ex.: câmera desliza devagar sobre uma mesa de madeira com café, luz da manhã entrando pela janela' : GG_ABA === 'editar' ? 'Ex.: troque o fundo por um estúdio cinza claro' : 'Ex.: foto de produto, cadeira de escritório em estúdio claro, sombra suave'}">${esc(ED.ggPrompt || '')}</textarea></label>
  ${GG_ABA !== 'editar' ? `<div class="fx-sub">Formato</div><div class="chips">${aspectos.map(a => `<button data-ggasp="${a}" class="${a === asp ? 'on' : ''}">${a}</button>`).join('')}</div>` : ''}
  ${GG_ABA === 'video' ? `<div class="two" style="margin-top:10px"><label class="f"><span>Qualidade</span><select class="in" id="ggres">${['360p', '720p', '1080p'].map(r => `<option ${r === (ED.ggRes || '720p') ? 'selected' : ''}>${r}</option>`).join('')}</select></label><label class="ck" style="align-self:end;margin-bottom:8px"><input type="checkbox" id="ggimg" ${img ? 'checked' : 'disabled'}> Partir da imagem selecionada</label></div>` : ''}
  <button class="btn pri gg-go" id="gggo">${GG_ABA === 'video' ? 'Gerar vídeo' : GG_ABA === 'editar' ? 'Aplicar na imagem' : 'Gerar imagem'}</button>
  <p class="mut2 small" style="margin:8px 0 0">${GG_ABA === 'video' ? 'Leva de 1 a 3 minutos. O vídeo entra na área e fica rodando.' : 'O resultado entra como camada nova, sem apagar a original.'}</p>`}
  <div class="gg-st" id="ggst" hidden></div>
  <button class="lnk gg-ch" id="ggch">Trocar a chave do Google</button></div>`;
  el.querySelectorAll('[data-gga]').forEach(b => b.onclick = () => { GG_ABA = b.dataset.gga; psGooglePainel(); });
  el.querySelectorAll('[data-ggasp]').forEach(b => b.onclick = () => { ED.ggAsp = b.dataset.ggasp; el.querySelectorAll('[data-ggasp]').forEach(x => x.classList.toggle('on', x === b)); });
  const p = $('#ggp'); if (p) { p.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) $('#gggo').click(); }; p.oninput = () => ED.ggPrompt = p.value; }
  const r = $('#ggres'); if (r) r.onchange = () => ED.ggRes = r.value;
  $('#ggch').onclick = () => { GG_ABA = 'chave'; psGooglePainel(); };
  const go = $('#gggo'); if (go) go.onclick = () => ggRoda(GG_ABA, (p.value || '').trim(), ED.ggAsp && aspectos.includes(ED.ggAsp) ? ED.ggAsp : asp);
  if (GG_OCUPADO) ggStatus(GG_OCUPADO);
}
function ggStatus(txt, erro) { const s = $('#ggst'); if (!s) return; s.hidden = !txt; s.className = 'gg-st' + (erro ? ' erro' : ''); s.innerHTML = txt ? (erro ? '' : '<i class="spin"></i>') + `<span>${esc(txt)}</span>` : ''; const b = $('#gggo'); if (b) b.disabled = !!GG_OCUPADO; }
async function ggImagemBase64(o) {
  const src = o.__cv || o._originalElement || o._element; const W = src.naturalWidth || src.width, H = src.naturalHeight || src.height; const k = Math.min(1, 1536 / Math.max(W, H));
  const cv = document.createElement('canvas'); cv.width = Math.round(W * k); cv.height = Math.round(H * k); cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height);
  return cv.toDataURL('image/png').split(',')[1];
}
async function ggFetch(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': ggChave() }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const m = (j.error && j.error.message) || ('erro ' + r.status); if (r.status === 400 && /API key/i.test(m)) throw new Error('A chave do Google foi recusada. Confira se copiou inteira.'); if (r.status === 403) throw new Error('A chave não tem acesso a esse modelo. Ative o faturamento no Google AI Studio.'); if (r.status === 429) throw new Error('Limite do Google atingido. Espere um minuto e tente de novo.'); throw new Error(m); }
  return j;
}
function ggAcha(obj, teste, prof = 0) { if (!obj || typeof obj !== 'object' || prof > 12) return null; if (teste(obj)) return obj; for (const v of Object.values(obj)) { const r = ggAcha(v, teste, prof + 1); if (r) return r; } return null; }
async function ggRoda(modo, prompt, asp) {
  if (GG_OCUPADO) return; if (!prompt) return toast('Escreva o que você quer.');
  const at = ED.canvas.getActiveObject(); const usaImg = modo === 'editar' || (modo === 'video' && $('#ggimg') && $('#ggimg').checked);
  if (usaImg && (!at || at.type !== 'image')) return toast('Selecione uma imagem.');
  GG_OCUPADO = modo === 'video' ? 'Gerando o vídeo no Google. Pode levar alguns minutos...' : 'Gerando no Google...'; ggStatus(GG_OCUPADO);
  try {
    const b64 = usaImg ? await ggImagemBase64(at) : null;
    if (modo === 'video') {
      const input = b64 ? [{ type: 'image', data: b64, mime_type: 'image/png' }, { type: 'text', text: prompt }] : prompt;
      const j = await ggFetch(`${GG.base}/interactions`, { model: GG.video, input, response_format: { type: 'video', aspect_ratio: asp, resolution: ED.ggRes || '720p' } });
      const v = ggAcha(j, o => o.type === 'video' && (o.data || o.uri)) || ggAcha(j, o => typeof o.mime_type === 'string' && /^video/.test(o.mime_type) && (o.data || o.uri));
      if (!v) throw new Error('O Google não devolveu o vídeo. Tente outra descrição.');
      let blob; if (v.data) blob = await (await fetch('data:video/mp4;base64,' + v.data)).blob();
      else { GG_OCUPADO = 'Baixando o vídeo...'; ggStatus(GG_OCUPADO); const r = await fetch(v.uri + (v.uri.includes('?') ? '&' : '?') + 'alt=media', { headers: { 'x-goog-api-key': ggChave() } }); if (!r.ok) throw new Error('Não consegui baixar o vídeo do Google.'); blob = await r.blob(); }
      GG_OCUPADO = false; ggStatus('');
      await fxVideo(new File([blob], 'Vídeo Google ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + '.mp4', { type: 'video/mp4' }));
      return;
    }
    const parts = b64 ? [{ inline_data: { mime_type: 'image/png', data: b64 } }, { text: prompt }] : [{ text: prompt }];
    const body = { contents: [{ role: 'user', parts }], generationConfig: { responseModalities: ['IMAGE'] } }; if (modo !== 'editar') body.generationConfig.imageConfig = { aspectRatio: asp };
    const j = await ggFetch(`${GG.base}/models/${GG.img}:generateContent`, body);
    const part = ((j.candidates || [])[0] || { content: { parts: [] } }).content.parts.find(x => x.inlineData || x.inline_data);
    if (!part) { const txt = ggAcha(j, o => typeof o.text === 'string'); throw new Error(txt ? 'O Google respondeu só com texto: ' + txt.text.slice(0, 140) : 'O Google não gerou a imagem. Ajuste a descrição.'); }
    const d = part.inlineData || part.inline_data; const url = `data:${d.mimeType || d.mime_type || 'image/png'};base64,${d.data}`;
    GG_OCUPADO = false; ggStatus('');
    fabric.Image.fromURL(url, im => {
      const c = ED.canvas; let left, top, esc1 = 1;
      if (modo === 'editar') { esc1 = at.getScaledWidth() / im.width; const i = c.getObjects().indexOf(at); im.set({ left: at.left, top: at.top, angle: at.angle, scaleX: esc1, scaleY: esc1, nome: (at.nome || 'Imagem') + ' (editada)', ajustes: {} }); c.insertAt(im, i + 1, false); }
      else { const p = fxCentroTela(); const f = fxFrameEm(p); const max = f ? Math.min(f.getScaledWidth(), f.getScaledHeight()) : 800; esc1 = Math.min(1, max / Math.max(im.width, im.height)); im.set({ left: p.x - im.width * esc1 / 2, top: p.y - im.height * esc1 / 2, scaleX: esc1, scaleY: esc1, nome: 'Google · ' + prompt.slice(0, 28), ajustes: {} }); c.add(im); }
      c.setActiveObject(im); c.requestRenderAll(); fxMuda(); fxProps(); toast(modo === 'editar' ? 'Pronto. A versão editada ficou por cima da original.' : 'Imagem gerada.');
    });
  } catch (e) { GG_OCUPADO = false; ggStatus(e.message || 'Algo deu errado.', true); }
}

/* ---------- Figma ---------- */
const fgToken = () => { try { return localStorage.getItem('mesa-figtoken') || ''; } catch (e) { return ''; } };
let FG = { arquivo: null, url: '', escolhidos: new Set(), modo: 'svg', ocupado: false };
function fgChave(url) { const m = String(url).match(/figma\.com\/(?:design|file|proto)\/([A-Za-z0-9]+)(?:\/branch\/([A-Za-z0-9]+))?/); if (!m) return null; const node = (String(url).match(/node-id=([^&]+)/) || [])[1]; return { key: m[2] || m[1], node: node ? decodeURIComponent(node).replace('-', ':') : null }; }
async function fgApi(caminho) {
  const r = await fetch('https://api.figma.com/v1/' + caminho, { headers: { 'X-Figma-Token': fgToken() } }); const j = await r.json().catch(() => ({}));
  if (r.status === 403) throw new Error('O Figma recusou o token. Gere outro com acesso de leitura a arquivos.'); if (r.status === 404) throw new Error('Arquivo não encontrado. Confira o link e se a sua conta tem acesso a ele.'); if (r.status === 429) throw new Error('O Figma pediu uma pausa (limite de uso). Tente de novo em um minuto.');
  if (!r.ok) throw new Error(j.err || j.message || 'Erro do Figma ' + r.status); return j;
}
function psFigmaPainel() {
  const el = $('#ps-figma'); if (!el || !ED) return; const t = fgToken();
  if (!t || FG.trocar) {
    el.innerHTML = `<div class="pp gg"><p class="gg-t">Traga pranchetas do Figma para a Mesa, em vetor editável ou em imagem.</p>
    <ol class="gg-passos"><li>No Figma, abra <b>Settings › Security › Personal access tokens</b>.</li><li>Crie um token com leitura de arquivos (<i>File content: read</i>).</li><li>Cole aqui. Ele fica só neste navegador.</li></ol>
    <label class="f"><span>Token do Figma</span><input class="in" type="password" id="fgk" value="${esc(t)}" placeholder="figd_..." autocomplete="off"></label>
    <div class="row" style="margin-top:10px"><button class="btn pri sm" id="fgok">Salvar token</button>${t ? '<button class="btn sm" id="fgtira">Apagar token</button>' : ''}</div></div>`;
    $('#fgk').onkeydown = e => e.stopPropagation();
    $('#fgok').onclick = () => { const v = $('#fgk').value.trim(); if (v.length < 20) return toast('Esse token parece incompleto.'); try { localStorage.setItem('mesa-figtoken', v); } catch (e) { } FG.trocar = false; psFigmaPainel(); toast('Token salvo neste navegador.'); };
    const x = $('#fgtira'); if (x) x.onclick = () => { try { localStorage.removeItem('mesa-figtoken'); } catch (e) { } FG.arquivo = null; psFigmaPainel(); };
    return;
  }
  const a = FG.arquivo;
  el.innerHTML = `<div class="pp gg"><label class="f"><span>Link do arquivo ou da prancheta no Figma</span><div class="fg-url"><input class="in" id="fgu" value="${esc(FG.url)}" placeholder="https://www.figma.com/design/..."><button class="btn sm" id="fgabre">Abrir</button></div></label>
  ${a ? `<div class="fg-arq"><b>${esc(a.nome)}</b><span class="mut2 small">${a.paginas.reduce((n, p) => n + p.frames.length, 0)} pranchetas</span></div>
  <div class="fg-lista">${a.paginas.map(p => `<div class="fg-pg">${esc(p.nome)}</div>${p.frames.length ? p.frames.map(f => `<label class="fg-it"><input type="checkbox" data-fg="${f.id}" ${FG.escolhidos.has(f.id) ? 'checked' : ''}>${f.thumb ? `<img src="${f.thumb}" alt="">` : '<i></i>'}<span>${esc(f.nome)}<em>${Math.round(f.w)} × ${Math.round(f.h)}</em></span></label>`).join('') : '<p class="mut2 small" style="margin:4px 0 8px">Página sem pranchetas.</p>'}`).join('')}</div>
  <div class="fx-sub">Trazer como</div><div class="seg2" style="margin-top:0"><button data-fgm="svg" class="${FG.modo === 'svg' ? 'on' : ''}">Vetor editável</button><button data-fgm="png" class="${FG.modo === 'png' ? 'on' : ''}">Imagem 2x</button></div>
  <button class="btn pri gg-go" id="fgimp" ${FG.escolhidos.size ? '' : 'disabled'}>Importar ${FG.escolhidos.size || ''} ${FG.escolhidos.size === 1 ? 'prancheta' : 'pranchetas'}</button>` : ''}
  <div class="gg-st" id="fgst" hidden></div>
  <div class="fg-plug"><div class="fx-sub" style="margin-top:0">Plugins do Figma</div><p class="mut2 small" style="margin:0 0 8px">Os plugins do Figma só rodam dentro do Figma. Aqui você procura na comunidade e abre lá; os plugins da Mesa ficam no menu Plugins.</p><div class="fg-url"><input class="in" id="fgq" placeholder="Buscar plugin, ex.: remove bg"><button class="btn sm" id="fgbusca">Buscar</button></div></div>
  <button class="lnk gg-ch" id="fgch">Trocar o token do Figma</button></div>`;
  const u = $('#fgu'); u.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') $('#fgabre').click(); };
  $('#fgabre').onclick = () => fgAbre(u.value.trim());
  const q = $('#fgq'); q.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') $('#fgbusca').click(); };
  $('#fgbusca').onclick = () => window.open('https://www.figma.com/community/search?resource_type=plugins&sort_by=relevancy&query=' + encodeURIComponent(q.value.trim()), '_blank', 'noopener');
  $('#fgch').onclick = () => { FG.trocar = true; psFigmaPainel(); };
  el.querySelectorAll('[data-fg]').forEach(i => i.onchange = () => { i.checked ? FG.escolhidos.add(i.dataset.fg) : FG.escolhidos.delete(i.dataset.fg); const b = $('#fgimp'); b.disabled = !FG.escolhidos.size; b.textContent = `Importar ${FG.escolhidos.size || ''} ${FG.escolhidos.size === 1 ? 'prancheta' : 'pranchetas'}`; });
  el.querySelectorAll('[data-fgm]').forEach(b => b.onclick = () => { FG.modo = b.dataset.fgm; el.querySelectorAll('[data-fgm]').forEach(x => x.classList.toggle('on', x === b)); });
  const imp = $('#fgimp'); if (imp) imp.onclick = fgImporta;
  if (FG.ocupado) fgStatus(FG.ocupado);
}
function fgStatus(txt, erro) { const s = $('#fgst'); if (!s) return; s.hidden = !txt; s.className = 'gg-st' + (erro ? ' erro' : ''); s.innerHTML = txt ? (erro ? '' : '<i class="spin"></i>') + `<span>${esc(txt)}</span>` : ''; }
async function fgAbre(url) {
  const k = fgChave(url); if (!k) return fgStatus('Cole o link de um arquivo do Figma (figma.com/design/...).', true);
  FG.url = url; FG.ocupado = 'Lendo o arquivo no Figma...'; fgStatus(FG.ocupado);
  try {
    const j = await fgApi(`files/${k.key}?depth=2`);
    const paginas = (j.document.children || []).map(p => ({ nome: p.name, frames: (p.children || []).filter(n => ['FRAME', 'COMPONENT', 'COMPONENT_SET', 'SECTION', 'GROUP', 'INSTANCE'].includes(n.type) && n.absoluteBoundingBox).map(n => ({ id: n.id, nome: n.name, w: n.absoluteBoundingBox.width, h: n.absoluteBoundingBox.height })) }));
    FG.arquivo = { key: k.key, nome: j.name, paginas }; FG.escolhidos = new Set(k.node ? [k.node] : []); FG.ocupado = false; psFigmaPainel();
    const ids = paginas.flatMap(p => p.frames.map(f => f.id)).slice(0, 40);
    if (ids.length) fgApi(`images/${k.key}?ids=${encodeURIComponent(ids.join(','))}&format=png&scale=0.25`).then(r => { paginas.forEach(p => p.frames.forEach(f => f.thumb = (r.images || {})[f.id] || '')); if (FG.arquivo && FG.arquivo.key === k.key) psFigmaPainel(); }).catch(() => { });
  } catch (e) { FG.ocupado = false; fgStatus(e.message, true); }
}
async function fgImporta() {
  const a = FG.arquivo; if (!a || !FG.escolhidos.size) return; const ids = [...FG.escolhidos]; const todos = a.paginas.flatMap(p => p.frames);
  FG.ocupado = 'Pedindo ' + (FG.modo === 'svg' ? 'os vetores' : 'as imagens') + ' ao Figma...'; fgStatus(FG.ocupado);
  try {
    const r = await fgApi(`images/${a.key}?ids=${encodeURIComponent(ids.join(','))}&format=${FG.modo}${FG.modo === 'png' ? '&scale=2' : '&svg_outline_text=false&svg_include_id=true'}`);
    const c = ED.canvas; let x = fxFrames().length ? Math.max(...fxFrames().map(f => f.left + f.getScaledWidth())) + 120 : 0; const y = fxFrames().length ? Math.min(...fxFrames().map(f => f.top)) : 0; let ok = 0, falhou = 0; const novos = [];
    for (const id of ids) {
      const info = todos.find(f => f.id === id) || { nome: 'Figma', w: 1080, h: 1080 }; const url = (r.images || {})[id]; if (!url) { falhou++; continue; }
      FG.ocupado = `Trazendo ${info.nome}...`; fgStatus(FG.ocupado);
      try {
        const fr = fxNovoFrame(info.nome, x, y, Math.round(info.w), Math.round(info.h)); fr.set('fill', 'rgba(0,0,0,0)');
        if (FG.modo === 'svg') {
          const txt = await (await fetch(url)).text();
          await new Promise((ok2, erro) => fabric.loadSVGFromString(txt, (objs, opts) => { if (!objs.length) return erro(new Error('vazio')); const g = fabric.util.groupSVGElements(objs, opts); const k = info.w / (opts.width || g.width || info.w); g.set({ left: x, top: y, scaleX: k, scaleY: k, nome: info.nome }); c.add(fr); fr.sendToBack(); c.add(g); novos.push(fr); ok2(); }));
        } else {
          const blob = await (await fetch(url)).blob(); const du = await new Promise(res => { const fr2 = new FileReader(); fr2.onload = () => res(fr2.result); fr2.readAsDataURL(blob); });
          await new Promise(ok2 => fabric.Image.fromURL(du, im => { im.set({ left: x, top: y, scaleX: info.w / im.width, scaleY: info.h / im.height, nome: info.nome, ajustes: {} }); c.add(fr); fr.sendToBack(); c.add(im); novos.push(fr); ok2(); }));
        }
        x += info.w + 120; ok++;
      } catch (e) { falhou++; console.warn(e); }
    }
    FG.ocupado = false; fgStatus(falhou ? `${ok} importada(s). ${falhou} não vieram: o Figma bloqueou o download direto. Tente "Imagem 2x" ou exporte em SVG e arraste para a área.` : '', !!falhou);
    if (novos.length) { fxEnquadra(fxLimites(novos), true); c.requestRenderAll(); fxMuda(); toast(`${ok} prancheta(s) do Figma na área.`); }
  } catch (e) { FG.ocupado = false; fgStatus(e.message, true); }
}
