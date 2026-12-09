-- Sede (gestão de estúdio criativo) · tabelas, segurança e funções da sala do cliente
-- Roda no mesmo projeto Supabase da Mesa Criativa. Pode rodar de novo sem quebrar.

-- ---------- Tabelas ----------
create table if not exists public.est_studios (
  user_id     uuid primary key default auth.uid() references auth.users on delete cascade,
  nome        text not null default '',
  whatsapp    text not null default '',
  email       text not null default '',
  pix_tipo    text not null default 'cpf',
  pix_chave   text not null default '',
  pix_nome    text not null default '',
  pix_cidade  text not null default '',
  cor         text not null default '#FF6A2B',
  logo_url    text not null default '',
  plano       text not null default 'gratis',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.est_clientes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  nome       text not null,
  empresa    text not null default '',
  email      text not null default '',
  whatsapp   text not null default '',
  etapa      text not null default 'Lead',
  origem     text not null default '',
  notas      text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists est_clientes_user on public.est_clientes(user_id);

create table if not exists public.est_projetos (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  cliente_id  uuid references public.est_clientes on delete cascade,
  token       text not null unique default replace(gen_random_uuid()::text, '-', ''),
  titulo      text not null default 'Novo projeto',
  status      text not null default 'rascunho', -- rascunho, enviada, em_andamento, concluido, recusada
  proposta    jsonb not null default '{}'::jsonb,
  valor       numeric(12,2) not null default 0,
  pagamento   jsonb not null default '{"tipo":"entrada","entrada":50,"parcelas":3,"saldo_dias":30}'::jsonb,
  validade    date,
  etapas      jsonb not null default '[]'::jsonb,
  entregas    jsonb not null default '[]'::jsonb,
  marca       jsonb not null default '{}'::jsonb,
  aceite      jsonb,
  recusa      jsonb,
  enviada_em  timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists est_projetos_user on public.est_projetos(user_id);
create index if not exists est_projetos_cliente on public.est_projetos(cliente_id);

create table if not exists public.est_cobrancas (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users on delete cascade,
  projeto_id     uuid not null references public.est_projetos on delete cascade,
  descricao      text not null,
  valor          numeric(12,2) not null,
  vencimento     date not null,
  status         text not null default 'aberta', -- aberta, paga
  paga_em        timestamptz,
  avisou_pago_em timestamptz,
  created_at     timestamptz not null default now()
);
create index if not exists est_cobrancas_user on public.est_cobrancas(user_id);
create index if not exists est_cobrancas_projeto on public.est_cobrancas(projeto_id);

-- ---------- Segurança: cada pessoa só vê o que é dela ----------
alter table public.est_studios   enable row level security;
alter table public.est_clientes  enable row level security;
alter table public.est_projetos  enable row level security;
alter table public.est_cobrancas enable row level security;

do $$
declare t text;
begin
  foreach t in array array['est_studios','est_clientes','est_projetos','est_cobrancas'] loop
    execute format('drop policy if exists dono on public.%I', t);
    execute format('create policy dono on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- O plano só muda pelo painel (ninguém se promove sozinho)
create or replace function public.est_trava_plano() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce((select auth.role()), '') in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then new.plano := 'gratis'; else new.plano := old.plano; end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists est_trava_plano on public.est_studios;
create trigger est_trava_plano before insert or update on public.est_studios
  for each row execute function public.est_trava_plano();

-- Plano grátis: 1 cliente
create or replace function public.est_limite_gratis() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_plano text;
begin
  select plano into v_plano from public.est_studios where user_id = new.user_id;
  if coalesce(v_plano, 'gratis') = 'gratis'
     and (select count(*) from public.est_clientes where user_id = new.user_id) >= 1 then
    raise exception 'PLANO_GRATIS_LIMITE';
  end if;
  return new;
end $$;
drop trigger if exists est_limite_gratis on public.est_clientes;
create trigger est_limite_gratis before insert on public.est_clientes
  for each row execute function public.est_limite_gratis();

-- ---------- Sala do cliente (acesso pelo link secreto, sem login) ----------
create or replace function public.est_sala(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare p public.est_projetos; r jsonb;
begin
  select * into p from public.est_projetos where token = p_token and status <> 'rascunho';
  if not found then return null; end if;
  select jsonb_build_object(
    'projeto', jsonb_build_object('titulo', p.titulo, 'status', p.status, 'proposta', p.proposta, 'valor', p.valor,
      'pagamento', p.pagamento, 'validade', p.validade, 'etapas', p.etapas, 'entregas', p.entregas, 'marca', p.marca,
      'aceite', case when p.aceite is null then null else p.aceite - 'ip' - 'ua' end, 'enviada_em', p.enviada_em),
    'cliente', (select jsonb_build_object('nome', c.nome, 'empresa', c.empresa) from public.est_clientes c where c.id = p.cliente_id),
    'estudio', (select jsonb_build_object('nome', s.nome, 'whatsapp', s.whatsapp, 'email', s.email, 'cor', s.cor, 'logo_url', s.logo_url,
      'pix_tipo', s.pix_tipo, 'pix_chave', s.pix_chave, 'pix_nome', s.pix_nome, 'pix_cidade', s.pix_cidade, 'plano', s.plano)
      from public.est_studios s where s.user_id = p.user_id),
    'cobrancas', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'descricao', b.descricao, 'valor', b.valor,
      'vencimento', b.vencimento, 'status', b.status, 'avisou_pago_em', b.avisou_pago_em) order by b.vencimento, b.created_at)
      from public.est_cobrancas b where b.projeto_id = p.id), '[]'::jsonb)
  ) into r;
  return r;
end $$;

create or replace function public.est_aceitar(p_token text, p_nome text, p_doc text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p public.est_projetos; v_doc text; v_tipo text; v_total numeric; e numeric; n int; parte numeric; i int; v_hdr json;
begin
  select * into p from public.est_projetos where token = p_token for update;
  if not found then raise exception 'NAO_ENCONTRADA'; end if;
  if p.status <> 'enviada' or p.aceite is not null then raise exception 'JA_RESPONDIDA'; end if;
  if p.validade is not null and p.validade < current_date then raise exception 'PROPOSTA_VENCIDA'; end if;
  v_doc := regexp_replace(coalesce(p_doc, ''), '\D', '', 'g');
  if length(trim(coalesce(p_nome, ''))) < 3 or length(trim(p_nome)) > 120 then raise exception 'NOME_INVALIDO'; end if;
  if length(v_doc) not in (11, 14) then raise exception 'DOC_INVALIDO'; end if;
  begin v_hdr := current_setting('request.headers', true)::json; exception when others then v_hdr := null; end;

  update public.est_projetos set status = 'em_andamento', updated_at = now(),
    aceite = jsonb_build_object('nome', trim(p_nome), 'doc', v_doc, 'em', now(),
      'ip', coalesce(v_hdr->>'x-forwarded-for', ''), 'ua', left(coalesce(v_hdr->>'user-agent', ''), 300))
  where id = p.id;
  update public.est_clientes set etapa = 'Fechado' where id = p.cliente_id;

  v_total := coalesce(p.valor, 0);
  v_tipo := coalesce(p.pagamento->>'tipo', 'avista');
  if v_total > 0 and not exists (select 1 from public.est_cobrancas where projeto_id = p.id) then
    if v_tipo = 'entrada' then
      e := round(v_total * least(100, greatest(1, coalesce((p.pagamento->>'entrada')::numeric, 50))) / 100, 2);
      insert into public.est_cobrancas(user_id, projeto_id, descricao, valor, vencimento)
        values (p.user_id, p.id, 'Entrada', e, current_date + 2);
      if v_total - e > 0 then
        insert into public.est_cobrancas(user_id, projeto_id, descricao, valor, vencimento)
          values (p.user_id, p.id, 'Saldo', v_total - e, current_date + coalesce((p.pagamento->>'saldo_dias')::int, 30));
      end if;
    elsif v_tipo = 'parcelado' then
      n := least(12, greatest(1, coalesce((p.pagamento->>'parcelas')::int, 2)));
      parte := trunc(v_total / n, 2);
      for i in 1..n loop
        insert into public.est_cobrancas(user_id, projeto_id, descricao, valor, vencimento)
          values (p.user_id, p.id, format('Parcela %s de %s', i, n),
                  case when i = n then v_total - parte * (n - 1) else parte end, current_date + 2 + 30 * (i - 1));
      end loop;
    else
      insert into public.est_cobrancas(user_id, projeto_id, descricao, valor, vencimento)
        values (p.user_id, p.id, 'Pagamento à vista', v_total, current_date + 2);
    end if;
  end if;
  return public.est_sala(p_token);
end $$;

create or replace function public.est_recusar(p_token text, p_motivo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p public.est_projetos;
begin
  select * into p from public.est_projetos where token = p_token for update;
  if not found then raise exception 'NAO_ENCONTRADA'; end if;
  if p.status <> 'enviada' then raise exception 'JA_RESPONDIDA'; end if;
  update public.est_projetos set status = 'recusada', updated_at = now(),
    recusa = jsonb_build_object('motivo', left(coalesce(p_motivo, ''), 1000), 'em', now())
  where id = p.id;
  update public.est_clientes set etapa = 'Perdido' where id = p.cliente_id;
  return public.est_sala(p_token);
end $$;

create or replace function public.est_avisar_pago(p_token text, p_cobranca uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  update public.est_cobrancas b set avisou_pago_em = now()
  from public.est_projetos p
  where b.id = p_cobranca and b.projeto_id = p.id and p.token = p_token and b.status = 'aberta';
  return public.est_sala(p_token);
end $$;

revoke all on function public.est_sala(text), public.est_aceitar(text, text, text),
  public.est_recusar(text, text), public.est_avisar_pago(text, uuid) from public;
grant execute on function public.est_sala(text), public.est_aceitar(text, text, text),
  public.est_recusar(text, text), public.est_avisar_pago(text, uuid) to anon, authenticated;
revoke all on function public.est_trava_plano(), public.est_limite_gratis() from public, anon, authenticated;
