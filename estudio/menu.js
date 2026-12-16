/* Mesa Criativa · menu lateral personalizável: cada pessoa liga e desliga o que aparece */
Object.assign(I, {
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
});
const NAV_FIXO = ['inicio', 'estudio']; // sempre aparecem
const navOculto = () => {
  const md = (S.user && S.user.user_metadata) || {};
  if (Array.isArray(md.nav_oculto)) return md.nav_oculto;
  try { return JSON.parse(localStorage.getItem('mesa-nav-oculto') || '[]'); } catch (e) { return []; }
};
// a tela aberta continua visível no menu, mesmo desligada, para a pessoa não se perder
function navVisivel(ativo) { const o = navOculto(); return NAV.filter(n => NAV_FIXO.includes(n[0]) || n[0] === ativo || !o.includes(n[0])); }

A.navEditar = () => {
  const o = new Set(navOculto());
  const grupos = []; NAV.forEach(n => { const g = n[3] || 'Geral'; let x = grupos.find(y => y[0] === g); if (!x) grupos.push(x = [g, []]); x[1].push(n); });
  const linha = ([k, n, i]) => `<label class="mn-l ${NAV_FIXO.includes(k) ? 'fixo' : ''}"><span class="mn-i">${ic(i)}</span><span class="mn-n">${esc(n)}${NAV_FIXO.includes(k) ? '<small>Sempre aparece</small>' : ''}</span><span class="sw"><input type="checkbox" data-nav="${k}" ${o.has(k) ? '' : 'checked'} ${NAV_FIXO.includes(k) ? 'disabled' : ''}><i></i></span></label>`;
  modal(`<h2>Personalizar menu</h2><p class="sub">Ligue só o que você usa. Dá para mudar quando quiser, nada é apagado.</p>
    <div class="mn">${grupos.map(([g, ns]) => `<div class="mn-g"><div class="mn-gt">${esc(g)}</div>${ns.map(linha).join('')}</div>`).join('')}</div>
    <div class="acts" style="justify-content:space-between"><button type="button" class="btn ghost" id="mnTudo">Mostrar tudo</button><button class="btn pri" data-x>Pronto</button></div>`, () => fecha());
  const salva = async () => {
    const oc = $$('[data-nav]').filter(x => !x.checked && !x.disabled).map(x => x.dataset.nav);
    localStorage.setItem('mesa-nav-oculto', JSON.stringify(oc));
    if (S.user) { S.user.user_metadata = Object.assign({}, S.user.user_metadata, { nav_oculto: oc }); try { await sb.auth.updateUser({ data: { nav_oculto: oc } }); } catch (e) { } }
    // redesenha o menu por trás do modal sem fechar
    render();
  };
  const ligaNav = () => { $$('[data-nav]').forEach(x => x.onchange = salva); const t = $('#mnTudo'); if (t) t.onclick = () => { $$('[data-nav]').forEach(x => { if (!x.disabled) x.checked = true; }); salva(); }; };
  ligaNav();
};
