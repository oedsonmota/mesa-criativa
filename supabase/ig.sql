-- Mesa Criativa · Instagram
create table if not exists public.ig_accounts (
  ig_user_id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  username text not null,
  connected_at timestamptz default now()
);
create table if not exists public.ig_tokens (
  ig_user_id text primary key references public.ig_accounts(ig_user_id) on delete cascade,
  token text not null,
  expires_at timestamptz
);
create table if not exists public.ig_oauth_states (
  state text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz default now()
);
create table if not exists public.ig_log (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,      -- post | dm
  ref text not null,       -- id do post ou da automação na Mesa
  status text not null,    -- publicando | publicado | enviada | erro
  detail text default '',
  created_at timestamptz default now()
);
create index if not exists ig_log_ref on public.ig_log(user_id, kind, ref);

alter table public.ig_accounts enable row level security;
alter table public.ig_tokens enable row level security;
alter table public.ig_oauth_states enable row level security;
alter table public.ig_log enable row level security;
drop policy if exists "dono le contas" on public.ig_accounts;
create policy "dono le contas" on public.ig_accounts for select to authenticated using (user_id = auth.uid());
drop policy if exists "dono remove contas" on public.ig_accounts;
create policy "dono remove contas" on public.ig_accounts for delete to authenticated using (user_id = auth.uid());
drop policy if exists "dono le log" on public.ig_log;
create policy "dono le log" on public.ig_log for select to authenticated using (user_id = auth.uid());
-- ig_tokens e ig_oauth_states: sem política, só o servidor acessa

-- espaço público para as mídias dos posts (o Instagram precisa de um link público)
insert into storage.buckets (id, name, public) values ('ig-midia', 'ig-midia', true) on conflict (id) do nothing;
drop policy if exists "dono envia midia" on storage.objects;
create policy "dono envia midia" on storage.objects for insert to authenticated with check (bucket_id = 'ig-midia' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "dono apaga midia" on storage.objects;
create policy "dono apaga midia" on storage.objects for delete to authenticated using (bucket_id = 'ig-midia' and (storage.foldername(name))[1] = auth.uid()::text);

-- a cada 5 minutos o servidor publica o que está na hora
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.unschedule('mesa-ig') where exists (select 1 from cron.job where jobname = 'mesa-ig');
select cron.schedule('mesa-ig', '*/5 * * * *', $$
  select net.http_post(
    url := 'https://wymujobqugqukpigmulr.supabase.co/functions/v1/ig?a=cron',
    headers := '{"content-type":"application/json"}'::jsonb,
    body := '{}'::jsonb)
$$);
