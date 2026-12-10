-- Mesa Criativa · Reuniões: a extensão "Notas do Meet" manda a transcrição direto para a conta.
-- A extensão recebe uma chave própria (só o hash fica no banco). Com ela, só consegue criar e
-- atualizar reuniões da sua conta: não lê nada, não apaga nada, não mexe em mais nada.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.est_ext_chaves (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  hash       text not null unique,
  criada     timestamptz not null default now(),
  usada_em   timestamptz
);
alter table public.est_ext_chaves enable row level security;
drop policy if exists dono_ve on public.est_ext_chaves;
create policy dono_ve on public.est_ext_chaves for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists dono_apaga on public.est_ext_chaves;
create policy dono_apaga on public.est_ext_chaves for delete to authenticated using (user_id = (select auth.uid()));

-- uma reunião do Meet vira um item só, mesmo se chegar duas vezes
create unique index if not exists est_itens_reuniao_ext on public.est_itens (user_id, (dados->>'extId'))
  where tipo = 'reuniao' and dados ? 'extId';

-- gera a chave da extensão (a pessoa precisa estar logada na Mesa)
create or replace function public.est_ext_nova_chave() returns text
language plpgsql security definer set search_path = public, extensions as $$
declare v_uid uuid := auth.uid(); v_chave text;
begin
  if v_uid is null then raise exception 'entre na sua conta'; end if;
  v_chave := 'mn_' || encode(extensions.gen_random_bytes(32), 'hex');
  insert into est_ext_chaves (user_id, hash) values (v_uid, encode(extensions.digest(v_chave, 'sha256'), 'hex'));
  -- guarda no máximo 5 computadores ligados
  delete from est_ext_chaves where user_id = v_uid and id not in (select id from est_ext_chaves where user_id = v_uid order by criada desc limit 5);
  return v_chave;
end $$;

-- desliga todas as extensões da conta
create or replace function public.est_ext_desligar() returns void
language sql security definer set search_path = public as $$
  delete from est_ext_chaves where user_id = auth.uid();
$$;

-- a extensão manda a reunião (durante e no fim); cria ou atualiza
create or replace function public.est_ext_salvar(p_chave text, p_r jsonb) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare v_uid uuid; v_id uuid; v_ini timestamptz; v_falas jsonb; v_chat jsonb; v_pes jsonb; v_ext text;
begin
  if p_chave is null or length(p_chave) <> 67 then raise exception 'chave inválida'; end if;
  select user_id into v_uid from est_ext_chaves where hash = encode(extensions.digest(p_chave, 'sha256'), 'hex');
  if v_uid is null then raise exception 'chave inválida'; end if;
  update est_ext_chaves set usada_em = now() where hash = encode(extensions.digest(p_chave, 'sha256'), 'hex');

  if pg_column_size(p_r) > 4000000 then raise exception 'reunião grande demais'; end if;
  v_ext := left(coalesce(p_r->>'id', ''), 80);
  if v_ext !~ '^[a-z]{3,4}-[a-z]{3,4}-[a-z]{3,4}-[0-9]{8,14}$' then raise exception 'reunião inválida'; end if;
  v_ini := coalesce((p_r->>'inicio')::timestamptz, now());
  v_falas := case when jsonb_typeof(p_r->'falas') = 'array' then p_r->'falas' else '[]'::jsonb end;
  v_chat := case when jsonb_typeof(p_r->'chat') = 'array' then p_r->'chat' else '[]'::jsonb end;
  select coalesce(jsonb_agg(distinct f->>'nome'), '[]'::jsonb) into v_pes from jsonb_array_elements(v_falas) f where coalesce(f->>'nome', '') <> '';

  update est_itens set
    dados = dados || jsonb_build_object('falas', v_falas, 'chat', v_chat, 'pessoas', v_pes, 'fim', p_r->'fim'),
    updated_at = now()
  where user_id = v_uid and tipo = 'reuniao' and dados->>'extId' = v_ext
  returning id into v_id;

  if v_id is null then
    insert into est_itens (user_id, tipo, titulo, status, data, hora, dados)
    values (v_uid, 'reuniao', left(coalesce(nullif(p_r->>'titulo', ''), p_r->>'codigo', 'Reunião'), 200), 'nova',
      (v_ini at time zone 'America/Sao_Paulo')::date, to_char(v_ini at time zone 'America/Sao_Paulo', 'HH24:MI'),
      jsonb_build_object('extId', v_ext, 'codigo', left(coalesce(p_r->>'codigo', ''), 20), 'inicio', v_ini, 'fim', p_r->'fim',
        'pessoas', v_pes, 'falas', v_falas, 'chat', v_chat))
    returning id into v_id;
  end if;
  return v_id;
end $$;

revoke all on function public.est_ext_nova_chave() from public, anon;
revoke all on function public.est_ext_desligar() from public, anon;
revoke all on function public.est_ext_salvar(text, jsonb) from public;
grant execute on function public.est_ext_nova_chave() to authenticated;
grant execute on function public.est_ext_desligar() to authenticated;
grant execute on function public.est_ext_salvar(text, jsonb) to anon, authenticated;
