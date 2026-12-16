/* Mesa Criativa · Canvas: abrir Illustrator (.ai) e PDF, e sugerir o desdobramento depois de abrir PSD, AI ou Figma.
   O .ai abre pela parte PDF que o Illustrator grava dentro dele (opção "Criar arquivo compatível com PDF", ligada por padrão).
   Cada prancheta vira uma prancheta da Mesa, como imagem em alta resolução. */
FX_EXTRA.pdfjs = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js';

async function fxAbreAI(file) {
  const c = ED.canvas; toast('Abrindo ' + file.name + '...');
  try {
    await fxLib('pdfjs');
    const lib = window.pdfjsLib; lib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
    const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const fs = fxFrames(); let x = fs.length ? Math.max(...fs.map(f => f.left + f.getScaledWidth())) + 120 : 0; const y = fs.length ? fs[0].top : 0;
    const nome = file.name.replace(/\.\w+$/, ''); const n = Math.min(doc.numPages, 20); let ultimo = null;
    for (let i = 1; i <= n; i++) {
      const pg = await doc.getPage(i); const v1 = pg.getViewport({ scale: 1 });
      const W = Math.round(v1.width), H = Math.round(v1.height);
      const esc = Math.min(4, 4096 / Math.max(W, H)); const v = pg.getViewport({ scale: esc });
      const cv = document.createElement('canvas'); cv.width = Math.round(v.width); cv.height = Math.round(v.height);
      await pg.render({ canvasContext: cv.getContext('2d'), viewport: v, background: 'rgba(0,0,0,0)' }).promise;
      const fr = fxNovoFrame(n > 1 ? `${nome} · ${i}` : nome, x, y, W, H); fr.set('fill', 'rgba(255,255,255,0)'); c.add(fr);
      const img = await new Promise(ok => fabric.Image.fromURL(cv.toDataURL('image/png'), ok));
      img.set({ left: x, top: y, scaleX: W / cv.width, scaleY: H / cv.height, nome: `Arte ${i}`, ajustes: {} }); c.add(img);
      ultimo = fr; x += W + 120;
    }
    fxMuda(); if (ultimo) { fxEnquadra(fxCaixa(ultimo), true); c.setActiveObject(ultimo); } c.requestRenderAll(); fxProps();
    toast(n > 1 ? `${n} pranchetas abertas.` : 'Arquivo aberto.'); fxSugereDesdobrar();
  } catch (e) {
    console.error(e);
    modal(`<h2>Não deu para abrir esse arquivo</h2><p class="sub">${/\.ai$/i.test(file.name) ? 'Esse .ai foi salvo sem a parte compatível com PDF. No Illustrator, use <b>Salvar como › Illustrator</b> e deixe marcado <b>"Criar arquivo compatível com PDF"</b>. Ou exporte em <b>PDF</b> ou <b>SVG</b> e abra aqui.' : 'O PDF pode estar protegido por senha ou corrompido.'}</p><div class="acts"><button class="btn pri" data-x>Entendi</button></div>`, () => fecha());
  }
}

// depois de abrir um arquivo, oferece o desdobramento da prancheta aberta
function fxSugereDesdobrar() {
  if (typeof nvDesdobrar !== 'function') return;
  let el = document.getElementById('fxSug'); if (el) el.remove();
  el = document.createElement('div'); el.id = 'fxSug'; el.className = 'fx-sug';
  el.innerHTML = `<span>Quer essa arte em outros formatos?</span><button class="btn sm pri">Desdobrar</button><button class="fx-sug-x" aria-label="Fechar">×</button>`;
  document.body.appendChild(el);
  el.querySelector('.btn').onclick = () => { el.remove(); nvDesdobrar(); };
  el.querySelector('.fx-sug-x').onclick = () => el.remove();
  setTimeout(() => el.isConnected && el.classList.add('sai'), 14000); setTimeout(() => el.isConnected && el.remove(), 14600);
}

(function () {
  const img0 = fxImagem; fxImagem = function (file, pos) { if (/\.(ai|pdf)$/i.test(file.name) || file.type === 'application/pdf' || file.type === 'application/postscript') return fxAbreAI(file); return img0(file, pos); };
  const psd0 = fxAbrePSD; fxAbrePSD = async function (file) { const r = await psd0(file); fxSugereDesdobrar(); return r; };
  if (typeof fgImporta === 'function') { const fg0 = fgImporta; fgImporta = async function () { const r = await fg0.apply(this, arguments); if (fxFrames().length) fxSugereDesdobrar(); return r; }; }
})();

// os seletores de arquivo do Canvas passam a aceitar .ai e .pdf
DEPOIS.push(() => {
  ['fxabrir', 'fxfile'].forEach(id => { const i = document.getElementById(id); if (i && !/\.ai/.test(i.accept)) i.accept += ',.ai,.pdf,application/pdf'; });
  const a = document.getElementById('fxabrir');
  if (a && !a.dataset.ai) { a.dataset.ai = 1; const o = a.onchange; a.onchange = e => { const f = e.target.files[0]; if (f && /\.(ai|pdf)$/i.test(f.name)) { e.target.value = ''; return fxAbreAI(f); } return o && o(e); }; }
});
