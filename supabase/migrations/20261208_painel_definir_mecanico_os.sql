-- Painel executivo · tabela de Lançamentos: trocar o mecânico de uma OS.
-- O painel mostra, para cada OS, o mecânico da primeira alocação ativa (ordem_servico_mecanicos).
-- Esta função troca quem aparece ali: encerra a alocação atual (ativo = false, motivo registrado) e cria
-- uma nova para o mecânico escolhido, mantendo papel, participação e horas da alocação trocada.
-- Registra o evento na linha do tempo da OS e na auditoria de mecânicos (quem trocou, de quem para quem).
-- Roda com as permissões de quem chama (RLS de tenant), igual a `os_atribuir_mecanico_atomico`.

create or replace function public.painel_definir_mecanico_os(
  p_tenant uuid,
  p_numero integer,
  p_mecanico_id uuid,
  p_motivo text default null
) returns jsonb
language plpgsql
set search_path to 'public'
as $fn$
declare
  v_os public.ordens_servico%rowtype;
  v_novo public.mecanicos%rowtype;
  v_atual public.ordem_servico_mecanicos%rowtype;
  v_atual_nome text;
  v_id uuid;
  v_motivo text := coalesce(nullif(trim(p_motivo), ''), 'Trocado no painel executivo');
begin
  perform public.assert_tenant_member(p_tenant);

  select * into v_os
  from public.ordens_servico
  where tenant_id = p_tenant and numero = p_numero and deleted_at is null
  for update;
  if not found then
    raise exception 'OS não encontrada.';
  end if;

  select * into v_novo
  from public.mecanicos
  where id = p_mecanico_id and tenant_id = p_tenant and deleted_at is null;
  if not found then
    raise exception 'Mecânico não encontrado.';
  end if;
  if v_novo.status <> 'ativo' then
    raise exception 'Mecânico inativo não pode ser atribuído.';
  end if;

  -- a alocação que o painel exibe: a primeira ativa (mesma regra de painel_executivo_dados)
  select * into v_atual
  from public.ordem_servico_mecanicos
  where tenant_id = p_tenant and ordem_servico_id = v_os.id and coalesce(ativo, true)
  order by created_at
  limit 1;

  if found and v_atual.mecanico_id = p_mecanico_id then
    return jsonb_build_object('alterado', false, 'mecanico', v_novo.nome_completo);
  end if;

  if found then
    select nome_completo into v_atual_nome from public.mecanicos where id = v_atual.mecanico_id;
    update public.ordem_servico_mecanicos
    set ativo = false, removido_em = now(), motivo_remocao = 'trocado_painel_executivo', updated_at = now()
    where id = v_atual.id;
  end if;

  -- se o escolhido já tinha outra alocação ativa nesta OS, ela é substituída pela nova
  update public.ordem_servico_mecanicos
  set ativo = false, removido_em = now(), motivo_remocao = 'trocado_painel_executivo', updated_at = now()
  where tenant_id = p_tenant and ordem_servico_id = v_os.id and mecanico_id = p_mecanico_id
    and coalesce(ativo, true) and removido_em is null;

  insert into public.ordem_servico_mecanicos (
    tenant_id, ordem_servico_id, mecanico_id, papel,
    percentual_participacao, horas_estimadas, horas_realizadas, observacao, created_by
  ) values (
    p_tenant, v_os.id, p_mecanico_id, coalesce(v_atual.papel, 'principal'),
    coalesce(v_atual.percentual_participacao, 100), coalesce(v_atual.horas_estimadas, 0),
    coalesce(v_atual.horas_realizadas, 0), v_motivo, auth.uid()
  ) returning id into v_id;

  if coalesce(v_atual.papel, 'principal') = 'principal' and v_novo.profile_id is not null then
    update public.ordens_servico
    set mecanico_id = v_novo.profile_id, updated_at = now()
    where id = v_os.id and tenant_id = p_tenant;
  end if;

  insert into public.ordem_servico_eventos (
    tenant_id, ordem_servico_id, tipo, descricao, entidade_tipo, entidade_id, user_id, motivo
  ) values (
    p_tenant, v_os.id, 'atribuicao_mecanico',
    concat('Mecânico trocado no painel executivo: ', coalesce(v_atual_nome, '(sem mecânico)'), ' → ', v_novo.nome_completo),
    'mecanico', p_mecanico_id, auth.uid(), v_motivo
  );

  perform public.fn_mecanico_audit(
    p_tenant, 'ordem_servico_mecanico', v_id, 'atribuir',
    jsonb_build_object('os', v_os.id, 'numero', v_os.numero, 'mecanico', v_atual.mecanico_id, 'nome', v_atual_nome),
    jsonb_build_object('os', v_os.id, 'numero', v_os.numero, 'mecanico', p_mecanico_id, 'nome', v_novo.nome_completo),
    v_motivo
  );

  return jsonb_build_object('alterado', true, 'mecanico', v_novo.nome_completo, 'anterior', v_atual_nome);
end;
$fn$;

comment on function public.painel_definir_mecanico_os(uuid, integer, uuid, text) is
  'Troca o mecânico exibido de uma OS no painel executivo (encerra a alocação atual e cria a nova, com evento e auditoria).';
