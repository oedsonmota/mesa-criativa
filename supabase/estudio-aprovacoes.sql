-- Mesa Criativa · conteúdo e aprovações pelo cliente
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
      'status', i.status, 'data', i.data, 'hora', i.hora, 'updated_at', i.updated_at) order by i.data nulls last, i.created_at)
      from public.est_itens i where i.projeto_id = p.id and i.publico and i.tipo in ('quadro', 'documento', 'post')), '[]'::jsonb)
  ) into r;
  return r;
end $$;

-- Cliente aprova ou pede ajuste numa peça
create or replace function public.est_aprovar(p_token text, p_item uuid, p_aprovado boolean, p_nome text, p_texto text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not p_aprovado and length(trim(coalesce(p_texto, ''))) < 2 then raise exception 'DIGA_O_AJUSTE'; end if;
  update public.est_itens i set updated_at = now(),
    status = case when p_aprovado then 'aprovado' else 'ajuste' end,
    dados = jsonb_set(i.dados, '{comentarios}', coalesce(i.dados->'comentarios', '[]'::jsonb) ||
      jsonb_build_array(jsonb_build_object('nome', left(coalesce(nullif(trim(p_nome), ''), 'Cliente'), 80),
        'texto', case when p_aprovado then 'Aprovado.' || coalesce(' ' || nullif(trim(p_texto), ''), '') else trim(left(p_texto, 2000)) end,
        'em', now(), 'cliente', true, 'decisao', case when p_aprovado then 'aprovado' else 'ajuste' end)))
  from public.est_projetos p
  where i.id = p_item and i.tipo = 'post' and i.projeto_id = p.id and p.token = p_token and i.publico and i.status = 'aprovacao';
  return public.est_sala(p_token);
end $$;

revoke all on function public.est_aprovar(text, uuid, boolean, text, text) from public;
grant execute on function public.est_aprovar(text, uuid, boolean, text, text), public.est_sala(text) to anon, authenticated;
select 'ok' as resultado;
