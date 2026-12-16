/* Mesa Criativa · Tarefas em lista: o checklist do dia, com cliente, ao lado do quadro */
S.tfModo = localStorage.getItem('mesa-tf-modo') || 'lista';
(function () {
  const quadro = VIEWS.tarefas;
  VIEWS.tarefas = () => {
    const sw = `<div class="seg2 tf-modo"><a class="${S.tfModo === 'lista' ? 'on' : ''}" data-a="tfModo" data-v="lista">${ic('task')}Lista</a><a class="${S.tfModo === 'quadro' ? 'on' : ''}" data-a="tfModo" data-v="quadro">${ic('grid')}Quadro</a></div>`;
    if (S.tfModo !== 'lista') { const h = quadro(); const i = h.indexOf('<div class="kan"'); return i > 0 ? h.slice(0, i) + sw + h.slice(i) : sw + h; }
    const h0 = hoje(), am = addDias(h0, 1);
    const ts = itens('tarefa').filter(t => !S.filtroCli || t.cliente_id === S.filtroCli);
    const abertas = ts.filter(t => t.status !== 'feito');
    const feitasHoje = ts.filter(t => t.status === 'feito' && (((t.dados || {}).feito_em) || t.updated_at || '').slice(0, 10) === h0);
    const grupos = [
      ['atras', 'Atrasadas', abertas.filter(t => t.data && t.data < h0), 'var(--bad)'],
      ['hoje', 'Hoje', abertas.filter(t => t.data === h0), 'var(--ac)'],
      ['amanha', 'Amanhã', abertas.filter(t => t.data === am), 'var(--ink2)'],
      ['prox', 'Próximos dias', abertas.filter(t => t.data && t.data > am), 'var(--mut)'],
      ['sem', 'Sem data', abertas.filter(t => !t.data), 'var(--mut)'],
    ];
    const linha = t => { const f = t.status === 'feito'; const p = t.projeto_id && proj(t.projeto_id);
      return `<div class="tl-r ${f ? 'feito' : ''}"><button class="chk ${f ? 'on' : ''}" data-a="checaTarefa" data-id="${t.id}" aria-label="Marcar como feita">${ic('check')}</button>
        <div class="tl-t" data-a="verTarefa" data-id="${t.id}"><b>${esc(t.titulo)}</b><span>${t.cliente_id ? tagCli(t.cliente_id) : ''}${p ? `<em>${esc(p.titulo)}</em>` : ''}</span></div>
        ${t.data ? `<span class="tl-d" style="color:${prazoCor(t.data, f)}">${prazoTxt(t.data)}</span>` : ''}</div>`; };
    const sort = l => l.sort((a, b) => (a.data || '9').localeCompare(b.data || '9') || (a.created_at || '').localeCompare(b.created_at || ''));
    const total = abertas.length;
    return intro('Tarefas', total ? `${grupos[1][2].length ? `${grupos[1][2].length} para hoje` : 'Nada marcado para hoje'}${grupos[0][2].length ? `, ${grupos[0][2].length} atrasada${grupos[0][2].length > 1 ? 's' : ''}` : ''}. Marque o círculo quando terminar.` : 'Tudo em dia. Escreva abaixo o que precisa fazer.', `<select class="in" id="fcli" style="width:auto;min-width:180px">${optsClientes(S.filtroCli).replace('Sem cliente', 'Todos os clientes')}</select>`) + sw + `
    <form class="card tl-add" id="tlAdd"><input class="in" name="t" placeholder="O que precisa fazer? Escreva e Enter" autocomplete="off"><select class="in sm" name="c">${optsClientes(S.filtroCli || '')}</select><select class="in sm" name="d"><option value="${h0}">Hoje</option><option value="${am}">Amanhã</option><option value="">Sem data</option></select><button class="btn pri sm">${ic('plus')}Adicionar</button></form>
    ${grupos.filter(g => g[2].length).map(([k, n, l, c]) => `<div class="tl-g"><div class="tl-h"><i style="background:${c}"></i>${n}<span>${l.length}</span></div><div class="card tl-l">${sort(l).map(linha).join('')}</div></div>`).join('')}
    ${!total ? `<div class="card empty" style="padding:40px;text-align:center">Nenhuma tarefa aberta${S.filtroCli ? ' para esse cliente' : ''}.</div>` : ''}
    ${feitasHoje.length ? `<details class="tl-g tl-feitas"><summary><i style="background:var(--ok)"></i>Feitas hoje<span>${feitasHoje.length}</span></summary><div class="card tl-l">${feitasHoje.map(linha).join('')}</div></details>` : ''}`;
  };
})();
// guarda quando a tarefa foi feita, para a lista "Feitas hoje"
(function () { const orig = A.checaTarefa; A.checaTarefa = el => { const t = item(el.dataset.id); if (t) { t.dados = Object.assign({}, t.dados); if (t.status !== 'feito') t.dados.feito_em = hoje(); else delete t.dados.feito_em; } return orig(el); }; })();
A.tfModo = el => { S.tfModo = el.dataset.v; localStorage.setItem('mesa-tf-modo', S.tfModo); render(); };
DEPOIS.push(() => {
  const f = $('#tlAdd'); if (!f || S.view !== 'tarefas') return;
  f.onsubmit = async e => {
    e.preventDefault(); const t = f.t.value.trim(); if (!t) return f.t.focus();
    const it = await criaItem({ tipo: 'tarefa', titulo: t, status: 'a_fazer', cliente_id: f.c.value || null, data: f.d.value || null });
    if (it) { document.body.classList.add('quieto'); render(); const n = $('#tlAdd input[name=t]'); if (n) n.focus(); }
  };
});
