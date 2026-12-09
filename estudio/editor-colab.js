/* Mesa Criativa · Canvas: compartilhar por link (sem login), comentários com pino na prancheta e plugins (como no Figma). */

/* ---------- compartilhar ---------- */
const fxLinkPublico = it => location.origin + location.pathname.replace(/index\.html$/, '').replace(/\/?$/, '/') + 'design.html?d=' + it.token;
function fxCompartilhar() {
  const it = ED.it; const link = fxLinkPublico(it);
  modal(`<h2>Compartilhar</h2><p class="sub">Quem tiver o link vê as pranchetas e deixa comentários. Não precisa criar conta: a pessoa só escreve o nome.</p>
  <label class="tog"><input type="checkbox" id="pubon" ${it.publico ? 'checked' : ''}><span></span><b>Link aberto para ver e comentar</b></label>
  <div class="lk ${it.publico ? '' : 'off'}" id="lkbox"><input class="in" readonly value="${esc(link)}" id="lkin"><button type="button" class="btn pri" data-lk="copiar">Copiar</button></div>
  <div class="row lk-acts ${it.publico ? '' : 'off'}" id="lkacts"><a class="btn sm" target="_blank" rel="noopener" href="${esc(link)}">${ic('ext')}Abrir como o cliente vê</a><a class="btn sm" target="_blank" rel="noopener" href="${zap('', 'Oi! Segue o link para você ver e comentar: ' + link)}">${ic('send')}Mandar no WhatsApp</a></div>
  <div class="acts"><button class="btn" data-x>Fechar</button></div>`, () => fecha());
  const on = $('#pubon'); on.onchange = () => { it.publico = on.checked; salvaItem(it, true); $('#lkbox').classList.toggle('off', !on.checked); $('#lkacts').classList.toggle('off', !on.checked); toast(on.checked ? 'Link aberto.' : 'Link fechado. Ninguém mais consegue abrir.'); fxTopo(); };
  $('[data-lk=copiar]').onclick = () => { navigator.clipboard.writeText(link).then(() => toast('Link copiado.')); if (!it.publico) { on.checked = true; on.onchange(); } };
}
function fxTopo() { const b = $('[data-fx=compartilhar]'); if (b && ED) b.classList.toggle('vivo', !!ED.it.publico); const n = $('#cmn'); if (n && ED) { const k = (ED.coments || []).filter(x => !x.resolvido && !x.pai && !x.do_dono).length; n.textContent = k || ''; n.hidden = !k; } }

/* ---------- comentários ---------- */
async function fxComentCarrega() {
  if (!ED) return; const { data, error } = await sb.from('est_comentarios').select('*').eq('item_id', ED.it.id).order('created_at');
  if (error) return; ED.coments = data || []; fxTopo(); if (ED.verComent) { fxComentPainel(); ED.canvas.requestRenderAll(); }
}
function fxComentAlterna() {
  if (window.psAlterna && $('#pscm')) return psAlterna('comentarios');
  ED.verComent = !ED.verComent; $('[data-fx=comentarios]').classList.toggle('on', ED.verComent);
  clearInterval(ED.tCm); if (ED.verComent) { fxComentCarrega(); ED.tCm = setInterval(fxComentCarrega, 20000); }
  fxProps(); ED.canvas.requestRenderAll();
}
function fxComentRaiz() { return (ED.coments || []).filter(c => !c.pai && c.pagina === ED.pag); }
function fxComentPainel() {
  const el = $('#pscm') || $('#fxprops'); if (!el) return; const raiz = (ED.coments || []).filter(c => !c.pai); const filhos = id => ED.coments.filter(c => c.pai === id);
  const abertos = raiz.filter(c => !c.resolvido), feitos = raiz.filter(c => c.resolvido);
  const card = (c, i) => `<div class="cm ${c.resolvido ? 'ok' : ''} ${ED.cmSel === c.id ? 'sel' : ''}" data-cm="${c.id}"><div class="cm-h"><span class="cmpin">${i + 1}</span><b>${esc(c.nome)}</b><span class="mut2">${fxQuando(c.created_at)}</span>${c.pagina !== ED.pag ? `<span class="tagp">${esc((ED.paginas[c.pagina] || {}).nome || 'Outra página')}</span>` : ''}<button data-cm-ok="${c.id}" title="${c.resolvido ? 'Reabrir' : 'Marcar como resolvido'}">${fxi(c.resolvido ? '<path d="M4 12a8 8 0 1 0 3-6.2M4 4v4h4"/>' : '<path d="M5 12l4 4 10-10"/>')}</button></div><p>${esc(c.texto)}</p>${filhos(c.id).map(r => `<div class="cm-r"><b>${esc(r.nome)}${r.do_dono ? ' · você' : ''}</b><p>${esc(r.texto)}</p></div>`).join('')}<form class="cm-f" data-cm-resp="${c.id}"><input class="in" name="t" placeholder="Responder"><button class="btn sm">${ic('send')}</button></form></div>`;
  el.innerHTML = `<div class="fx-h">Comentários<button class="fxmini" data-cm-fecha title="Fechar">${fxi('<path d="M6 6l12 12M18 6 6 18"/>')}</button></div>
  ${ED.it.publico ? '' : `<div class="pp"><p class="mut2 small" style="margin:0 0 8px">O link está fechado. Abra para receber comentários.</p><button class="btn sm pri" data-fx2="compartilhar">Compartilhar link</button></div>`}
  <div class="pp cms">${abertos.length ? abertos.map(c => card(c, raiz.indexOf(c))).join('') : '<p class="fx-vz" style="padding:0">Nenhum comentário em aberto.</p>'}
  ${feitos.length ? `<details class="cm-feitos"><summary>${feitos.length} resolvido${feitos.length > 1 ? 's' : ''}</summary>${feitos.map(c => card(c, raiz.indexOf(c))).join('')}</details>` : ''}</div>`;
  $('[data-cm-fecha]').onclick = fxComentAlterna; const sh = $('[data-fx2=compartilhar]'); if (sh) sh.onclick = fxCompartilhar;
  $$('[data-cm]').forEach(d => d.onclick = e => { if (e.target.closest('button,input,form')) return; const c = ED.coments.find(x => x.id === d.dataset.cm); ED.cmSel = c.id; if (c.pagina !== ED.pag) fxPaginaVai(c.pagina); if (c.x != null) fxEnquadra({ left: c.x - 300, top: c.y - 300, width: 600, height: 600 }, true); fxComentPainel(); ED.canvas.requestRenderAll(); });
  $$('[data-cm-ok]').forEach(b => b.onclick = async () => { const c = ED.coments.find(x => x.id === b.dataset.cmOk); c.resolvido = !c.resolvido; await sb.from('est_comentarios').update({ resolvido: c.resolvido }).eq('id', c.id); fxComentPainel(); fxTopo(); ED.canvas.requestRenderAll(); });
  $$('[data-cm-resp]').forEach(f => f.onsubmit = async e => { e.preventDefault(); const t = f.t.value.trim(); if (!t) return; const pai = ED.coments.find(x => x.id === f.dataset.cmResp); const nome = (S.studio && S.studio.nome) || 'Estúdio'; const { data, error } = await sb.from('est_comentarios').insert({ item_id: ED.it.id, user_id: S.user.id, nome, texto: t, pagina: pai.pagina, pai: pai.id, do_dono: true }).select().single(); if (error) return toast('Não enviou: ' + error.message); ED.coments.push(data); fxComentPainel(); });
  $$('.cm-f input').forEach(i => i.onkeydown = e => e.stopPropagation());
}
function fxQuando(d) { const s = (Date.now() - new Date(d)) / 1000; if (s < 60) return 'agora'; if (s < 3600) return Math.floor(s / 60) + ' min'; if (s < 86400) return Math.floor(s / 3600) + ' h'; return new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }); }
function fxComentDesenha(ctx) {
  if (!ED.verComent || !ED.coments) return; const c = ED.canvas, v = c.viewportTransform, z = c.getZoom(); const raiz = (ED.coments || []).filter(x => !x.pai);
  ctx.save(); raiz.forEach((cm, i) => { if (cm.pagina !== ED.pag || cm.x == null || cm.resolvido) return; const x = cm.x * z + v[4], y = cm.y * z + v[5]; const sel = ED.cmSel === cm.id;
    ctx.fillStyle = sel ? '#FFFFFF' : '#FF6A2B'; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x + 13, y - 13, 13, Math.PI * .5, Math.PI * 2.0, false); ctx.lineTo(x, y); ctx.fill(); ctx.beginPath(); ctx.arc(x + 13, y - 13, 13, 0, 7); ctx.fill();
    ctx.fillStyle = sel ? '#FF6A2B' : '#fff'; ctx.font = '600 11.5px Geist, system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1), x + 13, y - 12.5); });
  ctx.restore();
}

/* ---------- plugins ---------- */
const FX_PLUGINS = [
  { id: 'paleta', nome: 'Paleta da imagem', desc: 'Tira as cores principais de uma foto e cria amostras ao lado.', ic: '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1.5"/><circle cx="12" cy="7.5" r="1.5"/><circle cx="16" cy="10" r="1.5"/><path d="M12 21a3 3 0 0 1 0-6h2a3 3 0 0 0 0-6"/>', html: `<p>Selecione uma imagem na tela.</p><label>Quantidade de cores <select id="n"><option>4</option><option selected>6</option><option>8</option></select></label><button id="ir">Criar paleta</button><div id="sw"></div><button id="est" hidden>Salvar como estilos de cor</button>
<script>let cores=[];ir.onclick=async()=>{const s=await mesa.selecao();const im=s.find(o=>o.tipo==='imagem');if(!im)return mesa.avisar('Selecione uma imagem.');const url=await mesa.imagem(im.id);const img=new Image();img.onload=async()=>{const c=document.createElement('canvas');const k=Math.min(1,120/Math.max(img.width,img.height));c.width=img.width*k|0;c.height=img.height*k|0;const x=c.getContext('2d');x.drawImage(img,0,0,c.width,c.height);const d=x.getImageData(0,0,c.width,c.height).data;const px=[];for(let i=0;i<d.length;i+=4)if(d[i+3]>200)px.push([d[i],d[i+1],d[i+2]]);const n=+document.getElementById('n').value;let cs=px.filter((_,i)=>i%Math.max(1,Math.floor(px.length/n))===0).slice(0,n);for(let it=0;it<10;it++){const g=cs.map(()=>[0,0,0,0]);px.forEach(p=>{let b=0,bd=1e9;cs.forEach((c,j)=>{const dd=(p[0]-c[0])**2+(p[1]-c[1])**2+(p[2]-c[2])**2;if(dd<bd){bd=dd;b=j}});g[b][0]+=p[0];g[b][1]+=p[1];g[b][2]+=p[2];g[b][3]++});cs=g.map((s,j)=>s[3]?[s[0]/s[3],s[1]/s[3],s[2]/s[3]]:cs[j])}cores=cs.map(c=>'#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('').toUpperCase());sw.innerHTML=cores.map(c=>'<i style="background:'+c+'" title="'+c+'"></i>').join('');est.hidden=false;const t=Math.max(40,Math.round(im.h/n));await mesa.criar(cores.map((c,i)=>({tipo:'retangulo',x:im.x+im.w+24,y:im.y+i*t,w:t,h:t,cor:c,nome:c})));mesa.avisar('Paleta criada ao lado da imagem.')};img.src=url};est.onclick=()=>{cores.forEach((c,i)=>mesa.salvarCor('Paleta '+(i+1),c));mesa.avisar('Cores salvas nos seus estilos.')}<\/script>` },
  { id: 'lorem', nome: 'Texto de exemplo', desc: 'Preenche com texto de exemplo em português, no tamanho que você quiser.', ic: '<path d="M4 6h16M4 10h16M4 14h10M4 18h12"/>', html: `<label>Tipo <select id="t"><option value="t">Título</option><option value="p" selected>Parágrafo</option><option value="l">Lista</option></select></label><button id="ir">Inserir</button><p class="m">Se um texto estiver selecionado, ele é substituído.</p>
<script>const P=['Toda marca forte começa com uma conversa honesta sobre o que ela quer ser.','O cliente não compra o produto, compra a sensação de ter feito a escolha certa.','Design bom resolve antes de enfeitar, e só enfeita o que ajuda a vender.','Cada detalhe da peça precisa ter um motivo para estar ali.','Menos ruído, mais clareza: é assim que uma mensagem chega inteira.'];const T=['Seu título aqui','Uma ideia por vez','O que muda a partir de agora','Feito para durar'];ir.onclick=async()=>{const k=t.value;const txt=k==='t'?T[Math.random()*T.length|0]:k==='l'?P.slice(0,3).map(p=>'• '+p).join('\\n'):P.sort(()=>Math.random()-.5).slice(0,3).join(' ');const s=(await mesa.selecao()).find(o=>o.tipo==='texto');if(s)await mesa.alterar(s.id,{texto:txt});else{const f=await mesa.prancheta();await mesa.criar([{tipo:'texto',x:f?f.x+80:0,y:f?f.y+80:0,w:f?f.w-160:600,texto:txt,tamanho:k==='t'?72:32}])}}<\/script>` },
  { id: 'qr', nome: 'QR Code', desc: 'Gera um QR Code vetorial a partir de um link ou texto.', ic: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3M21 14v.01M14 21h7v-4"/>', html: `<label>Link ou texto <input id="u" value="https://"></label><label>Cor <input type="color" id="c" value="#111111"></label><button id="ir">Criar QR Code</button>
<script src="https://cdn.jsdelivr.net/npm/qrcode-generator@2.0.4/dist/qrcode.js"><\/script><script>ir.onclick=async()=>{if(!u.value.trim())return;const q=qrcode(0,'M');q.addData(u.value.trim());q.make();const n=q.getModuleCount();let p='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))p+='M'+x+' '+y+'h1v1h-1z';const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 '+(n+4)+' '+(n+4)+'"><rect x="-2" y="-2" width="'+(n+4)+'" height="'+(n+4)+'" fill="#fff"/><path d="'+p+'" fill="'+c.value+'"/></svg>';await mesa.criar([{tipo:'svg',svg,w:320,nome:'QR Code'}]);mesa.avisar('QR Code criado.')}<\/script>` },
  { id: 'grade', nome: 'Repetir em grade', desc: 'Duplica o que está selecionado em linhas e colunas, com o espaço que você escolher.', ic: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>', html: `<label>Colunas <input id="c" type="number" value="3" min="1"></label><label>Linhas <input id="l" type="number" value="3" min="1"></label><label>Espaço <input id="e" type="number" value="24"></label><button id="ir">Repetir</button>
<script>ir.onclick=async()=>{const s=await mesa.selecao();if(!s.length)return mesa.avisar('Selecione um objeto.');const o=s[0];for(let i=0;i<+l.value;i++)for(let j=0;j<+c.value;j++){if(!i&&!j)continue;await mesa.duplicar(o.id,j*(o.w+ +e.value),i*(o.h+ +e.value))}mesa.avisar('Pronto.')}<\/script>` },
  { id: 'contraste', nome: 'Contraste (acessibilidade)', desc: 'Confere se o texto selecionado é legível sobre o fundo da prancheta (WCAG).', ic: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>', html: `<button id="ir">Conferir texto selecionado</button><div id="r"></div>
<script>const L=h=>{const c=h.replace('#','').match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4));return .2126*c[0]+.7152*c[1]+.0722*c[2]};ir.onclick=async()=>{const s=(await mesa.selecao()).find(o=>o.tipo==='texto');if(!s)return mesa.avisar('Selecione um texto.');const f=await mesa.prancheta();const a=L(s.cor||'#000000'),b=L((f&&f.cor)||'#FFFFFF');const k=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);const g=s.tamanho>=24;r.innerHTML='<p class="big">'+k.toFixed(2)+':1</p><p>'+(k>=7?'Ótimo (AAA).':k>=4.5?'Bom (AA).':g&&k>=3?'Passa só para texto grande.':'Fraco: difícil de ler.')+'</p><p class="m">Texto '+(s.cor||'')+' sobre '+((f&&f.cor)||'#FFFFFF')+'.</p>'}<\/script>` },
  { id: 'padrao', nome: 'Padrões', desc: 'Cria padrões vetoriais (pontos, listras, xadrez, ondas) do tamanho da prancheta.', ic: '<circle cx="6" cy="6" r="1.5"/><circle cx="12" cy="6" r="1.5"/><circle cx="18" cy="6" r="1.5"/><circle cx="6" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18" cy="12" r="1.5"/><circle cx="6" cy="18" r="1.5"/><circle cx="12" cy="18" r="1.5"/><circle cx="18" cy="18" r="1.5"/>', html: `<label>Padrão <select id="p"><option value="pontos">Pontos</option><option value="listras">Listras</option><option value="xadrez">Xadrez</option><option value="ondas">Ondas</option></select></label><label>Tamanho <input id="t" type="number" value="40"></label><label>Cor <input id="c" type="color" value="#FF6A2B"></label><button id="ir">Criar</button>
<script>ir.onclick=async()=>{const f=await mesa.prancheta();const W=f?f.w:1080,H=f?f.h:1080,s=+t.value||40;let d='';if(p.value==='pontos')for(let y=s/2;y<H;y+=s)for(let x=s/2;x<W;x+=s)d+='<circle cx="'+x+'" cy="'+y+'" r="'+s/8+'"/>';if(p.value==='listras')for(let x=-H;x<W;x+=s)d+='<path d="M'+x+' '+H+'L'+(x+H)+' 0" stroke-width="'+s/4+'" stroke="'+c.value+'"/>';if(p.value==='xadrez')for(let y=0;y<H;y+=s)for(let x=(y/s%2)*s;x<W;x+=s*2)d+='<rect x="'+x+'" y="'+y+'" width="'+s+'" height="'+s+'"/>';if(p.value==='ondas')for(let y=s;y<H;y+=s){let q='M0 '+y;for(let x=0;x<W;x+=s)q+=' q'+s/2+' '+(-s/3)+' '+s+' 0';d+='<path d="'+q+'" fill="none" stroke="'+c.value+'" stroke-width="'+s/10+'"/>'}const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" fill="'+c.value+'">'+d+'</svg>';await mesa.criar([{tipo:'svg',svg,x:f?f.x:0,y:f?f.y:0,w:W,nome:'Padrão '+p.value}]);mesa.avisar('Padrão criado.')}<\/script>` }
];
function fxPluginsInstalados() { const e = fxEstilos(); return (e.plugins || []); }
function fxPluginsMenu(bt) {
  fxMenuFecha(); const d = document.createElement('div'); d.id = 'fxmenu'; d.className = 'plugs';
  const inst = fxPluginsInstalados(); const todos = FX_PLUGINS.concat(inst.map(p => ({ ...p, meu: true })));
  d.innerHTML = `<div class="fsec">Plugins</div>${todos.map(p => `<button data-plg="${esc(p.id)}">${fxi(p.ic || '<path d="M14 4h6v6M20 4l-8 8M10 4H4v16h16v-6"/>')}<span><b>${esc(p.nome)}</b><small>${esc(p.desc || (p.meu ? 'Instalado por você' : ''))}</small></span>${p.meu ? `<i data-plg-x="${esc(p.id)}" title="Desinstalar">×</i>` : ''}</button>`).join('')}<hr><button data-plg-novo>${fxi('<path d="M12 5v14M5 12h14"/>')}<span><b>Instalar plugin</b><small>Por link (.html) ou colando o código</small></span></button>`;
  document.body.appendChild(d); fxPosiciona(d, bt.getBoundingClientRect(), true);
  d.querySelectorAll('[data-plg]').forEach(b => b.onclick = e => { if (e.target.closest('[data-plg-x]')) { const id = e.target.closest('[data-plg-x]').dataset.plgX; fxMenuFecha(); return fxEstilosSalva(dd => { dd.plugins = (dd.plugins || []).filter(p => p.id !== id); }); } fxMenuFecha(); fxPluginAbre(todos.find(p => p.id === b.dataset.plg)); });
  d.querySelector('[data-plg-novo]').onclick = () => { fxMenuFecha(); fxPluginInstala(); };
}
function fxPluginInstala() {
  modal(`<h2>Instalar plugin</h2><p class="sub">Um plugin é uma página HTML com JavaScript que usa o objeto <code>mesa</code> para ler a seleção e criar coisas na tela. Ele roda isolado, sem acesso à sua conta.</p>
  <label class="f"><span>Nome</span><input class="in" name="nome" placeholder="Meu plugin" required></label><label class="f"><span>Link do arquivo .html (opcional)</span><input class="in" name="url" placeholder="https://..."></label><label class="f"><span>Ou cole o código</span><textarea class="in" name="cod" rows="6" placeholder="<button id=ir>Criar</button><script>ir.onclick=()=>mesa.criar([{tipo:'retangulo',w:200,h:200,cor:'#FF6A2B'}])</script>"></textarea></label>
  <details class="api"><summary>O que o plugin pode usar</summary><pre>mesa.selecao()          lista do que está selecionado
mesa.prancheta()        prancheta da seleção (x, y, w, h, cor)
mesa.criar([{tipo, x, y, w, h, cor, texto, tamanho, fonte, svg, src, nome}])
   tipo: retangulo, elipse, texto, svg, imagem
mesa.alterar(id, {x, y, w, h, cor, texto, opacidade, nome})
mesa.duplicar(id, dx, dy)    mesa.apagar(id)
mesa.imagem(id)         imagem selecionada em dataURL
mesa.salvarCor(nome, hex)    mesa.avisar(texto)    mesa.fechar()</pre></details>
  <div class="acts"><button class="btn" data-x>Cancelar</button><button class="btn pri">Instalar</button></div>`, async d => {
    let html = (d.cod || '').trim(); if (!html && d.url) { try { html = await (await fetch(d.url)).text(); } catch (e) { return toast('Não consegui baixar esse link.'); } }
    if (!html) return toast('Cole o código ou um link.'); if (html.length > 200000) return toast('Plugin grande demais.');
    fecha(); const p = { id: 'u' + Date.now(), nome: d.nome || 'Plugin', html, origem: d.url || '' }; fxEstilosSalva(dd => { dd.plugins = (dd.plugins || []).concat(p); }); toast('Plugin instalado. Ele aparece no menu Plugins.'); fxPluginAbre(p);
  });
}
const FX_PLG_CSS = `<style>*{box-sizing:border-box}body{margin:0;padding:14px;font:13px/1.45 Geist,Inter,system-ui,sans-serif;background:#141414;color:#EDEDED}label{display:flex;flex-direction:column;gap:5px;margin:0 0 10px;font-size:12px;color:#9A9A9A}input,select,textarea{height:32px;border:1px solid #2A2A2A;background:#0E0E0E;color:#EDEDED;border-radius:8px;padding:0 10px;font:13px inherit;outline:none}input[type=color]{padding:2px;width:48px}input:focus,select:focus{border-color:#FF6A2B}button{height:34px;width:100%;border:0;border-radius:99px;background:#F2F2F2;color:#111;font:600 13px inherit;cursor:pointer;margin:4px 0 8px}button:hover{background:#fff}p{margin:0 0 10px;color:#BDBDBD}.m{font-size:12px;color:#8A8A8A}.big{font-size:28px;font-weight:600;color:#fff;margin:8px 0 2px}#sw{display:flex;gap:4px;margin:6px 0}#sw i{flex:1;height:34px;border-radius:6px}</style>`;
const FX_PLG_API = `<script>(()=>{let n=0;const esp={};addEventListener('message',e=>{const d=e.data||{};if(d.mesaResp&&esp[d.id]){esp[d.id](d.r);delete esp[d.id]}});const chama=(f,...a)=>new Promise(ok=>{const id=++n;esp[id]=ok;parent.postMessage({mesa:f,id,a},'*')});window.mesa={selecao:()=>chama('selecao'),prancheta:()=>chama('prancheta'),criar:l=>chama('criar',l),alterar:(i,p)=>chama('alterar',i,p),duplicar:(i,x,y)=>chama('duplicar',i,x,y),apagar:i=>chama('apagar',i),imagem:i=>chama('imagem',i),salvarCor:(nm,h)=>chama('salvarCor',nm,h),avisar:t=>chama('avisar',t),fechar:()=>chama('fechar')}})()<\/script>`;
function fxPluginAbre(p) {
  let pn = $('#plgpn'); if (pn) pn.remove();
  pn = document.createElement('div'); pn.id = 'plgpn'; pn.innerHTML = `<div class="plg-h">${fxi(p.ic || '<path d="M14 4h6v6M20 4l-8 8"/>')}<b>${esc(p.nome)}</b><button title="Fechar">${fxi('<path d="M6 6l12 12M18 6 6 18"/>')}</button></div><iframe sandbox="allow-scripts allow-forms" referrerpolicy="no-referrer"></iframe>`;
  $('#fxstage').appendChild(pn); const fr = pn.querySelector('iframe'); fr.srcdoc = `<!doctype html><html><head><meta charset="utf-8">${FX_PLG_CSS}${FX_PLG_API}</head><body>${p.html}</body></html>`;
  const fecharP = () => { window.removeEventListener('message', ouve); pn.remove(); };
  pn.querySelector('.plg-h button').onclick = fecharP;
  // arrastar o painel pelo topo
  const h = pn.querySelector('.plg-h'); h.onpointerdown = e => { if (e.target.closest('button')) return; const r = pn.getBoundingClientRect(), s = $('#fxstage').getBoundingClientRect(); const dx = e.clientX - r.left, dy = e.clientY - r.top; const mv = ev => { pn.style.left = Math.max(0, Math.min(s.width - r.width, ev.clientX - s.left - dx)) + 'px'; pn.style.top = Math.max(0, Math.min(s.height - 40, ev.clientY - s.top - dy)) + 'px'; pn.style.right = 'auto'; }; const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); };
  const ouve = async e => {
    if (e.source !== fr.contentWindow || !e.data || !e.data.mesa) return; const { mesa: f, id, a } = e.data; let r = null;
    try { r = await fxPluginApi(f, a, fecharP); } catch (er) { toast('Plugin: ' + er.message); }
    if (fr.contentWindow) fr.contentWindow.postMessage({ mesaResp: true, id, r }, '*');
  };
  window.addEventListener('message', ouve);
}
const fxPid = o => o.__pid || (o.__pid = 'o' + Math.random().toString(36).slice(2, 9));
const fxPorPid = id => ED.canvas.getObjects().find(o => o.__pid === id);
function fxResumo(o) { const b = o.getBoundingRect(true, true); return { id: fxPid(o), tipo: o.isFrame ? 'prancheta' : { rect: 'retangulo', ellipse: 'elipse', textbox: 'texto', image: 'imagem', path: 'vetor', group: 'grupo', video: 'video' }[o.type] || o.type, nome: o.nome || '', x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height), cor: typeof o.fill === 'string' ? fxHex(o.fill).toUpperCase() : null, texto: o.text, tamanho: o.fontSize ? Math.round(o.fontSize * o.scaleY) : undefined, fonte: o.fontFamily }; }
async function fxPluginApi(f, a, fecharP) {
  const c = ED.canvas; const muda = () => { c.requestRenderAll(); fxMuda(); fxProps(); };
  if (f === 'selecao') return fxSelecao().map(fxResumo);
  if (f === 'prancheta') { const s = fxSelecao()[0]; const fr = s ? (s.isFrame ? s : fxFrameEm(s.getCenterPoint())) : fxFrameEm(fxCentroTela()) || fxFrames()[0]; return fr ? fxResumo(fr) : null; }
  if (f === 'avisar') return toast(String(a[0]).slice(0, 200));
  if (f === 'fechar') return fecharP();
  if (f === 'salvarCor') return fxEstilosSalva(d => d.cores.push({ nome: String(a[0]).slice(0, 40), v: a[1] }));
  if (f === 'imagem') { const o = fxPorPid(a[0]); if (!o || o.type !== 'image') return null; const el = o._element; const cv = document.createElement('canvas'); cv.width = el.width; cv.height = el.height; cv.getContext('2d').drawImage(el, 0, 0); return cv.toDataURL('image/png'); }
  if (f === 'apagar') { const o = fxPorPid(a[0]); if (o) { c.remove(o); muda(); } return true; }
  if (f === 'duplicar') { const o = fxPorPid(a[0]); if (!o) return null; return new Promise(ok => o.clone(cl => { cl.set({ left: o.left + (+a[1] || 0), top: o.top + (+a[2] || 0) }); c.add(cl); c.requestRenderAll(); ok(fxPid(cl)); }, FX_PROPS)); }
  if (f === 'alterar') { const o = fxPorPid(a[0]); const p = a[1] || {}; if (!o) return false; if (p.x != null) o.set('left', +p.x); if (p.y != null) o.set('top', +p.y); if (p.w) o.type === 'rect' || o.isFrame ? o.set('width', +p.w / o.scaleX) : o.scaleToWidth(+p.w); if (p.h && (o.type === 'rect' || o.isFrame)) o.set('height', +p.h / o.scaleY); if (p.cor) o.set('fill', p.cor); if (p.texto != null && o.type === 'textbox') o.set('text', String(p.texto)); if (p.opacidade != null) o.set('opacity', +p.opacidade); if (p.nome) o.nome = String(p.nome); o.setCoords(); muda(); return true; }
  if (f === 'criar') {
    const ids = []; const centro = fxCentroTela();
    for (const it of (a[0] || []).slice(0, 2000)) {
      const x = it.x ?? centro.x - (it.w || 200) / 2, y = it.y ?? centro.y - (it.h || 200) / 2; let o = null;
      if (it.tipo === 'retangulo') o = new fabric.Rect({ left: x, top: y, width: it.w || 200, height: it.h || 200, fill: it.cor || '#D9D9D9', strokeWidth: 0, rx: it.raio || 0, ry: it.raio || 0, nome: it.nome || 'Retângulo' });
      if (it.tipo === 'elipse') o = new fabric.Ellipse({ left: x, top: y, rx: (it.w || 200) / 2, ry: (it.h || it.w || 200) / 2, fill: it.cor || '#D9D9D9', strokeWidth: 0, nome: it.nome || 'Elipse' });
      if (it.tipo === 'texto') { o = new fabric.Textbox(String(it.texto || 'Texto'), { left: x, top: y, width: it.w || 600, fontSize: it.tamanho || 40, fontFamily: it.fonte || 'Geist', fill: it.cor || fxCorTexto({ x, y }), nome: it.nome || 'Texto' }); if (it.fonte) fxCarregaFonte(it.fonte).then(() => { o.initDimensions(); c.requestRenderAll(); }); }
      if (it.tipo === 'svg' && it.svg) o = await new Promise(ok => fabric.loadSVGFromString(String(it.svg), (os, op) => { const g = fabric.util.groupSVGElements(os, op); if (it.w) g.scaleToWidth(it.w); g.set({ left: it.x ?? centro.x - g.getScaledWidth() / 2, top: it.y ?? centro.y - g.getScaledHeight() / 2, nome: it.nome || 'SVG' }); ok(g); }));
      if (it.tipo === 'imagem' && it.src) o = await new Promise(ok => fabric.Image.fromURL(String(it.src), im => { if (it.w) im.scaleToWidth(it.w); im.set({ left: x, top: y, nome: it.nome || 'Imagem', ajustes: {} }); ok(im); }, { crossOrigin: 'anonymous' }));
      if (o) { ED.restaurando = true; c.add(o); ED.restaurando = false; ids.push(fxPid(o)); }
    }
    if (ids.length) { const ult = fxPorPid(ids[ids.length - 1]); if (ult) c.setActiveObject(ult); muda(); }
    return ids;
  }
  throw new Error('função desconhecida: ' + f);
}
