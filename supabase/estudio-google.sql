-- Mesa Criativa · Google Agenda sincronizado nos dois sentidos.
-- Os tokens do Google ficam numa tabela que só o servidor lê (sem nenhuma política para o navegador).

create table if not exists public.est_google (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users on delete cascade,
  email         text not null,
  refresh_token text not null,
  sync_token    text,
  ultimo_sync   timestamptz,
  created_at    timestamptz not null default now(),
  unique (user_id, email)
);
alter table public.est_google enable row level security;
revoke all on public.est_google from anon, authenticated;

-- o navegador só vê quais contas estão ligadas, nunca os tokens
create or replace function public.est_google_contas()
returns table (email text, ultimo_sync timestamptz)
language sql security definer set search_path = public stable as $$
  select g.email, g.ultimo_sync from public.est_google g where g.user_id = auth.uid() order by g.created_at
$$;
revoke all on function public.est_google_contas() from public, anon;
grant execute on function public.est_google_contas() to authenticated;

-- um evento do Google vira um item "evento" da Mesa (um por conta + id do Google)
create unique index if not exists est_itens_google_uni
  on public.est_itens (user_id, (dados->>'gconta'), (dados->>'gid'))
  where tipo = 'evento' and dados ? 'gid';

-- aplica um lote vindo do Google: atualiza o que existe, cria o que falta, apaga o que foi cancelado.
-- Só o servidor chama. Preserva o que é da Mesa (cliente, projeto e campos próprios em dados).
create or replace function public.est_google_aplica(p_user uuid, p_conta text, p_evs jsonb, p_apagar text[])
returns integer language plpgsql security definer set search_path = public as $$
declare e jsonb; n integer := 0;
begin
  if p_apagar is not null and array_length(p_apagar, 1) > 0 then
    delete from public.est_itens where user_id = p_user and tipo = 'evento' and dados->>'gconta' = p_conta and dados->>'gid' = any(p_apagar);
  end if;
  for e in select * from jsonb_array_elements(coalesce(p_evs, '[]'::jsonb)) loop
    update public.est_itens set
      titulo = left(coalesce(e->>'titulo', ''), 300), data = (e->>'data')::date, hora = coalesce(e->>'hora', ''),
      dados = dados || (e->'dados'), updated_at = now()
    where user_id = p_user and tipo = 'evento' and dados->>'gconta' = p_conta and dados->>'gid' = e->'dados'->>'gid';
    if not found then
      begin
        insert into public.est_itens (user_id, tipo, titulo, data, hora, dados)
        values (p_user, 'evento', left(coalesce(e->>'titulo', ''), 300), (e->>'data')::date, coalesce(e->>'hora', ''), e->'dados');
      exception when unique_violation then null; -- outra aba sincronizou ao mesmo tempo
      end;
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.est_google_aplica(uuid, text, jsonb, text[]) from public, anon, authenticated;
