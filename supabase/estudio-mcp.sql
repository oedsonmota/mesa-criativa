-- Mesa Criativa · Conector para agentes de IA (servidor MCP "mesa-mcp")
-- Cada agente (OpenBot, Claude etc.) recebe uma chave própria. Só o hash fica no banco.
-- Com a chave, o agente só LÊ as reuniões da conta dona da chave: não cria, não muda, não apaga nada.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.est_mcp_chaves (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  hash       text not null unique,
  nome       text not null default '',
  criada     timestamptz not null default now(),
  usada_em   timestamptz
);
alter table public.est_mcp_chaves enable row level security;
drop policy if exists dono_ve on public.est_mcp_chaves;
create policy dono_ve on public.est_mcp_chaves for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists dono_apaga on public.est_mcp_chaves;
create policy dono_apaga on public.est_mcp_chaves for delete to authenticated using (user_id = (select auth.uid()));

-- gera a chave de um agente (a pessoa precisa estar logada na Mesa); a chave aparece uma vez só
create or replace function public.est_mcp_nova_chave(p_nome text default '') returns text
language plpgsql security definer set search_path = public, extensions as $$
declare v_uid uuid := auth.uid(); v_chave text;
begin
  if v_uid is null then raise exception 'entre na sua conta'; end if;
  v_chave := 'mm_' || encode(extensions.gen_random_bytes(32), 'hex');
  insert into est_mcp_chaves (user_id, hash, nome)
  values (v_uid, encode(extensions.digest(v_chave, 'sha256'), 'hex'), left(coalesce(nullif(trim(p_nome), ''), 'Agente'), 60));
  -- no máximo 10 agentes ligados por conta
  delete from est_mcp_chaves where user_id = v_uid and id not in
    (select id from est_mcp_chaves where user_id = v_uid order by coalesce(usada_em, criada) desc limit 10);
  return v_chave;
end $$;

revoke all on function public.est_mcp_nova_chave(text) from public, anon;
grant execute on function public.est_mcp_nova_chave(text) to authenticated;
