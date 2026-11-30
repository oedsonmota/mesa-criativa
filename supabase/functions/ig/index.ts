// Mesa Criativa · Instagram (login, webhooks de comentário/Direct e publicação agendada)
// A verificação do webhook aceita qualquer palavra: a segurança vem da assinatura HMAC de cada evento.
// O cron só publica o que já está na hora, então pode ser chamado sem segredo.
// Rotas: ?a=start (POST, com JWT do usuário) · ?a=oauth (GET, volta do Instagram)
//        ?a=webhook (GET verificação / POST eventos da Meta) · ?a=cron (POST, pg_cron)
import { createClient } from "npm:@supabase/supabase-js@2";

const APP_ID = Deno.env.get("IG_APP_ID")!;
const APP_SECRET = Deno.env.get("IG_APP_SECRET")!;
const SITE = Deno.env.get("MESA_URL") || "https://oedsonmota.github.io/mesa-criativa/";
const SB_URL = Deno.env.get("SUPABASE_URL")!;
const db = createClient(SB_URL, (Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SUPABASE_SECRET_KEY"))!);
const SELF = `${SB_URL}/functions/v1/ig`;
const G = "https://graph.instagram.com/v21.0";
const SCOPES = "instagram_business_basic,instagram_business_content_publish,instagram_business_manage_comments,instagram_business_manage_messages";
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, apikey, content-type", "access-control-allow-methods": "GET,POST,OPTIONS" };
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "content-type": "application/json" } });

async function hmacOk(raw: string, sig: string | null) {
  if (!sig) return false;
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(APP_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(raw)));
  return sig === "sha256=" + [...mac].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function gpost(path: string, token: string, body: Record<string, unknown>) {
  const r = await fetch(`${G}/${path}`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error?.message || `erro ${r.status}`);
  return j;
}
async function gget(path: string, token: string) {
  const r = await fetch(`${G}/${path}${path.includes("?") ? "&" : "?"}access_token=${encodeURIComponent(token)}`);
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error?.message || `erro ${r.status}`);
  return j;
}
async function acct(igId: string) {
  const { data } = await db.from("ig_accounts").select("user_id,ig_user_id,username").eq("ig_user_id", igId).maybeSingle();
  if (!data) return null;
  const { data: t } = await db.from("ig_tokens").select("token").eq("ig_user_id", igId).maybeSingle();
  return t ? { ...data, token: t.token as string } : null;
}
async function workspace(userId: string) {
  const { data } = await db.from("mesa_workspaces").select("data").eq("user_id", userId).maybeSingle();
  return data?.data?.ig || { accounts: [], posts: [], autos: [] };
}
const log = (user_id: string, kind: string, ref: string, status: string, detail = "") =>
  db.from("ig_log").insert({ user_id, kind, ref, status, detail: detail.slice(0, 500) });

/* ---------- login ---------- */
async function start(req: Request) {
  const jwt = (req.headers.get("authorization") || "").replace(/^Bearer /, "");
  const { data: u } = await db.auth.getUser(jwt);
  if (!u?.user) return json({ error: "sessão inválida" }, 401);
  const state = crypto.randomUUID();
  await db.from("ig_oauth_states").insert({ state, user_id: u.user.id });
  const url = `https://www.instagram.com/oauth/authorize?force_reauth=true&client_id=${APP_ID}&redirect_uri=${encodeURIComponent(SELF + "?a=oauth")}&response_type=code&scope=${SCOPES}&state=${state}`;
  return json({ url });
}
async function oauth(url: URL) {
  const back = (m: string) => Response.redirect(`${SITE}#instagram?ig=${encodeURIComponent(m)}`, 302);
  const code = url.searchParams.get("code"), state = url.searchParams.get("state");
  if (!code || !state) return back(url.searchParams.get("error_description") || "cancelado");
  const { data: st } = await db.from("ig_oauth_states").select("user_id").eq("state", state).maybeSingle();
  if (!st) return back("login expirado, tente de novo");
  await db.from("ig_oauth_states").delete().eq("state", state);
  try {
    const f = new URLSearchParams({ client_id: APP_ID, client_secret: APP_SECRET, grant_type: "authorization_code", redirect_uri: SELF + "?a=oauth", code: code.replace(/#_$/, "") });
    const s = await (await fetch("https://api.instagram.com/oauth/access_token", { method: "POST", body: f })).json();
    if (!s.access_token) throw new Error(s.error_message || "sem token");
    const l = await (await fetch(`https://graph.instagram.com/access_token?grant_type=ig_exchange_token&client_secret=${APP_SECRET}&access_token=${s.access_token}`)).json();
    if (!l.access_token) throw new Error(l.error?.message || "sem token longo");
    const me = await gget("me?fields=user_id,username", l.access_token);
    const igId = String(me.user_id);
    await db.from("ig_accounts").upsert({ ig_user_id: igId, user_id: st.user_id, username: me.username, connected_at: new Date().toISOString() });
    await db.from("ig_tokens").upsert({ ig_user_id: igId, token: l.access_token, expires_at: new Date(Date.now() + (l.expires_in || 5184000) * 1000).toISOString() });
    await fetch(`${G}/me/subscribed_apps?subscribed_fields=comments,messages&access_token=${l.access_token}`, { method: "POST" });
    return back("ok:" + me.username);
  } catch (e) { return back((e as Error).message); }
}

/* ---------- automações ---------- */
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
function match(text: string, palavras: string) {
  const t = " " + norm(text).replace(/[^\p{L}\p{N}]+/gu, " ") + " ";
  return palavras.split(",").map((p) => norm(p.trim())).filter(Boolean).some((p) => t.includes(" " + p + " "));
}
function dmBody(a: any) {
  if (a.link) return { attachment: { type: "template", payload: { template_type: "button", text: (a.dm || " ").slice(0, 640), buttons: [{ type: "web_url", url: a.link, title: (a.botao || "Abrir link").slice(0, 20) }] } } };
  return { text: a.dm };
}
async function onComment(entryId: string, v: any) {
  if (!v?.id || v.from?.id === entryId) return;
  const A = await acct(entryId); if (!A) return;
  const ig = await workspace(A.user_id);
  const accLocal = ig.accounts.find((x: any) => x.handle?.toLowerCase() === A.username.toLowerCase());
  if (!accLocal) return;
  for (const a of ig.autos.filter((x: any) => x.on && x.acc === accLocal.id && x.gatilho === "comentario")) {
    if (!match(v.text || "", a.palavras)) continue;
    if (a.post) {
      try { const m = await gget(`${v.media?.id}?fields=permalink`, A.token); const sc = (a.post.match(/\/(?:p|reel|reels|tv)\/([\w-]+)/) || [])[1]; if (sc && !String(m.permalink).includes(sc)) continue; } catch { continue; }
    }
    const { count } = await db.from("ig_log").select("id", { count: "exact", head: true }).eq("kind", "dm").eq("ref", a.id).eq("detail", "c:" + v.from?.id + ":" + v.media?.id);
    if (count) continue; // a mesma pessoa no mesmo post só recebe uma vez
    try {
      const pubs = String(a.publicas || "").split("\n").map((x) => x.trim()).filter(Boolean);
      if (pubs.length) await gpost(`${v.id}/replies`, A.token, { message: pubs[Math.floor(Math.random() * pubs.length)] }).catch(() => {});
      await gpost(`me/messages`, A.token, { recipient: { comment_id: v.id }, message: dmBody(a) });
      await log(A.user_id, "dm", a.id, "enviada", "c:" + v.from?.id + ":" + v.media?.id);
    } catch (e) { await log(A.user_id, "dm", a.id, "erro", (e as Error).message); }
    break;
  }
}
async function onMessage(entryId: string, m: any) {
  if (!m?.message?.text || m.message.is_echo || m.sender?.id === entryId) return;
  const A = await acct(entryId); if (!A) return;
  const ig = await workspace(A.user_id);
  const accLocal = ig.accounts.find((x: any) => x.handle?.toLowerCase() === A.username.toLowerCase());
  if (!accLocal) return;
  const a = ig.autos.find((x: any) => x.on && x.acc === accLocal.id && x.gatilho === "dm" && match(m.message.text, x.palavras));
  if (!a) return;
  try { await gpost(`me/messages`, A.token, { recipient: { id: m.sender.id }, message: dmBody(a) }); await log(A.user_id, "dm", a.id, "enviada", "d:" + m.sender.id); }
  catch (e) { await log(A.user_id, "dm", a.id, "erro", (e as Error).message); }
}

/* ---------- publicação agendada ---------- */
const isVideo = (u: string) => /\.(mp4|mov|m4v)(\?|$)/i.test(u);
async function waitReady(id: string, token: string) {
  for (let i = 0; i < 20; i++) {
    const s = await gget(`${id}?fields=status_code`, token);
    if (s.status_code === "FINISHED") return;
    if (s.status_code === "ERROR" || s.status_code === "EXPIRED") throw new Error("o Instagram não aceitou o arquivo");
    await new Promise((r) => setTimeout(r, 6000));
  }
  throw new Error("vídeo demorou demais para processar");
}
async function publish(A: any, p: any) {
  const urls = String(p.midia || "").split("\n").map((x) => x.trim()).filter(Boolean);
  if (!urls.length) throw new Error("post sem mídia");
  const me = A.ig_user_id;
  const one = async (u: string, extra: Record<string, unknown>) => {
    const body: Record<string, unknown> = { ...extra };
    if (isVideo(u)) { body.video_url = u; if (!body.media_type) body.media_type = "VIDEO"; } else body.image_url = u;
    return (await gpost(`${me}/media`, A.token, body)).id as string;
  };
  let id: string;
  if (p.tipo === "carrossel" && urls.length > 1) {
    const kids: string[] = [];
    for (const u of urls.slice(0, 10)) { const k = await one(u, { is_carousel_item: true }); if (isVideo(u)) await waitReady(k, A.token); kids.push(k); }
    id = (await gpost(`${me}/media`, A.token, { media_type: "CAROUSEL", children: kids.join(","), caption: p.legenda || "" })).id;
  } else if (p.tipo === "story") id = await one(urls[0], { media_type: "STORIES" });
  else if (p.tipo === "reels" || isVideo(urls[0])) id = await one(urls[0], { media_type: "REELS", caption: p.legenda || "" });
  else id = await one(urls[0], { caption: p.legenda || "" });
  await waitReady(id, A.token).catch((e) => { if (isVideo(urls[0]) || p.tipo === "carrossel") throw e; });
  return (await gpost(`${me}/media_publish`, A.token, { creation_id: id })).id;
}
async function cron() {
  const now = Date.now();
  const { data: accs } = await db.from("ig_accounts").select("user_id,ig_user_id,username");
  const users = [...new Set((accs || []).map((a) => a.user_id))];
  let feitos = 0;
  for (const uid of users) {
    const ig = await workspace(uid);
    const due = ig.posts.filter((p: any) => p.status === "agendado" && Date.parse(`${p.date}T${p.time || "12:00"}:00-03:00`) <= now);
    if (!due.length) continue;
    const { data: done } = await db.from("ig_log").select("ref").eq("user_id", uid).eq("kind", "post").in("ref", due.map((p: any) => p.id)).in("status", ["publicado", "publicando"]);
    const skip = new Set((done || []).map((d) => d.ref));
    for (const p of due) {
      if (skip.has(p.id)) continue;
      const loc = ig.accounts.find((a: any) => a.id === p.acc);
      const a0 = (accs || []).find((a) => a.user_id === uid && a.username.toLowerCase() === String(loc?.handle || "").toLowerCase());
      if (!a0) { await log(uid, "post", p.id, "erro", "perfil não conectado"); continue; }
      const A = await acct(a0.ig_user_id); if (!A) continue;
      await log(uid, "post", p.id, "publicando");
      try { const mid = await publish(A, p); await log(uid, "post", p.id, "publicado", mid); feitos++; }
      catch (e) { await db.from("ig_log").delete().eq("ref", p.id).eq("status", "publicando"); await log(uid, "post", p.id, "erro", (e as Error).message); }
    }
  }
  // renova tokens que vencem em menos de 10 dias
  const { data: tk } = await db.from("ig_tokens").select("ig_user_id,token,expires_at").lt("expires_at", new Date(now + 10 * 864e5).toISOString());
  for (const t of tk || []) {
    const r = await (await fetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${t.token}`)).json().catch(() => ({}));
    if (r.access_token) await db.from("ig_tokens").update({ token: r.access_token, expires_at: new Date(now + (r.expires_in || 5184000) * 1000).toISOString() }).eq("ig_user_id", t.ig_user_id);
  }
  return json({ ok: true, feitos });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const url = new URL(req.url);
  const a = url.searchParams.get("a");
  try {
    if (a === "start" && req.method === "POST") return await start(req);
    if (a === "oauth") return await oauth(url);
    if (a === "webhook" && req.method === "GET") {
      if (url.searchParams.get("hub.mode") === "subscribe") return new Response(url.searchParams.get("hub.challenge") || "");
      return new Response("forbidden", { status: 403 });
    }
    if (a === "webhook" && req.method === "POST") {
      const raw = await req.text();
      if (!(await hmacOk(raw, req.headers.get("x-hub-signature-256")))) return new Response("bad signature", { status: 401 });
      const body = JSON.parse(raw);
      const jobs: Promise<unknown>[] = [];
      for (const e of body.entry || []) {
        for (const c of e.changes || []) if (c.field === "comments") jobs.push(onComment(String(e.id), c.value));
        for (const m of e.messaging || []) jobs.push(onMessage(String(e.id), m));
      }
      await Promise.allSettled(jobs);
      return new Response("ok");
    }
    if (a === "cron" && req.method === "POST") {
      return await cron();
    }
    return json({ error: "rota desconhecida" }, 404);
  } catch (e) { return json({ error: (e as Error).message }, 500); }
});
