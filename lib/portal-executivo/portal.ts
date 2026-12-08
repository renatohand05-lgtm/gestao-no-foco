/**
 * Portal "executivo": empresas cujo portal inteiro segue a estrutura do painel executivo
 * (menu único com as telas do painel + tributário, despesas, notas fiscais e sistema).
 *
 * Ativação:
 *  - slug em EXECUTIVE_PORTAL_SLUGS (hoje: Bem Vindo Car), ou
 *  - tenants.segment_config.portal_layout = "executivo" (liga para outra empresa sem novo deploy).
 * Outras empresas continuam com o portal padrão, sem nenhuma mudança.
 */
export const EXECUTIVE_PORTAL_SLUGS: readonly string[] = ["benvindocar"];

export function usesExecutivePortal(tenant: {
  slug: string;
  segment_config?: Record<string, unknown> | null;
}): boolean {
  if (EXECUTIVE_PORTAL_SLUGS.includes(tenant.slug)) return true;
  return tenant.segment_config?.portal_layout === "executivo";
}

export type PortalViewDef = {
  id: string;
  group: "Operação" | "Financeiro" | "Planejamento";
  title: string;
  icon: string;
};

/** Telas do painel executivo, na mesma ordem, nomes e ícones do HTML original. */
export const PORTAL_VIEWS: readonly PortalViewDef[] = [
  { group: "Operação", id: "geral", title: "Visão Geral", icon: "◉" },
  { group: "Operação", id: "os", title: "Ordens de Serviço", icon: "≣" },
  { group: "Operação", id: "mec", title: "Mecânicos", icon: "⚙" },
  { group: "Operação", id: "serv", title: "Serviços", icon: "✦" },
  { group: "Operação", id: "cli", title: "Clientes", icon: "☺" },
  { group: "Operação", id: "veic", title: "Veículos", icon: "⛟" },
  { group: "Operação", id: "pecas", title: "Peças & Notas", icon: "⬡" },
  { group: "Financeiro", id: "desp", title: "Despesas", icon: "↘" },
  { group: "Financeiro", id: "dre", title: "DRE", icon: "≡" },
  { group: "Financeiro", id: "caixa", title: "Fluxo de Caixa", icon: "⇅" },
  { group: "Planejamento", id: "tri", title: "4º Trimestre 2026", icon: "◔" },
  { group: "Planejamento", id: "metasreal", title: "Metas × Realizado", icon: "⚑" },
  { group: "Planejamento", id: "orc", title: "Orçamento 2027", icon: "◆" },
  { group: "Planejamento", id: "dre27", title: "DRE 2027", icon: "∑" },
  { group: "Planejamento", id: "metas", title: "Metas & Operacional", icon: "◎" },
  { group: "Planejamento", id: "plano", title: "Plano de Ação", icon: "➜" },
];

/** Fundo do ícone de cada grupo do menu (igual ao HTML). */
export const PORTAL_GROUP_ICON_BG: Record<string, string> = {
  Operação: "linear-gradient(145deg,#ffd43a,#f8c208)",
  Financeiro: "linear-gradient(145deg,#3aa0ff,#1a6fd0)",
  Planejamento: "linear-gradient(145deg,#1d3a6b,#132a52)",
};

/** Fundo do ícone dos grupos extras do menu (Tributário, Despesas e notas, Sistema) — mesmo do engine do painel. */
export const PORTAL_EXTRA_ICON_BG: readonly string[] = [
  "linear-gradient(145deg,#66d4cf,#2fb5ad)",
  "linear-gradient(145deg,#ff6b5e,#e0382c)",
  "linear-gradient(145deg,#c9d3e6,#8c9bb8)",
];
