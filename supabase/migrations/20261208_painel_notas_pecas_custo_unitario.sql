-- Painel executivo · "Peças & Notas"
-- Adiciona o custo unitário numérico às notas de peças e faz a RPC entregá-lo
-- na posição 6 de cada linha de `notas` (a engine formata essa coluna com brl()).
-- Antes, a posição 6 devolvia `unidade` (texto), o que aparecia como "—" na tela.
-- Já aplicado no projeto phjskpyuqlijvbgjdkss em 08/12/2026 (apply_migration
-- `painel_notas_pecas_custo_unitario`); este arquivo só registra no repositório.

alter table public.painel_notas_pecas
  add column if not exists custo_unitario numeric(14, 4);

do $m$
declare
  d text := pg_get_functiondef('public.painel_executivo_dados(uuid)'::regprocedure);
begin
  if position('n.quantidade, n.unidade, n.total' in d) > 0 then
    execute replace(d, 'n.quantidade, n.unidade, n.total', 'n.quantidade, n.custo_unitario, n.total');
  end if;
end $m$;
