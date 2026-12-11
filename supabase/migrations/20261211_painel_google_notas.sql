-- Painel executivo · aba "Notas Google": histórico da nota e avaliações (comentários) da ficha do Google.
-- Já aplicado no projeto phjskpyuqlijvbgjdkss em 11/12/2026 (apply_migration `painel_google_notas`);
-- este arquivo só registra no repositório. Os dados da Bem Vindo Car (ficha "Benvindo Car": nota 5,0,
-- 27 avaliações, lidas do Google Maps em 11/12/2026) foram carregados direto no banco.
-- O Google só informa a idade da avaliação ("há 2 dias"); por isso `data_aprox` é uma data estimada
-- e `data_texto` guarda o texto original.

create table if not exists public.painel_google_notas (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  data date not null,
  nota numeric(2, 1) not null check (nota between 1 and 5),
  total integer not null check (total >= 0),
  meta numeric(2, 1) not null default 4.8 check (meta between 1 and 5),
  nome text,
  link text,
  fonte text not null default 'google_maps',
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index if not exists uq_painel_google_notas_tenant_data
  on public.painel_google_notas (tenant_id, data) where deleted_at is null;

create table if not exists public.painel_google_avaliacoes (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  autor text not null,
  nota smallint not null check (nota between 1 and 5),
  comentario text,
  data_aprox date not null,
  data_texto text,
  coletado_em date not null default current_date,
  resposta_dono text,
  servicos text[] not null default '{}',
  preco text,
  local_guide boolean not null default false,
  origem text not null default 'google',
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- No Google cada pessoa avalia o local uma única vez.
create unique index if not exists uq_painel_google_aval_tenant_autor
  on public.painel_google_avaliacoes (tenant_id, autor) where deleted_at is null;

create index if not exists idx_painel_google_aval_tenant_data
  on public.painel_google_avaliacoes (tenant_id, data_aprox desc) where deleted_at is null;

alter table public.painel_google_notas enable row level security;
alter table public.painel_google_avaliacoes enable row level security;

drop policy if exists "Membros gerenciam notas do Google do painel" on public.painel_google_notas;
create policy "Membros gerenciam notas do Google do painel"
  on public.painel_google_notas for all
  using (exists (select 1 from public.tenant_members tm where tm.tenant_id = painel_google_notas.tenant_id and tm.user_id = (select auth.uid())))
  with check (exists (select 1 from public.tenant_members tm where tm.tenant_id = painel_google_notas.tenant_id and tm.user_id = (select auth.uid())));

drop policy if exists "Membros gerenciam avaliações do Google do painel" on public.painel_google_avaliacoes;
create policy "Membros gerenciam avaliações do Google do painel"
  on public.painel_google_avaliacoes for all
  using (exists (select 1 from public.tenant_members tm where tm.tenant_id = painel_google_avaliacoes.tenant_id and tm.user_id = (select auth.uid())))
  with check (exists (select 1 from public.tenant_members tm where tm.tenant_id = painel_google_avaliacoes.tenant_id and tm.user_id = (select auth.uid())));

comment on table public.painel_google_notas is 'Histórico diário da nota e do total de avaliações da ficha do Google da empresa (aba Notas Google do Painel Executivo).';
comment on table public.painel_google_avaliacoes is 'Avaliações (nota e comentário) da ficha do Google da empresa; data_aprox é estimada a partir do "há X dias" do Google.';
