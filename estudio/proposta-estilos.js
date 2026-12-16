/* Mesa Criativa · escolha do visual da proposta (estilo, cor, fonte, gráfico), prévia e PDF */
(function () {
  if (!window.PV) return;
  document.head.insertAdjacentHTML('beforeend', PV.fontesLink() + '<style id="pvcss"></style>');
  const CORES = ['#FF6A2B', '#141414', '#2F5BEA', '#1C8E4A', '#7C3AED', '#DB2777'];
  const orig = tProposta;
  tProposta = function (P, c, aceito) {
    const h = orig(P, c, aceito);
    const st = PV.padrao((P.proposta || {}).estilo, S.studio);
    $('#pvcss') && ($('#pvcss').textContent = PV.css(st));
    const capa = m => { const pp = Object.assign({}, P, { proposta: Object.assign({}, P.proposta, { estilo: Object.assign({}, st, { modelo: m }) }) }); const x = PV.html({ P: pp, C: cli(P.cliente_id) || {}, E: S.studio }); return x.slice(0, x.indexOf('</section>') + 10) + '</div>'; };
    const card = `<div class="card pv-card"><div class="sec-t">Visual da proposta</div>
      <div class="pv-mods">${Object.entries(PV.MODELOS).map(([k, m]) => `<button type="button" class="pv-mod ${st.modelo === k ? 'on' : ''}" data-a="pvModelo" data-v="${k}" title="${esc(m.desc)}"><div class="pv-th">${capa(k)}</div><span>${m.nome}</span></button>`).join('')}</div>
      <div class="pv-lin"><span>Cor</span><div class="pc-cores">${CORES.map(x => `<button type="button" class="${x.toLowerCase() === st.cor.toLowerCase() ? 'on' : ''}" style="background:${x}" data-a="pvCor" data-v="${x}"></button>`).join('')}<label class="pc-cx"><input type="color" id="pvCorX" value="${esc(st.cor)}"></label></div></div>
      <div class="pv-lin"><span>Fonte</span><select class="in sm" id="pvFonte">${Object.entries(PV.FONTES).map(([k, f]) => `<option value="${k}" ${st.fonte === k ? 'selected' : ''}>${f.nome}</option>`).join('')}</select></div>
      <label class="tog" style="margin:4px 0 12px"><input type="checkbox" id="pvGraf" ${st.grafico ? 'checked' : ''}><span></span><b>Gráfico do pagamento</b></label>
      <div class="row" style="gap:8px"><button type="button" class="btn sm" data-a="pvVer">${ic('eye')}Ver proposta</button><button type="button" class="btn sm pri" data-a="pvPdf">${ic('down')}Baixar PDF</button></div>
      <p class="small mut" style="margin:10px 0 0">O logo vem de Área do cliente › Aparência. O cliente vê este mesmo visual no link da proposta.</p></div>`;
    const i = h.indexOf('<div class="aside">'); return i < 0 ? h : h.slice(0, i + 19) + card + h.slice(i + 19);
  };
  const muda = (P, k, v) => { P.proposta = Object.assign({}, P.proposta); P.proposta.estilo = Object.assign(PV.padrao(P.proposta.estilo, S.studio), { [k]: v }); marcaSujo(P); render(); };
  const abre = async (imprimir) => { const P = proj(S.id); if (!P) return; if (typeof flushProj === 'function') { try { await flushProj(); } catch (e) { } } window.open(`proposta.html?id=${P.id}${imprimir ? '&imprimir=1' : ''}`, '_blank'); };
  Object.assign(A, {
    pvModelo: el => muda(proj(S.id), 'modelo', el.dataset.v),
    pvCor: el => muda(proj(S.id), 'cor', el.dataset.v),
    pvVer: () => abre(false), pvPdf: () => abre(true),
  });
  DEPOIS.push(() => {
    $$('.pv-th').forEach(t => t.style.setProperty('--z', (t.clientWidth / 794).toFixed(4)));
    const P = S.view === 'projeto' && proj(S.id); if (!P) return;
    const f = $('#pvFonte'); if (f) f.onchange = () => muda(P, 'fonte', f.value);
    const g = $('#pvGraf'); if (g) g.onchange = () => muda(P, 'grafico', g.checked);
    const c = $('#pvCorX'); if (c) c.onchange = () => muda(P, 'cor', c.value);
  });
})();
