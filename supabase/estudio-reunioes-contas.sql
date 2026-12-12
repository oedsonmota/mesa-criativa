-- Reuniões separadas por conta: guarda de qual Chrome (chave) e de qual e-mail do Google veio cada reunião
alter table public.est_ext_chaves add column if not exists nome text not null default '';
drop policy if exists dono_renomeia on public.est_ext_chaves;
create policy dono_renomeia on public.est_ext_chaves for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop function if exists public.est_ext_nova_chave();
create or replace function public.est_ext_nova_chave(p_nome text default '') returns text
language plpgsql security definer set search_path = public, extensions as $$
declare v_uid uuid := auth.uid(); v_chave text;
begin
  if v_uid is null then raise exception 'entre na sua conta'; end if;
  v_chave := 'mn_' || encode(extensions.gen_random_bytes(32), 'hex');
  insert into est_ext_chaves (user_id, hash, nome) values (v_uid, encode(extensions.digest(v_chave, 'sha256'), 'hex'), left(coalesce(p_nome, ''), 60));
  delete from est_ext_chaves where user_id = v_uid and id not in (select id from est_ext_chaves where user_id = v_uid order by coalesce(usada_em, criada) desc limit 8);
  return v_chave;
end $$;
revoke all on function public.est_ext_nova_chave(text) from public, anon;
grant execute on function public.est_ext_nova_chave(text) to authenticated;

create or replace function public.est_ext_salvar(p_chave text, p_r jsonb) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare v_uid uuid; v_kid uuid; v_id uuid; v_ini timestamptz; v_falas jsonb; v_chat jsonb; v_pes jsonb; v_ext text; v_conta text;
begin
  if p_chave is null or length(p_chave) <> 67 then raise exception 'chave inválida'; end if;
  select id, user_id into v_kid, v_uid from est_ext_chaves where hash = encode(extensions.digest(p_chave, 'sha256'), 'hex');
  if v_uid is null then raise exception 'chave inválida'; end if;
  update est_ext_chaves set usada_em = now() where id = v_kid;

  if pg_column_size(p_r) > 4000000 then raise exception 'reunião grande demais'; end if;
  v_ext := left(coalesce(p_r->>'id', ''), 80);
  if v_ext !~ '^[a-z]{3,4}-[a-z]{3,4}-[a-z]{3,4}-[0-9]{8,14}$' then raise exception 'reunião inválida'; end if;
  v_conta := lower(left(coalesce(p_r->>'conta', ''), 120));
  if v_conta !~ '^[^\s@]+@[^\s@]+\.[a-z]{2,}$' then v_conta := ''; end if;
  v_ini := coalesce((p_r->>'inicio')::timestamptz, now());
  v_falas := case when jsonb_typeof(p_r->'falas') = 'array' then p_r->'falas' else '[]'::jsonb end;
  v_chat := case when jsonb_typeof(p_r->'chat') = 'array' then p_r->'chat' else '[]'::jsonb end;
  select coalesce(jsonb_agg(distinct f->>'nome'), '[]'::jsonb) into v_pes from jsonb_array_elements(v_falas) f where coalesce(f->>'nome', '') <> '';

  update est_itens set
    dados = dados || jsonb_build_object('falas', v_falas, 'chat', v_chat, 'pessoas', v_pes, 'fim', p_r->'fim', 'origem', v_kid)
      || case when v_conta <> '' and coalesce(dados->>'conta', '') = '' then jsonb_build_object('conta', v_conta) else '{}'::jsonb end,
    updated_at = now()
  where user_id = v_uid and tipo = 'reuniao' and dados->>'extId' = v_ext
  returning id into v_id;

  if v_id is null then
    insert into est_itens (user_id, tipo, titulo, status, data, hora, dados)
    values (v_uid, 'reuniao', left(coalesce(nullif(p_r->>'titulo', ''), p_r->>'codigo', 'Reunião'), 200), 'nova',
      (v_ini at time zone 'America/Sao_Paulo')::date, to_char(v_ini at time zone 'America/Sao_Paulo', 'HH24:MI'),
      jsonb_build_object('extId', v_ext, 'codigo', left(coalesce(p_r->>'codigo', ''), 20), 'inicio', v_ini, 'fim', p_r->'fim',
        'pessoas', v_pes, 'falas', v_falas, 'chat', v_chat, 'origem', v_kid)
      || case when v_conta <> '' then jsonb_build_object('conta', v_conta) else '{}'::jsonb end)
    returning id into v_id;
  end if;
  return v_id;
end $$;
revoke all on function public.est_ext_salvar(text, jsonb) from public;
grant execute on function public.est_ext_salvar(text, jsonb) to anon, authenticated;
