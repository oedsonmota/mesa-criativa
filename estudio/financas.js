/* Mesa Criativa · Finanças: o sistema financeiro do Edson (financeiro.edsonmota.com) dentro da Mesa, mais as cobranças dos clientes */
const FIN_URL = 'https://financeiro.edsonmota.com/?embed=1';
S.finAba = localStorage.getItem('mesa-fin-aba') || 'meu';

(function () {
  const cobr = VIEWS.cobrancas || (typeof vCobrancas === 'function' ? vCobrancas : null);
  VIEWS.cobrancas = () => {
    const ab = S.cobrancas.filter(b => b.status === 'aberta').length;
    const abas = `<div class="tabs fin-tabs"><a class="${S.finAba === 'meu' ? 'on' : ''}" data-a="finAba" data-v="meu">Meu dinheiro</a><a class="${S.finAba === 'cobr' ? 'on' : ''}" data-a="finAba" data-v="cobr">Cobranças de clientes${ab ? ` <span class="mut">${ab}</span>` : ''}</a></div>`;
    if (S.finAba === 'cobr' && cobr) {
      const h = cobr();
      // as abas entram logo depois do cabeçalho da tela de cobranças
      const i = h.indexOf('</div></div>'); return i > 0 ? h.slice(0, i + 12) + abas + h.slice(i + 12) : abas + h;
    }
    return `<div class="head"><div><h1>Finanças</h1><p>Seu controle do mês: o que entra, o que sai e o check de cada conta. É o mesmo do financeiro.edsonmota.com, sempre igual nos dois.</p></div>
      <div class="row" style="align-self:center"><a class="btn" href="https://financeiro.edsonmota.com" target="_blank" rel="noopener">${ic('out')}Abrir em outra aba</a></div></div>
      ${abas}<div id="finSlot" class="fin-slot"><div class="fin-load">Carregando suas finanças...</div></div>`;
  };
})();

// O iframe fica fora da tela principal e só é posicionado em cima do espaço reservado.
// Assim ele não recarrega toda vez que a Mesa redesenha a tela.
let FIN_IF = null, FIN_RO = null;
function finIframe() {
  if (FIN_IF) return FIN_IF;
  FIN_IF = document.createElement('iframe');
  FIN_IF.src = FIN_URL; FIN_IF.title = 'Finanças'; FIN_IF.className = 'fin-if';
  FIN_IF.setAttribute('allow', 'clipboard-write');
  FIN_IF.addEventListener('load', () => FIN_IF.classList.add('ok'));
  document.body.appendChild(FIN_IF);
  return FIN_IF;
}
function finPosiciona() {
  const slot = document.getElementById('finSlot');
  if (!slot || S.view !== 'cobrancas' || S.finAba !== 'meu' || document.querySelector('.md')) { if (FIN_IF) FIN_IF.style.visibility = 'hidden'; return; }
  const f = finIframe(); const r = slot.getBoundingClientRect();
  if (f.classList.contains('ok')) slot.classList.add('pronto');
  Object.assign(f.style, { visibility: 'visible', top: r.top + 'px', left: r.left + 'px', width: r.width + 'px', height: Math.max(200, innerHeight - r.top - 16) + 'px' });
  slot.style.height = Math.max(200, innerHeight - r.top - 16) + 'px';
}
DEPOIS.push(() => {
  finPosiciona();
  const slot = document.getElementById('finSlot');
  if (FIN_RO) FIN_RO.disconnect();
  if (slot && window.ResizeObserver) { FIN_RO = new ResizeObserver(finPosiciona); FIN_RO.observe(slot); FIN_RO.observe(document.body); }
});
addEventListener('resize', finPosiciona);
document.addEventListener('scroll', finPosiciona, true);
// modais da Mesa ficam por cima: esconde o iframe enquanto um modal está aberto
new MutationObserver(finPosiciona).observe(document.body, { childList: true, subtree: false });
setInterval(() => { if (S.view === 'cobrancas') finPosiciona(); }, 600);

// o botão "Lançar gasto" do topo é das cobranças; some na aba do seu financeiro
(function () { const orig = ACAO.cobrancas; Object.defineProperty(ACAO, 'cobrancas', { configurable: true, get: () => S.finAba === 'meu' ? undefined : orig }); })();
A.finAba = el => { S.finAba = el.dataset.v; localStorage.setItem('mesa-fin-aba', S.finAba); render(); };
