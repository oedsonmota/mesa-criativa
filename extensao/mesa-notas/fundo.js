/* Mesa · Notas do Meet: guarda as reuniões e entrega para a Mesa Criativa quando ela pedir */
const pega = () => new Promise(ok => chrome.storage.local.get(['reunioes'], d => ok(d.reunioes || {})));
const resumo = r => ({ id: r.id, codigo: r.codigo, titulo: r.titulo, inicio: r.inicio, fim: r.fim, falas: (r.falas || []).length, chat: (r.chat || []).length, pessoas: [...new Set((r.falas || []).map(f => f.nome))], importada: !!r.importada });
async function responde(m) {
  const rs = await pega();
  if (m.tipo === 'ping') return { ok: true, versao: chrome.runtime.getManifest().version, total: Object.keys(rs).length };
  if (m.tipo === 'listar') return { ok: true, reunioes: Object.values(rs).sort((a, b) => b.inicio.localeCompare(a.inicio)).map(resumo) };
  if (m.tipo === 'pegar') return { ok: true, reuniao: rs[m.id] || null };
  if (m.tipo === 'importada') { (m.ids || []).forEach(id => { if (rs[id]) rs[id].importada = true; }); await chrome.storage.local.set({ reunioes: rs }); return { ok: true }; }
  if (m.tipo === 'apagar') { (m.ids || []).forEach(id => delete rs[id]); await chrome.storage.local.set({ reunioes: rs }); return { ok: true }; }
  return { ok: false, erro: 'pedido desconhecido' };
}
chrome.runtime.onMessageExternal.addListener((m, s, resp) => { responde(m || {}).then(resp); return true; });
chrome.runtime.onMessage.addListener((m, s, resp) => { if (m && m.tipo && m.tipo !== 'status') { responde(m).then(resp); return true; } });
