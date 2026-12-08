/**
 * Menu do portal executivo (parte pura — sem dependências do app, testável em Node).
 */
export type PortalLink = {
  id: string;
  title: string;
  href: string;
  icon: string;
};
export type PortalLinkGroup = { title: string; items: PortalLink[] };

/** Telas do sistema que entram no grupo "Sistema" (id do menu padrão → ícone). */
const SYSTEM_ITEMS: ReadonlyArray<readonly [string, string]> = [
  ["dashboard", "◧"],
  ["work-orders", "≣"],
  ["clients", "☺"],
  ["sales", "＄"],
  ["inventory", "▦"],
  ["purchases", "⇩"],
  ["finance", "⇅"],
  ["mechanics", "⚙"],
  ["agenda", "◷"],
  ["integrations", "⇄"],
  ["settings", "⚙"],
];

/**
 * Monta os grupos de links que ficam no menu do portal executivo, abaixo das telas do painel.
 * Função pura (testável): `permittedNav` = itens do menu padrão que o usuário pode ver.
 */
export function buildPortalLinkGroups(
  slug: string,
  permittedNav: ReadonlyArray<{ id: string; title: string; href: string }>,
): PortalLinkGroup[] {
  const base = `/${slug}`;
  const byId = new Map(permittedNav.map((i) => [i.id, i]));
  const has = (id: string) => byId.has(id);
  const groups: PortalLinkGroup[] = [];

  // Tributário (regras da Reforma Tributária, simulador, obrigações) e tributos do financeiro.
  if (has("finance")) {
    groups.push({
      title: "Tributário",
      items: [
        { id: "tributario", title: "Tributário", href: `${base}/tributario`, icon: "⚖" },
        { id: "tributario-regras", title: "Regras tributárias", href: `${base}/tributario/regras`, icon: "☰" },
        { id: "tributario-simulador", title: "Simulador", href: `${base}/tributario/simulador`, icon: "⌘" },
        { id: "tributario-obrigacoes", title: "Obrigações", href: `${base}/tributario/obrigacoes`, icon: "✓" },
        { id: "tributario-config", title: "Configurações fiscais", href: `${base}/tributario/configuracoes`, icon: "⚙" },
        { id: "financeiro-tributos", title: "Tributos do financeiro", href: `${base}/financeiro/tributos`, icon: "％" },
      ],
    });
  }

  // Histórico de despesas e notas fiscais.
  const despesas: PortalLink[] = [];
  if (has("finance")) {
    despesas.push(
      { id: "contas-pagar", title: "Contas a pagar", href: `${base}/financeiro/contas-pagar`, icon: "↘" },
      { id: "despesas-recorrentes", title: "Despesas recorrentes", href: `${base}/financeiro/despesas-recorrentes`, icon: "↻" },
      { id: "fornecedores", title: "Fornecedores", href: `${base}/financeiro/fornecedores`, icon: "☖" },
    );
  }
  if (has("inventory")) {
    despesas.push(
      { id: "notas-fiscais", title: "Notas fiscais de entrada", href: `${base}/estoque/notas-fiscais`, icon: "▤" },
      { id: "notas-fiscais-nova", title: "Lançar nota (XML)", href: `${base}/estoque/notas-fiscais/nova`, icon: "＋" },
    );
  }
  if (despesas.length > 0) groups.push({ title: "Despesas e notas", items: despesas });

  // Demais telas do sistema (operação, vendas, estoque, financeiro completo, configurações).
  const sistema: PortalLink[] = [];
  for (const [id, icon] of SYSTEM_ITEMS) {
    const item = byId.get(id);
    if (item) sistema.push({ id, title: item.title, href: item.href, icon });
  }
  if (sistema.length > 0) groups.push({ title: "Sistema", items: sistema });

  return groups;
}
