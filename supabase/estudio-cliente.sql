-- Mesa Criativa · área do cliente com login: mensagens, arquivos e lista de projetos
-- O cliente entra com o e-mail do cadastro dele (confirmado) e vê só os projetos ligados a esse e-mail.
-- Pode rodar de novo sem quebrar.

create table if not exists public.est_mensagens (
  id            uuid primary key default gen_random_uuid(),
  projeto_id    uuid not null references public.est_projetos on delete cascade,
  user_id       uuid not null references auth.users on delete cascade, -- dono do estúdio
  de            text not null check (de in ('cliente', 'estudio')),
  nome          text not null default '',
  texto         text not null default '',
  arquivos      jsonb not null default '[]'::jsonb,
  lido_estudio  boolean not null default false,
  lido_cliente  boolean not null default false,
  created_at    timestamptz not null default now()
);
create index if not exists est_mensagens_proj on public.est_mensagens(projeto_id, created_at);
create index if not exists est_mensagens_user on public.est_mensagens(user_id);
alter table public.est_mensagens enable row level security;
drop policy if exists dono on public.est_mensagens;
create policy dono on public.est_mensagens for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- e-mail confirmado de quem está logado (ou nulo)
create or replace function public.est_email_logado() returns text
language sql stable security definer set search_path = '' as $$
  select lower(u.email) from auth.users u where u.id = auth.uid() and (u.email_confirmed_at is not null or u.confirmed_at is not null)
$$;

-- o projeto deste link é do cliente logado?
create or replace function public.est_e_do_cliente(p public.est_projetos) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.est_clientes c where c.id = p.cliente_id and lower(trim(c.email)) <> '' and lower(trim(c.email)) = public.est_email_logado())
$$;

-- sala do projeto: arquivos e mensagens só aparecem para o cliente logado
create or replace function public.est_sala(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare p public.est_projetos; r jsonb; logado boolean; cem text;
begin
  select * into p from public.est_projetos where token = p_token and status <> 'rascunho';
  if not found then return null; end if;
  logado := public.est_e_do_cliente(p);
  select email into cem from public.est_clientes where id = p.cliente_id;
  select jsonb_build_object(
    'logado', logado,
    'email_cliente', case when coalesce(cem, '') = '' then '' else regexp_replace(lower(trim(cem)), '^(.).*(@.*)$', '\1•••\2') end,
    'tem_email', coalesce(cem, '') <> '',
    'n_entregas', jsonb_array_length(coalesce(p.entregas, '[]'::jsonb)),
    'projeto', jsonb_build_object('titulo', p.titulo, 'status', p.status, 'proposta', p.proposta, 'valor', p.valor,
      'pagamento', p.pagamento, 'validade', p.validade, 'etapas', p.etapas,
      'entregas', case when logado then p.entregas else '[]'::jsonb end, 'marca', p.marca,
      'aceite', case when p.aceite is null then null else p.aceite - 'ip' - 'ua' end, 'enviada_em', p.enviada_em),
    'cliente', (select jsonb_build_object('nome', c.nome, 'empresa', c.empresa) from public.est_clientes c where c.id = p.cliente_id),
    'estudio', (select jsonb_build_object('nome', s.nome, 'whatsapp', s.whatsapp, 'email', s.email, 'cor', s.cor, 'logo_url', s.logo_url,
      'pix_tipo', s.pix_tipo, 'pix_chave', s.pix_chave, 'pix_nome', s.pix_nome, 'pix_cidade', s.pix_cidade, 'plano', s.plano)
      from public.est_studios s where s.user_id = p.user_id),
    'cobrancas', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'descricao', b.descricao, 'valor', b.valor,
      'vencimento', b.vencimento, 'status', b.status, 'avisou_pago_em', b.avisou_pago_em) order by b.vencimento, b.created_at)
      from public.est_cobrancas b where b.projeto_id = p.id), '[]'::jsonb),
    'itens', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'tipo', i.tipo, 'titulo', i.titulo, 'dados', i.dados,
      'status', i.status, 'data', i.data, 'hora', i.hora, 'updated_at', i.updated_at) order by i.data nulls last, i.created_at)
      from public.est_itens i where i.projeto_id = p.id and i.publico and i.tipo in ('quadro', 'documento', 'post')), '[]'::jsonb),
    'nao_lidas', case when logado then (select count(*) from public.est_mensagens m where m.projeto_id = p.id and m.de = 'estudio' and not m.lido_cliente) else 0 end
  ) into r;
  return r;
end $$;

-- mensagens do projeto (cliente logado); marca as do estúdio como lidas
create or replace function public.est_cli_mensagens(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p public.est_projetos;
begin
  select * into p from public.est_projetos where token = p_token and status <> 'rascunho';
  if not found or not public.est_e_do_cliente(p) then raise exception 'SEM_ACESSO'; end if;
  update public.est_mensagens set lido_cliente = true where projeto_id = p.id and de = 'estudio' and not lido_cliente;
  return coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'de', m.de, 'nome', m.nome, 'texto', m.texto, 'arquivos', m.arquivos,
    'em', m.created_at, 'lido', case when m.de = 'cliente' then m.lido_estudio else true end) order by m.created_at)
    from public.est_mensagens m where m.projeto_id = p.id), '[]'::jsonb);
end $$;

create or replace function public.est_cli_enviar(p_token text, p_texto text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p public.est_projetos; n text;
begin
  select * into p from public.est_projetos where token = p_token and status <> 'rascunho';
  if not found or not public.est_e_do_cliente(p) then raise exception 'SEM_ACESSO'; end if;
  if length(trim(coalesce(p_texto, ''))) < 1 then raise exception 'VAZIA'; end if;
  select nome into n from public.est_clientes where id = p.cliente_id;
  insert into public.est_mensagens (projeto_id, user_id, de, nome, texto, lido_cliente) values (p.id, p.user_id, 'cliente', coalesce(n, ''), left(trim(p_texto), 4000), true);
  return public.est_cli_mensagens(p_token);
end $$;

-- todos os projetos do cliente logado, de qualquer estúdio
create or replace function public.est_cli_projetos() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'token', p.token, 'titulo', p.titulo, 'status', p.status, 'etapas', p.etapas, 'updated_at', p.updated_at,
    'n_entregas', jsonb_array_length(coalesce(p.entregas, '[]'::jsonb)),
    'nao_lidas', (select count(*) from public.est_mensagens m where m.projeto_id = p.id and m.de = 'estudio' and not m.lido_cliente),
    'cobrancas_abertas', (select count(*) from public.est_cobrancas b where b.projeto_id = p.id and b.status = 'aberta'),
    'cliente', c.nome,
    'estudio', (select jsonb_build_object('nome', s.nome, 'cor', s.cor, 'logo_url', s.logo_url, 'whatsapp', s.whatsapp) from public.est_studios s where s.user_id = p.user_id)
  ) order by p.updated_at desc), '[]'::jsonb)
  from public.est_projetos p join public.est_clientes c on c.id = p.cliente_id
  where p.status <> 'rascunho' and lower(trim(c.email)) <> '' and lower(trim(c.email)) = public.est_email_logado()
$$;

-- para o estúdio: o cliente já criou o acesso?
create or replace function public.est_cliente_tem_acesso(p_cliente uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.est_clientes c join auth.users u on lower(u.email) = lower(trim(c.email))
    where c.id = p_cliente and c.user_id = auth.uid() and lower(trim(c.email)) <> '')
$$;

revoke all on function public.est_email_logado() from public, anon;
revoke all on function public.est_e_do_cliente(public.est_projetos) from public, anon;
grant execute on function public.est_sala(text) to anon, authenticated;
grant execute on function public.est_cli_mensagens(text) to authenticated;
grant execute on function public.est_cli_enviar(text, text) to authenticated;
grant execute on function public.est_cli_projetos() to authenticated;
grant execute on function public.est_cliente_tem_acesso(uuid) to authenticated;
