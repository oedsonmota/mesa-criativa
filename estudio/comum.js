/* Mesa Criativa · código comum ao app do estúdio e à sala do cliente */
window.SEDE = (function () {
  const APP = 'Mesa Criativa';
  const SB_URL = 'https://wymujobqugqukpigmulr.supabase.co';
  const SB_KEY = 'sb_publishable_UOGA2K0C2KkHRiynIoCtdQ_ajJqf24u';
  const sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true } });

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const brl = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const dataBR = d => { if (!d) return ''; const x = typeof d === 'string' && d.length === 10 ? new Date(d + 'T12:00:00') : new Date(d); return x.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).replace('.', ''); };
  const hoje = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const linhas = t => String(t || '').split('\n').map(s => s.trim()).filter(Boolean);
  const soDig = s => String(s || '').replace(/\D/g, '');
  const zap = (tel, txt) => { let d = soDig(tel); if (d && d.length <= 11) d = '55' + d; return 'https://wa.me/' + d + '?text=' + encodeURIComponent(txt || ''); };

  /* Pix copia e cola (BR Code estático) */
  function crc16(s) { let c = 0xFFFF; for (let i = 0; i < s.length; i++) { c ^= s.charCodeAt(i) << 8; for (let j = 0; j < 8; j++) c = (c & 0x8000) ? ((c << 1) ^ 0x1021) : (c << 1); c &= 0xFFFF; } return c.toString(16).toUpperCase().padStart(4, '0'); }
  const tlv = (id, v) => id + String(v.length).padStart(2, '0') + v;
  const limpo = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
  function pixChave(tipo, k) {
    k = String(k || '').trim();
    if (tipo === 'cpf' || tipo === 'cnpj') return soDig(k);
    if (tipo === 'telefone') { let d = soDig(k); if (d.length <= 11) d = '55' + d; return '+' + d; }
    if (tipo === 'email') return k.toLowerCase();
    return k;
  }
  function pix({ tipo, chave, nome, cidade, valor, txid }) {
    if (!chave) return '';
    const conta = tlv('00', 'br.gov.bcb.pix') + tlv('01', pixChave(tipo, chave));
    let p = tlv('00', '01') + tlv('26', conta) + tlv('52', '0000') + tlv('53', '986');
    if (Number(valor) > 0) p += tlv('54', Number(valor).toFixed(2));
    p += tlv('58', 'BR') + tlv('59', limpo(nome).slice(0, 25) || 'RECEBEDOR') + tlv('60', limpo(cidade).slice(0, 15) || 'BRASIL');
    p += tlv('62', tlv('05', String(txid || '***').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***'));
    p += '6304';
    return p + crc16(p);
  }
  function qrSvg(texto, px) {
    if (!window.qrcode || !texto) return '';
    const q = window.qrcode(0, 'M'); q.addData(texto); q.make();
    const n = q.getModuleCount(); const cel = Math.max(2, Math.floor((px || 200) / (n + 4)));
    return q.createSvgTag({ cellSize: cel, margin: cel * 2, scalable: true });
  }
  async function copiar(t) { try { await navigator.clipboard.writeText(t); return true; } catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; } }

  function toast(msg) {
    let el = document.getElementById('toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); }
    el.textContent = msg; el.className = 'on'; clearTimeout(el._t); el._t = setTimeout(() => el.className = '', 2600);
  }

  const ERROS = {
    PLANO_GRATIS_LIMITE: 'No plano grátis você trabalha com 1 cliente.',
    JA_RESPONDIDA: 'Esta proposta já foi respondida.',
    PROPOSTA_VENCIDA: 'Esta proposta passou da validade. Fale com o estúdio para renovar.',
    NOME_INVALIDO: 'Escreva seu nome completo.',
    DOC_INVALIDO: 'Confira o CPF ou CNPJ.',
    DIGA_O_AJUSTE: 'Escreva o que precisa mudar.',
    NAO_ENCONTRADA: 'Não encontramos esta proposta.'
  };
  const erro = e => { const m = (e && (e.message || e.msg)) || String(e || ''); const k = Object.keys(ERROS).find(k => m.includes(k)); return k ? ERROS[k] : m; };

  const LOGO = (px, cor, miolo) => `<svg width="${px || 28}" height="${px || 28}" viewBox="0 0 36 36" aria-label="Mesa Criativa" style="display:block;color:${cor || 'currentColor'}"><g fill="currentColor" stroke="currentColor" stroke-width=".5" stroke-linejoin="round"><path class="lg-m" d="M3.5 13.2 13 7.5h19.5L23 13.2z" fill="${miolo || 'currentColor'}" stroke="${miolo || 'currentColor'}"/><g class="lg-c"><path d="M3.5 14.8H23v2.6H3.5z"/><path d="M24.4 14.3 32.5 9.4v2.6l-8.1 4.9z"/><path d="M3.5 16h3.4v12.5H3.5z"/><path d="M19.6 16H23v15H19.6z"/><path d="M29.1 12h3.4v12.2h-3.4z"/></g></g></svg>`;
  const MARCA = px => `<span class="marca">${LOGO(px)}<span>mesa criativa</span></span>`;
  (function () { const l = document.createElement('link'); l.rel = 'icon'; l.href = 'data:image/svg+xml,' + encodeURIComponent(LOGO(64, '#EDEDED').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); document.head.appendChild(l); })();
  return { LOGO, MARCA, APP, sb, esc, brl, dataBR, hoje, linhas, soDig, zap, pix, qrSvg, copiar, toast, erro };
})();
