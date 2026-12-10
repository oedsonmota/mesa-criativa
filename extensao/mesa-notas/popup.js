const $ = s => document.querySelector(s); const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
chrome.storage.local.get(['cfg', 'reunioes'], d => {
  const cfg = d.cfg || {}; $('#nome').value = cfg.meuNome || ''; $('#esc').checked = cfg.esconder !== false;
  const rs = Object.values(d.reunioes || {}).sort((a, b) => b.inicio.localeCompare(a.inicio)).slice(0, 5);
  $('#lista').innerHTML = rs.length ? rs.map(r => `<div class="r"><b>${esc(r.titulo)}</b><span>${new Date(r.inicio).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })} · ${(r.falas || []).length} falas${(r.chat || []).length ? ' · ' + r.chat.length + ' no chat' : ''}${r.importada ? ' · na Mesa' : ''}</span></div>`).join('') : '<div class="vz">Nenhuma reunião ainda. Entre numa chamada do Meet e a captura começa sozinha.</div>';
});
const grava = () => chrome.storage.local.get(['cfg'], d => chrome.storage.local.set({ cfg: { ...(d.cfg || {}), meuNome: $('#nome').value.trim(), esconder: $('#esc').checked } }));
$('#nome').onchange = grava; $('#esc').onchange = grava;
chrome.tabs.query({ url: 'https://meet.google.com/*' }, tabs => {
  const st = $('#st'); const t = tabs[0];
  if (!t) { st.innerHTML = '<i></i><div>Nenhuma chamada aberta.<small>Abra o Meet e entre na reunião.</small></div>'; return; }
  chrome.tabs.sendMessage(t.id, { tipo: 'status' }, r => {
    if (chrome.runtime.lastError || !r) { st.innerHTML = '<i></i><div>Recarregue a aba do Meet<small>A extensão foi instalada depois que a aba abriu.</small></div>'; return; }
    if (!r.gravando) { st.innerHTML = '<i></i><div>Esperando você entrar na chamada.</div>'; return; }
    st.classList.add('on'); st.innerHTML = `<i></i><div>Guardando a reunião ${esc(r.codigo)}<small>${r.falas} falas · ${r.chat} no chat${r.legendas ? '' : ' · ligando as legendas...'}${r.idioma === 'falhou' ? ' · legendas em outro idioma' : r.idioma === 'trocado' ? ' · troquei a legenda para português' : ''}</small></div>`;
  });
});
