import { cache } from "react";

import { getTenantNav } from "@/config/navigation";
import { filterNavByPermissions } from "@/lib/navigation/filter-nav-by-permissions";
import { resolveTenantNavPermissions } from "@/lib/navigation/resolve-nav-auth";
import type { TenantWithRole } from "@/types";

import { buildPortalLinkGroups, type PortalLinkGroup } from "./menu";

export type { PortalLink, PortalLinkGroup } from "./menu";

/** Versão do servidor: aplica o RBAC do portal (mesmo filtro do menu padrão). */
export const resolvePortalLinkGroups = cache(
  async (tenant: TenantWithRole): Promise<PortalLinkGroup[]> => {
    const permissions = await resolveTenantNavPermissions(tenant);
    const raw = getTenantNav(tenant.slug, tenant.segment, {
      segmentVersion: tenant.segment_version,
      segmentConfig: tenant.segment_config,
      redeOperacional: tenant.rede_operacional,
    });
    const permitted = filterNavByPermissions(raw, permissions);
    return buildPortalLinkGroups(
      tenant.slug,
      permitted.map((i) => ({ id: i.id, title: i.title, href: i.href })),
    );
  },
);
