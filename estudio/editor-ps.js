/* Mesa Criativa · Canvas no jeito do Photoshop: barra de menus, barra de opções, ferramentas em grupos
   (com os mesmos atalhos), painéis modulares (arrastar, juntar em abas, empilhar, flutuar) e ferramentas de seleção. */

/* ---------- ferramentas novas ---------- */
FERR.push(
  ['mrect', 'M', 'Letreiro retangular', '<rect x="4" y="5" width="16" height="14" rx="1" stroke-dasharray="3 2.5"/>'],
  ['mel', 'M', 'Letreiro elíptico', '<ellipse cx="12" cy="12" rx="8.5" ry="7" stroke-dasharray="3 2.5"/>'],
  ['laco', 'L', 'Laço', '<path d="M7 17c-3-1-4-4-3-7 1.5-4 7-6 11-4s5 6 2 9c-2 2-6 2-8 1"/><path d="M7 17c0 2 1 3 3 4"/>'],
  ['lacop', 'L', 'Laço poligonal', '<path d="M5 18 4 8l7-4 9 5-3 8-7 1z" stroke-dasharray="3 2"/>'],
  ['objsel', 'W', 'Seleção de objeto (IA)', '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><circle cx="12" cy="12" r="3.5"/>'],
  ['degrade', 'G', 'Degradê', '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M11 5v14" opacity=".5"/><path d="M15 5v14" opacity=".25"/>'],
  ['balde', 'G', 'Lata de tinta', '<path d="m5 11 7-7 7 7-7 7z"/><path d="M5 11h14M20 16s1.5 2 1.5 3a1.5 1.5 0 0 1-3 0c0-1 1.5-3 1.5-3z"/>'],
  ['regua', 'I', 'Régua (medir)', '<path d="M3 17 17 3l4 4L7 21z"/><path d="m7 13 2 2M10 10l1.5 1.5M13 7l2 2"/>']
);
const FX_SELF = ['mrect', 'mel', 'laco', 'lacop', 'objsel', 'degrade', 'balde', 'regua'];
const PS_GRUPOS = [['select', 'frame'], ['mrect', 'mel'], ['laco', 'lacop'], ['objsel', 'wand'], ['crop'], ['eyedrop', 'regua'], ['heal', 'iarem'], ['pixbrush', 'brush'], ['clone'], ['eraser'], ['degrade', 'balde'], ['blurb'], ['dodge'], '|', ['pen', 'direct'], ['text'], ['rect', 'ellipse', 'poly', 'line'], ['image'], '|', ['hand'], ['zoom']];
const PS_TECLA = { select: 'V', frame: 'V', mrect: 'M', mel: 'M', laco: 'L', lacop: 'L', objsel: 'W', wand: 'W', crop: 'C', eyedrop: 'I', regua: 'I', heal: 'J', iarem: 'J', pixbrush: 'B', brush: 'B', clone: 'S', eraser: 'E', degrade: 'G', balde: 'G', blurb: '', dodge: 'O', pen: 'P', direct: 'A', text: 'T', rect: 'U', ellipse: 'U', poly: 'U', line: 'U', image: 'K', hand: 'H', zoom: 'Z' };
const psF = id => FERR.find(f => f !== '|' && f[0] === id) || [id, '', id, ''];
let PS_GRUPO_ATUAL = {};
let PS_2COL = (() => { try { return !!localStorage.getItem('mesa-tools2'); } catch (e) { return false; } })();

/* ---------- painéis ---------- */
const PS_PAINEIS = {
  cor: { t: 'Cor', ic: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor"/>' },
  amostras: { t: 'Amostras', ic: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>' },
  propriedades: { t: 'Propriedades', ic: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>' },
  ajustes: { t: 'Ajustes', ic: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M12 7l6 0M12 12h8M12 17h6"/>' },
  caractere: { t: 'Caractere', ic: '<path d="M4 20 10 4l6 16M6.5 14h7M17 10h3v10"/>' },
  camadas: { t: 'Camadas', ic: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>' },
  paginas: { t: 'Páginas', ic: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/>' },
  historico: { t: 'Histórico', ic: '<path d="M4 12a8 8 0 1 0 2.3-5.7L4 8.6M4 4v4.6h4.6"/><path d="M12 8v4l3 2"/>' },
  navegador: { t: 'Navegador', ic: '<rect x="3" y="5" width="18" height="14" rx="2"/><rect x="8" y="9" width="7" height="6" rx="1"/>' },
  icones: { t: 'Ícones', ic: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>' },
  comentarios: { t: 'Comentários', ic: '<path d="M4 5h16v11H9l-5 4z"/>' },
  google: { t: 'IA Google', ic: '<path d="M12 2.5l1.6 4.4 4.4 1.6-4.4 1.6L12 14.5l-1.6-4.4L6 8.5l4.4-1.6z"/><path d="M18 14l.8 2.2 2.2.8-2.2.8L18 20l-.8-2.2-2.2-.8 2.2-.8z"/>' },
  figma: { t: 'Figma', ic: '<path d="M9 3h3v6H9a3 3 0 0 1 0-6zM12 3h3a3 3 0 0 1 0 6h-3zM9 9h3v6H9a3 3 0 0 1 0-6zM12 12a3 3 0 1 1 6 0 3 3 0 0 1-6 0zM9 15h3v3a3 3 0 1 1-3-3z"/>' }
};
const PS_LAYOUT_PADRAO = { larg: 312, grupos: [{ abas: ['cor', 'amostras'], ativa: 'cor', f: .55 }, { abas: ['propriedades', 'ajustes', 'caractere'], ativa: 'propriedades', f: 1.6 }, { abas: ['camadas', 'paginas', 'historico'], ativa: 'camadas', f: 1.2 }], flut: [] };
const PS_ESPACOS = {
  'Essenciais': PS_LAYOUT_PADRAO,
  'Pintura': { larg: 300, grupos: [{ abas: ['cor', 'amostras'], ativa: 'cor', f: .8 }, { abas: ['ajustes', 'propriedades'], ativa: 'ajustes', f: 1.4 }, { abas: ['camadas', 'historico', 'navegador'], ativa: 'camadas', f: 1 }], flut: [] },
  'Design': { larg: 312, grupos: [{ abas: ['propriedades', 'caractere'], ativa: 'propriedades', f: 1.8 }, { abas: ['camadas', 'paginas', 'icones'], ativa: 'camadas', f: 1.2 }, { abas: ['amostras', 'cor'], ativa: 'amostras', f: .5 }], flut: [] },
  'Revisão com cliente': { larg: 320, grupos: [{ abas: ['comentarios'], ativa: 'comentarios', f: 1.3 }, { abas: ['camadas', 'paginas'], ativa: 'camadas', f: 1 }], flut: [] },
  'IA e importação': { larg: 330, grupos: [{ abas: ['google', 'figma'], ativa: 'google', f: 1.4 }, { abas: ['camadas', 'propriedades'], ativa: 'camadas', f: 1 }], flut: [] }
};
let PSL = null;
const psCarregaLayout = () => { try { PSL = JSON.parse(localStorage.getItem('mesa-ws')) || null; } catch (e) { } if (!PSL || !PSL.grupos) PSL = JSON.parse(JSON.stringify(PS_LAYOUT_PADRAO)); };
const psGrava = () => { try { localStorage.setItem('mesa-ws', JSON.stringify(PSL)); } catch (e) { } };
const psVisivel = id => !!PSL && (PSL.grupos.some(g => g.abas.includes(id) && g.ativa === id && !g.min) || PSL.flut.some(g => g.abas.includes(id) && g.ativa === id));
const psAberto = id => !!PSL && (PSL.grupos.some(g => g.abas.includes(id)) || PSL.flut.some(g => g.abas.includes(id)));

/* ---------- tela ---------- */
VIEWS.tela = () => {
  const c = item(S.id); if (!c) return `<div class="empty">Design não encontrado. <a href="#/canvas">Voltar</a></div>`;
  const corpo = id => ({ propriedades: '<div id="fxprops" class="fx-right"></div>', camadas: '<div id="fxlayers" class="fx-layers"></div>', paginas: '<div id="fxpages" class="fx-pages"></div>', icones: '<div id="fxicones" class="fx-icones"></div>', comentarios: '<div id="pscm"></div>' })[id] || `<div id="ps-${id}"></div>`;
  return `<div class="fx ps" id="fx">
  <div class="ps-mb" id="psmb"><a class="ps-logo" href="#/canvas" title="Voltar para a Mesa">${LOGO(17, '#F2F2F2')}</a><nav id="psmenus"></nav><span style="flex:1"></span>
    <button class="ps-mbb" data-fx="comentarios" title="Comentários">${fxi('<path d="M4 5h16v11H9l-5 4z"/>')}<i class="bdg" id="cmn" hidden></i></button>
    <button class="ps-mbb" data-fx="plugins" title="Plugins">${fxi('<path d="M9 3h6v4a2 2 0 1 0 4 0h2v6h-2a2 2 0 1 0 0 4h2v4H3v-4h2a2 2 0 1 0 0-4H3V7h6z"/>')}</button>
    <button class="btn sm" data-fx="compartilhar">${fxi('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>')}Compartilhar</button>
    <button class="btn pri sm" data-fx="exportar">${ic('down')}Exportar</button></div>
  <div class="ps-ob" id="psob"></div>
  <div class="ps-body">
    <div class="ps-tools" id="pstools"></div>
    <div class="ps-centro"><div class="ps-doc"><span class="ps-doct"><input class="fx-nome" id="fxnome" value="${esc(c.titulo)}"><span class="ps-docz">@ <b id="zlbl">100%</b></span><span class="saved" id="saved">Salvo</span><a class="ps-docx" href="#/canvas" title="Fechar o arquivo (volta para a lista)">${fxi('<path d="M6 6l12 12M18 6 6 18"/>')}</a></span></div>
      <div class="fx-stage" id="fxstage"><canvas id="fxc"></canvas><div class="fx-load" id="fxload">Abrindo o editor...</div><div class="fx-dica" id="fxdica"></div><div class="fx-tip" id="fxtip"></div></div></div>
    <div class="ps-dock" id="psdock"><div class="ps-dockr" id="psdockr" title="Arraste para mudar a largura"></div></div>
  </div>
  <div id="psarm" hidden>${Object.keys(PS_PAINEIS).map(id => `<div class="ps-pb" data-pb="${id}">${corpo(id)}</div>`).join('')}</div>
  <input type="file" id="fxfile" accept="image/*,video/*,.svg" multiple hidden><input type="file" id="fxabrir" accept=".mesa,.psd,.psb,.svg,image/*,video/*" hidden></div>`;
};

/* ---------- montagem ---------- */
function psMonta() {
  psCarregaLayout(); ED.corFundo = ED.corFundo || '#FFFFFF'; ED.nomes = new Map(); ED.hist.forEach(j => ED.nomes.set(j, 'Abrir'));
  $$('[data-fx=comentarios]').forEach(b => b.onclick = () => psAlterna('comentarios'));
  psMenus(); psFerramentas(); psDock(); psOpcoes();
  const r = $('#psdockr'); r.onpointerdown = e => { e.preventDefault(); const x0 = e.clientX, w0 = PSL.larg; const mv = ev => { PSL.larg = Math.max(220, Math.min(520, w0 - (ev.clientX - x0))); $('#psdock').style.width = PSL.larg + 'px'; ED.onResize && ED.onResize(); }; const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); psGrava(); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); };
}

/* ---------- barra de menus ---------- */
const psK = s => `<kbd>${s}</kbd>`;
function psMenuDef() {
  const at = ED && ED.canvas.getActiveObject(); const img = at && at.type === 'image';
  const filt = (k, n) => ({ t: n, a: () => psFiltro(k), d: !img });
  return [
    ['Arquivo', [{ t: 'Novo design...', a: () => ir('canvas') }, { t: 'Abrir...', k: '⌘O', a: () => $('#fxabrir').click() }, { t: 'Importar do Figma...', a: () => psMostra('figma') }, { t: 'Inserir imagem ou vídeo...', k: '⇧⌘K', a: () => $('#fxfile').click() }, '-', { t: 'Salvar', k: '⌘S', a: () => { fxSalvaAgora(); toast('Salvo.'); } }, { t: 'Salvar no computador (.mesa)', k: '⇧⌘S', a: fxSalvaArquivo }, '-',
      { t: 'Exportar', sub: [{ t: 'Exportar como...', k: '⌥⇧⌘W', a: () => fxExportar() }, '-', ...[['png', 'PNG'], ['jpeg', 'JPG'], ['svg', 'SVG'], ['pdf', 'PDF'], ['pdfv', 'PDF vetorial'], ['ai', 'AI (Illustrator)'], ['psd', 'PSD com camadas']].map(([f, n]) => ({ t: n, a: () => psExportaRapido(f) }))] },
      { t: 'Compartilhar link...', a: fxCompartilhar }, '-', { t: 'Voltar para a Mesa', a: () => ir('canvas') }]],
    ['Editar', [{ t: 'Desfazer', k: '⌘Z', a: () => fxVolta(false) }, { t: 'Refazer', k: '⇧⌘Z', a: () => fxVolta(true) }, '-', { t: 'Recortar', k: '⌘X', a: () => at && at.clone(cl => { ED.clip = cl; fxAcao('apagar'); }, FX_PROPS), d: !at }, { t: 'Copiar', k: '⌘C', a: () => at && at.clone(cl => ED.clip = cl, FX_PROPS), d: !at }, { t: 'Colar', k: '⌘V', a: () => ED.clip && fxCola(), d: !ED.clip }, { t: 'Duplicar', k: '⌘J', a: () => fxAcao('duplicar'), d: !at }, { t: 'Apagar', k: '⌫', a: () => fxAcao('apagar'), d: !at }, '-',
      { t: 'Preencher com a cor de frente', k: '⌥⌫', a: () => psPreenche(ED.cor) }, { t: 'Preencher com a cor de fundo', k: '⌘⌫', a: () => psPreenche(ED.corFundo) }, { t: 'Contornar...', a: psContornar, d: !at }, '-',
      { t: 'Transformação livre', k: '⌘T', a: () => { fxFerramenta('select'); toast('Arraste as alças. Shift mantém a proporção. ⌥ escala pelo centro.'); }, d: !at },
      { t: 'Transformar', d: !at, sub: [{ t: 'Girar 180°', a: () => psGira(180) }, { t: 'Girar 90° no sentido horário', a: () => psGira(90) }, { t: 'Girar 90° no sentido anti-horário', a: () => psGira(-90) }, '-', { t: 'Espelhar na horizontal', k: '⇧H', a: () => fxAcao('virarH') }, { t: 'Espelhar na vertical', k: '⇧V', a: () => fxAcao('virarV') }] }, '-',
      { t: 'Atalhos do teclado...', k: '⌥⇧⌘K', a: psAtalhos }]],
    ['Imagem', [{ t: 'Ajustes', d: !img, sub: [{ t: 'Brilho/Contraste...', a: () => psMostra('ajustes') }, { t: 'Exposição...', a: () => psMostra('ajustes') }, { t: 'Matiz/Saturação...', k: '⌘U', a: () => psMostra('ajustes') }, { t: 'Vibração...', a: () => psMostra('ajustes') }, { t: 'Temperatura...', a: () => psMostra('ajustes') }, '-', { t: 'Preto e branco', k: '⌥⇧⌘B', a: () => psFiltro('pb') }, { t: 'Inverter', k: '⌘I', a: () => psFiltro('inverter') }, { t: 'Dessaturar', k: '⇧⌘U', a: () => psFiltro('pb') }, { t: 'Sépia', a: () => psFiltro('sepia') }] },
      '-', { t: 'Tamanho da prancheta...', k: '⌥⌘C', a: psTamPrancheta }, { t: 'Recortar', k: 'C', a: () => fxFerramenta('crop'), d: !img }, { t: 'Aplicar ajustes nos pixels', a: () => fxAcao('achatar'), d: !img }, '-', { t: 'Remover fundo (IA)', a: () => fxAcao('iaFundo'), d: !img }, { t: 'Remover fundo de cor lisa', a: () => fxAcao('semFundo'), d: !img }, { t: 'Vetorizar imagem...', a: () => fxAcao('vetorizar'), d: !img }]],
    ['Camada', [{ t: 'Nova', sub: [{ t: 'Prancheta', a: () => fxFerramenta('frame') }, { t: 'Retângulo', a: () => psNovaForma('rect') }, { t: 'Elipse', a: () => psNovaForma('ellipse') }, { t: 'Texto', a: () => psNovaForma('text') }] }, { t: 'Duplicar camada', k: '⌘J', a: () => fxAcao('duplicar'), d: !at }, { t: 'Apagar camada', a: () => fxAcao('apagar'), d: !at }, { t: 'Renomear camada...', a: () => fxRenomeia(at), d: !at || at.type === 'activeSelection' }, '-',
      { t: 'Agrupar camadas', k: '⌘G', a: () => fxAcao('agrupar') }, { t: 'Desagrupar camadas', k: '⇧⌘G', a: () => fxAcao('desagrupar') }, { t: 'Envolver em prancheta', k: '⌥⌘G', a: () => fxAcao('envolver'), d: !at }, '-',
      { t: 'Organizar', d: !at, sub: [{ t: 'Trazer para a frente', k: '⇧⌘]', a: () => fxAcao('frente') }, { t: 'Avançar', k: '⌘]', a: () => fxAcao('subir') }, { t: 'Recuar', k: '⌘[', a: () => fxAcao('descer') }, { t: 'Enviar para trás', k: '⇧⌘[', a: () => fxAcao('fundo') }] },
      { t: 'Alinhar', d: !at, sub: [['al-esq', 'Bordas esquerdas'], ['al-cen', 'Centros horizontais'], ['al-dir', 'Bordas direitas'], ['al-top', 'Bordas superiores'], ['al-mei', 'Centros verticais'], ['al-bai', 'Bordas inferiores']].map(([a, t]) => ({ t, a: () => fxAcao(a) })) },
      { t: 'Distribuir', d: !at, sub: [{ t: 'Na horizontal', a: () => fxAcao('dist-h') }, { t: 'Na vertical', a: () => fxAcao('dist-v') }] },
      { t: 'Combinar formas', d: !at, sub: [['unir', 'Unir', '⌘8'], ['subtrair', 'Subtrair'], ['intersecao', 'Interseção'], ['excluir', 'Excluir sobreposição'], ['dividir', 'Dividir']].map(([a, t, k]) => ({ t, k, a: () => fxAcao(a) })) }, '-',
      { t: 'Criar máscara de recorte', k: '⌘7', a: () => fxAcao('mascara') }, { t: 'Soltar máscara', k: '⌥⌘7', a: () => fxAcao('soltaMascara'), d: !at || !at.mascara }, { t: 'Converter em vetor', a: () => fxAcao('curvas'), d: !at }, { t: 'Rasterizar camada', a: psRasteriza, d: !at || at.type === 'image' }, '-',
      { t: 'Travar camada', k: '⌘2', a: () => fxAcao('travar'), d: !at }, { t: 'Ocultar camada', k: '⌘3', a: () => fxAcao('ocultar'), d: !at }, { t: 'Mostrar todas as camadas', k: '⌥⌘3', a: psMostraTodas }]],
    ['Texto', [{ t: 'Fonte...', a: () => { const b = $('[data-fonte]'); b ? b.click() : toast('Selecione um texto.'); }, d: !at || at.type !== 'textbox' }, { t: 'Converter em curvas', k: '⇧⌘O', a: () => fxAcao('curvas'), d: !at || at.type !== 'textbox' }, '-', { t: 'TUDO MAIÚSCULO', a: () => psTxt('tx-up') }, { t: 'tudo minúsculo', a: () => psTxt('tx-low') }, { t: 'Primeira Maiúscula', a: () => psTxt('tx-tit') }, '-', { t: 'Alinhar à esquerda', k: '⇧⌘L', a: () => psTxt('tx-left') }, { t: 'Centralizar', k: '⇧⌘C', a: () => psTxt('tx-center') }, { t: 'Alinhar à direita', k: '⇧⌘R', a: () => psTxt('tx-right') }, { t: 'Justificar', k: '⇧⌘J', a: () => psTxt('tx-just') }, '-', { t: 'Painel Caractere', a: () => psMostra('caractere') }]],
    ['Selecionar', [{ t: 'Tudo', k: '⌘A', a: psSelTudo }, { t: 'Desmarcar', k: '⌘D', a: psDesmarca }, { t: 'Inverter', k: '⇧⌘I', a: fxSelInverte, d: !ED.sel }, '-', { t: 'Assunto (IA)', a: () => fxAcao('iaAssunto'), d: !img }, { t: 'Por cor (varinha)', k: 'W', a: () => fxFerramenta('wand') }, '-', { t: 'Apagar o selecionado', k: '⌫', a: () => fxSelApaga(), d: !ED.sel }, { t: 'Manter só o selecionado', a: () => fxSelApaga(true), d: !ED.sel }, { t: 'Apagar e preencher com IA', a: fxIaApagaSelecao, d: !ED.sel }, { t: 'Seleção vira nova camada', k: '⌘J', a: psSelCamada, d: !ED.sel }]],
    ['Filtro', [filt('desfoque', 'Desfoque gaussiano'), filt('nitidez', 'Nitidez'), filt('ruido', 'Adicionar ruído'), filt('pixel', 'Pixelar'), '-', filt('vintage', 'Vintage'), filt('kodachrome', 'Kodachrome'), filt('polaroid', 'Polaroid'), filt('tecnicolor', 'Technicolor'), filt('sepia', 'Sépia'), '-', { t: 'Desfoque da camada (efeito)', a: () => psEfeito('desfoque'), d: !at }, { t: 'Sombra projetada (efeito)', a: () => psEfeito('sombra'), d: !at }, { t: 'Brilho externo (efeito)', a: () => psEfeito('brilho'), d: !at }]],
    ['IA', [{ t: 'Gerar imagem (Google)...', a: () => psGoogle('imagem') }, { t: 'Editar imagem com texto (Google)...', a: () => psGoogle('editar') }, { t: 'Gerar vídeo (Google)...', a: () => psGoogle('video') }, '-', { t: 'Remover com IA (pincel)', k: 'J', a: () => fxFerramenta('iarem') }, { t: 'Remover fundo', a: () => fxAcao('iaFundo'), d: !img }, { t: 'Selecionar assunto', a: () => fxAcao('iaAssunto'), d: !img }, '-', { t: 'Chave do Google...', a: () => psGoogle('chave') }]],
    ['Exibir', [{ t: 'Aproximar', k: '⌘+', a: () => fxZoom(1.25) }, { t: 'Afastar', k: '⌘−', a: () => fxZoom(.8) }, { t: 'Ajustar à tela', k: '⌘0', a: fxZoomFit }, { t: 'Pixels reais (100%)', k: '⌘1', a: fxZoom100 }, { t: 'Ver seleção', k: '⇧2', a: fxZoomSel }, '-',
      { t: (ED.reguas ? '✓ ' : '') + 'Réguas', k: '⌘R', a: () => { ED.reguas = !ED.reguas; fxReguasVisivel(); ED.canvas.requestRenderAll(); fxSalva(); } }, { t: (ED.verGuias ? '✓ ' : '') + 'Guias', k: '⌘;', a: () => { ED.verGuias = !ED.verGuias; ED.canvas.requestRenderAll(); } }, { t: (!ED.semGrade ? '✓ ' : '') + 'Grade de layout', k: '⌃G', a: () => { ED.semGrade = !ED.semGrade; ED.canvas.requestRenderAll(); } }, { t: (!ED.semEncaixe ? '✓ ' : '') + 'Encaixar', k: '⇧⌘;', a: () => { ED.semEncaixe = !ED.semEncaixe; toast(ED.semEncaixe ? 'Encaixe desligado.' : 'Encaixe ligado.'); } }, '-',
      { t: 'Nova guia...', a: psNovaGuia }, { t: 'Limpar guias', a: () => { ED.guiasFixas = []; fxSalva(); ED.canvas.requestRenderAll(); } }, '-', { t: 'Modo tela limpa', k: 'F', a: () => { ED.el.classList.toggle('sem-paineis'); setTimeout(ED.onResize, 0); } }]],
    ['Plugins', [...FX_PLUGINS.concat(fxPluginsInstalados()).map(p => ({ t: p.nome, a: () => fxPluginAbre(p) })), '-', { t: 'Instalar plugin...', a: fxPluginInstala }]],
    ['Janela', [{ t: 'Espaço de trabalho', sub: [...Object.keys(PS_ESPACOS).map(n => ({ t: n, a: () => psEspaco(n) })), '-', { t: 'Redefinir painéis', a: () => psEspaco('Essenciais') }] }, '-', ...Object.entries(PS_PAINEIS).map(([id, p]) => ({ t: (psAberto(id) ? '✓ ' : '') + p.t, a: () => psAlterna(id) }))]],
    ['Ajuda', [{ t: 'Atalhos do teclado', a: psAtalhos }, { t: 'Como compartilhar com o cliente', a: fxCompartilhar }]]
  ];
}
function psMenus() {
  const nav = $('#psmenus'); nav.innerHTML = psMenuDef().map(([n], i) => `<button class="ps-m" data-m="${i}">${n}</button>`).join('');
  let aberto = null;
  const abre = (i, bt) => { psMenuFecha(); aberto = i; bt.classList.add('on'); const def = psMenuDef()[i][1]; const d = psMenuLista(def); d.classList.add('ps-mn'); d.dataset.raiz = 1; document.body.appendChild(d); const r = bt.getBoundingClientRect(); d.style.left = r.left + 'px'; d.style.top = r.bottom + 'px'; };
  $$('.ps-m').forEach(b => { b.onpointerdown = e => { e.preventDefault(); if (aberto === +b.dataset.m) { psMenuFecha(); aberto = null; return; } abre(+b.dataset.m, b); }; b.onpointerenter = () => { if (aberto !== null && aberto !== +b.dataset.m) abre(+b.dataset.m, b); }; });
  window.psMenuFecha = () => { $$('.ps-mn').forEach(m => m.remove()); $$('.ps-m.on').forEach(b => b.classList.remove('on')); aberto = null; };
  if (!window.__psmd) { window.__psmd = true; document.addEventListener('pointerdown', e => { if (!e.target.closest('.ps-mn,.ps-m')) window.psMenuFecha && window.psMenuFecha(); }, true); }
}
function psMenuLista(def) {
  const d = document.createElement('div'); d.className = 'ps-mn';
  d.innerHTML = def.map((it, i) => it === '-' ? '<hr>' : `<button data-i="${i}" class="${it.d ? 'off' : ''} ${it.sub ? 'tem' : ''}"><span>${esc(it.t)}</span>${it.k ? psK(it.k) : ''}${it.sub ? '<em>›</em>' : ''}</button>`).join('');
  d.querySelectorAll('button').forEach(b => {
    const it = def[+b.dataset.i];
    b.onpointerenter = () => { d.querySelectorAll('.ps-mn').forEach(x => x.remove()); if (it.sub && !it.d) { const s = psMenuLista(it.sub); s.classList.add('ps-mn'); d.appendChild(s); const r = b.getBoundingClientRect(); s.style.position = 'fixed'; s.style.left = (r.right + 2 + 220 > innerWidth ? r.left - 222 : r.right + 2) + 'px'; s.style.top = Math.min(r.top - 5, innerHeight - s.offsetHeight - 8) + 'px'; } };
    b.onclick = e => { e.stopPropagation(); if (it.d || it.sub) return; window.psMenuFecha(); setTimeout(() => it.a && it.a(), 0); };
  });
  return d;
}

/* ---------- ferramentas (coluna) ---------- */
function psFerramentas() {
  const el = $('#pstools'); let h = '';
  PS_GRUPOS.forEach((g, gi) => { if (g === '|') { h += '<i class="sep"></i>'; return; } const id = PS_GRUPO_ATUAL[gi] || g[0]; const f = psF(id); h += `<button class="ps-t" data-g="${gi}" data-tool="${id}">${fxi(f[3])}${g.length > 1 ? '<i class="tri"></i>' : ''}</button>`; });
  h += `<div class="ps-cores"><button class="cf" id="pscf" title="Cor de frente (clique para escolher)"></button><button class="cb" id="pscb" title="Cor de fundo"></button><button class="cx" id="pscx" title="Trocar (X)">${fxi('<path d="M7 7h10l-3-3M17 17H7l3 3"/>')}</button><button class="cd" id="pscd" title="Padrão: preto e branco (D)"></button></div>`;
  el.innerHTML = `<button class="ps-col" id="pscol" title="${PS_2COL ? 'Uma coluna' : 'Duas colunas'}">${fxi(PS_2COL ? '<path d="m15 6-6 6 6 6"/>' : '<path d="m9 6 6 6-6 6"/><path d="m4 6 6 6-6 6" opacity=".5"/>')}</button>` + h; el.classList.toggle('dupla', PS_2COL); psCoresUI();
  $('#pscol').onclick = () => { PS_2COL = !PS_2COL; try { localStorage.setItem('mesa-tools2', PS_2COL ? '1' : ''); } catch (e) { } psFerramentas(); fxFerramenta(ED.tool, true); setTimeout(() => ED && ED.onResize(), 0); };
  $$('.ps-t').forEach(b => {
    const gi = +b.dataset.g, g = PS_GRUPOS[gi]; let t = null;
    b.onpointerdown = e => { if (g.length > 1) t = setTimeout(() => { t = null; psFlyout(b, gi); }, 320); };
    b.onpointerup = () => { if (t) { clearTimeout(t); t = null; const id = b.dataset.tool; id === 'image' ? $('#fxfile').click() : fxFerramenta(id); } };
    b.oncontextmenu = e => { e.preventDefault(); if (g.length > 1) psFlyout(b, gi); };
    b.onmouseenter = () => { const f = psF(b.dataset.tool); fxTip(b, `${f[2]}${PS_TECLA[f[0]] ? ` <kbd>${PS_TECLA[f[0]]}</kbd>` : ''}${g.length > 1 ? '<span class="tipg">Segure para ver o grupo</span>' : ''}`); };
    b.onmouseleave = () => fxTip(null);
  });
  const pick = (k) => { const i = document.createElement('input'); i.type = 'color'; i.value = fxHex(ED[k]); i.oninput = () => { ED[k] = i.value; psCoresUI(); if (ED.canvas.freeDrawingBrush) ED.canvas.freeDrawingBrush.color = ED.cor; }; i.click(); };
  $('#pscf').onclick = () => pick('cor'); $('#pscb').onclick = () => pick('corFundo');
  $('#pscx').onclick = psTrocaCores; $('#pscd').onclick = psCoresPadrao;
}
function psCoresUI() { const f = $('#pscf'), b = $('#pscb'); if (f) f.style.background = ED.cor; if (b) b.style.background = ED.corFundo; const pc = $('#ps-cor'); if (pc && psVisivel('cor') && !pc.contains(document.activeElement)) psPainelCor(); }
function psTrocaCores() { [ED.cor, ED.corFundo] = [ED.corFundo, ED.cor]; if (ED.canvas.freeDrawingBrush) ED.canvas.freeDrawingBrush.color = ED.cor; psCoresUI(); }
function psCoresPadrao() { ED.cor = '#000000'; ED.corFundo = '#FFFFFF'; psCoresUI(); }
function psFlyout(b, gi) {
  fxTip(null); $$('.ps-fly').forEach(x => x.remove()); const g = PS_GRUPOS[gi]; const d = document.createElement('div'); d.className = 'ps-fly';
  d.innerHTML = g.map(id => { const f = psF(id); return `<button data-id="${id}" class="${b.dataset.tool === id ? 'on' : ''}">${fxi(f[3])}<span>${f[2]}</span>${PS_TECLA[id] ? `<kbd>${PS_TECLA[id]}</kbd>` : ''}</button>`; }).join('');
  document.body.appendChild(d); const r = b.getBoundingClientRect(); d.style.left = (r.right + 6) + 'px'; d.style.top = Math.min(r.top, innerHeight - d.offsetHeight - 8) + 'px';
  d.querySelectorAll('button').forEach(x => x.onclick = () => { d.remove(); PS_GRUPO_ATUAL[gi] = x.dataset.id; x.dataset.id === 'image' ? $('#fxfile').click() : fxFerramenta(x.dataset.id); });
  setTimeout(() => document.addEventListener('pointerdown', function f(e) { if (!e.target.closest('.ps-fly')) { d.remove(); document.removeEventListener('pointerdown', f, true); } }, true), 0);
}
function psFerrUI(t) {
  const gi = PS_GRUPOS.findIndex(g => g !== '|' && g.includes(t));
  if (gi >= 0 && PS_GRUPO_ATUAL[gi] !== t) { PS_GRUPO_ATUAL[gi] = t; const b = $(`.ps-t[data-g="${gi}"]`); if (b) { b.dataset.tool = t; b.querySelector('svg').outerHTML = fxi(psF(t)[3]); } }
  $$('.ps-t').forEach(b => b.classList.toggle('on', b.dataset.tool === t));
  psOpcoes();
}
/* atalhos de ferramenta no padrão Adobe: a letra escolhe o grupo, Shift + letra passa para a próxima do grupo */
function psTecla(k, e) {
  const K = k.toUpperCase(); const ids = Object.keys(PS_TECLA).filter(id => PS_TECLA[id] === K); if (!ids.length) return false;
  const gi = PS_GRUPOS.findIndex(g => g !== '|' && g.includes(ids[0])); const g = PS_GRUPOS[gi]; const atual = PS_GRUPO_ATUAL[gi] || g[0];
  let alvo = atual; if (e.shiftKey) { const doGrupo = g.filter(id => PS_TECLA[id] === K); alvo = doGrupo[(doGrupo.indexOf(atual) + 1) % doGrupo.length] || doGrupo[0]; } else if (!ids.includes(atual)) alvo = ids[0];
  if (alvo === 'image') { $('#fxfile').click(); return true; }
  fxFerramenta(alvo); return true;
}

/* ---------- barra de opções ---------- */
function psOpcoes() {
  const el = $('#psob'); if (!el || !ED) return; const t = ED.tool, o = ED.opt, f = psF(t); const at = ED.canvas.getActiveObject();
  const num = (k, v, min, max, lbl, suf, passo) => `<label class="ob-n"><span>${lbl}</span><input type="number" data-obn="${k}" value="${v}" min="${min}" max="${max}" step="${passo || 1}">${suf ? `<em>${suf}</em>` : ''}</label>`;
  const rng = (k, v, min, max, lbl, suf) => `<label class="ob-r"><span>${lbl}</span><input type="range" data-obr="${k}" min="${min}" max="${max}" value="${v}"><b>${v}${suf || ''}</b></label>`;
  const bt = (a, tip, svg, on) => `<button class="ob-b ${on ? 'on' : ''}" data-oba="${a}" title="${tip}">${fxi(svg)}</button>`;
  const sep = '<i class="ob-s"></i>';
  let h = `<span class="ob-t">${fxi(f[3])}<b>${f[2]}</b></span>${sep}`;
  const modos = () => [['nova', 'Nova seleção', '<rect x="5" y="5" width="14" height="14" rx="1"/>'], ['soma', 'Adicionar (Shift)', '<rect x="3" y="3" width="11" height="11" rx="1"/><rect x="10" y="10" width="11" height="11" rx="1"/>'], ['tira', 'Subtrair (⌥)', '<rect x="3" y="3" width="11" height="11" rx="1"/><rect x="10" y="10" width="11" height="11" rx="1" stroke-dasharray="2 2"/>'], ['cruza', 'Interseção', '<rect x="3" y="3" width="11" height="11" rx="1" stroke-dasharray="2 2"/><rect x="10" y="10" width="11" height="11" rx="1" stroke-dasharray="2 2"/><rect x="10" y="10" width="4" height="4" fill="currentColor"/>']].map(([k, n, s]) => bt('modo:' + k, n, s, (o.selModo || 'nova') === k)).join('');
  const acoesSel = () => ED.sel ? `${sep}<button class="ob-x" data-oba="sel-apaga">Apagar</button><button class="ob-x" data-oba="sel-mantem">Manter só ela</button><button class="ob-x" data-oba="sel-inv">Inverter</button><button class="ob-x" data-oba="sel-camada">Virar camada</button><button class="ob-x ia" data-oba="sel-ia">Preencher com IA</button><button class="ob-x" data-oba="sel-limpa">Desmarcar</button>` : '';
  if (t === 'select') h += `<label class="ob-c"><input type="checkbox" checked disabled> Selecionar automaticamente</label><label class="ob-c"><input type="checkbox" data-obc="encaixe" ${!ED.semEncaixe ? 'checked' : ''}> Encaixar</label>${sep}` + [['al-esq', 'Alinhar à esquerda', '<path d="M4 3v18M8 7h12v4H8zM8 14h7v4H8z"/>'], ['al-cen', 'Centralizar na horizontal', '<path d="M12 3v18M6 7h12v4H6zM8.5 14h7v4h-7z"/>'], ['al-dir', 'Alinhar à direita', '<path d="M20 3v18M4 7h12v4H4zM9 14h7v4H9z"/>'], ['al-top', 'Alinhar ao topo', '<path d="M3 4h18M7 8h4v12H7zM14 8h4v7h-4z"/>'], ['al-mei', 'Centralizar na vertical', '<path d="M3 12h18M7 6h4v12H7zM14 8.5h4v7h-4z"/>'], ['al-bai', 'Alinhar embaixo', '<path d="M3 20h18M7 4h4v12H7zM14 9h4v7h-4z"/>'], ['dist-h', 'Distribuir na horizontal', '<path d="M4 4v16M20 4v16M9 8h6v8H9z"/>'], ['dist-v', 'Distribuir na vertical', '<path d="M4 4h16M4 20h16M8 9h8v6H8z"/>']].map(([a, n, s]) => bt('ac:' + a, n, s)).join('') + (at && !at.isFrame ? `${sep}<span class="ob-info">${Math.round(at.getScaledWidth())} × ${Math.round(at.getScaledHeight())} px</span>` : '');
  else if (t === 'mrect' || t === 'mel' || t === 'laco' || t === 'lacop') h += modos() + `${sep}${num('suave', o.suave || 0, 0, 200, 'Suavizar', 'px')}${t === 'mrect' || t === 'mel' ? `<label class="ob-n"><span>Estilo</span><select data-obs="proporcao"><option value="">Normal</option>${['1:1', '4:5', '16:9', '9:16', '3:2'].map(r => `<option ${o.proporcao === r ? 'selected' : ''}>${r}</option>`).join('')}</select></label>` : ''}${sep}<button class="ob-x ia" data-oba="assunto">Selecionar assunto</button>` + acoesSel();
  else if (t === 'wand') h += modos() + `${sep}${num('tol', o.tol, 0, 255, 'Tolerância')}<label class="ob-c"><input type="checkbox" data-obc="contiguo" ${o.contiguo ? 'checked' : ''}> Adjacente</label>${sep}<button class="ob-x ia" data-oba="assunto">Selecionar assunto</button>` + acoesSel();
  else if (t === 'objsel') h += `<span class="ob-info">Clique na imagem: a IA seleciona o assunto principal.</span>` + acoesSel();
  else if (FX_RASTER.includes(t) && t !== 'wand') h += rng('tam', o.tam, 2, 600, 'Tamanho', 'px') + (t === 'iarem' ? '' : rng('dureza', Math.round(o.dureza * 100), 0, 100, 'Dureza', '%') + rng('forca', o.forca, 1, 100, t === 'eraser' ? 'Força' : 'Opacidade', '%')) + (t === 'dodge' ? `${sep}<label class="ob-n"><span>Faixa</span><select data-obs="modoDodge"><option value="clarear" ${o.modoDodge === 'clarear' ? 'selected' : ''}>Clarear</option><option value="escurecer" ${o.modoDodge === 'escurecer' ? 'selected' : ''}>Escurecer</option></select></label>` : '') + (t === 'clone' ? `${sep}<span class="ob-info">${ED.cloneOrig ? 'Origem marcada' : '⌥ clique marca a origem'}</span>` : '') + (t === 'iarem' ? `${sep}<span class="ob-info">Pinte por cima do que quer tirar. Ao soltar, a IA preenche.</span>` : '');
  else if (t === 'brush') h += rng('pincel', ED.pincel || 6, 1, 120, 'Espessura', 'px') + `<label class="ob-n"><span>Cor</span><button class="ob-cor" data-obcor="cor" style="background:${ED.cor}"></button></label>`;
  else if (t === 'crop') h += `<label class="ob-n"><span>Proporção</span><select data-obs="ratio">${[['livre', 'Livre'], ['orig', 'Original'], ['1:1', '1:1 (quadrado)'], ['4:5', '4:5'], ['9:16', '9:16'], ['16:9', '16:9'], ['3:2', '3:2']].map(([k, n]) => `<option value="${k}" ${o.ratio === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>${ED.crop ? `${sep}<button class="ob-x" data-oba="crop-sai">Cancelar</button><button class="ob-x pri" data-oba="crop-ok">Recortar</button>` : `${sep}<span class="ob-info">Clique numa imagem.</span>`}`;
  else if (t === 'text') h += `<span class="ob-info">Clique na prancheta para escrever. Fonte, tamanho e cor ficam no painel Caractere.</span>${sep}<button class="ob-x" data-oba="painel:caractere">Abrir Caractere</button>`;
  else if (['rect', 'ellipse', 'poly', 'line'].includes(t)) h += `<label class="ob-n"><span>Preenchimento</span><button class="ob-cor" data-obcor="cor" style="background:${ED.cor}"></button></label><label class="ob-n"><span>Traço</span><button class="ob-cor" data-obcor="corFundo" style="background:${ED.corFundo}"></button></label>${num('traco', o.traco || 0, 0, 100, 'Espessura', 'px')}${t === 'poly' ? `${sep}${num('lados', o.lados, 3, 24, 'Pontas')}<label class="ob-c"><input type="checkbox" data-obc="estrela" ${o.estrela ? 'checked' : ''}> Estrela</label>${num('interno', o.interno, 10, 95, 'Raio interno', '%')}` : ''}${t === 'rect' ? num('raio', o.raio || 0, 0, 500, 'Cantos', 'px') : ''}`;
  else if (t === 'degrade') h += `<span class="ob-grad" style="background:linear-gradient(90deg,${ED.cor},${ED.corFundo})"></span><label class="ob-n"><span>Tipo</span><select data-obs="gradTipo"><option value="linear" ${o.gradTipo !== 'radial' ? 'selected' : ''}>Linear</option><option value="radial" ${o.gradTipo === 'radial' ? 'selected' : ''}>Radial</option></select></label>${sep}<span class="ob-info">Arraste sobre uma forma, texto, prancheta ou seleção. Usa a cor de frente e a de fundo.</span>`;
  else if (t === 'balde') h += `<label class="ob-n"><span>Cor</span><button class="ob-cor" data-obcor="cor" style="background:${ED.cor}"></button></label>${num('tol', o.tol, 0, 255, 'Tolerância')}<label class="ob-c"><input type="checkbox" data-obc="contiguo" ${o.contiguo ? 'checked' : ''}> Adjacente</label>${sep}<span class="ob-info">Clique numa forma, prancheta ou numa área da foto.</span>`;
  else if (t === 'regua') h += ED.regua ? `<span class="ob-info">X ${Math.round(ED.regua.x1)}  Y ${Math.round(ED.regua.y1)}   L ${Math.round(Math.abs(ED.regua.x2 - ED.regua.x1))}  A ${Math.round(Math.abs(ED.regua.y2 - ED.regua.y1))}   D ${Math.round(Math.hypot(ED.regua.x2 - ED.regua.x1, ED.regua.y2 - ED.regua.y1))} px   Ângulo ${(-Math.atan2(ED.regua.y2 - ED.regua.y1, ED.regua.x2 - ED.regua.x1) * 180 / Math.PI).toFixed(1)}°</span>${sep}<button class="ob-x" data-oba="regua-limpa">Limpar</button>` : '<span class="ob-info">Arraste para medir distância e ângulo.</span>';
  else if (t === 'pen') h += `<span class="ob-info">Clique cria pontos, arrastar cria curva, clique no primeiro ponto fecha. Enter termina.</span>`;
  else if (t === 'direct') h += `<button class="ob-x" data-oba="no:no-curva">Ponto em curva</button><button class="ob-x" data-oba="no:no-canto">Ponto em canto</button><button class="ob-x" data-oba="no:no-apaga">Apagar ponto</button><button class="ob-x" data-oba="no:no-abre">Abrir ou fechar</button>`;
  else if (t === 'hand' || t === 'zoom') h += `<button class="ob-x" data-oba="z100">100%</button><button class="ob-x" data-oba="zfit">Ajustar à tela</button><button class="ob-x" data-oba="zsel">Ver seleção</button>${t === 'zoom' ? `${sep}<span class="ob-info">Clique aproxima, ⌥ clique afasta.</span>` : ''}`;
  else if (t === 'frame') h += `<label class="ob-n"><span>Tamanho</span><select data-obs="presetFrame"><option value="">Escolha...</option>${FX_PRESETS.map((p, i) => `<option value="${i}">${p[0]} · ${p[1]}×${p[2]}</option>`).join('')}</select></label>${sep}<span class="ob-info">Ou arraste na área para desenhar uma prancheta.</span>`;
  else if (t === 'eyedrop') h += `<span class="ob-info">Clique em qualquer ponto para pegar a cor de frente.</span>`;
  el.innerHTML = h;
  const ok = () => { fxCursorPixel(); };
  el.querySelectorAll('[data-obn]').forEach(i => { i.onkeydown = e => e.stopPropagation(); i.onchange = () => { const k = i.dataset.obn; ED.opt[k] = +i.value; if (k === 'traco' || k === 'raio') { } ok(); }; });
  el.querySelectorAll('[data-obr]').forEach(i => i.oninput = () => { const k = i.dataset.obr, v = +i.value; i.nextElementSibling.textContent = v + (i.nextElementSibling.textContent.match(/[%px]+$/) || [''])[0]; if (k === 'pincel') { ED.pincel = v; if (ED.canvas.freeDrawingBrush) ED.canvas.freeDrawingBrush.width = v; } else ED.opt[k] = k === 'dureza' ? v / 100 : v; ok(); });
  el.querySelectorAll('[data-obc]').forEach(i => i.onchange = () => { const k = i.dataset.obc; if (k === 'encaixe') ED.semEncaixe = !i.checked; else ED.opt[k] = i.checked; });
  el.querySelectorAll('[data-obs]').forEach(s => { s.onkeydown = e => e.stopPropagation(); s.onchange = () => { const k = s.dataset.obs; if (k === 'presetFrame') { const p = FX_PRESETS[+s.value]; if (p) { const fs = fxFrames(); const x = fs.length ? Math.max(...fs.map(f => f.left + f.getScaledWidth())) + 80 : 0; const f = fxNovoFrame(p[0], x, fs.length ? fs[0].top : 0, p[1], p[2]); ED.canvas.add(f); f.sendToBack(); fxEnquadra(fxCaixa(f), true); ED.canvas.setActiveObject(f); fxFerramenta('select'); } return; } ED.opt[k] = s.value; if (k === 'ratio') fxCropProporcao(); }; });
  el.querySelectorAll('[data-obcor]').forEach(b => b.onclick = () => { const k = b.dataset.obcor; const i = document.createElement('input'); i.type = 'color'; i.value = fxHex(ED[k]); i.oninput = () => { ED[k] = i.value; b.style.background = i.value; psCoresUI(); if (ED.canvas.freeDrawingBrush) ED.canvas.freeDrawingBrush.color = ED.cor; }; i.click(); });
  el.querySelectorAll('[data-oba]').forEach(b => b.onclick = () => {
    const [a, v] = b.dataset.oba.split(':');
    if (a === 'modo') { ED.opt.selModo = v; return psOpcoes(); }
    if (a === 'ac') return fxAcao(v);
    if (a === 'painel') return psMostra(v);
    if (a === 'no') return fxNosAcao(v);
    ({ 'sel-apaga': () => fxSelApaga(), 'sel-mantem': () => fxSelApaga(true), 'sel-inv': fxSelInverte, 'sel-camada': psSelCamada, 'sel-ia': fxIaApagaSelecao, 'sel-limpa': psDesmarca, 'assunto': () => { const im = fxPixAlvo(ED.mouse || fxCentroTela()) || (at && at.type === 'image' ? at : null) || ED.canvas.getObjects().find(o => o.type === 'image'); im ? fxIaAssunto(im) : toast('Não há imagem para selecionar.'); }, 'crop-sai': () => fxCropSai(false), 'crop-ok': fxCropAplica, 'regua-limpa': () => { ED.regua = null; ED.canvas.requestRenderAll(); psOpcoes(); }, z100: fxZoom100, zfit: fxZoomFit, zsel: fxZoomSel })[a]();
    psOpcoes();
  });
}

/* ---------- dock de painéis ---------- */
function psDock() {
  const dock = $('#psdock'); dock.style.width = PSL.larg + 'px';
  // devolve os corpos ao armazém antes de desmontar os grupos (senão eles somem junto)
  $$('.ps-pb').forEach(pb => $('#psarm').appendChild(pb));
  dock.querySelectorAll('.ps-g').forEach(g => g.remove()); $$('.ps-fw').forEach(w => w.remove());
  PSL.grupos = PSL.grupos.filter(g => g.abas.length);
  PSL.grupos.forEach((g, gi) => dock.appendChild(psGrupoEl(g, gi, false)));
  PSL.flut.forEach((g, fi) => { const w = psGrupoEl(g, fi, true); w.classList.add('ps-fw'); w.style.left = g.x + 'px'; w.style.top = g.y + 'px'; w.style.width = g.w + 'px'; w.style.height = g.h + 'px'; ED.el.appendChild(w); });
  psAtualizaVisiveis(); setTimeout(() => ED && ED.onResize && ED.onResize(), 0);
}
function psGrupoEl(g, idx, flut) {
  if (!g.abas.includes(g.ativa)) g.ativa = g.abas[0];
  const el = document.createElement('div'); el.className = 'ps-g' + (g.min ? ' min' : ''); el.dataset.gi = idx; el.dataset.flut = flut ? 1 : '';
  if (!flut) el.style.flex = g.min ? '0 0 auto' : `${g.f || 1} 1 0`;
  el.innerHTML = `<div class="ps-tabs">${g.abas.map(id => `<button class="ps-tab ${id === g.ativa ? 'on' : ''}" data-p="${id}">${esc(PS_PAINEIS[id].t)}<i data-x="${id}" title="Fechar">×</i></button>`).join('')}<span class="ps-tsp"></span><button class="ps-gmin" title="${g.min ? 'Expandir' : 'Recolher'}">${fxi(g.min ? '<path d="m6 9 6 6 6-6"/>' : '<path d="m6 15 6-6 6 6"/>')}</button></div><div class="ps-gc"></div>${flut ? '<i class="ps-rs"></i>' : ''}`;
  const pb = $(`.ps-pb[data-pb="${g.ativa}"]`); if (pb && !g.min) el.querySelector('.ps-gc').appendChild(pb);
  const grupoArr = () => flut ? PSL.flut : PSL.grupos;
  el.querySelectorAll('.ps-tab').forEach(t => {
    t.onclick = e => { if (e.target.dataset.x) { psFecha(e.target.dataset.x); return; } g.ativa = t.dataset.p; g.min = false; psGrava(); psDock(); };
    t.onpointerdown = e => { if (e.target.dataset.x || e.button !== 0) return; psArrasta(e, t.dataset.p, g, grupoArr()); };
  });
  el.querySelector('.ps-gmin').onclick = () => { g.min = !g.min; psGrava(); psDock(); };
  el.querySelector('.ps-tabs').ondblclick = e => { if (e.target.closest('.ps-tab')) return; g.min = !g.min; psGrava(); psDock(); };
  if (flut) {
    el.querySelector('.ps-tsp').onpointerdown = e => { e.preventDefault(); const x0 = e.clientX - g.x, y0 = e.clientY - g.y; const mv = ev => { g.x = Math.max(0, Math.min(innerWidth - 120, ev.clientX - x0)); g.y = Math.max(0, Math.min(innerHeight - 40, ev.clientY - y0)); el.style.left = g.x + 'px'; el.style.top = g.y + 'px'; }; const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); psGrava(); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); };
    el.querySelector('.ps-rs').onpointerdown = e => { e.preventDefault(); const x0 = e.clientX, y0 = e.clientY, w0 = g.w, h0 = g.h; const mv = ev => { g.w = Math.max(220, w0 + ev.clientX - x0); g.h = Math.max(120, h0 + ev.clientY - y0); el.style.width = g.w + 'px'; el.style.height = g.h + 'px'; }; const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); psGrava(); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); };
  } else if (idx < PSL.grupos.length - 1) {
    const sp = document.createElement('i'); sp.className = 'ps-split'; el.appendChild(sp);
    sp.onpointerdown = e => { e.preventDefault(); const a = PSL.grupos[idx], b = PSL.grupos[idx + 1]; const ea = el, eb = el.nextElementSibling; if (!eb) return; const ha = ea.offsetHeight, hb = eb.offsetHeight, y0 = e.clientY, tot = (a.f || 1) + (b.f || 1); const mv = ev => { const d = ev.clientY - y0; const na = Math.max(60, ha + d), nb = Math.max(60, hb - d); a.f = tot * na / (na + nb); b.f = tot - a.f; ea.style.flex = `${a.f} 1 0`; eb.style.flex = `${b.f} 1 0`; }; const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); psGrava(); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); };
  }
  return el;
}
function psArrasta(e, id, gOrig, arrOrig) {
  const x0 = e.clientX, y0 = e.clientY; let fantasma = null, alvo = null;
  const marca = document.createElement('div'); marca.className = 'ps-alvo';
  const mv = ev => {
    if (!fantasma) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return; fantasma = document.createElement('div'); fantasma.className = 'ps-fant'; fantasma.textContent = PS_PAINEIS[id].t; document.body.appendChild(fantasma); document.body.appendChild(marca); }
    fantasma.style.left = ev.clientX + 10 + 'px'; fantasma.style.top = ev.clientY + 8 + 'px';
    const el = document.elementFromPoint(ev.clientX, ev.clientY); alvo = null; marca.style.display = 'none';
    const g = el && el.closest('.ps-g'); const dock = el && el.closest('#psdock');
    if (g) { const r = g.getBoundingClientRect(); const tabs = g.querySelector('.ps-tabs').getBoundingClientRect(); const flut = !!g.dataset.flut;
      if (ev.clientY <= tabs.bottom) { alvo = { tipo: 'aba', gi: +g.dataset.gi, flut }; Object.assign(marca.style, { display: 'block', left: tabs.left + 'px', top: tabs.top + 'px', width: tabs.width + 'px', height: tabs.height + 'px' }); }
      else if (!flut) { const cima = ev.clientY < r.top + r.height / 2; alvo = { tipo: cima ? 'acima' : 'abaixo', gi: +g.dataset.gi }; Object.assign(marca.style, { display: 'block', left: r.left + 'px', top: (cima ? r.top : r.bottom - 4) + 'px', width: r.width + 'px', height: '4px' }); }
      else { alvo = { tipo: 'aba', gi: +g.dataset.gi, flut }; Object.assign(marca.style, { display: 'block', left: tabs.left + 'px', top: tabs.top + 'px', width: tabs.width + 'px', height: tabs.height + 'px' }); } }
    else if (dock) { const r = dock.getBoundingClientRect(); alvo = { tipo: 'fim' }; Object.assign(marca.style, { display: 'block', left: r.left + 'px', top: r.bottom - 6 + 'px', width: r.width + 'px', height: '4px' }); }
    else alvo = { tipo: 'flutuar', x: ev.clientX - 40, y: ev.clientY - 14 };
  };
  const up = () => {
    removeEventListener('pointermove', mv); removeEventListener('pointerup', up); if (!fantasma) return; fantasma.remove(); marca.remove(); if (!alvo) return;
    gOrig.abas = gOrig.abas.filter(x => x !== id); if (gOrig.ativa === id) gOrig.ativa = gOrig.abas[0];
    if (alvo.tipo === 'aba') { const lista = alvo.flut ? PSL.flut : PSL.grupos; const g = lista[alvo.gi]; if (g) { if (!g.abas.includes(id)) g.abas.push(id); g.ativa = id; g.min = false; } }
    else if (alvo.tipo === 'acima' || alvo.tipo === 'abaixo') { const i = alvo.gi + (alvo.tipo === 'abaixo' ? 1 : 0); PSL.grupos.splice(i, 0, { abas: [id], ativa: id, f: 1 }); }
    else if (alvo.tipo === 'fim') PSL.grupos.push({ abas: [id], ativa: id, f: 1 });
    else PSL.flut.push({ abas: [id], ativa: id, x: Math.max(0, alvo.x), y: Math.max(0, alvo.y), w: 300, h: 380 });
    PSL.grupos = PSL.grupos.filter(g => g.abas.length); PSL.flut = PSL.flut.filter(g => g.abas.length); psGrava(); psDock();
  };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
}
function psFecha(id) { [...PSL.grupos, ...PSL.flut].forEach(g => { g.abas = g.abas.filter(x => x !== id); if (g.ativa === id) g.ativa = g.abas[0]; }); psGrava(); psDock(); }
function psMostra(id) {
  let g = [...PSL.grupos, ...PSL.flut].find(g => g.abas.includes(id));
  if (!g) { g = PSL.grupos[PSL.grupos.length - 1] || (PSL.grupos.push({ abas: [], f: 1 }), PSL.grupos[0]); g.abas.push(id); }
  g.ativa = id; g.min = false; psGrava(); psDock();
}
function psAlterna(id) { if (psVisivel(id)) psFecha(id); else psMostra(id); }
function psEspaco(n) { PSL = JSON.parse(JSON.stringify(PS_ESPACOS[n])); psGrava(); psDock(); toast('Espaço de trabalho: ' + n + '.'); }
function psAtualizaVisiveis() {
  if (!ED) return; ED.verComent = psVisivel('comentarios'); $$('[data-fx=comentarios]').forEach(b => b.classList.toggle('on', ED.verComent));
  if (ED.verComent) { fxComentCarrega(); clearInterval(ED.tCm); ED.tCm = setInterval(fxComentCarrega, 20000); } else clearInterval(ED.tCm);
  if (psVisivel('icones') && !ED.iconesOk) { ED.iconesOk = true; fxIconesAbre(); }
  fxProps(); fxCamadas(); fxPaginas(); if (psVisivel('historico')) psHistorico(); if (psVisivel('navegador')) psNavegador(true); if (psVisivel('google')) psGooglePainel(); if (psVisivel('figma')) psFigmaPainel(); ED.canvas.requestRenderAll();
}

/* ---------- painéis novos ---------- */
function psPaineisExtras() { if (!ED) return; if (psVisivel('cor')) psPainelCor(); if (psVisivel('amostras')) psPainelAmostras(); if (psVisivel('historico')) psHistorico(); if (psVisivel('navegador')) psNavegador(true); if (psVisivel('ajustes')) psAjustes(); if (psVisivel('caractere')) psCaractere(); if (psVisivel('google')) psGooglePainel(); if (psVisivel('figma')) psFigmaPainel(); }
function psPainelCor() {
  const el = $('#ps-cor'); if (!el) return; const c = new fabric.Color(ED.cor).getSource();
  el.innerHTML = `<div class="pp"><div class="pc-top"><div class="pc-sw"><button class="cf" data-pcq="cor" style="background:${ED.cor}" title="Frente"></button><button class="cb" data-pcq="corFundo" style="background:${ED.corFundo}" title="Fundo"></button></div><div style="flex:1"><input type="color" class="pc-big" value="${fxHex(ED.cor)}" data-pcc><input class="in" value="${fxHex(ED.cor).toUpperCase()}" data-pch></div></div>
  ${['R', 'G', 'B'].map((n, i) => `<label class="sl pc-rgb"><span>${n}<b>${c[i]}</b></span><input type="range" min="0" max="255" value="${c[i]}" data-rgb="${i}" style="--c:${['#ff4d4d', '#4dff88', '#4d8bff'][i]}"></label>`).join('')}
  <div class="row" style="margin-top:10px"><button class="btn sm" data-pca="fill">Aplicar no preenchimento</button><button class="btn sm" data-pca="stroke">No traço</button></div></div>`;
  const set = hex => { ED.cor = hex; if (ED.canvas.freeDrawingBrush) ED.canvas.freeDrawingBrush.color = hex; const f = $('#pscf'); if (f) f.style.background = hex; };
  el.querySelector('[data-pcc]').oninput = e => { set(e.target.value); el.querySelector('[data-pch]').value = e.target.value.toUpperCase(); el.querySelector('.cf').style.background = e.target.value; };
  el.querySelector('[data-pcc]').onchange = () => psPainelCor();
  el.querySelector('[data-pch]').onchange = e => { let v = e.target.value.trim(); if (!v.startsWith('#')) v = '#' + v; try { set('#' + new fabric.Color(v).toHex()); } catch (x) { } psPainelCor(); };
  el.querySelector('[data-pch]').onkeydown = e => e.stopPropagation();
  el.querySelectorAll('[data-rgb]').forEach(r => r.oninput = () => { const v = [...el.querySelectorAll('[data-rgb]')].map(x => +x.value); r.previousElementSibling.querySelector('b').textContent = r.value; const hex = '#' + v.map(x => x.toString(16).padStart(2, '0')).join(''); set(hex); el.querySelector('[data-pcc]').value = hex; el.querySelector('[data-pch]').value = hex.toUpperCase(); el.querySelector('.cf').style.background = hex; });
  el.querySelectorAll('[data-pcq]').forEach(b => b.onclick = () => { if (b.dataset.pcq === 'corFundo') { psTrocaCores(); psPainelCor(); } });
  el.querySelectorAll('[data-pca]').forEach(b => b.onclick = () => { const k = b.dataset.pca; const s = fxSelecao(); if (!s.length) return toast('Selecione um objeto.'); s.forEach(o => { if (k === 'fill') o.grad = null; o.set(k, ED.cor); if (k === 'stroke' && !o.strokeWidth) o.set('strokeWidth', 2); }); ED.canvas.requestRenderAll(); fxHist(); fxSalva(); fxProps(); });
}
const PS_PALETA = ['#000000', '#3A3A3A', '#7A7A7A', '#BDBDBD', '#E8E8E8', '#FFFFFF', '#FF3B30', '#FF6A2B', '#FF9F0A', '#FFD60A', '#34C759', '#00C7BE', '#30B0C7', '#0A84FF', '#5E5CE6', '#BF5AF2', '#FF375F', '#A2845E', '#F4EFE8', '#1B2A4A', '#0F3D2E', '#5B1A1A', '#2B2B2B', '#FFE8D6'];
function psPainelAmostras() {
  const el = $('#ps-amostras'); if (!el) return; const est = (fxEstilos().cores || []).filter(x => x.v); const doc = fxCoresDoc();
  const grade = (l, tit) => l.length ? `<div class="fx-sub">${tit}</div><div class="am-g">${l.map(x => `<button style="background:${x.v || x}" data-am="${x.v || x}" title="${esc(x.nome || x)}"></button>`).join('')}</div>` : '';
  el.innerHTML = `<div class="pp">${grade(est, 'Seus estilos de cor')}${grade(doc, 'Cores deste documento')}${grade(PS_PALETA, 'Básicas')}<p class="mut2 small" style="margin:10px 0 0">Clique: vira a cor de frente e pinta o que estiver selecionado. Shift + clique: pinta o traço.</p></div>`;
  el.querySelectorAll('[data-am]').forEach(b => b.onclick = e => { const v = b.dataset.am; ED.cor = v; psCoresUI(); const s = fxSelecao(); if (s.length) { s.forEach(o => { const k = e.shiftKey ? 'stroke' : 'fill'; if (k === 'fill') o.grad = null; o.set(k, v); if (k === 'stroke' && !o.strokeWidth) o.set('strokeWidth', 2); }); ED.canvas.requestRenderAll(); fxHist(); fxSalva(); fxProps(); } });
}
function psHistorico() {
  const el = $('#ps-historico'); if (!el || !ED) return; const nm = j => (ED.nomes && ED.nomes.get(j)) || 'Alteração';
  const passado = ED.hist.map((j, i) => `<button class="ps-hi ${i === ED.hist.length - 1 ? 'on' : ''}" data-h="${i}">${fxi('<path d="M12 8v4l3 2"/><circle cx="12" cy="12" r="8"/>')}<span>${i === 0 ? 'Abrir' : esc(nm(j))}</span></button>`).join('');
  const futuro = ED.fut.slice().reverse().map((j, i) => `<button class="ps-hi fut" data-f="${i}">${fxi('<path d="M12 8v4l3 2"/><circle cx="12" cy="12" r="8"/>')}<span>${esc(nm(j))}</span></button>`).join('');
  el.innerHTML = `<div class="ps-hl">${passado}${futuro}</div>`;
  el.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { const i = +b.dataset.h; if (i === ED.hist.length - 1) return; const tira = ED.hist.splice(i + 1); ED.fut.push(...tira.reverse()); fxRestaura(ED.hist[i]); });
  el.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { const n = +b.dataset.f + 1; for (let k = 0; k < n; k++) ED.hist.push(ED.fut.pop()); fxRestaura(ED.hist[ED.hist.length - 1]); });
  const on = el.querySelector('.ps-hi.on'); if (on) on.scrollIntoView({ block: 'nearest' });
}
let psNavT = 0;
function psNavegador(forca) {
  const el = $('#ps-navegador'); if (!el || !ED || ED.exportando) return; const agora = performance.now(); if (!forca && agora - psNavT < 700) return; psNavT = agora;
  const c = ED.canvas; const b = fxLimites(c.getObjects()); if (!b || !b.width) { el.innerHTML = '<p class="fx-vz">Nada na área ainda.</p>'; return; }
  if (!el.querySelector('.nv')) el.innerHTML = `<div class="nv"><div class="nv-i"><img alt=""><i class="nv-r"></i></div><label class="nv-z"><button data-nz="-">−</button><input type="range" min="2" max="800" data-nzr><button data-nz="+">+</button><b></b></label></div>`;
  const k = Math.min(1, 260 / Math.max(b.width, b.height)); const img = el.querySelector('img'); img.src = fxRender(b, k * 1.5, 'jpeg', .6);
  const v = c.viewportTransform, z = c.getZoom(); const vx = -v[4] / z, vy = -v[5] / z, vw = c.getWidth() / z, vh = c.getHeight() / z;
  const box = el.querySelector('.nv-i'); const W = b.width * k, H = b.height * k; box.style.width = W + 'px'; box.style.height = H + 'px';
  const r = el.querySelector('.nv-r'); Object.assign(r.style, { left: (vx - b.left) * k + 'px', top: (vy - b.top) * k + 'px', width: vw * k + 'px', height: vh * k + 'px' });
  const zr = el.querySelector('[data-nzr]'); zr.value = Math.round(z * 100); el.querySelector('.nv-z b').textContent = Math.round(z * 100) + '%';
  zr.oninput = () => { c.zoomToPoint({ x: c.getWidth() / 2, y: c.getHeight() / 2 }, +zr.value / 100); fxZoomLbl(); psNavegador(true); };
  el.querySelectorAll('[data-nz]').forEach(x => x.onclick = () => { fxZoom(x.dataset.nz === '+' ? 1.25 : .8); setTimeout(() => psNavegador(true), 250); });
  box.onpointerdown = e => { const mv = ev => { const rr = box.getBoundingClientRect(); const px = (ev.clientX - rr.left) / k + b.left, py = (ev.clientY - rr.top) / k + b.top; const zz = c.getZoom(); c.setViewportTransform([zz, 0, 0, zz, c.getWidth() / 2 - px * zz, c.getHeight() / 2 - py * zz]); psNavegador(true); }; mv(e); const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); };
}
function psAjustes() {
  const el = $('#ps-ajustes'); if (!el) return; const o = ED.canvas.getActiveObject();
  if (!o || o.type !== 'image') { el.innerHTML = '<p class="fx-vz">Selecione uma imagem para ajustar brilho, contraste, cor e filtros.</p>'; return; }
  const a = o.ajustes || {}; const sl = (k, min, max, lbl) => `<label class="sl"><span>${lbl}<b>${a[k] || 0}</b></span><input type="range" data-s="${k}" min="${min}" max="${max}" step="1" value="${a[k] || 0}"></label>`;
  el.innerHTML = `<div class="pp">${sl('brilho', -100, 100, 'Brilho')}${sl('contraste', -100, 100, 'Contraste')}${sl('exposicao', -100, 100, 'Exposição')}${sl('saturacao', -100, 100, 'Saturação')}${sl('vibracao', -100, 100, 'Vibração')}${sl('temperatura', -100, 100, 'Temperatura')}${sl('matiz', -180, 180, 'Matiz')}${sl('nitidez', 0, 100, 'Nitidez')}${sl('desfoque', 0, 100, 'Desfoque')}${sl('ruido', 0, 300, 'Grão')}
  <div class="chips">${[['pb', 'P&B'], ['sepia', 'Sépia'], ['inverter', 'Inverter'], ['vintage', 'Vintage'], ['kodachrome', 'Kodachrome'], ['polaroid', 'Polaroid'], ['tecnicolor', 'Technicolor']].map(([k, n]) => `<button data-fl="${k}" class="${a[k] ? 'on' : ''}">${n}</button>`).join('')}</div><div class="row" style="margin-top:10px"><button class="btn sm" data-ac="reset-img">Zerar</button><button class="btn sm" data-ac="achatar">Aplicar nos pixels</button></div></div>`;
}
function psCaractere() {
  const el = $('#ps-caractere'); if (!el) return; const o = ED.canvas.getActiveObject();
  if (!o || o.type !== 'textbox') { el.innerHTML = '<p class="fx-vz">Selecione um texto. Aqui ficam fonte, tamanho, peso, espaçamento e parágrafo.</p>'; return; }
  el.innerHTML = `<div class="pp">${fxFonteCampo(o)}<div class="g4"><label><span>Tamanho</span><input class="in" data-p="fontSize" value="${Math.round(o.fontSize * (o.scaleY || 1))}"></label><label style="grid-column:span 2"><span>Peso</span><select class="in" data-p="fontWeight">${[[100, 'Thin'], [200, 'Extra light'], [300, 'Light'], [400, 'Regular'], [500, 'Medium'], [600, 'Semibold'], [700, 'Bold'], [800, 'Extra bold'], [900, 'Black']].map(([w, n]) => `<option value="${w}" ${+o.fontWeight === w ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label><span>Letras</span><input class="in" data-p="charSpacing" value="${Math.round(o.charSpacing || 0)}"></label></div>
  <div class="g4"><label><span>Linha</span><input class="in" data-p="lineHeight" value="${Math.round(o.lineHeight * 100) / 100}"></label><label style="grid-column:span 3"><span>Cor</span><span class="cw"><input type="color" data-c="fill" value="${fxHex(typeof o.fill === 'string' ? o.fill : '#000')}"><input class="in" data-ch="fill" value="${typeof o.fill === 'string' ? fxHex(o.fill).toUpperCase() : 'Gradiente'}"></span></label></div>
  <div class="fx-sub">Parágrafo</div><div class="bts" style="margin:0">${[['tx-left', 'Esquerda', '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>'], ['tx-center', 'Centro', '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>'], ['tx-right', 'Direita', '<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>'], ['tx-just', 'Justificado', '<path d="M4 6h16M4 10h16M4 14h16M4 18h16"/>']].map(([a, t, s]) => `<button data-ac="${a}" title="${t}" class="${o.textAlign === a.slice(3) || (a === 'tx-just' && o.textAlign === 'justify') ? 'on' : ''}">${fxi(s)}</button>`).join('')}</div>
  <div class="fx-sub">Estilo</div><div class="bts" style="margin:0">${[['tx-it', 'Itálico', '<path d="M10 5h8M6 19h8M14 5l-4 14"/>'], ['tx-ul', 'Sublinhado', '<path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14"/>'], ['tx-st', 'Riscado', '<path d="M5 12h14M8 6.5A4 4 0 0 1 12 4c2.5 0 4 1.3 4 3M16 16c0 2.2-1.8 4-4.5 4S7 18.5 7 17"/>'], ['tx-sup', 'Sobrescrito', '<path d="M4 19 12 7M4 7l8 12M16 9a2 2 0 1 1 4 0c0 1.5-4 3-4 4h4"/>'], ['tx-sub', 'Subscrito', '<path d="M4 5l8 12M4 17 12 5M16 15a2 2 0 1 1 4 0c0 1.5-4 3-4 4h4"/>']].map(([a, t, s]) => `<button data-ac="${a}" title="${t}">${fxi(s)}</button>`).join('')}</div>
  <div class="fx-sub">Maiúsculas e minúsculas</div><div class="seg2" style="margin-top:0"><button data-ac="tx-up">AA</button><button data-ac="tx-low">aa</button><button data-ac="tx-tit">Aa</button></div></div>`;
}

/* ---------- ações dos menus ---------- */
function psFiltro(k) { const o = ED.canvas.getActiveObject(); if (!o || o.type !== 'image') return toast('Selecione uma imagem.'); const a = o.ajustes || {}; const vals = { desfoque: 30, nitidez: 40, ruido: 80, pixel: 12 }; o.ajustes = { ...a, [k]: vals[k] ? (a[k] ? 0 : vals[k]) : !a[k] }; fxFiltros(o); fxHist(); fxSalva(); fxProps(); psPaineisExtras(); }
function psEfeito(t) { const o = ED.canvas.getActiveObject(); if (!o) return; o.efeitos = (o.efeitos || []).concat(t === 'sombra' ? { t, x: 0, y: 8, b: 24, cor: 'rgba(0,0,0,0.3)', on: true } : t === 'brilho' ? { t, b: 30, cor: 'rgba(255,106,43,0.8)', on: true } : { t, b: 6, on: true }); o.dirty = true; ED.canvas.requestRenderAll(); fxHist(); fxSalva(); fxProps(); }
function psGira(g) { fxSelecao().forEach(o => { o.rotate(((o.angle || 0) + g + 360) % 360); o.setCoords(); }); ED.canvas.requestRenderAll(); fxHist(); fxSalva(); fxProps(); }
function psTxt(a) { const o = ED.canvas.getActiveObject(); if (!o || o.type !== 'textbox') return toast('Selecione um texto.'); const b = document.createElement('button'); b.dataset.ac = a; if (['tx-just', 'tx-sup', 'tx-sub', 'tx-low', 'tx-tit'].includes(a)) return fxTextoAcao(o, a); const m = { 'tx-left': 'left', 'tx-center': 'center', 'tx-right': 'right' }[a]; if (m) o.set('textAlign', m); if (a === 'tx-up') o.set('text', o.text.toUpperCase()); o.initDimensions(); ED.canvas.requestRenderAll(); fxHist(); fxSalva(); fxProps(); }
function psSelTudo() { const c = ED.canvas; const s = c.getObjects().filter(o => o.selectable !== false && !o.isFrame && !o.__tmp && o.visible !== false); c.discardActiveObject(); if (s.length) c.setActiveObject(new fabric.ActiveSelection(s, { canvas: c })); c.requestRenderAll(); }
function psDesmarca() { ED.sel = null; ED.canvas.discardActiveObject(); ED.canvas.requestRenderAll(); fxProps(); psOpcoes(); }
function psMostraTodas() { ED.canvas.getObjects().forEach(o => o.visible = true); ED.canvas.requestRenderAll(); fxMuda(); }
function psNovaForma(t) { const c = ED.canvas; const p = fxCentroTela(); let o; if (t === 'rect') o = new fabric.Rect({ left: p.x - 150, top: p.y - 100, width: 300, height: 200, fill: ED.cor, strokeWidth: 0, nome: 'Retângulo' }); if (t === 'ellipse') o = new fabric.Ellipse({ left: p.x - 120, top: p.y - 120, rx: 120, ry: 120, fill: ED.cor, strokeWidth: 0, nome: 'Elipse' }); if (t === 'text') o = new fabric.Textbox('Texto', { left: p.x - 200, top: p.y - 30, width: 400, fontSize: 60, fontFamily: 'Geist', fill: ED.cor, nome: 'Texto' }); c.add(o); c.setActiveObject(o); c.requestRenderAll(); }
function psPreenche(cor) {
  if (ED.sel) { const s = ED.sel, img = s.img, cv = fxPixCanvas(img), x = cv.getContext('2d', { willReadFrequently: true }); const id = x.getImageData(0, 0, cv.width, cv.height); const k = new fabric.Color(cor).getSource(); for (let i = 0; i < s.mask.length; i++) if (s.mask[i]) { id.data[i * 4] = k[0]; id.data[i * 4 + 1] = k[1]; id.data[i * 4 + 2] = k[2]; id.data[i * 4 + 3] = 255; } x.putImageData(id, 0, 0); img.__ver++; fxPixAtualiza(img); fxPixGrava(img); return; }
  const s = fxSelecao(); if (!s.length) return toast('Selecione uma forma, texto, prancheta ou uma área da imagem.'); s.forEach(o => { o.grad = null; o.set('fill', cor); }); ED.canvas.requestRenderAll(); fxHist(); fxSalva(); fxProps();
}
function psContornar() { const s = fxSelecao(); if (!s.length) return; const w = prompt('Espessura do contorno (px):', '4'); if (w === null) return; s.forEach(o => { if (o.type === 'image') return; o.set({ stroke: ED.cor, strokeWidth: Math.max(0, +w || 0) }); }); ED.canvas.requestRenderAll(); fxHist(); fxSalva(); fxProps(); }
function psTamPrancheta() {
  const f = ED.canvas.getActiveObject(); const fr = f && f.isFrame ? f : fxFrames()[0]; if (!fr) return toast('Crie uma prancheta primeiro.');
  modal(`<h2>Tamanho da prancheta</h2><p class="sub">${esc(fr.nome || 'Prancheta')}</p><div class="two"><label class="f"><span>Largura (px)</span><input class="in" name="w" value="${Math.round(fr.getScaledWidth())}"></label><label class="f"><span>Altura (px)</span><input class="in" name="h" value="${Math.round(fr.getScaledHeight())}"></label></div><label class="ck"><input type="checkbox" name="esc"> Redimensionar o conteúdo junto</label><div class="acts"><button class="btn" data-x>Cancelar</button><button class="btn pri">Aplicar</button></div>`, d => {
    const W = +d.w, H = +d.h; if (!(W > 0 && H > 0)) return toast('Tamanho inválido.'); const kx = W / fr.getScaledWidth(), ky = H / fr.getScaledHeight();
    if (d.esc) fxDentro(fr).forEach(o => { o.set({ left: fr.left + (o.left - fr.left) * kx, top: fr.top + (o.top - fr.top) * ky, scaleX: o.scaleX * kx, scaleY: o.scaleY * ky }); o.setCoords(); });
    fr.set({ width: W, height: H, scaleX: 1, scaleY: 1 }); fr.setCoords(); fecha(); ED.canvas.requestRenderAll(); fxHist(); fxSalva(); fxProps();
  });
}
function psNovaGuia() { modal(`<h2>Nova guia</h2><div class="two"><label class="f"><span>Orientação</span><select class="in" name="e"><option value="x">Vertical</option><option value="y">Horizontal</option></select></label><label class="f"><span>Posição (px)</span><input class="in" name="v" value="0"></label></div><div class="acts"><button class="btn" data-x>Cancelar</button><button class="btn pri">Criar</button></div>`, d => { const fr = fxFrames()[0]; const base = fr ? (d.e === 'x' ? fr.left : fr.top) : 0; ED.guiasFixas.push({ eixo: d.e, v: base + (+d.v || 0) }); ED.verGuias = true; fecha(); fxSalva(); ED.canvas.requestRenderAll(); }); }
function psExportaRapido(fmt) { const s = fxSelecao(); const fs = s.length ? s : fxFrames(); if (!fs.length) return fxExportar(); if (fs.length === 1 || s.length) return fxExportaRapido(s.length ? s : [fs[0]], fmt, 2); fxGera(fs.map(fxCaixa), fmt, 2, fxNomeArq(ED.it.titulo), null, fs); }
function psRasteriza() { const c = ED.canvas; const o = c.getActiveObject(); if (!o || o.type === 'image' || o.type === 'activeSelection') return; const r = fxCamadaCanvas(o); fabric.Image.fromURL(r.cv.toDataURL('image/png'), img => { img.set({ left: r.left, top: r.top, nome: (o.nome || 'Camada') + ' (pixels)', ajustes: {}, opacity: o.opacity, globalCompositeOperation: o.globalCompositeOperation }); const i = c.getObjects().indexOf(o); c.remove(o); c.insertAt(img, i, false); c.setActiveObject(img); c.requestRenderAll(); fxMuda(); fxProps(); toast('Camada rasterizada. Agora as ferramentas de pixel funcionam nela.'); }); }
function psSelCamada() {
  const s = ED.sel; if (!s) return; const img = s.img; const src = img.__cv || img._originalElement || img._element; const cv = document.createElement('canvas'); cv.width = s.w; cv.height = s.h; const x = cv.getContext('2d'); x.drawImage(src, 0, 0); const id = x.getImageData(0, 0, s.w, s.h);
  let x0 = s.w, y0 = s.h, x1 = 0, y1 = 0; for (let i = 0; i < s.mask.length; i++) { if (!s.mask[i]) id.data[i * 4 + 3] = 0; else { const px = i % s.w, py = (i / s.w) | 0; if (px < x0) x0 = px; if (py < y0) y0 = py; if (px > x1) x1 = px; if (py > y1) y1 = py; } } x.putImageData(id, 0, 0);
  if (x1 < x0) return; const out = document.createElement('canvas'); out.width = x1 - x0 + 1; out.height = y1 - y0 + 1; out.getContext('2d').drawImage(cv, -x0, -y0);
  fabric.Image.fromURL(out.toDataURL('image/png'), n => { const p = fxPixTela(img, { x: x0, y: y0 }); n.set({ left: p.x, top: p.y, scaleX: img.scaleX, scaleY: img.scaleY, angle: img.angle, nome: (img.nome || 'Imagem') + ' (recorte)', ajustes: {} }); const c = ED.canvas; c.insertAt(n, c.getObjects().indexOf(img) + 1, false); ED.sel = null; c.setActiveObject(n); fxFerramenta('select'); c.requestRenderAll(); fxMuda(); toast('A seleção virou uma camada nova.'); });
}
function psAtalhos() {
  const grupos = [['Ferramentas', PS_GRUPOS.filter(g => g !== '|').flatMap(g => g).filter(id => PS_TECLA[id]).map(id => [PS_TECLA[id], psF(id)[2]]).concat([['Shift + letra', 'Próxima ferramenta do grupo'], ['Espaço', 'Mão temporária'], ['[ ]', 'Tamanho do pincel'], ['X', 'Trocar cores'], ['D', 'Cores padrão'], ['F', 'Tela limpa'], ['Tab', 'Esconder painéis']])],
    ['Arquivo e edição', [['⌘O', 'Abrir'], ['⌘S', 'Salvar'], ['⇧⌘S', 'Salvar no computador'], ['⌥⇧⌘W', 'Exportar como'], ['⌘Z / ⇧⌘Z', 'Desfazer / refazer'], ['⌘C ⌘X ⌘V', 'Copiar, recortar, colar'], ['⌘J', 'Duplicar'], ['⌘T', 'Transformação livre'], ['⌥⌫ / ⌘⌫', 'Preencher com frente / fundo']]],
    ['Camadas', [['⌘G / ⇧⌘G', 'Agrupar / desagrupar'], ['⌥⌘G', 'Envolver em prancheta'], ['⌘7 / ⌥⌘7', 'Máscara / soltar'], ['⌘8', 'Unir formas'], ['⇧⌘O', 'Converter em curvas'], ['⌘2 / ⌘3', 'Travar / ocultar'], ['⇧⌘] ⇧⌘[', 'Frente / trás'], ['⌘] ⌘[', 'Avançar / recuar'], ['1 a 0', 'Opacidade']]],
    ['Seleção e vista', [['⌘A / ⌘D', 'Tudo / desmarcar'], ['⇧⌘I', 'Inverter seleção'], ['⌘+ ⌘−', 'Zoom'], ['⌘0 / ⌘1', 'Ajustar / 100%'], ['⌘R', 'Réguas'], ['⌘;', 'Guias'], ['⌃G', 'Grade de layout'], ['⌥ + mouse', 'Medir distâncias']]]];
  modal(`<h2>Atalhos do teclado</h2><p class="sub">Os mesmos do Photoshop e do Illustrator.</p><div class="atl-g">${grupos.map(([t, l]) => `<div><h4>${t}</h4>${l.map(([k, n]) => `<p><kbd>${k}</kbd><span>${esc(n)}</span></p>`).join('')}</div>`).join('')}</div><div class="acts"><button class="btn pri" data-x>Fechar</button></div>`, () => fecha());
}

/* ---------- ferramentas de seleção, degradê, balde e régua ---------- */
function psSelDown(opt) {
  const c = ED.canvas, e = opt.e, p = c.getPointer(e), t = ED.tool;
  if (t === 'regua') { ED.regua = { x1: p.x, y1: p.y, x2: p.x, y2: p.y, ativa: true }; return; }
  if (t === 'objsel') { const im = fxPixAlvo(p); return im ? fxIaAssunto(im) : toast('Clique numa imagem.'); }
  if (t === 'balde') return psBalde(p, opt.target);
  if (t === 'degrade') { ED.grad = { x1: p.x, y1: p.y, x2: p.x, y2: p.y, alvo: opt.target && !opt.target.isFrame ? opt.target : fxAcha(p, o => !o.isFrame) || fxFrameEm(p) }; return; }
  const img = fxPixAlvo(p) || (c.getActiveObject() && c.getActiveObject().type === 'image' ? c.getActiveObject() : null); if (!img) return toast('As ferramentas de seleção trabalham em cima de imagens. Para formas, use a seta (V).');
  const modo = e.shiftKey ? 'soma' : e.altKey ? 'tira' : (ED.opt.selModo || 'nova');
  if (t === 'lacop') { if (!ED.laco) ED.laco = { img, pts: [], modo }; const q = ED.laco.pts; if (q.length > 2 && Math.hypot(p.x - q[0].x, p.y - q[0].y) < 8 / c.getZoom()) return psSelFecha(); q.push(p); psSelPrevia(); return; }
  ED.laco = { img, pts: [p], modo, ini: p };
}
function psSelMove(opt) {
  const c = ED.canvas, p = c.getPointer(opt.e), t = ED.tool;
  if (t === 'regua' && ED.regua && ED.regua.ativa) { let { x1, y1 } = ED.regua; let x2 = p.x, y2 = p.y; if (opt.e.shiftKey) { const a = Math.round(Math.atan2(y2 - y1, x2 - x1) / (Math.PI / 4)) * Math.PI / 4, d = Math.hypot(x2 - x1, y2 - y1); x2 = x1 + Math.cos(a) * d; y2 = y1 + Math.sin(a) * d; } Object.assign(ED.regua, { x2, y2 }); c.requestRenderAll(); psOpcoes(); return; }
  if (t === 'degrade' && ED.grad && opt.e.buttons & 1) { ED.grad.x2 = p.x; ED.grad.y2 = p.y; c.requestRenderAll(); return; }
  if (!ED.laco) return;
  if (t === 'lacop') { ED.laco.mouse = p; psSelPrevia(); return; }
  if (!(opt.e.buttons & 1)) return;
  if (t === 'laco') ED.laco.pts.push(p);
  else { let w = p.x - ED.laco.ini.x, h = p.y - ED.laco.ini.y; const pr = ED.opt.proporcao; if (opt.e.shiftKey || pr) { const [a, b] = pr ? pr.split(':').map(Number) : [1, 1]; const m = Math.max(Math.abs(w) / a, Math.abs(h) / b); w = Math.sign(w || 1) * m * a; h = Math.sign(h || 1) * m * b; } ED.laco.fim = { x: ED.laco.ini.x + w, y: ED.laco.ini.y + h }; ED.medida = { x: p.x, y: p.y, txt: Math.round(Math.abs(w)) + ' × ' + Math.round(Math.abs(h)) }; }
  psSelPrevia();
}
function psSelUp() {
  const t = ED.tool; ED.medida = null;
  if (t === 'regua' && ED.regua) { ED.regua.ativa = false; psOpcoes(); return; }
  if (t === 'degrade' && ED.grad) return psDegradeAplica();
  if (!ED.laco || t === 'lacop') return; psSelFecha();
}
function psSelPrevia() {
  const c = ED.canvas, ctx = c.contextTop, v = c.viewportTransform; c.clearContext(ctx); const L = ED.laco; if (!L) return;
  const pts = ED.tool === 'mrect' ? (L.fim ? [L.ini, { x: L.fim.x, y: L.ini.y }, L.fim, { x: L.ini.x, y: L.fim.y }] : []) : ED.tool === 'mel' ? [] : L.pts.concat(L.mouse ? [L.mouse] : []);
  ctx.save(); ctx.lineWidth = 1; const T = q => [q.x * v[0] + v[4], q.y * v[3] + v[5]];
  const traca = () => { ctx.beginPath(); if (ED.tool === 'mel' && L.fim) { const [ax, ay] = T(L.ini), [bx, by] = T(L.fim); ctx.ellipse((ax + bx) / 2, (ay + by) / 2, Math.abs(bx - ax) / 2, Math.abs(by - ay) / 2, 0, 0, Math.PI * 2); } else pts.forEach((q, i) => { const [x, y] = T(q); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); if (ED.tool !== 'lacop') ctx.closePath(); };
  traca(); ctx.strokeStyle = '#000'; ctx.setLineDash([]); ctx.stroke(); traca(); ctx.strokeStyle = '#fff'; ctx.setLineDash([4, 4]); ctx.lineDashOffset = -(performance.now() / 60 % 8); ctx.stroke();
  if (ED.tool === 'lacop' && L.pts.length) { const [x, y] = T(L.pts[0]); ctx.setLineDash([]); ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, y - 3, 6, 6); }
  ctx.restore();
}
function psSelFecha() {
  const c = ED.canvas, L = ED.laco; ED.laco = null; c.clearContext(c.contextTop); if (!L) return;
  const img = L.img; const cv = img.__cv || img._originalElement || img._element; const W = cv.naturalWidth || cv.width, H = cv.naturalHeight || cv.height;
  const m = document.createElement('canvas'); m.width = W; m.height = H; const x = m.getContext('2d', { willReadFrequently: true });
  const P = q => fxPixPonto(img, q); x.fillStyle = '#fff'; x.beginPath();
  if (ED.tool === 'mrect' || ED.tool === 'mel') { if (!L.fim || Math.abs(L.fim.x - L.ini.x) < 2) { if (L.modo === 'nova') { ED.sel = null; c.requestRenderAll(); fxProps(); psOpcoes(); } return; } if (ED.tool === 'mrect') { [L.ini, { x: L.fim.x, y: L.ini.y }, L.fim, { x: L.ini.x, y: L.fim.y }].map(P).forEach((q, i) => i ? x.lineTo(q.x, q.y) : x.moveTo(q.x, q.y)); } else { const n = 72, cx = (L.ini.x + L.fim.x) / 2, cy = (L.ini.y + L.fim.y) / 2, rx = Math.abs(L.fim.x - L.ini.x) / 2, ry = Math.abs(L.fim.y - L.ini.y) / 2; for (let i = 0; i < n; i++) { const q = P({ x: cx + Math.cos(i / n * Math.PI * 2) * rx, y: cy + Math.sin(i / n * Math.PI * 2) * ry }); i ? x.lineTo(q.x, q.y) : x.moveTo(q.x, q.y); } } }
  else { if (L.pts.length < 3) return; L.pts.map(P).forEach((q, i) => i ? x.lineTo(q.x, q.y) : x.moveTo(q.x, q.y)); }
  x.closePath(); const suave = (ED.opt.suave || 0) / Math.abs(img.scaleX); if (suave > 0) { x.filter = `blur(${suave / 2}px)`; } x.fill(); x.filter = 'none';
  const d = x.getImageData(0, 0, W, H).data; const nova = new Uint8Array(W * H); for (let i = 0; i < nova.length; i++) nova[i] = d[i * 4 + 3] > 127 ? 1 : 0;
  const velha = ED.sel && ED.sel.img === img ? ED.sel.mask : null; let r = nova;
  if (velha && L.modo === 'soma') r = nova.map((v, i) => v | velha[i]); if (velha && L.modo === 'tira') r = velha.map((v, i) => v && !nova[i] ? 1 : 0); if (velha && L.modo === 'cruza') r = velha.map((v, i) => v && nova[i] ? 1 : 0);
  ED.sel = { img, w: W, h: H, mask: r }; fxSelOverlay(); c.setActiveObject(img); c.requestRenderAll(); fxProps(); psOpcoes();
}
function psBalde(p, alvo) {
  const c = ED.canvas; const img = fxPixAlvo(p);
  if (img && (!alvo || alvo === img)) { const q = fxPixPonto(img, p); const dados = fxPixDados(img); const X = Math.floor(q.x), Y = Math.floor(q.y); if (X < 0 || Y < 0 || X >= dados.width || Y >= dados.height) return; const m = ED.sel && ED.sel.img === img ? ED.sel.mask : fxMascaraCor(dados, [[X, Y]], ED.opt.tol, ED.opt.contiguo); const s0 = ED.sel; ED.sel = { img, w: dados.width, h: dados.height, mask: m }; psPreenche(ED.cor); ED.sel = s0 && s0.img === img ? s0 : null; c.requestRenderAll(); return; }
  const o = alvo || fxAcha(p, x => !x.isFrame) || fxFrameEm(p); if (!o) return; if (o.type === 'group') o.getObjects().forEach(x => { if (x.fill && x.fill !== 'none') x.set('fill', ED.cor); }); else { o.grad = null; o.set('fill', ED.cor); } o.dirty = true; c.requestRenderAll(); fxHist(); fxSalva(); fxProps();
}
function psDegradeAplica() {
  const c = ED.canvas, g = ED.grad; ED.grad = null; c.requestRenderAll(); if (!g || Math.hypot(g.x2 - g.x1, g.y2 - g.y1) < 3) return;
  if (ED.sel) { const s = ED.sel, img = s.img, cv = fxPixCanvas(img), x = cv.getContext('2d', { willReadFrequently: true }); const a = fxPixPonto(img, { x: g.x1, y: g.y1 }), b = fxPixPonto(img, { x: g.x2, y: g.y2 });
    const tmp = document.createElement('canvas'); tmp.width = cv.width; tmp.height = cv.height; const tx = tmp.getContext('2d'); const gr = ED.opt.gradTipo === 'radial' ? tx.createRadialGradient(a.x, a.y, 0, a.x, a.y, Math.hypot(b.x - a.x, b.y - a.y)) : tx.createLinearGradient(a.x, a.y, b.x, b.y); gr.addColorStop(0, ED.cor); gr.addColorStop(1, ED.corFundo); tx.fillStyle = gr; tx.fillRect(0, 0, tmp.width, tmp.height);
    const gd = tx.getImageData(0, 0, tmp.width, tmp.height).data, id = x.getImageData(0, 0, cv.width, cv.height); for (let i = 0; i < s.mask.length; i++) if (s.mask[i]) { id.data[i * 4] = gd[i * 4]; id.data[i * 4 + 1] = gd[i * 4 + 1]; id.data[i * 4 + 2] = gd[i * 4 + 2]; id.data[i * 4 + 3] = 255; } x.putImageData(id, 0, 0); img.__ver++; fxPixAtualiza(img); fxPixGrava(img); return; }
  const o = g.alvo; if (!o || o.type === 'image' || o.type === 'group') return toast('Arraste sobre uma forma, texto ou prancheta (ou faça uma seleção numa imagem).');
  const ang = Math.round(Math.atan2(g.y2 - g.y1, g.x2 - g.x1) * 180 / Math.PI + 360) % 360; o.grad = { tipo: ED.opt.gradTipo === 'radial' ? 'radial' : 'linear', c1: fxHex(ED.cor), c2: fxHex(ED.corFundo), ang }; fxGradiente(o); c.setActiveObject(o); c.requestRenderAll(); fxHist(); fxSalva(); fxProps();
}
function psDesenhaExtras(ctx) {
  const c = ED.canvas, v = c.viewportTransform, X = x => x * v[0] + v[4], Y = y => y * v[3] + v[5];
  const linha = (r, cor) => { ctx.save(); ctx.strokeStyle = cor; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(X(r.x1), Y(r.y1)); ctx.lineTo(X(r.x2), Y(r.y2)); ctx.stroke(); [[r.x1, r.y1], [r.x2, r.y2]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(X(x), Y(y), 3.5, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke(); }); ctx.restore(); };
  if (ED.regua && ED.tool === 'regua') { linha(ED.regua, '#22D3EE'); fxPilula(ctx, (X(ED.regua.x1) + X(ED.regua.x2)) / 2 + 8, (Y(ED.regua.y1) + Y(ED.regua.y2)) / 2 + 8, Math.round(Math.hypot(ED.regua.x2 - ED.regua.x1, ED.regua.y2 - ED.regua.y1)) + ' px · ' + (-Math.atan2(ED.regua.y2 - ED.regua.y1, ED.regua.x2 - ED.regua.x1) * 180 / Math.PI).toFixed(1) + '°', '#0E7490'); }
  if (ED.grad) linha(ED.grad, '#FF6A2B');
  if (ED.laco && ED.tool !== 'lacop') psSelPrevia();
  if (psVisivel('navegador')) { clearTimeout(psNavT2); psNavT2 = setTimeout(() => psNavegador(true), 350); }
}
let psNavT2 = 0;

/* ---------- nomes no histórico e painéis que acompanham a seleção ---------- */
const PS_ACAO_NOME = { duplicar: 'Duplicar', apagar: 'Apagar', agrupar: 'Agrupar', desagrupar: 'Desagrupar', envolver: 'Envolver em prancheta', mascara: 'Máscara de recorte', soltaMascara: 'Soltar máscara', unir: 'Unir formas', subtrair: 'Subtrair formas', intersecao: 'Interseção', excluir: 'Excluir sobreposição', dividir: 'Dividir formas', curvas: 'Converter em curvas', travar: 'Travar', ocultar: 'Ocultar', frente: 'Trazer para a frente', fundo: 'Enviar para trás', subir: 'Avançar', descer: 'Recuar', virarH: 'Espelhar na horizontal', virarV: 'Espelhar na vertical', vetorizar: 'Vetorizar', achatar: 'Aplicar ajustes', iaFundo: 'Remover fundo', semFundo: 'Remover fundo' };
const PS_TIPO_NOME = { rect: 'Retângulo', ellipse: 'Elipse', textbox: 'Texto', image: 'Imagem', path: 'Traço', line: 'Linha', group: 'Grupo', polygon: 'Polígono', video: 'Vídeo' };
(() => {
  const hist0 = fxHist; fxHist = function (inicial) {
    if (!ED) return; const antes = ED.hist[ED.hist.length - 1]; const n0 = ED.canvas.getObjects().length; const n1 = ED.__nObj; hist0(inicial); const depois = ED.hist[ED.hist.length - 1];
    if (depois !== antes && ED.nomes) { let nome = ED.acaoNome; if (!nome) { const at = ED.canvas.getActiveObject(); if (n1 !== undefined && n0 > n1) { const u = ED.canvas.getObjects()[n0 - 1]; nome = 'Novo: ' + (u.isFrame ? 'Prancheta' : PS_TIPO_NOME[u.type] || 'Camada'); } else if (n1 !== undefined && n0 < n1) nome = 'Apagar camada'; else if (FX_RASTER.includes(ED.tool)) nome = psF(ED.tool)[2]; else if (at && at.type === 'textbox') nome = 'Editar texto'; else nome = 'Mover ou transformar'; } ED.nomes.set(depois, nome); ED.acaoNome = null; }
    ED.__nObj = ED.canvas.getObjects().length; if (psVisivel('historico')) psHistorico();
  };
  const rest0 = fxRestaura; fxRestaura = function (j) { rest0(j); setTimeout(() => { if (ED) { ED.__nObj = ED.canvas.getObjects().length; if (psVisivel('historico')) psHistorico(); } }, 60); };
  const acao0 = fxAcao; fxAcao = function (a) { if (ED) ED.acaoNome = PS_ACAO_NOME[a] || null; return acao0.apply(this, arguments); };
  const cam0 = fxCamadas; let camPend = 0, camSujo = false;
  fxCamadas = function () { if (!ED) return; if (PSL && $('#psdock') && !psVisivel('camadas')) { camSujo = true; return; } if (camPend) return; camPend = requestAnimationFrame(() => { camPend = 0; camSujo = false; if (ED) cam0(); }); };
  const props0 = fxProps; fxProps = function () {
    if (!ED || !PSL || !$('#psdock')) return props0.apply(this, arguments);
    if (psVisivel('ajustes')) psAjustes(); if (psVisivel('caractere')) psCaractere();
    props0.apply(this, arguments);
    if (psVisivel('cor')) psPainelCor(); if (psVisivel('amostras')) psPainelAmostras(); psOpcoes();
  };
})();
