// Mesa Criativa · servidor MCP para agentes de IA (OpenBot, Claude e outros)
// Transporte: MCP "Streamable HTTP" (JSON-RPC 2.0 por POST, resposta em JSON).
// Autenticação: cabeçalho "Authorization: Bearer mm_..." (chave gerada em Reuniões › Conectar agentes de IA).
// O agente só LÊ as reuniões da conta dona da chave. Nada é criado, mudado ou apagado por aqui.
// Publicar SEM verificação de JWT (a chave da Mesa faz esse papel):
//   supabase functions deploy mesa-mcp --no-verify-jwt
import { createClient } from "npm:@supabase/supabase-js@2";

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const db = createClient(SB_URL, (Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SUPABASE_SECRET_KEY"))!, { auth: { persistSession: false } });
const VERSAO = "1.0.0";
const PROTOCOLOS = ["2025-06-18", "2025-03-26", "2024-11-05"];
const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, content-type, mcp-session-id, mcp-protocol-version, accept",
  "access-control-allow-methods": "POST,GET,DELETE,OPTIONS",
};
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "content-type": "application/json" } });
const ok = (id: unknown, result: unknown) => ({ jsonrpc: "2.0", id, result });
const falha = (id: unknown, code: number, message: string) => ({ jsonrpc: "2.0", id, error: { code, message } });

// ---------- autenticação ----------
async function sha256(t: string) {
  const b = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)));
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
}
async function dono(req: Request): Promise<string | null> {
  const h = req.headers.get("authorization") || "";
  const chave = h.replace(/^Bearer\s+/i, "").trim() || new URL(req.url).searchParams.get("chave") || "";
  if (!/^mm_[0-9a-f]{64}$/.test(chave)) return null;
  const hash = await sha256(chave);
  const { data } = await db.from("est_mcp_chaves").select("id,user_id").eq("hash", hash).maybeSingle();
  if (!data) return null;
  db.from("est_mcp_chaves").update({ usada_em: new Date().toISOString() }).eq("id", data.id).then(() => {});
  return data.user_id as string;
}

// ---------- contexto de cada reunião ----------
type Reuniao = { id: string; titulo: string; data: string | null; hora: string; status: string; cliente_id: string | null; projeto_id: string | null; dados: any; created_at: string };
const hhmm = (t?: string) => (t ? new Date(t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }) : "");
const dataBR = (t?: string) => (t ? new Date(t).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "");
const minutos = (a?: string, b?: string) => (a && b ? Math.max(1, Math.round((+new Date(b) - +new Date(a)) / 60000)) : null);

function areaDe(r: Reuniao, cli?: string) {
  const d = r.dados || {};
  if (d.area) return String(d.area);
  const c = String(d.conta || "").toLowerCase();
  if (/geniodesk/.test(c)) return "GenioDesk";
  if (/infinity/.test(c)) return "Infinity";
  if (/elohim/.test(c)) return "Elohim";
  if (/attom/.test(c)) return "Attom";
  return cli || "";
}

async function nomes(user: string, rs: Reuniao[]) {
  const cIds = [...new Set(rs.map((r) => r.cliente_id).filter(Boolean))] as string[];
  const pIds = [...new Set(rs.map((r) => r.projeto_id).filter(Boolean))] as string[];
  const cli = new Map<string, string>(), prj = new Map<string, string>();
  if (cIds.length) { const { data } = await db.from("est_clientes").select("id,nome").eq("user_id", user).in("id", cIds); (data || []).forEach((x: any) => cli.set(x.id, x.nome)); }
  if (pIds.length) { const { data } = await db.from("est_projetos").select("id,titulo").eq("user_id", user).in("id", pIds); (data || []).forEach((x: any) => prj.set(x.id, x.titulo)); }
  return { cli, prj };
}

function resumo(r: Reuniao, cli: Map<string, string>, prj: Map<string, string>) {
  const d = r.dados || {};
  const cliente = r.cliente_id ? cli.get(r.cliente_id) || "" : "";
  return {
    id: r.id,
    titulo: r.titulo,
    tema: d.tema || "",
    area: areaDe(r, cliente),
    data: dataBR(d.inicio || r.created_at),
    inicio: hhmm(d.inicio),
    fim: hhmm(d.fim),
    duracao_min: minutos(d.inicio, d.fim),
    conta_google: d.conta || "",
    organizador: d.organizador || "",
    link_meet: d.codigo ? `https://meet.google.com/${d.codigo}` : "",
    participantes: d.pessoas || [],
    cliente,
    projeto: r.projeto_id ? prj.get(r.projeto_id) || "" : "",
    falas: (d.falas || []).length,
    mensagens_no_chat: (d.chat || []).length,
    tem_ata: !!d.ata,
    em_andamento: !d.fim,
  };
}

// ---------- ferramentas ----------
const FERRAMENTAS = [
  {
    name: "listar_reunioes",
    title: "Listar reuniões",
    description:
      "Lista as reuniões do Google Meet guardadas na Mesa Criativa, da mais nova para a mais antiga, com o contexto de cada uma: título, tema, área (ex.: GenioDesk, Elohim, Infinity, Attom), conta do Google usada, organizador, link do Meet, participantes, cliente, projeto e duração. Use antes de ler uma transcrição. O link do Meet serve para achar o evento na Google Agenda (organizador, convidados e descrição).",
    inputSchema: {
      type: "object",
      properties: {
        desde: { type: "string", description: "Data inicial (AAAA-MM-DD), opcional." },
        ate: { type: "string", description: "Data final (AAAA-MM-DD), opcional." },
        area: { type: "string", description: "Filtra pela área, ex.: GenioDesk, Elohim, Infinity, Attom. Opcional." },
        conta: { type: "string", description: "Filtra pelo e-mail do Google que gravou a reunião (pode ser parte dele, ex.: geniodesk). Opcional." },
        busca: { type: "string", description: "Palavra no título, tema, participantes, cliente ou projeto. Opcional." },
        so_novas: { type: "boolean", description: "Só as reuniões que ninguém abriu ainda na Mesa." },
        limite: { type: "number", description: "Quantas trazer (padrão 20, máximo 100)." },
      },
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "ler_reuniao",
    title: "Ler a transcrição de uma reunião",
    description:
      "Traz o contexto completo e a transcrição de uma reunião: cada fala com hora e nome de quem falou, o chat e a ata (se já existir). Use o id que veio de listar_reunioes.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Id da reunião (de listar_reunioes)." },
        incluir_chat: { type: "boolean", description: "Incluir o chat do Meet (padrão: sim)." },
      },
      required: ["id"],
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "buscar_nas_reunioes",
    title: "Buscar dentro das transcrições",
    description:
      "Procura uma palavra ou frase dentro do que foi falado em todas as reuniões e devolve os trechos com a reunião, a hora e quem falou. Bom para achar onde um assunto, cliente, preço ou decisão apareceu.",
    inputSchema: {
      type: "object",
      properties: {
        termo: { type: "string", description: "O que procurar (mínimo 3 letras)." },
        desde: { type: "string", description: "Data inicial (AAAA-MM-DD), opcional." },
        limite: { type: "number", description: "Máximo de trechos (padrão 30, máximo 100)." },
      },
      required: ["termo"],
    },
    annotations: { readOnlyHint: true },
  },
];

const texto = (t: string) => ({ content: [{ type: "text", text: t }] });

async function buscaReunioes(user: string, desde?: string, ate?: string) {
  let q = db.from("est_itens").select("id,titulo,data,hora,status,cliente_id,projeto_id,dados,created_at").eq("user_id", user).eq("tipo", "reuniao");
  if (desde && /^\d{4}-\d{2}-\d{2}$/.test(desde)) q = q.gte("data", desde);
  if (ate && /^\d{4}-\d{2}-\d{2}$/.test(ate)) q = q.lte("data", ate);
  const { data, error } = await q.order("data", { ascending: false }).order("hora", { ascending: false }).limit(500);
  if (error) throw new Error(error.message);
  return (data || []) as Reuniao[];
}

async function listar(user: string, a: any) {
  const rs = await buscaReunioes(user, a.desde, a.ate);
  const { cli, prj } = await nomes(user, rs);
  let lista = rs.map((r) => ({ r, s: resumo(r, cli, prj) }));
  const has = (v: unknown, t: string) => String(v || "").toLowerCase().includes(t.toLowerCase());
  if (a.area) lista = lista.filter((x) => has(x.s.area, a.area));
  if (a.conta) lista = lista.filter((x) => has(x.s.conta_google, a.conta));
  if (a.so_novas) lista = lista.filter((x) => x.r.status === "nova");
  if (a.busca) lista = lista.filter((x) => [x.s.titulo, x.s.tema, x.s.cliente, x.s.projeto, x.s.organizador, ...(x.s.participantes || [])].some((v) => has(v, a.busca)));
  const lim = Math.min(Math.max(Number(a.limite) || 20, 1), 100);
  const out = lista.slice(0, lim).map((x) => x.s);
  return texto(JSON.stringify({ total_encontrado: lista.length, mostrando: out.length, reunioes: out }, null, 2));
}

async function ler(user: string, a: any) {
  const id = String(a.id || "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error("id inválido: use o id que veio de listar_reunioes");
  const { data, error } = await db.from("est_itens").select("id,titulo,data,hora,status,cliente_id,projeto_id,dados,created_at").eq("user_id", user).eq("tipo", "reuniao").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("reunião não encontrada nesta conta");
  const r = data as Reuniao; const d = r.dados || {};
  const { cli, prj } = await nomes(user, [r]);
  const s = resumo(r, cli, prj);
  const cab = [
    `REUNIÃO: ${s.titulo}`,
    s.tema && `Tema: ${s.tema}`,
    s.area && `Área: ${s.area}`,
    `Data: ${s.data}, ${s.inicio}${s.fim ? " às " + s.fim : " (ainda em andamento)"}${s.duracao_min ? ` (${s.duracao_min} min)` : ""}`,
    s.conta_google && `Conta do Google que gravou: ${s.conta_google}`,
    s.organizador && `Organizador: ${s.organizador}`,
    s.link_meet && `Link do Meet: ${s.link_meet}`,
    s.cliente && `Cliente: ${s.cliente}`,
    s.projeto && `Projeto: ${s.projeto}`,
    `Participantes: ${(s.participantes || []).join(", ") || "não identificados"}`,
    `Id: ${s.id}`,
  ].filter(Boolean).join("\n");
  const falas = (d.falas || []).map((f: any) => `[${hhmm(f.t0)}] ${f.nome}: ${f.texto}`).join("\n");
  const chat = a.incluir_chat === false || !(d.chat || []).length ? "" : "\n\nCHAT DO MEET\n" + d.chat.map((c: any) => `[${hhmm(c.t)}] ${c.nome}: ${c.texto}`).join("\n");
  const ata = d.ata ? `\n\nATA JÁ FEITA NA MESA\n${d.ata}` : "";
  let corpo = `${cab}\n\nTRANSCRIÇÃO\n${falas || "(sem falas registradas)"}${chat}${ata}`;
  if (corpo.length > 400_000) corpo = corpo.slice(0, 400_000) + "\n\n[transcrição cortada: muito longa]";
  return texto(corpo);
}

async function buscar(user: string, a: any) {
  const termo = String(a.termo || "").trim();
  if (termo.length < 3) throw new Error("use pelo menos 3 letras");
  const rs = await buscaReunioes(user, a.desde);
  const lim = Math.min(Math.max(Number(a.limite) || 30, 1), 100);
  const t = termo.toLowerCase(); const achados: unknown[] = [];
  for (const r of rs) {
    const d = r.dados || {};
    for (const f of d.falas || []) {
      if (String(f.texto || "").toLowerCase().includes(t)) achados.push({ reuniao_id: r.id, reuniao: r.titulo, data: dataBR(d.inicio || r.created_at), hora: hhmm(f.t0), quem: f.nome, trecho: f.texto });
      if (achados.length >= lim) break;
    }
    if (achados.length >= lim) break;
  }
  return texto(JSON.stringify({ termo, trechos: achados }, null, 2));
}

// ---------- JSON-RPC ----------
async function trata(msg: any, user: string) {
  const { id, method, params } = msg || {};
  const notificacao = id === undefined || id === null;
  try {
    switch (method) {
      case "initialize": {
        const pedido = params?.protocolVersion;
        return ok(id, {
          protocolVersion: PROTOCOLOS.includes(pedido) ? pedido : PROTOCOLOS[0],
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: "mesa-criativa", title: "Mesa Criativa", version: VERSAO },
          instructions:
            "Reuniões do Google Meet gravadas pela Mesa Criativa do Edson. Comece por listar_reunioes para ver o contexto (área, conta do Google, organizador, cliente). Para saber de quem é a reunião, use a área e a conta: e-mail @geniodesks é GenioDesk. Se faltar contexto, procure o evento na Google Agenda pelo link do Meet. Só leitura.",
        });
      }
      case "ping": return ok(id, {});
      case "tools/list": return ok(id, { tools: FERRAMENTAS });
      case "tools/call": {
        const nome = params?.name; const a = params?.arguments || {};
        if (nome === "listar_reunioes") return ok(id, await listar(user, a));
        if (nome === "ler_reuniao") return ok(id, await ler(user, a));
        if (nome === "buscar_nas_reunioes") return ok(id, await buscar(user, a));
        return falha(id, -32602, `ferramenta desconhecida: ${nome}`);
      }
      case "resources/list": return ok(id, { resources: [] });
      case "prompts/list": return ok(id, { prompts: [] });
      default:
        if (notificacao) return null; // notifications/initialized etc.
        return falha(id, -32601, `método não suportado: ${method}`);
    }
  } catch (e) {
    if (method === "tools/call") return ok(id, { ...texto(`Erro: ${(e as Error).message}`), isError: true });
    return falha(id, -32603, (e as Error).message);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method === "GET") return new Response("Mesa Criativa MCP: use POST (JSON-RPC).", { status: 405, headers: { ...cors, allow: "POST" } });
  if (req.method === "DELETE") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json(falha(null, -32600, "use POST"), 405);

  const user = await dono(req);
  if (!user) return new Response(JSON.stringify(falha(null, -32001, "chave da Mesa ausente ou inválida")), { status: 401, headers: { ...cors, "content-type": "application/json", "www-authenticate": 'Bearer realm="mesa-criativa"' } });

  let corpo: any;
  try { corpo = await req.json(); } catch { return json(falha(null, -32700, "JSON inválido"), 400); }

  if (Array.isArray(corpo)) {
    const rs = (await Promise.all(corpo.map((m) => trata(m, user)))).filter(Boolean);
    return rs.length ? json(rs) : new Response(null, { status: 202, headers: cors });
  }
  const r = await trata(corpo, user);
  return r ? json(r) : new Response(null, { status: 202, headers: cors });
});
