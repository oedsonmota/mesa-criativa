// Mesa Criativa · painel da área do cliente
// POST com o login do estúdio: contas dos clientes (criar com senha provisória, nova senha, bloquear, reativar, apagar)
//   e e-mails de teste. ?a=fila (pg_cron, a cada minuto): manda os avisos por e-mail que o banco enfileirou.
// Segredos: RESEND_API_KEY (obrigatório para e-mail), MAIL_FROM (ex.: avisos@edsonmota.com), MESA_SITE.
import { createClient } from "npm:@supabase/supabase-js@2";

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const db = createClient(SB_URL, (Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SUPABASE_SECRET_KEY"))!, { auth: { persistSession: false } });
const RESEND = Deno.env.get("RESEND_API_KEY") || "";
const FROM = Deno.env.get("MAIL_FROM") || "avisos@edsonmota.com";
const SITE = (Deno.env.get("MESA_SITE") || "https://mesa.edsonmota.com/estudio/").replace(/\/?$/, "/");
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, apikey, content-type, x-client-info", "access-control-allow-methods": "POST,OPTIONS" };
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "content-type": "application/json" } });
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const brl = (v: number) => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = (d: string) => d ? d.slice(0, 10).split("-").reverse().join("/") : "";

// ---------- modelos de e-mail (o estúdio pode reescrever no painel) ----------
export const MODELOS: Record<string, { assunto: string; texto: string; botao: string }> = {
  mensagem: { assunto: "{estudio} te mandou uma mensagem", texto: "Oi, {cliente}.\n\nTem mensagem nova sobre o projeto {projeto}:\n\n{itens}\n\nVocê pode responder direto pela sua área do projeto.", botao: "Ver a conversa" },
  arquivo: { assunto: "Arquivos novos em {projeto}", texto: "Oi, {cliente}.\n\nAcabei de colocar arquivos novos no projeto {projeto}:\n\n{itens}\n\nEles ficam guardados na sua área. É só entrar para baixar quando quiser.", botao: "Ver os arquivos" },
  etapa: { assunto: "{projeto}: etapa concluída", texto: "Oi, {cliente}.\n\nConcluímos mais uma parte do projeto {projeto}:\n\n{itens}\n\nEntre na sua área para ver como ficou e me dar seu retorno.", botao: "Ver o projeto" },
  cobranca: { assunto: "Nova cobrança de {estudio}", texto: "Oi, {cliente}.\n\nTem uma cobrança nova no projeto {projeto}:\n\n{itens}\n\nNa sua área estão os dados para pagar por Pix.", botao: "Ver a cobrança" },
  lembrete: { assunto: "Lembrete de pagamento · {projeto}", texto: "Oi, {cliente}.\n\nPassando para lembrar do pagamento:\n\n{itens}\n\nSe você já pagou, pode desconsiderar este e-mail.", botao: "Ver os dados para pagar" },
  acesso: { assunto: "Seu acesso ao projeto com {estudio}", texto: "Oi, {cliente}.\n\nCriei um espaço só seu para acompanhar o projeto, conversar comigo e receber os arquivos.\n\nE-mail: {email}\nSenha provisória: {senha}\n\nNo primeiro acesso você escolhe a sua própria senha.", botao: "Entrar na minha área" },
};

type Studio = { user_id: string; nome: string; email: string; cor: string; logo_url: string; emails: any; area: any };

function linhas(tipo: string, itens: any[]): string {
  return (itens || []).slice(0, 20).map((x) => {
    if (typeof x === "string") return tipo === "mensagem" ? `"${x}"` : "• " + x;
    return `• ${x.descricao} · ${brl(x.valor)} · ${x.hoje ? "vence hoje" : "vence em " + dataBR(x.vencimento)}`;
  }).join("\n");
}
function preenche(t: string, v: Record<string, string>) { return t.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m)); }

function html(st: Studio, corpo: string, botao: string, link: string) {
  const cor = /^#[0-9a-f]{6}$/i.test(st.cor || "") ? st.cor : "#161616";
  const topo = st.logo_url && /^https:\/\//.test(st.logo_url)
    ? `<img src="${esc(st.logo_url)}" alt="${esc(st.nome)}" height="36" style="display:block;height:36px;max-width:200px;border:0">`
    : `<div style="font:600 17px/1.2 -apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#161616">${esc(st.nome)}</div>`;
  const ps = esc(corpo).split(/\n{2,}/).map((p) => `<p style="margin:0 0 16px;font:15px/1.6 -apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#2b2b2b">${p.replace(/\n/g, "<br>")}</p>`).join("");
  const btn = link ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 4px"><tr><td style="border-radius:10px;background:${cor}"><a href="${esc(link)}" style="display:inline-block;padding:13px 22px;font:600 15px -apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#ffffff;text-decoration:none;border-radius:10px">${esc(botao)}</a></td></tr></table>` : "";
  return `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f3f2ef;padding:32px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e6e4df">
<tr><td style="height:4px;background:${cor}"></td></tr>
<tr><td style="padding:28px 32px 8px">${topo}</td></tr>
<tr><td style="padding:16px 32px 28px">${ps}${btn}</td></tr>
<tr><td style="padding:18px 32px;border-top:1px solid #eeece8;font:12px/1.5 -apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#8a8780">Enviado por ${esc(st.nome)}${st.email ? ` · ${esc(st.email)}` : ""}. Para responder, é só responder este e-mail ou falar pela sua área do projeto.</td></tr>
</table></td></tr></table></body></html>`;
}

async function envia(st: Studio, para: string, assunto: string, corpo: string, botao: string, link: string) {
  if (!RESEND) throw new Error("O envio de e-mail ainda não foi ligado.");
  const nome = String((st.emails || {}).remetente || st.nome || "Mesa Criativa").replace(/[<>"\r\n]/g, "").slice(0, 60);
  const resp = String((st.emails || {}).responder || st.email || "").trim();
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${RESEND}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: `${nome} <${FROM}>`, to: [para], subject: assunto.slice(0, 180), html: html(st, corpo, botao, link), text: corpo + (link ? `\n\n${botao}: ${link}` : ""), ...(/^\S+@\S+\.\S+$/.test(resp) ? { reply_to: resp } : {}) }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${(await r.text()).slice(0, 200)}`);
}

function monta(st: Studio, tipo: string, v: Record<string, string>, livre?: { assunto?: string; texto?: string }) {
  const m = { ...(MODELOS[tipo] || { assunto: "", texto: "", botao: "Abrir minha área" }), ...(((st.emails || {}).modelos || {})[tipo] || {}) };
  if (tipo === "livre") { m.assunto = livre?.assunto || "Mensagem de {estudio}"; m.texto = livre?.texto || ""; m.botao = "Abrir minha área"; }
  return { assunto: preenche(m.assunto, v), corpo: preenche(m.texto, v), botao: m.botao || "Abrir minha área" };
}

// ---------- fila ----------
async function fila(soDoUser?: string) {
  if (!RESEND) return { enviados: 0, aviso: "sem RESEND_API_KEY" };
  if (!soDoUser) await db.rpc("est_lembretes");
  let q = db.from("est_emails").select("*").eq("status", "pendente").order("created_at").limit(40);
  if (soDoUser) q = q.eq("user_id", soDoUser); else q = q.lt("created_at", new Date(Date.now() - 90_000).toISOString()); // espera 1 min e meio para juntar avisos
  const { data: fs } = await q;
  let enviados = 0;
  for (const e of fs || []) {
    const marca = (o: Record<string, unknown>) => db.from("est_emails").update(o).eq("id", e.id);
    try {
      const [{ data: st }, { data: c }, { data: p }] = await Promise.all([
        db.from("est_studios").select("user_id,nome,email,cor,logo_url,emails,area").eq("user_id", e.user_id).single(),
        db.from("est_clientes").select("id,nome,email,acesso,user_id").eq("id", e.cliente_id).single(),
        e.projeto_id ? db.from("est_projetos").select("id,titulo,token,status").eq("id", e.projeto_id).single() : Promise.resolve({ data: null }),
      ]);
      if (!st || !c || c.user_id !== e.user_id) { await marca({ status: "pulado", erro: "cliente não encontrado" }); continue; }
      const ativos = (st.emails || {}).ativo || {};
      if (e.tipo !== "livre" && ativos[e.tipo === "lembrete" ? "cobranca" : e.tipo] === false) { await marca({ status: "pulado", erro: "aviso desligado" }); continue; }
      if (c.acesso !== "ativo" || !/^\S+@\S+\.\S+$/.test((c.email || "").trim())) { await marca({ status: "pulado", erro: "cliente sem acesso ativo" }); continue; }
      const v = { cliente: (c.nome || "").split(" ")[0], projeto: p?.titulo || "seu projeto", estudio: st.nome || "", itens: linhas(e.tipo, (e.dados || {}).itens || []) };
      const { assunto, corpo, botao } = monta(st, e.tipo, v, e.dados);
      const link = p?.token ? `${SITE}cliente.html?t=${p.token}` : `${SITE}cliente.html`;
      await envia(st, c.email.trim(), assunto, corpo, botao, link);
      await marca({ status: "enviado", enviado_em: new Date().toISOString(), para: c.email.trim(), assunto }); enviados++;
    } catch (err) { await marca({ status: "erro", erro: String((err as Error).message || err).slice(0, 300) }); }
  }
  return { enviados };
}

// ---------- contas dos clientes ----------
const senhaOk = (s: string) => typeof s === "string" && s.length >= 8 && s.length <= 72;
async function contaDe(email: string) { const { data } = await db.rpc("est_adm_conta", { p_email: email }); return data as null | { id: string; meta: any; banido: boolean; entrou: string | null }; }

async function acao(uid: string, ownerEmail: string, b: any) {
  const { data: st } = await db.from("est_studios").select("user_id,nome,email,cor,logo_url,emails,area").eq("user_id", uid).single();
  if (!st) return json({ erro: "Estúdio não encontrado." }, 404);
  if (b.acao === "teste") {
    const tipo = MODELOS[b.tipo] ? b.tipo : "mensagem";
    const amostra: Record<string, any[]> = { mensagem: ["Oi! Subi a nova versão do logo, me diz o que achou."], arquivo: ["Manual da marca.pdf", "Logo final.zip"], etapa: ["Conceito visual"], cobranca: [{ descricao: "Entrada", valor: 1500, vencimento: new Date().toISOString() }], lembrete: [{ descricao: "Segunda parcela", valor: 1500, vencimento: new Date().toISOString(), hoje: true }], acesso: [] };
    const st2 = b.modelos ? { ...st, emails: { ...(st.emails || {}), modelos: { ...((st.emails || {}).modelos || {}), ...b.modelos } } } : st;
    const v = { cliente: "Ana", projeto: "Marca Ateliê Prado", estudio: st.nome || "", itens: linhas(tipo, amostra[tipo] || []), email: "ana@exemplo.com", senha: "exemplo123" };
    const { assunto, corpo, botao } = monta(st2, tipo, v);
    try { await envia(st2, ownerEmail, "[Teste] " + assunto, corpo, botao, SITE + "cliente.html"); return json({ ok: true, para: ownerEmail }); }
    catch (e) { return json({ erro: (e as Error).message }, 400); }
  }
  if (b.acao === "enviar_fila") return json(await fila(uid));

  const { data: c } = await db.from("est_clientes").select("*").eq("id", b.cliente_id).eq("user_id", uid).single();
  if (!c) return json({ erro: "Cliente não encontrado." }, 404);
  const email = String(c.email || "").trim().toLowerCase();
  const conta = email ? await contaDe(email) : null;
  const minha = !!(conta && conta.meta && conta.meta.tipo === "cliente" && conta.meta.criada_por === uid);
  const proj = async () => { const { data } = await db.from("est_projetos").select("token").eq("cliente_id", c.id).neq("status", "rascunho").order("updated_at", { ascending: false }).limit(1); return data && data[0] ? data[0].token : ""; };
  const mandaAcesso = async (senha: string) => {
    const tok = await proj(); const v = { cliente: (c.nome || "").split(" ")[0], projeto: "", estudio: st.nome || "", itens: "", email, senha };
    const { assunto, corpo, botao } = monta(st, "acesso", v);
    await envia(st, email, assunto, corpo, botao, `${SITE}cliente.html${tok ? "?t=" + tok : ""}`);
  };

  if (b.acao === "criar" || b.acao === "senha") {
    if (!/^\S+@\S+\.\S+$/.test(email)) return json({ erro: "Coloque o e-mail do cliente primeiro." }, 400);
    if (!senhaOk(b.senha)) return json({ erro: "A senha precisa ter pelo menos 8 caracteres." }, 400);
    if (conta && !minha) {
      if (b.acao === "senha") return json({ erro: "Esse cliente criou a própria conta. Só ele pode trocar a senha, pelo \"Esqueci a senha\"." }, 400);
      await db.from("est_clientes").update({ acesso: "ativo", conta_id: conta.id }).eq("id", c.id);
      return json({ ok: true, existente: true });
    }
    let id = conta?.id;
    if (conta) {
      const { error } = await db.auth.admin.updateUserById(conta.id, { password: b.senha, ban_duration: "none", user_metadata: { ...conta.meta, trocar_senha: true } });
      if (error) return json({ erro: error.message }, 400);
    } else {
      const { data, error } = await db.auth.admin.createUser({ email, password: b.senha, email_confirm: true, user_metadata: { tipo: "cliente", criada_por: uid, trocar_senha: true, nome: c.nome } });
      if (error) return json({ erro: error.message }, 400); id = data.user.id;
    }
    await db.from("est_clientes").update({ acesso: "ativo", conta_id: id }).eq("id", c.id);
    let enviado = false, erroEmail = "";
    if (b.enviar) { try { await mandaAcesso(b.senha); enviado = true; } catch (e) { erroEmail = (e as Error).message; } }
    return json({ ok: true, enviado, erroEmail, link: `${SITE}cliente.html` });
  }
  if (b.acao === "bloquear" || b.acao === "reativar") {
    const bloq = b.acao === "bloquear";
    await db.from("est_clientes").update({ acesso: bloq ? "bloqueado" : "ativo" }).eq("id", c.id);
    if (minha && conta) await db.auth.admin.updateUserById(conta.id, { ban_duration: bloq ? "876000h" : "none" });
    return json({ ok: true });
  }
  if (b.acao === "apagar") {
    await db.from("est_clientes").update({ acesso: "", conta_id: null }).eq("id", c.id);
    if (minha && conta) {
      // só apaga a conta se nenhum outro estúdio usa esse e-mail
      const { count } = await db.from("est_clientes").select("id", { count: "exact", head: true }).ilike("email", email).neq("user_id", uid);
      if (!count) await db.auth.admin.deleteUser(conta.id);
    }
    return json({ ok: true });
  }
  if (b.acao === "status") {
    return json({ ok: true, conta: !!conta, minha, banido: !!conta?.banido, entrou: conta?.entrou || null, trocar_senha: !!conta?.meta?.trocar_senha });
  }
  return json({ erro: "Ação desconhecida." }, 400);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const a = new URL(req.url).searchParams.get("a");
  try {
    if (a === "fila") return json(await fila());
    if (req.method !== "POST") return json({ erro: "use POST" }, 405);
    const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: u } = await db.auth.getUser(jwt);
    if (!u?.user) return json({ erro: "Entre na sua conta." }, 401);
    if (u.user.user_metadata?.tipo === "cliente") return json({ erro: "Sem permissão." }, 403);
    const b = await req.json().catch(() => ({}));
    if (b.acao === "config") return json({ ok: true, email_ligado: !!RESEND, de: FROM, modelos: MODELOS });
    return await acao(u.user.id, u.user.email || "", b);
  } catch (e) { return json({ erro: String((e as Error).message || e) }, 500); }
});
