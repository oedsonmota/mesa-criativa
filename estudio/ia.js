/* Mesa Criativa · IA conectada: o ChatGPT (chave da API da OpenAI) trabalha dentro da Mesa.
   A chave fica só neste navegador. Se não houver chave da OpenAI, usa a do Google Gemini quando existir. */
const IA = {
  ls(k, v) { try { if (v === undefined) return localStorage.getItem(k) || ''; if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { return ''; } },
  get chave() { return IA.ls('mesa-openai'); },
  get modelo() { return IA.ls('mesa-openai-modelo') || 'gpt-5.6-terra'; },
  get gemini() { return IA.ls('mesa-gkey'); },
  get pronta() { return !!(IA.chave || IA.gemini); },
  get nome() { return IA.chave ? 'ChatGPT' : IA.gemini ? 'Gemini' : ''; },
  // pede um texto (ou um JSON, com json:true) à IA conectada
  async pede(sistema, usuario, op = {}) {
    if (IA.chave) {
      const r = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + IA.chave },
        body: JSON.stringify({ model: IA.modelo, messages: [{ role: 'system', content: sistema }, { role: 'user', content: usuario }], ...(op.json ? { response_format: { type: 'json_object' } } : {}) })
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(IA.erro(r.status, j.error && j.error.message));
      const t = (j.choices && j.choices[0] && j.choices[0].message.content || '').trim();
      return op.json ? IA.parse(t) : t;
    }
    if (IA.gemini) {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': IA.gemini },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: sistema }] }, contents: [{ role: 'user', parts: [{ text: usuario }] }], ...(op.json ? { generationConfig: { responseMimeType: 'application/json' } } : {}) })
      });
      const j = await r.json().catch(() => ({}));
      const t = (j.candidates && j.candidates[0] && j.candidates[0].content.parts.map(p => p.text || '').join('') || '').trim();
      if (!t) throw new Error((j.error && j.error.message) || 'O Gemini não respondeu.');
      return op.json ? IA.parse(t) : t;
    }
    throw new Error('Conecte o ChatGPT primeiro.');
  },
  parse(t) { try { return JSON.parse(t); } catch (e) { const m = t.match(/\{[\s\S]*\}/); if (m) return JSON.parse(m[0]); throw new Error('A IA respondeu fora do formato.'); } },
  erro(st, m) {
    if (st === 401) return 'A OpenAI recusou a chave. Confira se ela foi copiada inteira.';
    if (st === 429) return /quota|billing/i.test(m || '') ? 'A conta da OpenAI está sem crédito. Adicione saldo em platform.openai.com › Billing.' : 'Muitos pedidos seguidos. Tente de novo em um minuto.';
    if (st === 404) return 'Esse modelo não está liberado na sua conta. Escolha outro em "IA conectada".';
    return m || 'A OpenAI não respondeu.';
  },
  async modelos(k) {
    const r = await fetch('https://api.openai.com/v1/models', { headers: { Authorization: 'Bearer ' + k } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(IA.erro(r.status, j.error && j.error.message));
    return (j.data || []).map(m => m.id).filter(id => /^(gpt|o\d|chat)/.test(id) && !/(audio|realtime|transcribe|tts|image|search|embedding|moderation|instruct|codex|\d{4}-\d{2}-\d{2})/.test(id)).sort().reverse();
  }
};
// ordem de preferência quando a lista de modelos chega
const IA_PREF = [/^gpt-6[.\d]*-terra$/, /^gpt-5\.6-terra$/, /^gpt-5\.\d+-terra$/, /^gpt-5\.\d+-mini$/, /^gpt-5-mini$/, /^gpt-5\.\d+$/, /^gpt-4\.1-mini$/];
const iaEscolhe = ms => { for (const re of IA_PREF) { const m = ms.find(x => re.test(x)); if (m) return m; } return ms[0] || 'gpt-5-mini'; };

A.iaConectar = () => {
  const tem = !!IA.chave;
  modal(`<h2>${ic('spark')} IA conectada</h2>
  <p class="sub">${tem ? `O <b>ChatGPT</b> está trabalhando na Mesa com o modelo <b>${esc(IA.modelo)}</b>.` : 'Conecte o ChatGPT para a Mesa organizar o seu dia, fazer atas, montar propostas e cuidar da esteira de clientes.'}</p>
  ${tem ? '' : `<ol class="ia-passos"><li>Entre em <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener">platform.openai.com/api-keys</a> com a sua conta do ChatGPT.</li><li>Clique em <b>Create new secret key</b> e copie a chave (começa com <code>sk-</code>).</li><li>Cole aqui embaixo.</li></ol>
  <p class="small mut">A assinatura do ChatGPT Plus não se conecta em outros apps: a API é cobrada à parte, por uso. Organizar o dia custa centavos. Se a conta não tiver saldo, adicione em <b>Billing</b>.</p>`}
  <label class="f"><span>${tem ? 'Trocar a chave' : 'Chave da API da OpenAI'}</span><input class="in" id="iak" type="password" autocomplete="off" placeholder="${tem ? '•••• ' + esc(IA.chave.slice(-4)) : 'sk-...'}"></label>
  <label class="f" id="iamw" ${tem ? '' : 'hidden'}><span>Modelo</span><select class="in" id="iam">${tem ? `<option>${esc(IA.modelo)}</option>` : ''}</select></label>
  <p class="small mut">A chave fica guardada só neste navegador. Ela não vai para o servidor da Mesa.</p>
  <div class="acts" style="justify-content:space-between">${tem ? `<button class="btn ghost" type="button" id="iaoff" style="color:var(--bad)">Desconectar</button>` : '<span></span>'}<div class="row"><button class="btn" data-x>Fechar</button><button class="btn pri" id="iaok">${tem ? 'Salvar' : 'Conectar'}</button></div></div>`, async () => {
    const k = $('#iak').value.trim(); const ok = $('#iaok');
    if (!k && tem) { IA.ls('mesa-openai-modelo', $('#iam').value); fecha(); render(); return toast('Modelo salvo.'); }
    if (!/^sk-[\w-]{20,}$/.test(k)) return toast('Essa chave não parece certa. Ela começa com sk-.');
    ok.disabled = true; ok.textContent = 'Testando...';
    try {
      const ms = await IA.modelos(k);
      IA.ls('mesa-openai', k); IA.ls('mesa-openai-modelo', iaEscolhe(ms));
      fecha(); render(); toast('ChatGPT conectado. Modelo: ' + IA.modelo + '.');
    } catch (e) { ok.disabled = false; ok.textContent = 'Conectar'; toast(e.message); }
  });
  if (tem) {
    IA.modelos(IA.chave).then(ms => { const s = $('#iam'); if (s && ms.length) s.innerHTML = ms.map(m => `<option ${m === IA.modelo ? 'selected' : ''}>${esc(m)}</option>`).join(''); }).catch(() => {});
    $('#iaoff').onclick = () => { if (!confirm('Desconectar o ChatGPT desta Mesa?')) return; IA.ls('mesa-openai', ''); IA.ls('mesa-openai-modelo', ''); fecha(); render(); toast('ChatGPT desconectado.'); };
  }
};

// a ata da reunião passa a usar a IA conectada
(function () {
  const ata0 = A.rnAta; if (!ata0) return;
  A.rnAta = async el => {
    if (!IA.chave) return ata0(el);
    const r = item(S.id); toast('O ChatGPT está fazendo a ata...');
    try {
      const t = await IA.pede('Você faz atas de reunião em português do Brasil, em texto simples, sem markdown. Seja fiel ao que foi falado e não invente nada.',
        `Faça a ata com: participantes; resumo em 3 a 5 frases; decisões tomadas; tarefas (quem faz, o quê e prazo, se foi dito); pontos em aberto; próximos passos.\n\n${txtReuniao(r)}`);
      r.dados = { ...r.dados, ata: t }; await salvaItem(r, true); render(); toast('Ata pronta.');
    } catch (e) { toast(e.message); }
  };
})();
