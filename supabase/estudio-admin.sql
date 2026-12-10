-- Mesa Criativa · painel da área do cliente: contas, bloqueio, atividade, avisos por e-mail e aparência
-- Pode rodar de novo sem quebrar.

-- conta de acesso do cliente
alter table public.est_clientes add column if not exists acesso text not null default ''; -- '', ativo, bloqueado
alter table public.est_clientes add column if not exists conta_id uuid;
alter table public.est_clientes add column if not exists ultimo_acesso timestamptz;

-- configurações do estúdio para os e-mails e para a área do cliente
alter table public.est_studios add column if not exists emails jsonb not null default '{}'::jsonb;
alter table public.est_studios add column if not exists area jsonb not null default '{}'::jsonb;

-- o que o cliente fez
create table if not exists public.est_atividade (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users on delete cascade, -- dono do estúdio
  cliente_id  uuid references public.est_clientes on delete cascade,
  projeto_id  uuid references public.est_projetos on delete cascade,
  evento      text not null,
  detalhe     text not null default '',
  created_at  timestamptz not null default now()
);
create index if not exists est_atividade_user on public.est_atividade(user_id, created_at desc);
alter table public.est_atividade enable row level security;
drop policy if exists dono_ve on public.est_atividade;
create policy dono_ve on public.est_atividade for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists dono_apaga on public.est_atividade;
create policy dono_apaga on public.est_atividade for delete to authenticated using (user_id = (select auth.uid()));

-- fila de e-mails: o banco enfileira, a função mesa-admin manda (a cada minuto)
create table if not exists public.est_emails (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  cliente_id  uuid references public.est_clientes on delete cascade,
  projeto_id  uuid references public.est_projetos on delete cascade,
  tipo        text not null, -- mensagem, arquivo, etapa, cobranca, lembrete, livre
  dados       jsonb not null default '{}'::jsonb,
  para        text not null default '',
  assunto     text not null default '',
  status      text not null default 'pendente', -- pendente, enviado, pulado, erro
  erro        text not null default '',
  created_at  timestamptz not null default now(),
  enviado_em  timestamptz
);
create index if not exists est_emails_fila on public.est_emails(status, created_at) where status = 'pendente';
create index if not exists est_emails_user on public.est_emails(user_id, created_at desc);
alter table public.est_emails enable row level security;
drop policy if exists dono_ve on public.est_emails;
create policy dono_ve on public.est_emails for select to authenticated using (user_id = (select auth.uid()));
-- o estúdio só pode enfileirar e-mail livre para cliente dele
drop policy if exists dono_livre on public.est_emails;
create policy dono_livre on public.est_emails for insert to authenticated with check (
  user_id = (select auth.uid()) and tipo = 'livre' and status = 'pendente'
  and exists (select 1 from public.est_clientes c where c.id = cliente_id and c.user_id = (select auth.uid())));

alter table public.est_cobrancas add column if not exists lembrete_em date;

-- cliente bloqueado perde o acesso na hora
create or replace function public.est_e_do_cliente(p public.est_projetos) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.est_clientes c where c.id = p.cliente_id and lower(trim(c.email)) <> ''
    and lower(trim(c.email)) = public.est_email_logado() and c.acesso <> 'bloqueado')
$$;

create or replace function public.est_cli_projetos() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'token', p.token, 'titulo', p.titulo, 'status', p.status, 'etapas', p.etapas, 'updated_at', p.updated_at,
    'n_entregas', jsonb_array_length(coalesce(p.entregas, '[]'::jsonb)),
    'nao_lidas', (select count(*) from public.est_mensagens m where m.projeto_id = p.id and m.de = 'estudio' and not m.lido_cliente),
    'cobrancas_abertas', (select count(*) from public.est_cobrancas b where b.projeto_id = p.id and b.status = 'aberta'),
    'cliente', c.nome,
    'estudio', (select jsonb_build_object('nome', s.nome, 'cor', s.cor, 'logo_url', s.logo_url, 'whatsapp', s.whatsapp, 'area', s.area) from public.est_studios s where s.user_id = p.user_id)
  ) order by p.updated_at desc), '[]'::jsonb)
  from public.est_projetos p join public.est_clientes c on c.id = p.cliente_id
  where p.status <> 'rascunho' and lower(trim(c.email)) <> '' and lower(trim(c.email)) = public.est_email_logado() and c.acesso <> 'bloqueado'
$$;

-- sala do projeto: avisa se o acesso está bloqueado e traz a aparência escolhida pelo estúdio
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
    'bloqueado', exists (select 1 from public.est_clientes c where c.id = p.cliente_id and c.acesso = 'bloqueado'),
    'n_entregas', jsonb_array_length(coalesce(p.entregas, '[]'::jsonb)),
    'projeto', jsonb_build_object('titulo', p.titulo, 'status', p.status, 'proposta', p.proposta, 'valor', p.valor,
      'pagamento', p.pagamento, 'validade', p.validade, 'etapas', p.etapas,
      'entregas', case when logado then p.entregas else '[]'::jsonb end, 'marca', p.marca,
      'aceite', case when p.aceite is null then null else p.aceite - 'ip' - 'ua' end, 'enviada_em', p.enviada_em),
    'cliente', (select jsonb_build_object('nome', c.nome, 'empresa', c.empresa) from public.est_clientes c where c.id = p.cliente_id),
    'estudio', (select jsonb_build_object('nome', s.nome, 'whatsapp', s.whatsapp, 'email', s.email, 'cor', s.cor, 'logo_url', s.logo_url,
      'pix_tipo', s.pix_tipo, 'pix_chave', s.pix_chave, 'pix_nome', s.pix_nome, 'pix_cidade', s.pix_cidade, 'plano', s.plano, 'area', s.area)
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

-- o cliente logado registra o que fez (entrou, viu o projeto, baixou um arquivo, aprovou)
create or replace function public.est_cli_registrar(p_token text, p_evento text, p_detalhe text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare p public.est_projetos;
begin
  if p_evento not in ('entrou', 'viu', 'baixou', 'aprovou', 'ajuste') then return; end if;
  select * into p from public.est_projetos where token = p_token and status <> 'rascunho';
  if not found or not public.est_e_do_cliente(p) then return; end if;
  update public.est_clientes set ultimo_acesso = now() where id = p.cliente_id;
  -- não repete "viu/entrou" do mesmo projeto em menos de 30 minutos
  if p_evento in ('entrou', 'viu') and exists (select 1 from public.est_atividade a where a.projeto_id = p.id and a.evento in ('entrou', 'viu')
    and a.created_at > now() - interval '30 minutes') then return; end if;
  insert into public.est_atividade (user_id, cliente_id, projeto_id, evento, detalhe) values (p.user_id, p.cliente_id, p.id, p_evento, left(coalesce(p_detalhe, ''), 300));
end $$;

-- ---------- gatilhos: atividade do cliente e avisos por e-mail ----------
create or replace function public.est_fila(p_user uuid, p_cliente uuid, p_projeto uuid, p_tipo text, p_dados jsonb, p_junta interval) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_cliente is null then return; end if;
  if not exists (select 1 from public.est_clientes c where c.id = p_cliente and c.acesso = 'ativo' and trim(c.email) <> '') then return; end if;
  -- junta avisos do mesmo tipo que ainda não saíram (ex.: 5 arquivos viram 1 e-mail)
  if p_junta is not null and exists (select 1 from public.est_emails e where e.projeto_id = p_projeto and e.tipo = p_tipo
      and (e.status = 'pendente' or (p_tipo = 'mensagem' and e.created_at > now() - p_junta))) then
    update public.est_emails set dados = jsonb_set(dados, '{itens}', coalesce(dados->'itens', '[]'::jsonb) || coalesce(p_dados->'itens', '[]'::jsonb))
      where projeto_id = p_projeto and tipo = p_tipo and status = 'pendente';
    return;
  end if;
  insert into public.est_emails (user_id, cliente_id, projeto_id, tipo, dados) values (p_user, p_cliente, p_projeto, p_tipo, p_dados);
end $$;

create or replace function public.est_trg_mensagem() returns trigger
language plpgsql security definer set search_path = '' as $$
declare cid uuid;
begin
  select cliente_id into cid from public.est_projetos where id = new.projeto_id;
  if new.de = 'estudio' then
    perform public.est_fila(new.user_id, cid, new.projeto_id, 'mensagem', jsonb_build_object('itens', jsonb_build_array(left(new.texto, 600))), interval '20 minutes');
  else
    insert into public.est_atividade (user_id, cliente_id, projeto_id, evento, detalhe) values (new.user_id, cid, new.projeto_id, 'mensagem', left(new.texto, 300));
  end if;
  return new;
end $$;
drop trigger if exists est_mensagem_aviso on public.est_mensagens;
create trigger est_mensagem_aviso after insert on public.est_mensagens for each row execute function public.est_trg_mensagem();

create or replace function public.est_trg_projeto() returns trigger
language plpgsql security definer set search_path = '' as $$
declare novos jsonb; etapas jsonb;
begin
  if new.status = 'rascunho' then return new; end if;
  -- arquivos novos
  if jsonb_array_length(coalesce(new.entregas, '[]'::jsonb)) > jsonb_array_length(coalesce(old.entregas, '[]'::jsonb)) then
    select coalesce(jsonb_agg(x->>'nome'), '[]'::jsonb) into novos from jsonb_array_elements(new.entregas) x
      where not coalesce(old.entregas, '[]'::jsonb) @> jsonb_build_array(x);
    perform public.est_fila(new.user_id, new.cliente_id, new.id, 'arquivo', jsonb_build_object('itens', novos), interval '10 minutes');
  end if;
  -- etapas que acabaram de ser concluídas
  select coalesce(jsonb_agg(n->>'nome'), '[]'::jsonb) into etapas from jsonb_array_elements(coalesce(new.etapas, '[]'::jsonb)) with ordinality a(n, i)
    where n->>'status' = 'concluida' and coalesce((coalesce(old.etapas, '[]'::jsonb)->(i::int - 1))->>'status', '') <> 'concluida';
  if jsonb_array_length(etapas) > 0 then
    perform public.est_fila(new.user_id, new.cliente_id, new.id, 'etapa', jsonb_build_object('itens', etapas), interval '10 minutes');
  end if;
  -- o cliente aceitou a proposta
  if new.aceite is not null and old.aceite is null then
    insert into public.est_atividade (user_id, cliente_id, projeto_id, evento, detalhe) values (new.user_id, new.cliente_id, new.id, 'aceitou', 'Proposta aceita');
  end if;
  return new;
end $$;
drop trigger if exists est_projeto_aviso on public.est_projetos;
create trigger est_projeto_aviso after update on public.est_projetos for each row execute function public.est_trg_projeto();

create or replace function public.est_trg_cobranca() returns trigger
language plpgsql security definer set search_path = '' as $$
declare cid uuid;
begin
  select cliente_id into cid from public.est_projetos where id = new.projeto_id;
  if tg_op = 'INSERT' and new.status = 'aberta' then
    perform public.est_fila(new.user_id, cid, new.projeto_id, 'cobranca', jsonb_build_object('itens', jsonb_build_array(
      jsonb_build_object('descricao', new.descricao, 'valor', new.valor, 'vencimento', new.vencimento))), interval '5 minutes');
  elsif tg_op = 'UPDATE' and new.avisou_pago_em is not null and old.avisou_pago_em is null then
    insert into public.est_atividade (user_id, cliente_id, projeto_id, evento, detalhe) values (new.user_id, cid, new.projeto_id, 'pagou', new.descricao);
  end if;
  return new;
end $$;
drop trigger if exists est_cobranca_aviso on public.est_cobrancas;
create trigger est_cobranca_aviso after insert or update on public.est_cobrancas for each row execute function public.est_trg_cobranca();

-- lembrete de cobrança vencendo (2 dias antes e no dia), uma vez cada
create or replace function public.est_lembretes() returns int
language plpgsql security definer set search_path = '' as $$
declare b record; n int := 0; hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  for b in select c.*, p.cliente_id from public.est_cobrancas c join public.est_projetos p on p.id = c.projeto_id
    where c.status = 'aberta' and c.avisou_pago_em is null and c.vencimento in (hoje, hoje + 2) and c.lembrete_em is distinct from hoje
  loop
    update public.est_cobrancas set lembrete_em = hoje where id = b.id;
    perform public.est_fila(b.user_id, b.cliente_id, b.projeto_id, 'lembrete', jsonb_build_object('itens', jsonb_build_array(
      jsonb_build_object('descricao', b.descricao, 'valor', b.valor, 'vencimento', b.vencimento, 'hoje', b.vencimento = hoje))), null);
    n := n + 1;
  end loop;
  return n;
end $$;

revoke all on function public.est_fila(uuid, uuid, uuid, text, jsonb, interval) from public, anon, authenticated;
revoke all on function public.est_lembretes() from public, anon, authenticated;
revoke all on function public.est_cli_registrar(text, text, text) from public;
grant execute on function public.est_cli_registrar(text, text, text) to authenticated;
grant execute on function public.est_cli_projetos() to authenticated;

-- só a função mesa-admin (chave de serviço) usa: acha a conta de um e-mail
create or replace function public.est_adm_conta(p_email text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', u.id, 'meta', u.raw_user_meta_data, 'banido', u.banned_until is not null and u.banned_until > now(), 'entrou', u.last_sign_in_at)
  from auth.users u where lower(u.email) = lower(trim(p_email)) limit 1
$$;
revoke all on function public.est_adm_conta(text) from public, anon, authenticated;
grant execute on function public.est_adm_conta(text) to service_role;

-- manda a fila de e-mails a cada minuto
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.unschedule('mesa-emails') where exists (select 1 from cron.job where jobname = 'mesa-emails');
select cron.schedule('mesa-emails', '* * * * *', $$
  select net.http_post(
    url := 'https://wymujobqugqukpigmulr.supabase.co/functions/v1/mesa-admin?a=fila',
    headers := '{"content-type":"application/json"}'::jsonb,
    body := '{}'::jsonb)
$$);
