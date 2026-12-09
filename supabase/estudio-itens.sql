-- Mesa Criativa · áreas extras (tarefas, agenda, documentos, biblioteca, quadros, canvas, formulários, gastos, equipe)
create table if not exists public.est_itens (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  tipo        text not null,
  titulo      text not null default '',
  cliente_id  uuid references public.est_clientes on delete set null,
  projeto_id  uuid references public.est_projetos on delete set null,
  status      text not null default '',
  data        date,
  hora        text not null default '',
  dados       jsonb not null default '{}'::jsonb,
  ordem       double precision not null default 0,
  token       text not null unique default replace(gen_random_uuid()::text, '-', ''),
  publico     boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists est_itens_user_tipo on public.est_itens(user_id, tipo);
create index if not exists est_itens_projeto on public.est_itens(projeto_id);
create index if not exists est_itens_cliente on public.est_itens(cliente_id);
alter table public.est_itens enable row level security;
drop policy if exists dono on public.est_itens;
create policy dono on public.est_itens for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Sala do cliente agora também mostra quadros e documentos compartilhados do projeto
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
      from public.est_cobrancas b where b.projeto_id = p.id), '[]'::jsonb),
    'itens', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'tipo', i.tipo, 'titulo', i.titulo, 'dados', i.dados,
      'updated_at', i.updated_at) order by i.created_at)
      from public.est_itens i where i.projeto_id = p.id and i.publico and i.tipo in ('quadro', 'documento')), '[]'::jsonb)
  ) into r;
  return r;
end $$;

-- Cliente comenta num quadro ou documento compartilhado
create or replace function public.est_comentar(p_token text, p_item uuid, p_nome text, p_texto text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if length(trim(coalesce(p_texto, ''))) < 1 or length(p_texto) > 2000 then raise exception 'COMENTARIO_INVALIDO'; end if;
  update public.est_itens i set updated_at = now(),
    dados = jsonb_set(i.dados, '{comentarios}', coalesce(i.dados->'comentarios', '[]'::jsonb) ||
      jsonb_build_array(jsonb_build_object('nome', left(coalesce(nullif(trim(p_nome), ''), 'Cliente'), 80), 'texto', trim(p_texto), 'em', now(), 'cliente', true)))
  from public.est_projetos p
  where i.id = p_item and i.projeto_id = p.id and p.token = p_token and i.publico;
  return public.est_sala(p_token);
end $$;

-- Formulário público de briefing
create or replace function public.est_form(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('titulo', i.titulo, 'dados', i.dados - 'respostas',
    'estudio', (select jsonb_build_object('nome', s.nome, 'cor', s.cor, 'logo_url', s.logo_url) from public.est_studios s where s.user_id = i.user_id))
  from public.est_itens i where i.token = p_token and i.tipo = 'formulario' and i.publico;
$$;

create or replace function public.est_responder(p_token text, p_respostas jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare f public.est_itens;
begin
  select * into f from public.est_itens where token = p_token and tipo = 'formulario' and publico;
  if not found then raise exception 'NAO_ENCONTRADA'; end if;
  if length(coalesce(p_respostas, '{}'::jsonb)::text) > 30000 then raise exception 'MUITO_GRANDE'; end if;
  insert into public.est_itens(user_id, tipo, titulo, cliente_id, status, dados)
    values (f.user_id, 'resposta', f.titulo, f.cliente_id, 'nova', jsonb_build_object('form', f.id, 'respostas', p_respostas));
  return true;
end $$;

revoke all on function public.est_comentar(text, uuid, text, text), public.est_form(text), public.est_responder(text, jsonb) from public;
grant execute on function public.est_comentar(text, uuid, text, text), public.est_form(text), public.est_responder(text, jsonb),
  public.est_sala(text) to anon, authenticated;
