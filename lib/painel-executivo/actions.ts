"use server";

import { podeTrocarMecanicoOs } from "@/lib/painel-executivo/mecanico-permissao";
import { createClient } from "@/lib/supabase/server";
import { requireTenant } from "@/lib/tenants";

export type TrocarMecanicoResultado = {
  success: boolean;
  error?: string;
  mecanico?: string;
};

/**
 * Troca o mecânico de uma OS a partir da tabela de Lançamentos do painel executivo.
 * `osCodigo` é o código exibido na tabela (ex.: "OS-000393"); `mecanicoNome`, o nome do mecânico ativo escolhido.
 * A troca encerra a alocação atual e cria a nova (com evento na OS e auditoria), via `painel_definir_mecanico_os`.
 */
export async function trocarMecanicoOsAction(
  tenantSlug: string,
  osCodigo: string,
  mecanicoNome: string,
): Promise<TrocarMecanicoResultado> {
  const tenant = await requireTenant(tenantSlug);
  if (!(await podeTrocarMecanicoOs(tenant.id, tenant.role))) {
    return { success: false, error: "Sem permissão para trocar o mecânico." };
  }

  const numero = Number(/(\d+)\s*$/.exec(String(osCodigo))?.[1]);
  const nome = String(mecanicoNome ?? "").trim();
  if (!Number.isInteger(numero) || numero <= 0 || !nome) {
    return { success: false, error: "Dados inválidos." };
  }

  try {
    const supabase = await createClient();
    const { data: mec, error: mecErr } = await supabase
      .from("mecanicos" as never)
      .select("id")
      .eq("tenant_id", tenant.id)
      .eq("nome_completo", nome)
      .eq("status", "ativo")
      .is("deleted_at", null)
      .maybeSingle();
    const mecanicoId = (mec as unknown as { id: string } | null)?.id;
    if (mecErr || !mecanicoId) {
      return { success: false, error: "Mecânico não encontrado ou inativo." };
    }

    const { data, error } = await supabase.rpc(
      "painel_definir_mecanico_os" as never,
      {
        p_tenant: tenant.id,
        p_numero: numero,
        p_mecanico_id: mecanicoId,
      } as never,
    );
    if (error) {
      return { success: false, error: error.message || "Não foi possível trocar o mecânico." };
    }
    const r = (data ?? {}) as { mecanico?: string };
    return { success: true, mecanico: r.mecanico ?? nome };
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : "Não foi possível trocar o mecânico.",
    };
  }
}
