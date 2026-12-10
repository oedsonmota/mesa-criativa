/* Mesa · Notas do Meet
   Lê as legendas automáticas do próprio Google Meet (ligadas só na sua tela) e o chat, e guarda o texto
   no Chrome enquanto a reunião acontece. Não grava áudio e não entra ninguém na reunião. */
(() => {
  if (window.__mesaNotas) return; window.__mesaNotas = true;
  const RX_LEG = /legenda|caption|subt[ií]tulo/i;
  const RX_LIGAR = /(ativar|turn on|mostrar|show).*(legenda|caption)|(legendas|captions) \((c|shift)/i;
  const RX_SAIR = /sair da chamada|leave call|sair da reunião|encerrar chamada/i;
  let R = null, sujo = false, cfg = { esconder: false, meuNome: '' }, tentouLigar = 0, mapa = new WeakMap(), tmr = 0;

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
  function comeca() {
    const cod = codigo(); if (!cod) return;
    const id = cod + '-' + new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
    R = { id, codigo: cod, titulo: (document.title || '').replace(/^Meet\s*[-–:]\s*/i, '').trim() || cod, inicio: agora(), fim: null, falas: [], chat: [], versao: 1 };
    sujo = true; salva();
  }
  function ligaLegendas() {
    if (regiao() || tentouLigar > 12) return; tentouLigar++;
    const b = [...document.querySelectorAll('button[aria-label]')].find(x => RX_LIGAR.test(x.getAttribute('aria-label')) && x.getAttribute('aria-pressed') !== 'true');
    if (b) b.click();
  }
  // junta o texto novo com o antigo quando o Meet corta o começo de uma fala longa
  function junta(velho, novo) {
    if (!velho) return novo; if (novo.startsWith(velho.slice(0, Math.min(20, velho.length)))) return novo;
    const ponta = novo.slice(0, Math.min(30, novo.length)); const i = velho.indexOf(ponta);
    if (i > 0) return velho.slice(0, i) + novo;
    return null;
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
      if (rec && rec.nome === nome) { const j = junta(rec.texto, texto); if (j === null) { rec = null; } else if (j !== rec.texto) { rec.texto = j; rec.t1 = agora(); sujo = true; } }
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
    if (!R || (!sujo && !final)) return; sujo = false;
    const limpo = { ...R, falas: R.falas.filter(f => f.texto && f.texto.length > 1).map(f => ({ ...f })), atualizado: agora() };
    if (final) limpo.fim = R.fim = R.fim || agora();
    chrome.storage.local.get(['reunioes'], d => { const rs = d.reunioes || {}; if (!limpo.falas.length && !limpo.chat.length && !rs[limpo.id]) return; rs[limpo.id] = limpo; chrome.storage.local.set({ reunioes: rs }); });
  }
  function termina() { if (!R) return; salva(true); R = null; mapa = new WeakMap(); tentouLigar = 0; }

  function ciclo() {
    if (!R) { if (codigo() && naChamada()) comeca(); else return; }
    if (!codigo() || !naChamada()) return termina();
    ligaLegendas(); leLegendas(); leChat();
  }
  new MutationObserver(() => { if (tmr) return; tmr = setTimeout(() => { tmr = 0; try { ciclo(); } catch (e) { } }, 400); }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  setInterval(() => { try { ciclo(); } catch (e) { } }, 2000);
  setInterval(() => salva(), 4000);
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button[aria-label]'); if (b && RX_SAIR.test(b.getAttribute('aria-label'))) setTimeout(termina, 300); }, true);
  addEventListener('pagehide', () => termina());
  chrome.runtime.onMessage.addListener((m, s, resp) => { if (m && m.tipo === 'status') resp({ gravando: !!R, codigo: R && R.codigo, falas: R ? R.falas.length : 0, chat: R ? R.chat.length : 0, legendas: !!regiao() }); });
})();
