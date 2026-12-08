import { redirect } from "next/navigation";

import { usesExecutivePortal } from "@/lib/portal-executivo/portal";
import { requireTenant } from "@/lib/tenants";

export default async function TenantIndexPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: slug } = await params;
  const tenant = await requireTenant(slug);
  // Portal executivo: a tela inicial é o painel (igual ao HTML da empresa).
  if (usesExecutivePortal(tenant)) redirect(`/${slug}/painel-executivo`);
  redirect(`/${slug}/dashboard`);
}
