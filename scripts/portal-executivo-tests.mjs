// Testes do portal executivo (Bem Vindo Car): ativação por empresa e montagem do menu.
import assert from "node:assert/strict";

import { buildPortalLinkGroups } from "../lib/portal-executivo/menu.ts";
import {
  EXECUTIVE_PORTAL_SLUGS,
  PORTAL_VIEWS,
  usesExecutivePortal,
} from "../lib/portal-executivo/portal.ts";

// Ativação: só a Bem Vindo Car (slug) ou quem tiver portal_layout = "executivo".
assert.ok(EXECUTIVE_PORTAL_SLUGS.includes("benvindocar"));
assert.equal(usesExecutivePortal({ slug: "benvindocar" }), true);
assert.equal(usesExecutivePortal({ slug: "outra-empresa" }), false);
assert.equal(usesExecutivePortal({ slug: "outra-empresa", segment_config: {} }), false);
assert.equal(
  usesExecutivePortal({ slug: "outra-empresa", segment_config: { portal_layout: "executivo" } }),
  true,
);
assert.equal(
  usesExecutivePortal({ slug: "outra-empresa", segment_config: { portal_layout: "padrao" } }),
  false,
);

// As 16 telas do painel, sem repetir id e na ordem Operação → Financeiro → Planejamento.
assert.equal(PORTAL_VIEWS.length, 16);
assert.equal(new Set(PORTAL_VIEWS.map((v) => v.id)).size, PORTAL_VIEWS.length);
assert.deepEqual(
  [...new Set(PORTAL_VIEWS.map((v) => v.group))],
  ["Operação", "Financeiro", "Planejamento"],
);

const nav = (ids) =>
  ids.map((id) => ({ id, title: id.toUpperCase(), href: `/benvindocar/${id}` }));

// Acesso completo: tributário, despesas/notas e sistema.
const full = buildPortalLinkGroups(
  "benvindocar",
  nav(["dashboard", "work-orders", "clients", "sales", "inventory", "finance", "settings"]),
);
assert.deepEqual(full.map((g) => g.title), ["Tributário", "Despesas e notas", "Sistema"]);
const hrefs = full.flatMap((g) => g.items.map((i) => i.href));
assert.ok(hrefs.includes("/benvindocar/tributario"));
assert.ok(hrefs.includes("/benvindocar/tributario/regras"));
assert.ok(hrefs.includes("/benvindocar/financeiro/contas-pagar"));
assert.ok(hrefs.includes("/benvindocar/estoque/notas-fiscais"));
assert.equal(new Set(hrefs).size, hrefs.length, "sem links repetidos");

// Sem permissão no financeiro: some tributário e despesas; fica só o que o usuário pode ver.
const semFinanceiro = buildPortalLinkGroups("benvindocar", nav(["dashboard", "inventory"]));
assert.deepEqual(semFinanceiro.map((g) => g.title), ["Despesas e notas", "Sistema"]);
assert.deepEqual(
  semFinanceiro[0].items.map((i) => i.id),
  ["notas-fiscais", "notas-fiscais-nova"],
);

// Sem nenhum acesso: nenhum grupo extra (o painel continua com as 16 telas).
assert.deepEqual(buildPortalLinkGroups("benvindocar", []), []);

console.log("portal-executivo: OK");
