import { redirect } from "next/navigation";

import { AppShell } from "@/components/layout/app-shell";
import { PortalExecutivoShell } from "@/components/portal-executivo/portal-executivo-shell";
import { VeiculoCatalogoProvider } from "@/components/veiculos/catalogo-context";
import { getCurrentProfile } from "@/lib/auth/session";
import { hasConfirmedBillingAccess } from "@/lib/billing/access-gate";
import { getCommercialPlan } from "@/lib/billing/catalog";
import { isPlanFeatureUnlocked } from "@/lib/billing/feature-entitlement";
import { getTenantCommercialPlanSlug } from "@/lib/billing/finance-entitlement";
import {
  isFeatureUnlockedForPlan,
  lockedNavIdsForPlan,
  type CommercialPlanSlug,
} from "@/lib/billing/plan-feature-matrix";
import { resolveTenantNavPermissions } from "@/lib/navigation/resolve-nav-auth";
import {
  isPlatformOwner,
  isPlatformPartner,
} from "@/lib/platform/platform-access-service";
import { getPlanSimulationSlug } from "@/lib/platform/plan-simulation";
import { resolvePortalLinkGroups } from "@/lib/portal-executivo/links";
import { usesExecutivePortal } from "@/lib/portal-executivo/portal";
import { getSegmentUiCopy } from "@/lib/segments/copy.ts";
import { createClient } from "@/lib/supabase/server";
import { getUserTenants, requireTenant } from "@/lib/tenants";

export default async function TenantLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: tenantSlug } = await params;
  const [tenant, tenants, profile, isPartner, planSimSlug] = await Promise.all([
    requireTenant(tenantSlug),
    getUserTenants(),
    getCurrentProfile(),
    isPlatformPartner(),
    getPlanSimulationSlug(),
  ]);
  const permissions = await resolveTenantNavPermissions(tenant);

  const planSimulation = planSimSlug
    ? {
        planSlug: planSimSlug,
        planName: getCommercialPlan(planSimSlug)?.name ?? planSimSlug,
        lockedNavIds: lockedNavIdsForPlan(planSimSlug as CommercialPlanSlug),
        aiAssistantUnlocked: isFeatureUnlockedForPlan(
          "inteligencia_ia",
          planSimSlug as CommercialPlanSlug,
        ),
      }
    : null;

  const client = await createClient();

  // Trava de acesso: empresa nova sem assinatura ativa não entra no
  // sistema — exceto o dono da plataforma, que precisa entrar pra dar
  // suporte independente do status de pagamento.
  const [owner, confirmedAccess] = await Promise.all([
    isPlatformOwner(),
    hasConfirmedBillingAccess(client, tenant.id),
  ]);
  if (!owner && !confirmedAccess) {
    redirect(`/assinatura-pendente/${tenantSlug}`);
  }

  const realPlanSlug = await getTenantCommercialPlanSlug(client, tenant.id);
  const lockedNavIds = realPlanSlug
    ? lockedNavIdsForPlan(realPlanSlug as CommercialPlanSlug)
    : [];

  // IA copiloto: liberada a partir do plano Essencial (R$279,90/mês).
  const aiAssistantUnlocked = await isPlanFeatureUnlocked(
    client,
    tenant.id,
    "inteligencia_ia",
  );

  // Catálogo de carros embutido (marca/modelo/versão/ano): só para oficina.
  const catalogoVeiculos = getSegmentUiCopy({
    segment: tenant.segment,
    segmentVersion: tenant.segment_version,
    segmentConfig: tenant.segment_config,
  }).automotiveWorkflow;

  // Portal executivo (ex.: Bem Vindo Car): menu e estrutura do painel executivo no portal inteiro.
  // Demais empresas seguem com o portal padrão abaixo, sem alteração.
  if (usesExecutivePortal(tenant)) {
    const portalGroups = await resolvePortalLinkGroups(tenant);
    return (
      <VeiculoCatalogoProvider ativo={catalogoVeiculos}>
        <PortalExecutivoShell
          tenantSlug={tenant.slug}
          tenantName={tenant.name}
          logoUrl={tenant.logo_url ?? null}
          segment={tenant.segment}
          groups={portalGroups}
          aiAssistantUnlocked={
            planSimulation?.aiAssistantUnlocked ?? aiAssistantUnlocked
          }
          planSimulationName={planSimulation?.planName ?? null}
          user={{
            email: profile?.email,
            name: profile?.name ?? undefined,
            avatarUrl: profile?.avatarUrl ?? undefined,
          }}
        >
          {children}
        </PortalExecutivoShell>
      </VeiculoCatalogoProvider>
    );
  }

  return (
    <VeiculoCatalogoProvider ativo={catalogoVeiculos}>
      <AppShell
        tenant={tenant}
        tenants={tenants}
        permissions={permissions}
        isPlatformPartner={isPartner}
        planSimulation={planSimulation}
        lockedNavIds={lockedNavIds}
        aiAssistantUnlocked={aiAssistantUnlocked}
        user={{
          email: profile?.email,
          name: profile?.name ?? undefined,
          avatarUrl: profile?.avatarUrl ?? undefined,
        }}
      >
        {children}
      </AppShell>
    </VeiculoCatalogoProvider>
  );
}
