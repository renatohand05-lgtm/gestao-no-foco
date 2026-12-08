-- Painel executivo · Fluxo de Caixa: recebimentos por forma de pagamento.
-- Tabela com os recebimentos do Controle de Caixa (Cartão Crédito/Débito, Pix, Dinheiro) e a RPC
-- `painel_executivo_dados` passa a devolver a chave `caixa`: [data, forma, valor, documento, cliente].
-- Já aplicado no projeto phjskpyuqlijvbgjdkss em 08/12/2026 (apply_migration `painel_caixa_recebimentos`);
-- este arquivo só registra no repositório. Os dados (428 recebimentos até 08/12/2026) foram carregados
-- direto no banco, a partir do Controle de Caixa do sistema (total R$ 610.751,45).

create table if not exists public.painel_caixa_recebimentos (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  data date not null,
  forma text not null,
  valor numeric(14, 2) not null,
  documento text,
  cliente text,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_painel_caixa_receb_tenant_data
  on public.painel_caixa_recebimentos (tenant_id, data desc) where deleted_at is null;

alter table public.painel_caixa_recebimentos enable row level security;

drop policy if exists "Membros gerenciam recebimentos de caixa do painel" on public.painel_caixa_recebimentos;
create policy "Membros gerenciam recebimentos de caixa do painel"
  on public.painel_caixa_recebimentos for all
  using (exists (select 1 from public.tenant_members tm where tm.tenant_id = painel_caixa_recebimentos.tenant_id and tm.user_id = auth.uid()))
  with check (exists (select 1 from public.tenant_members tm where tm.tenant_id = painel_caixa_recebimentos.tenant_id and tm.user_id = auth.uid()));

comment on table public.painel_caixa_recebimentos is 'Recebimentos do Controle de Caixa por forma de pagamento (Cartão Crédito/Débito, Pix, Dinheiro), usados no Fluxo de Caixa do Painel Executivo.';

do $m$
declare
  d text := pg_get_functiondef('public.painel_executivo_dados(uuid)'::regprocedure);
begin
  if position('''caixa''' in d) = 0 and position('''ref'', ''Atualizado: ''' in d) > 0 then
    execute replace(
      d,
      '''ref'', ''Atualizado: ''',
      '''caixa'', coalesce((select jsonb_agg(jsonb_build_array(c.data::text, c.forma, c.valor, c.documento, c.cliente) order by c.data, c.created_at) from public.painel_caixa_recebimentos c where c.tenant_id = p_tenant and c.deleted_at is null), ''[]''::jsonb),
    ''ref'', ''Atualizado: '''
    );
  end if;
end $m$;
