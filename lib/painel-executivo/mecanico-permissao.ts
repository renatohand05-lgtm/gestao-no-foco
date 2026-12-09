import { DEFAULT_ROLE_PERMISSIONS } from "@/lib/permissoes/constants";
import { getPermission } from "@/lib/permissoes/authorization";
import type { TenantRole } from "@/lib/constants";

/**
 * Quem pode trocar o mecânico de uma OS direto na tabela de Lançamentos do painel executivo:
 * a mesma permissão usada para atribuir mecânico dentro da OS (`os.atribuir_mecanico`).
 */
export async function podeTrocarMecanicoOs(
  tenantId: string,
  role: TenantRole,
): Promise<boolean> {
  let ok = DEFAULT_ROLE_PERMISSIONS[role]?.["os.atribuir_mecanico"] ?? false;
  try {
    ok = await getPermission(tenantId, role, "os.atribuir_mecanico");
  } catch {
    /* fallback para o padrão do papel */
  }
  return ok;
}
