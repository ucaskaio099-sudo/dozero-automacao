-- =========================================================
-- PAINEL ACOLHIMENTO BRASIL — estrutura do banco (Supabase)
-- Cole tudo isto no Supabase: SQL Editor > New query > Run.
-- Seguro rodar mais de uma vez (idempotente).
-- =========================================================

create extension if not exists pgcrypto;

-- ---------- LEADS (gravados pelo site, antes de abrir o WhatsApp) ----------
create table if not exists public.leads (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  funnel        text not null check (funnel in ('internar','duvidas')),
  nome          text,
  telefone      text,
  campos        jsonb default '{}'::jsonb,
  mensagem      text,
  utm_source    text,
  utm_medium    text,
  utm_campaign  text,
  utm_content   text,
  utm_term      text,
  fbclid        text,
  referrer      text,
  landing_path  text,
  session_id    text,
  user_agent    text
);
create index if not exists leads_created_idx  on public.leads (created_at desc);
create index if not exists leads_funnel_idx    on public.leads (funnel);
create index if not exists leads_campaign_idx  on public.leads (utm_campaign);

-- ---------- EVENTS (pageview / funnel_click / form_submit) ----------
create table if not exists public.events (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  type          text not null,
  funnel        text,
  utm_source    text,
  utm_medium    text,
  utm_campaign  text,
  utm_content   text,
  utm_term      text,
  path          text,
  referrer      text,
  session_id    text
);
-- tipos aceitos (recriado para valer também em bancos já existentes)
alter table public.events drop constraint if exists events_type_check;
alter table public.events add constraint events_type_check
  check (type in ('pageview','funnel_click','form_submit','vsl_play'));
create index if not exists events_created_idx on public.events (created_at desc);
create index if not exists events_type_idx    on public.events (type);

-- ---------- AD_SPEND (gasto do Meta — manual agora, API depois) ----------
create table if not exists public.ad_spend (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  dia         date not null,
  campaign    text,
  adset       text,
  ad          text,
  spend       numeric default 0,
  impressions bigint default 0,
  clicks      bigint default 0,
  source      text default 'manual'
);
create index if not exists ad_spend_dia_idx on public.ad_spend (dia);

-- ---------- RLS (segurança) ----------
alter table public.leads    enable row level security;
alter table public.events   enable row level security;
alter table public.ad_spend enable row level security;

-- O site (chave anon pública) só pode INSERIR leads e eventos. Nunca ler.
drop policy if exists "anon insere leads"   on public.leads;
drop policy if exists "anon insere eventos" on public.events;
create policy "anon insere leads"   on public.leads  for insert to anon with check (true);
create policy "anon insere eventos" on public.events for insert to anon with check (true);

-- Usuários logados (dono + sócio) leem tudo e gerenciam o gasto.
drop policy if exists "auth le leads"    on public.leads;
drop policy if exists "auth le eventos"  on public.events;
drop policy if exists "auth le gasto"    on public.ad_spend;
drop policy if exists "auth cria gasto"  on public.ad_spend;
drop policy if exists "auth edita gasto" on public.ad_spend;
create policy "auth le leads"    on public.leads   for select to authenticated using (true);
create policy "auth le eventos"  on public.events  for select to authenticated using (true);
create policy "auth le gasto"    on public.ad_spend for select to authenticated using (true);
create policy "auth cria gasto"  on public.ad_spend for insert to authenticated with check (true);
create policy "auth edita gasto" on public.ad_spend for update to authenticated using (true);

-- =========================================================
-- Depois de rodar: crie os 2 usuários (dono + sócio) em
-- Authentication > Users > Add user (e-mail + senha). E em
-- Authentication > Providers, desative "Enable sign-ups" para
-- ninguém mais criar conta.
-- =========================================================
