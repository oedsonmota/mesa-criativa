/* Mesa Criativa · visual da proposta: estilos prontos que viram a página do cliente e o PDF (A4).
   Usado pela Mesa (prévia e escolha do estilo), pela sala do cliente e por proposta.html (PDF). */
(function () {
  const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const brl = v => (+v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const lin = t => String(t || '').split('\n').map(s => s.trim()).filter(Boolean);
  const dBR = d => d ? new Date(String(d).slice(0, 10) + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }) : '';
  const MODELOS = {
    editorial: { nome: 'Editorial', desc: 'Branco, título grande, linhas finas' },
    escuro: { nome: 'Escuro', desc: 'Fundo preto, cor de destaque' },
    cor: { nome: 'Cor', desc: 'Capa inteira na sua cor' },
    minimal: { nome: 'Minimal', desc: 'Muito respiro, tudo centralizado' },
  };
  const FONTES = {
    geist: { nome: 'Moderna', t: "'Geist',system-ui,sans-serif", c: "'Geist',system-ui,sans-serif", url: 'family=Geist:wght@300;400;500;600;700' },
    grotesk: { nome: 'Geométrica', t: "'Space Grotesk',system-ui,sans-serif", c: "'Inter',system-ui,sans-serif", url: 'family=Space+Grotesk:wght@400;500;600;700&family=Inter:wght@400;500;600' },
    serif: { nome: 'Elegante', t: "'Fraunces',Georgia,serif", c: "'Inter',system-ui,sans-serif", url: 'family=Fraunces:opsz,wght@9..144,400;9..144,600&family=Inter:wght@400;500;600' },
  };
  const padrao = (est, E) => Object.assign({ modelo: 'editorial', cor: (E && /^#[0-9a-f]{6}$/i.test(E.cor || '') ? E.cor : '#FF6A2B'), fonte: 'geist', grafico: true }, est || {});
  const fontesLink = () => `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${Object.values(FONTES).map(f => f.url).join('&')}&display=swap">`;

  // pagamento → partes do gráfico
  function partes(P) {
    const v = +P.valor || 0, pg = P.pagamento || {};
    if (pg.tipo === 'entrada') { const en = Math.min(99, Math.max(1, +pg.entrada || 50)); return [[`Entrada (${en}%)`, v * en / 100, 'no aceite'], [`Saldo (${100 - en}%)`, v * (100 - en) / 100, `em ${pg.saldo_dias || 30} dias`]]; }
    if (pg.tipo === 'parcelado') { const n = Math.min(12, Math.max(2, +pg.parcelas || 3)); return Array.from({ length: n }, (_, i) => [`Parcela ${i + 1}`, v / n, i ? `mês ${i + 1}` : 'no aceite']); }
    return [['À vista', v, 'no aceite']];
  }
  function donut(ps, cor) {
    const tot = ps.reduce((a, p) => a + p[1], 0) || 1; let ang = -90; const R = 70, r = 46, cx = 90, cy = 90;
    const op = i => ps.length === 1 ? 1 : Math.max(.28, 1 - i * (0.72 / Math.max(1, ps.length - 1)));
    const arcs = ps.map((p, i) => { const a0 = ang * Math.PI / 180, d = p[1] / tot * 360; ang += d; const a1 = (ang - .001) * Math.PI / 180; const big = d > 180 ? 1 : 0;
      const P1 = [cx + R * Math.cos(a0), cy + R * Math.sin(a0)], P2 = [cx + R * Math.cos(a1), cy + R * Math.sin(a1)], P3 = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)], P4 = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)];
      return `<path d="M${P1}A${R},${R} 0 ${big} 1 ${P2}L${P3}A${r},${r} 0 ${big} 0 ${P4}Z" fill="${cor}" fill-opacity="${op(i)}" stroke="var(--pg)" stroke-width="2"/>`; });
    return { svg: `<svg viewBox="0 0 180 180" width="180" height="180">${arcs.join('')}</svg>`, op };
  }
  // prazo "2 semanas", "10 dias" → dias, para as barras do cronograma
  const dias = t => { const m = String(t || '').toLowerCase().match(/(\d+(?:[.,]\d+)?)\s*(dia|semana|m[eê]s)/); if (!m) return 0; const n = parseFloat(m[1].replace(',', '.')); return m[2].startsWith('sem') ? n * 7 : m[2].startsWith('m') ? n * 30 : n; };

  function css(st) {
    const f = FONTES[st.fonte] || FONTES.geist; const c = st.cor;
    return `.pv{--c:${c};--pg:#FFFFFF;--tx:#141414;--mu:#77736C;--ln:#E9E6E1;--soft:#F6F4F1;--ft:${f.t};--fc:${f.c};font-family:var(--fc);color:var(--tx)}
.pv.pv-m-escuro{--pg:#0E0E0E;--tx:#F2F2F2;--mu:#8E8E8E;--ln:#262626;--soft:#171717}
.pv *{box-sizing:border-box}
.pv-pg{width:794px;height:1123px;background:var(--pg);position:relative;overflow:hidden;padding:84px 78px 96px;display:flex;flex-direction:column;margin:0 auto 28px;box-shadow:0 20px 60px rgba(0,0,0,.28);border-radius:4px;page-break-after:always;break-after:page}
.pv-pg:last-child{margin-bottom:0}
.pv h1,.pv h2,.pv h3{font-family:var(--ft);margin:0;font-weight:600;letter-spacing:-.025em}
.pv .k{font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--c);font-weight:600}
.pv .mu{color:var(--mu)}
.pv-ft{position:absolute;left:78px;right:78px;bottom:40px;display:flex;justify-content:space-between;font-size:10.5px;color:var(--mu);letter-spacing:.04em}
.pv-logo{height:38px;max-width:180px;object-fit:contain;object-position:left}.pv-nome{font:600 18px var(--ft);letter-spacing:-.01em}
.pv-sec h2{font-size:34px;line-height:1.1;margin:14px 0 22px}.pv-sec p.tx{font-size:16.5px;line-height:1.65;margin:0;white-space:pre-line}
.pv-sec+.pv-sec{margin-top:54px;padding-top:44px;border-top:1px solid var(--ln)}
.pv-ent{display:grid;grid-template-columns:1fr 1fr;gap:12px}.pv-ent div{display:flex;gap:14px;align-items:flex-start;padding:18px;border-radius:12px;background:var(--soft);font-size:14.5px;line-height:1.45}.pv-ent i{font:600 12px var(--ft);color:var(--c);font-style:normal;min-width:20px;padding-top:2px}
.pv-crono{display:flex;flex-direction:column;gap:14px;margin-top:6px}.pv-crono .r{display:grid;grid-template-columns:200px 1fr;gap:18px;align-items:center;font-size:14px}.pv-crono .r b{font-weight:600}.pv-crono .r span{display:block;font-size:12px;color:var(--mu);margin-top:2px}
.pv-bar{height:12px;border-radius:99px;background:var(--soft);position:relative}.pv-bar i{position:absolute;top:0;bottom:0;border-radius:99px;background:var(--c)}
.pv-inv{display:grid;grid-template-columns:1fr 200px;gap:30px;align-items:center}.pv-val{font:600 64px/1 var(--ft);letter-spacing:-.04em;margin:10px 0 12px}
.pv-leg{display:flex;flex-direction:column;gap:10px;margin-top:26px}.pv-leg div{display:grid;grid-template-columns:14px 1fr auto;gap:12px;align-items:center;font-size:14px;padding-bottom:10px;border-bottom:1px solid var(--ln)}.pv-leg s{width:12px;height:12px;border-radius:3px;background:var(--c);text-decoration:none}.pv-leg small{display:block;color:var(--mu);font-size:12px}.pv-leg b{font-weight:600}
.pv-obs{margin-top:34px;padding:20px 22px;border-radius:12px;background:var(--soft);font-size:13.5px;line-height:1.6;white-space:pre-line}
.pv-fim{margin-top:auto}.pv-fim h2{font-size:44px;line-height:1.05;margin:16px 0 18px}.pv-fim p{font-size:16px;line-height:1.6;max-width:520px}
.pv-ass{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:70px}.pv-ass div{border-top:1px solid var(--tx);padding-top:10px;font-size:12px;color:var(--mu)}
/* capas por modelo */
.pv-capa{padding:78px}
.pv-capa .tt{font-size:68px;line-height:1.02;letter-spacing:-.045em;margin:18px 0 22px}
.pv-capa .meta{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;font-size:13px;padding-top:22px;border-top:1px solid var(--ln)}.pv-capa .meta span{display:block;font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--mu);margin-bottom:6px}
.pv-m-editorial .pv-capa .blk{margin-top:auto}.pv-m-editorial .pv-capa::before{content:'';position:absolute;left:78px;top:150px;width:120px;height:8px;background:var(--c)}
.pv-m-escuro .pv-capa{background:radial-gradient(120% 70% at 100% 0%,color-mix(in srgb,var(--c) 38%,transparent),transparent 60%),var(--pg)}.pv-m-escuro .pv-capa .blk{margin-top:auto}.pv-m-escuro .pv-capa .tt span{color:var(--c)}
.pv-m-cor .pv-capa{background:var(--c);color:#fff}.pv-m-cor .pv-capa .k,.pv-m-cor .pv-capa .meta span{color:rgba(255,255,255,.75)}.pv-m-cor .pv-capa .meta{border-color:rgba(255,255,255,.35)}.pv-m-cor .pv-capa .blk{margin-top:auto}.pv-m-cor .pv-capa .pv-logo{filter:brightness(0) invert(1)}
.pv-m-cor .pv-sec h2{color:var(--c)}
.pv-m-minimal .pv-capa{align-items:center;justify-content:center;text-align:center}.pv-m-minimal .pv-capa .tt{font-size:54px;font-weight:500}.pv-m-minimal .pv-capa .meta{position:absolute;left:78px;right:78px;bottom:70px;text-align:left}.pv-m-minimal .pv-capa>.pv-logo,.pv-m-minimal .pv-capa>.pv-nome{position:absolute;top:78px;left:0;right:0;margin:0 auto;text-align:center;object-position:center}
.pv-m-minimal .pv-sec h2{font-weight:500}.pv-m-minimal .pv-ent div{background:transparent;border:1px solid var(--ln)}
@media print{@page{size:A4;margin:0}html,body{background:#fff!important;margin:0}.pv-pg{margin:0;box-shadow:none;border-radius:0}.noprint{display:none!important}}`;
  }

  function html(o) {
    const P = o.P || {}, C = o.C || {}, E = o.E || {}; const pr = P.proposta || {}; const st = padrao(pr.estilo, E);
    const marca = E.logo_url ? `<img class="pv-logo" src="${e(E.logo_url)}" alt="${e(E.nome)}" crossorigin="anonymous">` : `<span class="pv-nome">${e(E.nome || '')}</span>`;
    const para = C.empresa || C.nome || '';
    const pe = (n, t) => `<div class="pv-ft"><span>${e(E.nome || '')} · Proposta para ${e(para)}</span><span>${String(n).padStart(2, '0')}${t ? ' / ' + String(t).padStart(2, '0') : ''}</span></div>`;
    const etapas = lin(pr.etapas_txt).map(l => l.split('|').map(x => (x || '').trim()));
    const ds = etapas.map(x => dias(x[1])); const usa = ds.some(Boolean); const tot = usa ? ds.reduce((a, b) => a + (b || 7), 0) : etapas.length;
    let acc = 0;
    const pags = [];
    // capa
    const tit = e(P.titulo || 'Proposta');
    pags.push(`<section class="pv-pg pv-capa">${marca}<div class="blk"><div class="k">Proposta comercial</div><h1 class="tt">${st.modelo === 'escuro' ? tit.replace(/(\S+)$/, '<span>$1</span>') : tit}</h1>
      <div class="meta"><div><span>Para</span>${e(para)}</div><div><span>Data</span>${dBR(P.enviada_em || new Date().toISOString())}</div><div><span>Válida até</span>${P.validade ? dBR(P.validade) : '—'}</div></div></div></section>`);
    // contexto e objetivo
    if (pr.contexto || pr.objetivo) pags.push(`<section class="pv-pg">${pr.contexto ? `<div class="pv-sec"><div class="k">01 · O ponto de partida</div><h2>O que a gente ouviu</h2><p class="tx">${e(pr.contexto)}</p></div>` : ''}${pr.objetivo ? `<div class="pv-sec"><div class="k">02 · O objetivo</div><h2>O que este projeto resolve</h2><p class="tx">${e(pr.objetivo)}</p></div>` : ''}</section>`);
    // entregas e cronograma
    if ((pr.entregas || []).length || etapas.length) pags.push(`<section class="pv-pg">${(pr.entregas || []).length ? `<div class="pv-sec"><div class="k">O escopo</div><h2>O que você recebe</h2><div class="pv-ent">${pr.entregas.map((x, i) => `<div><i>${String(i + 1).padStart(2, '0')}</i><span>${e(x)}</span></div>`).join('')}</div></div>` : ''}
      ${etapas.length ? `<div class="pv-sec"><div class="k">O caminho</div><h2>Como vamos trabalhar</h2><div class="pv-crono">${etapas.map((x, i) => { const d = usa ? (ds[i] || 7) : 1; const ini = acc / tot * 100, w = Math.max(4, d / tot * 100); acc += d; return `<div class="r"><div><b>${e(x[0])}</b><span>${e(x[1] || '')}</span></div><div class="pv-bar"><i style="left:${ini}%;width:${Math.min(w, 100 - ini)}%"></i></div></div>`; }).join('')}</div>${pr.prazo ? `<p class="mu" style="margin:22px 0 0;font-size:14px">Prazo total: <b style="color:var(--tx)">${e(pr.prazo)}</b></p>` : ''}</div>` : ''}</section>`);
    // investimento
    const ps = partes(P); const dn = donut(ps, st.cor);
    pags.push(`<section class="pv-pg"><div class="pv-sec"><div class="k">O investimento</div><h2>Quanto custa</h2>
      <div class="pv-inv"><div><div class="mu" style="font-size:13px">Valor total do projeto</div><div class="pv-val">${brl(P.valor)}</div><div class="mu" style="font-size:14px">Pagamento por Pix.</div></div>${st.grafico && ps.length > 1 ? dn.svg : ''}</div>
      ${st.grafico ? `<div class="pv-leg">${ps.map((p, i) => `<div><s style="opacity:${dn.op(i)}"></s><span>${e(p[0])}<small>${e(p[2])}</small></span><b>${brl(p[1])}</b></div>`).join('')}</div>` : ''}
      ${pr.obs ? `<div class="pv-obs"><b>Observações</b>\n${e(pr.obs)}</div>` : ''}</div>
      <div class="pv-fim"><div class="k">Próximo passo</div><h2>Vamos começar?</h2><p class="mu">${o.link ? `Para aceitar, acesse <b style="color:var(--tx)">${e(o.link.replace(/^https?:\/\//, ''))}</b> e confirme com seu nome e CPF ou CNPJ.` : 'Para aceitar, confirme com seu nome e CPF ou CNPJ no link da proposta.'}${P.validade ? ` Esta proposta vale até ${dBR(P.validade)}.` : ''}</p>
      ${o.assinatura ? `<div class="pv-ass"><div>${e(E.nome || '')}</div><div>${e(para)}</div></div>` : ''}</div></section>`);
    const n = pags.length;
    return `<div class="pv pv-m-${st.modelo}">${pags.map((p, i) => i ? p.replace('</section>', pe(i + 1, n) + '</section>') : p).join('')}</div>`;
  }
  // escala as páginas A4 para caber na largura disponível
  function encaixa(raiz) {
    const w = raiz.clientWidth; if (!w) return; const z = Math.min(1, (w - 2) / 794);
    raiz.querySelectorAll('.pv').forEach(p => { p.style.zoom = z; });
  }
  window.PV = { MODELOS, FONTES, css, html, padrao, fontesLink, encaixa };
})();
