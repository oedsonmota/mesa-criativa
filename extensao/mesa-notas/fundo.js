/* Mesa · Notas do Meet: guarda as reuniões e entrega para a Mesa Criativa quando ela pedir */
const pega = () => new Promise(ok => chrome.storage.local.get(['reunioes'], d => ok(d.reunioes || {})));
const resumo = r => ({ id: r.id, codigo: r.codigo, titulo: r.titulo, inicio: r.inicio, fim: r.fim, falas: (r.falas || []).length, chat: (r.chat || []).length, pessoas: [...new Set((r.falas || []).map(f => f.nome))], importada: !!r.importada });
async function responde(m) {
  const rs = await pega();
  if (m.tipo === 'ping') { const c = await conta(); return { ok: true, versao: chrome.runtime.getManifest().version, total: Object.keys(rs).length, conectada: !!c.chave, user: c.user || '' }; }
  if (m.tipo === 'conectar') {
    if (typeof m.chave !== 'string' || !/^mn_[0-9a-f]{64}$/.test(m.chave)) return { ok: false };
    await chrome.storage.local.set({ conta: { chave: m.chave, user: String(m.user || '') } });
    const d = await chrome.storage.local.get(['cfg']); const cfg = d.cfg || {};
    if (m.nome && !cfg.meuNome) await chrome.storage.local.set({ cfg: { ...cfg, meuNome: String(m.nome).slice(0, 40) } });
    envia(); return { ok: true };
  }
  if (m.tipo === 'desconectar') { await chrome.storage.local.remove('conta'); return { ok: true }; }
  if (m.tipo === 'listar') return { ok: true, reunioes: Object.values(rs).sort((a, b) => b.inicio.localeCompare(a.inicio)).map(resumo) };
  if (m.tipo === 'pegar') return { ok: true, reuniao: rs[m.id] || null };
  if (m.tipo === 'importada') { (m.ids || []).forEach(id => { if (rs[id]) rs[id].importada = true; }); await chrome.storage.local.set({ reunioes: rs }); return { ok: true }; }
  if (m.tipo === 'apagar') { (m.ids || []).forEach(id => delete rs[id]); await chrome.storage.local.set({ reunioes: rs }); return { ok: true }; }
  return { ok: false, erro: 'pedido desconhecido' };
}
chrome.runtime.onMessageExternal.addListener((m, s, resp) => { responde(m || {}).then(resp); return true; });
chrome.runtime.onMessage.addListener((m, s, resp) => { if (m && m.tipo && m.tipo !== 'status') { responde(m).then(resp); return true; } });

/* ---------- envio direto para a Mesa ----------
   A reunião vai para a sua conta durante a chamada (a cada minuto) e logo ao terminar.
   A chave fica guardada só nesta extensão e só serve para gravar reuniões; não lê nada da conta. */
const SB_URL = 'https://wymujobqugqukpigmulr.supabase.co';
const SB_KEY = 'sb_publishable_UOGA2K0C2KkHRiynIoCtdQ_ajJqf24u';
const conta = () => new Promise(ok => chrome.storage.local.get(['conta'], d => ok(d.conta || {})));
let enviando = false, tEnvio = 0;
async function envia() {
  if (enviando) return; enviando = true;
  try {
    const c = await conta(); if (!c.chave) return;
    const rs = await pega(); let mudou = false;
    for (const r of Object.values(rs)) {
      if (r.enviado === r.atualizado && (r.importada || !r.fim)) continue;
      if (!r.fim && r.enviadoEm && Date.now() - r.enviadoEm < 55000) continue; // durante a chamada, no máximo 1 vez por minuto
      const corpo = { id: r.id, conta: r.conta || '', codigo: r.codigo, titulo: r.titulo, inicio: r.inicio, fim: r.fim, falas: r.falas || [], chat: r.chat || [] };
      const res = await fetch(SB_URL + '/rest/v1/rpc/est_ext_salvar', { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_chave: c.chave, p_r: corpo }) });
      if (res.ok) { r.enviado = r.atualizado; r.enviadoEm = Date.now(); if (r.fim) r.importada = true; mudou = true; }
      else if (res.status === 400 && /chave/.test(await res.text())) { await chrome.storage.local.remove('conta'); break; } // desligada na Mesa
      else break; // sem internet ou fora do ar: tenta de novo no próximo minuto
    }
    if (mudou) { const atual = await pega(); for (const [id, r] of Object.entries(rs)) if (atual[id]) Object.assign(atual[id], { enviado: r.enviado, enviadoEm: r.enviadoEm, importada: r.importada }); await chrome.storage.local.set({ reunioes: atual }); }
  } catch (e) { } finally { enviando = false; }
}
chrome.storage.onChanged.addListener(m => { if (m.reunioes) { clearTimeout(tEnvio); tEnvio = setTimeout(envia, 1500); } });
chrome.alarms.create('mesa-envio', { periodInMinutes: 1 });
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'mesa-envio') envia(); });
chrome.runtime.onStartup.addListener(envia);
