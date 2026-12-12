/* Mesa · Notas do Meet
   Lê as legendas automáticas do próprio Google Meet (ligadas só na sua tela) e o chat, e guarda o texto
   no Chrome enquanto a reunião acontece. Não grava áudio e não entra ninguém na reunião. */
(() => {
  if (window.__mesaNotas) return; window.__mesaNotas = true;
  const RX_LEG = /legenda|caption|subt[ií]tulo/i;
  const RX_LIGAR = /(ativar|turn on|mostrar|show).*(legenda|caption)|(legendas|captions) \((c|shift)/i;
  const RX_SAIR = /sair da chamada|leave call|sair da reunião|encerrar chamada/i;
  let R = null, sujo = false, cfg = { esconder: true, meuNome: '' }, tentouLigar = 0, semLeg = 0, idioma = { estado: '', tentativas: 0, ocupado: false }, mapa = new WeakMap(), tmr = 0;

  chrome.storage.local.get(['cfg'], d => { cfg = Object.assign(cfg, d.cfg || {}); aplicaEstilo(); });
  chrome.storage.onChanged.addListener(m => { if (m.cfg) { cfg = Object.assign(cfg, m.cfg.newValue || {}); aplicaEstilo(); } });

  const agora = () => new Date().toISOString();
  const codigo = () => (location.pathname.match(/\/([a-z]{3,4}-[a-z]{3,4}-[a-z]{3,4})/) || [])[1] || '';
  const naChamada = () => [...document.querySelectorAll('button[aria-label]')].some(b => RX_SAIR.test(b.getAttribute('aria-label')));
  const regiao = () => [...document.querySelectorAll('[role="region"][aria-label]')].find(r => RX_LEG.test(r.getAttribute('aria-label')));

  function aplicaEstilo() {
    let st = document.getElementById('mesa-notas-st'); if (!st) { st = document.createElement('style'); st.id = 'mesa-notas-st'; (document.head || document.documentElement).appendChild(st); }
    st.textContent = cfg.esconder ? '[role="region"][aria-label*="egenda"],[role="region"][aria-label*="aption"]{opacity:0 !important;pointer-events:none !important}' : '';
  }
  // qual conta do Google está nesta reunião (para separar na Mesa)
  let CONTA = '';
  function contaDoMeet() {
    if (CONTA) return CONTA;
    const rx = /^[^\s@"()]+@[^\s@"()]+\.[a-z]{2,}$/i;
    for (const sc of document.scripts) { const m = (sc.textContent || '').match(/"oPEP7c":"([^"]+)"/); if (m && rx.test(m[1])) return (CONTA = m[1].toLowerCase()); }
    for (const el of document.querySelectorAll('[aria-label]')) { const m = el.getAttribute('aria-label').match(/(?:conta do google|google account)[^(]*\(([^)]+)\)/i); if (m && rx.test(m[1].trim())) return (CONTA = m[1].trim().toLowerCase()); }
    return '';
  }
  function comeca() {
    const cod = codigo(); if (!cod) return;
    const id = cod + '-' + new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
    R = { id, conta: contaDoMeet(), codigo: cod, titulo: (document.title || '').replace(/^Meet\s*[-–:]\s*/i, '').trim() || cod, inicio: agora(), fim: null, falas: [], chat: [], versao: 1 };
    sujo = true; salva();
  }
  // liga as legendas e religa se alguém desligar no meio da reunião
  function ligaLegendas() {
    if (regiao()) { semLeg = 0; tentouLigar = 0; aviso('leg', ''); return; }
    semLeg++; if (tentouLigar > 40 || (tentouLigar > 6 && semLeg % 5)) return; tentouLigar++;
    const b = [...document.querySelectorAll('button[aria-label]')].find(x => RX_LIGAR.test(x.getAttribute('aria-label')) && x.getAttribute('aria-pressed') !== 'true');
    if (b) b.click();
    else if (tentouLigar % 3 === 0 && !/input|textarea/i.test((document.activeElement || {}).tagName || '') && !(document.activeElement || {}).isContentEditable)
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'c', code: 'KeyC', keyCode: 67, bubbles: true }));
    if (semLeg > 15) aviso('leg', 'Não consegui ligar as legendas. Aperte a tecla C para eu continuar guardando.');
  }

  // ---------- idioma: confere se a legenda está saindo em português e troca sozinha se não estiver ----------
  const PT = new Set('de que não é o a os as uma um para com eu você isso tá está mas então na no do da pra gente aí também ele ela muito vai foi tem ser bem sim agora porque assim'.split(' '));
  const EN = new Set("the and you is to of that it this we what so but yeah for have just it's don't are was can know like they there with not i'm be".split(' '));
  function leIdioma() {
    if (!R || idioma.estado === 'pt') return '';
    const pal = R.falas.slice(-25).map(f => f.texto).join(' ').toLowerCase().replace(/[^a-zà-ú' ]/g, ' ').split(/\s+/).filter(Boolean).slice(-120);
    let pt = 0, en = 0; pal.forEach(w => { if (PT.has(w)) pt++; if (EN.has(w)) en++; });
    if (pt + en < 8) return '';
    return en > pt * 2 ? 'outro' : pt >= en ? 'pt' : '';
  }
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const visivel = el => el && el.getClientRects().length > 0;
  const acha = (sel, rx, raiz) => [...(raiz || document).querySelectorAll(sel)].filter(visivel).find(el => rx.test((el.getAttribute('aria-label') || '') + ' ' + (el.innerText || '').slice(0, 80)));
  async function escolhePortugues(raiz) {
    const campo = acha('[role="combobox"],[aria-haspopup="listbox"],[aria-haspopup="menu"],button[aria-label]', /idioma da (reunião|legenda)|meeting language|caption.{0,12}language|spoken language|idioma falado/i, raiz);
    if (!campo) return false;
    if (/portugu/i.test(campo.innerText || campo.getAttribute('aria-label') || '')) return true;
    campo.click(); await espera(700);
    const ops = [...document.querySelectorAll('[role="option"],[role="menuitemradio"],[role="menuitem"],li[data-value]')].filter(visivel).filter(o => /portugu/i.test(o.innerText || ''));
    const op = ops.find(o => /brasil|brazil/i.test(o.innerText)) || ops[0];
    if (!op) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return false; }
    op.click(); await espera(500); return true;
  }
  async function trocaIdioma() {
    if (idioma.ocupado) return; idioma.ocupado = true; idioma.tentativas++;
    try {
      if (await escolhePortugues()) return fimTroca(true);
      // abre Mais opções > Configurações > Legendas
      const mais = acha('button[aria-label]', /mais opções|more options/i); if (!mais) return fimTroca(false);
      mais.click(); await espera(700);
      const conf = acha('[role="menuitem"],li', /configurações|settings/i); if (!conf) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return fimTroca(false); }
      conf.click(); await espera(1200);
      const dlg = [...document.querySelectorAll('[role="dialog"]')].filter(visivel).pop() || document;
      const aba = acha('[role="tab"],button', /^\s*(legendas|captions)\b/i, dlg); if (aba) { aba.click(); await espera(700); }
      const ok = await escolhePortugues(dlg);
      const fechar = acha('button[aria-label]', /fechar|close/i, dlg); if (fechar) fechar.click(); else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      fimTroca(ok);
    } catch (e) { fimTroca(false); }
  }
  function fimTroca(ok) {
    idioma.ocupado = false;
    if (ok) { idioma.estado = 'trocado'; idioma.desde = R ? R.falas.length : 0; aviso('lang', ''); if (R) R.idiomaTrocado = agora(); }
    else if (idioma.tentativas >= 2) { idioma.estado = 'falhou'; aviso('lang', 'As legendas estão saindo em outro idioma. No Meet: ⋮ › Configurações › Legendas › Português.'); }
  }
  function cuidaIdioma() {
    const r = leIdioma();
    if (r === 'pt') { idioma.estado = 'pt'; aviso('lang', ''); return; }
    if (r !== 'outro' || idioma.ocupado || idioma.estado === 'falhou') return;
    if (idioma.estado === 'trocado' && R.falas.length - (idioma.desde || 0) < 6) return; // dá tempo de a troca fazer efeito
    if (idioma.tentativas < 2) trocaIdioma();
  }

  // aviso discreto, só na sua tela, e só quando algo precisa de você
  const AVISOS = {};
  function aviso(k, txt) {
    if ((AVISOS[k] || '') === txt) return; AVISOS[k] = txt;
    const msg = Object.values(AVISOS).filter(Boolean)[0] || '';
    let el = document.getElementById('mesa-notas-aviso');
    if (!msg) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('div'); el.id = 'mesa-notas-aviso';
      el.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#161616;color:#fff;font:500 13px/1.35 system-ui,sans-serif;padding:9px 12px 9px 14px;border-radius:10px;box-shadow:0 6px 24px rgba(0,0,0,.35);display:flex;gap:10px;align-items:center;max-width:520px';
      el.innerHTML = '<span></span><button style="all:unset;cursor:pointer;opacity:.6;font-size:16px;padding:0 4px" aria-label="Fechar">×</button>';
      el.querySelector('button').onclick = () => el.remove();
      document.body.appendChild(el);
    }
    el.querySelector('span').textContent = 'Notas do Meet · ' + msg;
  }
  // O Meet reescreve a fala enquanto a pessoa fala (corrige palavras, pontuação, maiúsculas) e, em falas longas,
  // corta o começo da legenda. Cada bloco da tela é uma fala só: atualiza no lugar e, se o começo sumiu, costura pelas palavras.
  const norm = w => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  function junta(velho, novo) {
    if (!velho) return novo;
    const V = velho.split(/\s+/), N = novo.split(/\s+/), vn = V.map(norm), nn = N.map(norm);
    // o texto novo começa igual ao velho (só cresceu ou foi corrigido): fica o novo
    if (nn[0] && nn[0] === vn[0] && N.length >= V.length * 0.6) return novo;
    // o começo foi cortado: acha onde o novo encaixa no fim do velho (pelo menos 3 palavras iguais)
    const k = Math.min(6, nn.length);
    for (let a = Math.max(0, V.length - 80); a < V.length; a++) {
      let m = 0; while (m < k && a + m < V.length && vn[a + m] === nn[m]) m++;
      if (m >= Math.min(3, k) && (a + m === V.length || m === k)) return V.slice(0, a).concat(N).join(' ');
    }
    // nada em comum: o Meet reescreveu tudo; se ficou bem menor, guarda o que já tinha e continua
    return N.length < V.length * 0.5 ? velho + ' ' + novo : novo;
  }
  function blocos(reg) {
    const set = new Set();
    reg.querySelectorAll('img').forEach(img => { let b = img; while (b.parentElement && b.parentElement !== reg && b.parentElement.querySelectorAll('img').length < 2) b = b.parentElement; set.add(b); });
    if (!set.size) [...reg.children].forEach(c => set.add(c));
    return [...set];
  }
  function leLegendas() {
    const reg = regiao(); if (!reg) return;
    for (const b of blocos(reg)) {
      const linhas = (b.innerText || '').split('\n').map(s => s.trim()).filter(Boolean); if (linhas.length < 2) continue;
      let nome = linhas[0]; const texto = linhas.slice(1).join(' ').replace(/\s+/g, ' ').trim(); if (!texto) continue;
      if (/^(você|you)$/i.test(nome)) nome = cfg.meuNome || 'Você';
      let rec = mapa.get(b);
      if (rec && rec.nome === nome) { const j = junta(rec.texto, texto); if (j !== rec.texto) { rec.texto = j; rec.t1 = agora(); sujo = true; } }
      else rec = null;
      if (!rec) { rec = { nome, texto, t0: agora(), t1: agora() }; mapa.set(b, rec); R.falas.push(rec); sujo = true; }
    }
  }
  const vistos = new Set();
  function leChat() {
    document.querySelectorAll('[data-message-id]').forEach(el => {
      const id = el.getAttribute('data-message-id'); if (!id || vistos.has(id)) return; const texto = (el.innerText || '').trim(); if (!texto) return;
      vistos.add(id); let nome = '', p = el.parentElement;
      for (let k = 0; k < 5 && p && !nome; k++, p = p.parentElement) { const s = p.getAttribute && (p.getAttribute('data-sender-name') || ''); if (s) nome = s; else { const l = (p.innerText || '').split('\n').map(x => x.trim()).filter(Boolean); if (l.length > 1 && l[0] !== texto && l[0].length < 60 && !l[0].includes(texto)) nome = l[0]; } }
      if (/^(você|you)$/i.test(nome)) nome = cfg.meuNome || 'Você';
      R.chat.push({ nome: nome || 'Chat', texto, t: agora() }); sujo = true;
    });
  }
  function salva(final) {
    if (!R || (!sujo && !final)) return; sujo = false; if (!R.conta) R.conta = contaDoMeet();
    const limpo = { ...R, falas: R.falas.filter(f => f.texto && f.texto.length > 1).map(f => ({ ...f })), atualizado: agora() };
    if (final) limpo.fim = R.fim = R.fim || agora();
    chrome.storage.local.get(['reunioes'], d => { const rs = d.reunioes || {}; if (!limpo.falas.length && !limpo.chat.length && !rs[limpo.id]) return; rs[limpo.id] = Object.assign({}, rs[limpo.id], limpo); chrome.storage.local.set({ reunioes: rs }); });
  }
  function termina() { if (!R) return; salva(true); R = null; mapa = new WeakMap(); tentouLigar = 0; semLeg = 0; idioma = { estado: '', tentativas: 0, ocupado: false }; aviso('leg', ''); aviso('lang', ''); }

  function ciclo() {
    if (!R) { if (codigo() && naChamada()) comeca(); else return; }
    if (!codigo() || !naChamada()) return termina();
    ligaLegendas(); leLegendas(); leChat(); cuidaIdioma();
  }
  new MutationObserver(() => { if (tmr) return; tmr = setTimeout(() => { tmr = 0; try { ciclo(); } catch (e) { } }, 400); }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  setInterval(() => { try { ciclo(); } catch (e) { } }, 2000);
  setInterval(() => salva(), 4000);
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button[aria-label]'); if (b && RX_SAIR.test(b.getAttribute('aria-label'))) setTimeout(termina, 300); }, true);
  addEventListener('pagehide', () => termina());
  chrome.runtime.onMessage.addListener((m, s, resp) => { if (m && m.tipo === 'status') resp({ gravando: !!R, codigo: R && R.codigo, falas: R ? R.falas.length : 0, chat: R ? R.chat.length : 0, legendas: !!regiao(), idioma: idioma.estado }); });
})();
