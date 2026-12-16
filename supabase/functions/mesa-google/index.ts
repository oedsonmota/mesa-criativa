// Mesa Criativa · Google Agenda (mesa-google)
// Toda chamada exige a sessão do usuário (JWT). Os tokens do Google nunca saem do servidor.
// Ações (POST JSON {a, ...}): url, troca, contas, sync, salvar, apagar, desligar.
// Segredos: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, MESA_SITE (ex.: https://mesa.edsonmota.com).
import { createClient } from "npm:@supabase/supabase-js@2";

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const db = createClient(SB_URL, (Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SUPABASE_SECRET_KEY"))!, { auth: { persistSession: false } });
const CID = Deno.env.get("GOOGLE_CLIENT_ID") || "";
const CSEC = Deno.env.get("GOOGLE_CLIENT_SECRET") || "";
const SITE = (Deno.env.get("MESA_SITE") || "https://mesa.edsonmota.com").replace(/\/$/, "");
const VOLTA = SITE + "/estudio/google.html";
const TZ = "America/Sao_Paulo";
const ORIGENS = [SITE, "http://localhost:8765"];
const CAL = "https://www.googleapis.com/calendar/v3/calendars/primary/events";

const cors = (req: Request) => {
  const o = req.headers.get("origin") || "";
  return { "Access-Control-Allow-Origin": ORIGENS.includes(o) ? o : SITE, "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
};
const json = (req: Request, b: unknown, st = 200) => new Response(JSON.stringify(b), { status: st, headers: { ...cors(req), "Content-Type": "application/json" } });
class Falha extends Error { st: number; constructor(m: string, st = 400) { super(m); this.st = st; } }

// estado assinado do OAuth: amarra a volta do Google ao usuário que pediu, vale 15 minutos
const enc = new TextEncoder();
async function assina(t: string) {
  const k = await crypto.subtle.importKey("raw", enc.encode(CSEC + ":mesa-google"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(t))))).replace(/[+/=]/g, c => ({ "+": "-", "/": "_", "=": "" }[c]!));
}
async function estado(uid: string) { const t = `${uid}.${Date.now()}.${crypto.randomUUID().slice(0, 8)}`; return `${t}.${await assina(t)}`; }
async function confere(st: string, uid: string) {
  const p = (st || "").split("."); if (p.length !== 4) return false;
  const t = p.slice(0, 3).join("."); if (p[0] !== uid || Date.now() - Number(p[1]) > 15 * 60e3) return false;
  return (await assina(t)) === p[3];
}

async function token(conta: { refresh_token: string; email: string; user_id: string }) {
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: CID, client_secret: CSEC, refresh_token: conta.refresh_token, grant_type: "refresh_token" }) });
  const j = await r.json();
  if (!r.ok) {
    if (j.error === "invalid_grant") { await db.from("est_google").delete().eq("user_id", conta.user_id).eq("email", conta.email); throw new Falha(`O Google desligou o acesso de ${conta.email}. Conecte de novo.`, 409); }
    throw new Falha("O Google não respondeu agora.", 502);
  }
  return j.access_token as string;
}
const g = async (tk: string, url: string, init: RequestInit = {}) => {
  const r = await fetch(url, { ...init, headers: { Authorization: "Bearer " + tk, "Content-Type": "application/json", ...(init.headers || {}) } });
  if (r.status === 204) return { st: 204, j: {} };
  return { st: r.status, j: await r.json().catch(() => ({})) };
};

// evento do Google → item da Mesa
function paraMesa(ev: any, conta: string) {
  const s = ev.start || {}, f = ev.end || {};
  const di = s.dateTime ? s.dateTime.slice(0, 10) : s.date;
  if (!di) return null;
  const link = ev.hangoutLink || ((ev.conferenceData || {}).entryPoints || []).find((p: any) => p.entryPointType === "video")?.uri || "";
  return {
    titulo: ev.summary || "(sem título)", data: di, hora: s.dateTime ? s.dateTime.slice(11, 16) : "",
    dados: {
      gid: ev.id, gconta: conta, google: true, link, html: ev.htmlLink || "",
      fim: f.dateTime ? f.dateTime.slice(11, 16) : "", fimData: f.dateTime ? f.dateTime.slice(0, 10) : (f.date || ""),
      diaTodo: !s.dateTime, local: (ev.location || "").slice(0, 300), descricao: (ev.description || "").slice(0, 4000),
      convidados: (ev.attendees || []).filter((a: any) => !a.self).slice(0, 40).map((a: any) => ({ email: a.email, nome: a.displayName || "", resp: a.responseStatus || "" })),
      organizador: (ev.organizer || {}).email || "", resposta: ((ev.attendees || []).find((a: any) => a.self) || {}).responseStatus || "",
    },
  };
}

async function sincroniza(uid: string, conta: any) {
  const tk = await token(conta);
  let pageToken = "", sync = conta.sync_token || "", novo = "", total = 0, reset = false;
  for (let volta = 0; volta < 30; volta++) {
    const q = new URLSearchParams({ singleEvents: "true", maxResults: "250", timeZone: TZ, showDeleted: "true" });
    if (sync) q.set("syncToken", sync); else { q.set("timeMin", new Date(Date.now() - 60 * 864e5).toISOString()); q.set("timeMax", new Date(Date.now() + 365 * 864e5).toISOString()); }
    if (pageToken) q.set("pageToken", pageToken);
    const { st, j } = await g(tk, `${CAL}?${q}`);
    if (st === 410) { sync = ""; pageToken = ""; reset = true; await db.from("est_itens").delete().eq("user_id", uid).eq("tipo", "evento").eq("dados->>gconta", conta.email); continue; }
    if (st !== 200) throw new Falha("O Google recusou a leitura da agenda.", 502);
    const evs: any[] = [], apagar: string[] = [];
    for (const ev of j.items || []) { if (ev.status === "cancelled") apagar.push(ev.id); else { const m = paraMesa(ev, conta.email); if (m) evs.push(m); } }
    if (evs.length || apagar.length) { const { error } = await db.rpc("est_google_aplica", { p_user: uid, p_conta: conta.email, p_evs: evs, p_apagar: apagar }); if (error) throw new Falha(error.message, 500); }
    total += evs.length + apagar.length;
    if (j.nextPageToken) { pageToken = j.nextPageToken; continue; }
    novo = j.nextSyncToken || ""; break;
  }
  await db.from("est_google").update({ sync_token: novo || null, ultimo_sync: new Date().toISOString() }).eq("id", conta.id);
  return { email: conta.email, mudancas: total, reset };
}

// item da Mesa → corpo do evento no Google
function paraGoogle(it: any) {
  const d = it.dados || {};
  const corpo: any = { summary: it.titulo || "(sem título)" };
  if (d.descricao !== undefined) corpo.description = d.descricao;
  if (d.local !== undefined) corpo.location = d.local;
  if (it.hora) {
    const ini = `${it.data}T${it.hora}:00`;
    let fim = d.fim && d.fim > it.hora ? `${d.fimData || it.data}T${d.fim}:00` : "";
    if (!fim) { const [h, m] = it.hora.split(":").map(Number); const t = h * 60 + m + 60; fim = t >= 1440 ? `${it.data}T23:59:00` : `${it.data}T${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}:00`; }
    corpo.start = { dateTime: ini, timeZone: TZ }; corpo.end = { dateTime: fim, timeZone: TZ };
  } else {
    const x = new Date(it.data + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + 1);
    corpo.start = { date: it.data }; corpo.end = { date: x.toISOString().slice(0, 10) };
  }
  if (Array.isArray(d.convidadosNovos) && d.convidadosNovos.length) corpo.attendees = d.convidadosNovos.filter((e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)).slice(0, 40).map((email: string) => ({ email }));
  return corpo;
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  try {
    if (req.method !== "POST") throw new Falha("Método não aceito.", 405);
    if (!CID || !CSEC) throw new Falha("O Google Agenda ainda não foi configurado no servidor.", 503);
    const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: u } = await db.auth.getUser(jwt);
    const user = u && u.user; if (!user) throw new Falha("Entre na Mesa de novo.", 401);
    if ((user.user_metadata || {}).tipo === "cliente") throw new Falha("Sem permissão.", 403);
    const uid = user.id;
    const b = await req.json().catch(() => ({}));
    const contas = async () => (await db.from("est_google").select("*").eq("user_id", uid).order("created_at")).data || [];
    const contaDe = async (email?: string) => { const cs = await contas(); const c = email ? cs.find((x: any) => x.email === email) : cs[0]; if (!c) throw new Falha("Conecte o Google Agenda primeiro.", 404); return c; };

    switch (b.a) {
      case "url": {
        const q = new URLSearchParams({ client_id: CID, redirect_uri: VOLTA, response_type: "code", access_type: "offline", prompt: "consent select_account", include_granted_scopes: "true",
          scope: "openid email https://www.googleapis.com/auth/calendar.events", state: await estado(uid) });
        if (b.dica && /^[^@\s]+@[^@\s]+$/.test(b.dica)) q.set("login_hint", b.dica);
        return json(req, { url: "https://accounts.google.com/o/oauth2/v2/auth?" + q });
      }
      case "troca": {
        if (!(await confere(b.state, uid))) throw new Falha("Esse retorno do Google expirou ou não é desta conta. Tente conectar de novo.", 400);
        if (!/^[\w\-\/.]{10,}$/.test(b.code || "")) throw new Falha("Código inválido.", 400);
        const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ code: b.code, client_id: CID, client_secret: CSEC, redirect_uri: VOLTA, grant_type: "authorization_code" }) });
        const j = await r.json();
        if (!r.ok || !j.id_token) throw new Falha("O Google não confirmou a conexão. Tente de novo.", 400);
        if (!String(j.scope || "").includes("calendar.events")) throw new Falha("Para sincronizar, marque a permissão da agenda na tela do Google.", 400);
        // id_token veio direto do Google por HTTPS; confere emissor e destinatário
        const pl = JSON.parse(atob(j.id_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
        if (!["accounts.google.com", "https://accounts.google.com"].includes(pl.iss) || pl.aud !== CID || !pl.email) throw new Falha("Resposta do Google inválida.", 400);
        const email = String(pl.email).toLowerCase();
        const ant = (await db.from("est_google").select("refresh_token").eq("user_id", uid).eq("email", email).maybeSingle()).data;
        const rt = j.refresh_token || (ant && ant.refresh_token); if (!rt) throw new Falha("O Google não mandou o acesso contínuo. Tente de novo.", 400);
        const { error } = await db.from("est_google").upsert({ user_id: uid, email, refresh_token: rt, sync_token: null }, { onConflict: "user_id,email" });
        if (error) throw new Falha(error.message, 500);
        const c = await contaDe(email); const s = await sincroniza(uid, c);
        return json(req, { ok: true, email, ...s });
      }
      case "contas": return json(req, { contas: (await contas()).map((c: any) => ({ email: c.email, ultimo_sync: c.ultimo_sync })) });
      case "sync": {
        const res = []; for (const c of await contas()) { try { res.push(await sincroniza(uid, c)); } catch (e) { res.push({ email: c.email, erro: (e as Error).message }); } }
        return json(req, { ok: true, contas: res });
      }
      case "salvar": {
        const { data: it } = await db.from("est_itens").select("*").eq("id", b.id).eq("user_id", uid).eq("tipo", "evento").maybeSingle();
        if (!it) throw new Falha("Evento não encontrado.", 404);
        const d = it.dados || {};
        const c = await contaDe(d.gconta || b.conta); const tk = await token(c);
        const corpo = paraGoogle(it);
        let r;
        if (d.gid && d.gconta === c.email) r = await g(tk, `${CAL}/${encodeURIComponent(d.gid)}?sendUpdates=all`, { method: "PATCH", body: JSON.stringify(corpo) });
        else {
          if (b.meet) corpo.conferenceData = { createRequest: { requestId: crypto.randomUUID(), conferenceSolutionKey: { type: "hangoutsMeet" } } };
          r = await g(tk, `${CAL}?conferenceDataVersion=1&sendUpdates=all`, { method: "POST", body: JSON.stringify(corpo) });
        }
        if (r.st >= 300) throw new Falha("O Google não aceitou o evento.", 502);
        const m = paraMesa(r.j, c.email)!; const { convidadosNovos, ...resto } = d;
        await db.from("est_itens").update({ dados: { ...resto, ...m.dados }, updated_at: new Date().toISOString() }).eq("id", it.id);
        return json(req, { ok: true, dados: { ...resto, ...m.dados } });
      }
      case "apagar": {
        if (!/^[\w-]{5,}$/.test(b.gid || "")) throw new Falha("Evento inválido.", 400);
        const c = await contaDe(b.conta); const tk = await token(c);
        const r = await g(tk, `${CAL}/${encodeURIComponent(b.gid)}?sendUpdates=all`, { method: "DELETE" });
        if (r.st >= 300 && r.st !== 404 && r.st !== 410) throw new Falha("O Google não apagou o evento.", 502);
        return json(req, { ok: true });
      }
      case "desligar": {
        const c = await contaDe(b.conta);
        await fetch("https://oauth2.googleapis.com/revoke?token=" + encodeURIComponent(c.refresh_token), { method: "POST" }).catch(() => {});
        await db.from("est_google").delete().eq("id", c.id);
        await db.from("est_itens").delete().eq("user_id", uid).eq("tipo", "evento").eq("dados->>gconta", c.email);
        return json(req, { ok: true });
      }
      default: throw new Falha("Ação desconhecida.", 400);
    }
  } catch (e) {
    const f = e instanceof Falha ? e : new Falha("Erro interno.", 500);
    if (!(e instanceof Falha)) console.error(e);
    return json(req, { erro: f.message }, f.st);
  }
});
