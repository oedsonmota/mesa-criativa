-- Mesa Criativa · Canvas: arquivos (vídeo e fontes), link público do design e comentários sem login

-- 1) Armazenamento de arquivos (vídeos, fontes): cada pessoa só grava na própria pasta
insert into storage.buckets (id, name, public, file_size_limit)
values ('mesa', 'mesa', true, 52428800)
on conflict (id) do update set public = true, file_size_limit = 52428800;

drop policy if exists "mesa grava na propria pasta" on storage.objects;
create policy "mesa grava na propria pasta" on storage.objects for insert to authenticated
  with check (bucket_id = 'mesa' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "mesa altera a propria pasta" on storage.objects;
create policy "mesa altera a propria pasta" on storage.objects for update to authenticated
  using (bucket_id = 'mesa' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "mesa apaga a propria pasta" on storage.objects;
create policy "mesa apaga a propria pasta" on storage.objects for delete to authenticated
  using (bucket_id = 'mesa' and (storage.foldername(name))[1] = auth.uid()::text);

-- 2) Comentários nos designs (quem tem o link comenta só com o nome)
create table if not exists public.est_comentarios (
  id          uuid primary key default gen_random_uuid(),
  item_id     uuid not null references public.est_itens(id) on delete cascade,
  user_id     uuid not null,
  nome        text not null,
  texto       text not null,
  pagina      int not null default 0,
  x           double precision,
  y           double precision,
  resolvido   boolean not null default false,
  do_dono     boolean not null default false,
  pai         uuid references public.est_comentarios(id) on delete cascade,
  created_at  timestamptz not null default now()
);
create index if not exists est_comentarios_item on public.est_comentarios(item_id, created_at);
alter table public.est_comentarios enable row level security;
drop policy if exists dono on public.est_comentarios;
create policy dono on public.est_comentarios for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 3) Leitura pública do design pelo link
create or replace function public.est_design(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', i.id, 'titulo', i.titulo, 'atualizado', i.updated_at,
    'paginas', coalesce(i.dados->'paginas', jsonb_build_array(jsonb_build_object('nome', 'Página 1', 'fabric', i.dados->'fabric'))),
    'estudio', (select jsonb_build_object('nome', s.nome, 'cor', s.cor, 'logo_url', s.logo_url) from public.est_studios s where s.user_id = i.user_id),
    'comentarios', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'nome', c.nome, 'texto', c.texto, 'pagina', c.pagina, 'x', c.x, 'y', c.y, 'resolvido', c.resolvido, 'do_dono', c.do_dono, 'pai', c.pai, 'em', c.created_at) order by c.created_at)
      from public.est_comentarios c where c.item_id = i.id), '[]'::jsonb))
  from public.est_itens i where i.token = p_token and i.tipo = 'canvas' and i.publico;
$$;

create or replace function public.est_design_comentar(p_token text, p_nome text, p_texto text, p_pagina int, p_x double precision, p_y double precision, p_pai uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare d public.est_itens;
begin
  select * into d from public.est_itens where token = p_token and tipo = 'canvas' and publico;
  if not found then raise exception 'NAO_ENCONTRADA'; end if;
  if length(trim(coalesce(p_texto, ''))) < 1 or length(p_texto) > 2000 then raise exception 'COMENTARIO_INVALIDO'; end if;
  if length(trim(coalesce(p_nome, ''))) < 1 then raise exception 'DIGA_SEU_NOME'; end if;
  if (select count(*) from public.est_comentarios where item_id = d.id and created_at > now() - interval '1 minute') > 20 then raise exception 'MUITOS_COMENTARIOS'; end if;
  insert into public.est_comentarios(item_id, user_id, nome, texto, pagina, x, y, pai)
    values (d.id, d.user_id, left(trim(p_nome), 80), trim(p_texto), coalesce(p_pagina, 0), p_x, p_y,
      (select c.id from public.est_comentarios c where c.id = p_pai and c.item_id = d.id));
  return public.est_design(p_token);
end $$;

revoke all on function public.est_design(text), public.est_design_comentar(text, text, text, int, double precision, double precision, uuid) from public;
grant execute on function public.est_design(text), public.est_design_comentar(text, text, text, int, double precision, double precision, uuid) to anon, authenticated;
