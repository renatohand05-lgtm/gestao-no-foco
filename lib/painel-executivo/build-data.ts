import { createClient } from "@/lib/supabase/server";

/**
 * Conjunto de dados do Painel Executivo (mesmo formato `D` do painel HTML original).
 * - "Realizado" (OS, despesas, clientes, serviços, mecânicos, DRE base, fluxo, notas) vem da função
 *   `painel_executivo_dados` (calculada sobre os lançamentos do sistema, respeitando RLS).
 * - Planejamento (premissas, orçamento 2027, plano de ação) vem de `painel_planejamento`.
 * - Metas mensais de faturamento vêm do módulo Metas de Vendas do portal (`metas_vendas_mensais`),
 *   então editar uma meta no portal atualiza o painel na hora.
 */
/** Notas e avaliações da ficha da empresa no Google (aba "Notas Google"). */
export type PainelGoogle = {
  /** Histórico da nota: [data, nota, total, meta, nome da ficha, link]. */
  notas: unknown[][];
  /** Avaliações: [autor, nota, comentário, data aproximada, texto da data, resposta do dono, serviços, preço, local guide, lida em]. */
  avaliacoes: unknown[][];
};

export type PainelDados = {
  os: unknown[][];
  desp: unknown[][];
  notas: unknown[][];
  /** Recebimentos do Controle de Caixa: [data, forma, valor, documento, cliente]. */
  caixa?: unknown[][];
  cli: unknown[][];
  veic: unknown[][];
  serv: unknown[][];
  mecs: unknown[][];
  /** Nota e avaliações do Google; a aba "Notas Google" só aparece quando há dados. */
  google?: PainelGoogle;
  /** Nomes dos mecânicos ativos — opções da troca de mecânico na tabela de Lançamentos. */
  mecanicosAtivos?: string[];
  dreBase: unknown[][];
  fluxo: unknown[][];
  ref: string;
  prem: unknown[][];
  prem27Desp: unknown[][];
  prem27Mes: unknown[][];
  feriados: unknown[][];
  metas27: unknown[][];
  dre27: unknown[][];
  dre27ind: unknown[][];
  tri27: unknown[][];
  oper27: unknown[][];
  acoes: unknown[][];
  /** Metas padrão do mês (fat, carros, ticket, lucro) — usadas quando não há meta específica do mês. */
  metasMes: Record<string, number>;
  /** Meta de faturamento por mês ("YYYY-MM" → R$), do módulo Metas de Vendas do portal. */
  metasMensais: Record<string, number>;
};

/** chave em painel_planejamento → campo de `PainelDados` (listas). */
const PLAN_LIST_KEYS = [
  "prem",
  "prem27Desp",
  "prem27Mes",
  "feriados",
  "metas27",
  "dre27",
  "dre27ind",
  "tri27",
  "oper27",
  "acoes",
] as const;

const asRows = (v: unknown): unknown[][] =>
  Array.isArray(v) ? (v as unknown[][]) : [];

export async function loadPainelDados(
  tenantId: string,
): Promise<PainelDados | null> {
  const supabase = await createClient();

  const [dadosRes, planRes, metasRes, mecsRes, ggNotasRes, ggAvalRes] = await Promise.all([
    supabase.rpc("painel_executivo_dados", { p_tenant: tenantId }),
    supabase
      .from("painel_planejamento")
      .select("chave, payload")
      .eq("tenant_id", tenantId),
    supabase
      .from("metas_vendas_mensais")
      .select("competencia, valor_meta")
      .eq("tenant_id", tenantId)
      .is("centro_custo_id", null)
      .is("deleted_at", null),
    supabase
      .from("mecanicos" as never)
      .select("nome_completo")
      .eq("tenant_id", tenantId)
      .eq("status", "ativo")
      .is("deleted_at", null)
      .order("nome_completo"),
    supabase
      .from("painel_google_notas" as never)
      .select("data, nota, total, meta, nome, link")
      .eq("tenant_id", tenantId)
      .is("deleted_at", null)
      .order("data", { ascending: true }),
    supabase
      .from("painel_google_avaliacoes" as never)
      .select(
        "autor, nota, comentario, data_aprox, data_texto, resposta_dono, servicos, preco, local_guide, coletado_em",
      )
      .eq("tenant_id", tenantId)
      .is("deleted_at", null)
      .order("data_aprox", { ascending: false }),
  ]);

  if (dadosRes.error || !dadosRes.data) return null;

  const real = dadosRes.data as Record<string, unknown>;
  const plan = new Map<string, unknown>(
    (planRes.data ?? []).map((r) => [r.chave, r.payload]),
  );
  const metasMesRaw = plan.get("metas_mes");
  const metasMensais: Record<string, number> = {};
  for (const m of metasRes.data ?? []) {
    const valor = Number(m.valor_meta);
    if (Number.isFinite(valor)) metasMensais[String(m.competencia).slice(0, 7)] = valor;
  }

  const out: PainelDados = {
    os: asRows(real.os),
    desp: asRows(real.desp),
    notas: asRows(real.notas),
    caixa: asRows(real.caixa),
    cli: asRows(real.cli),
    veic: asRows(real.veic),
    serv: asRows(real.serv),
    mecs: asRows(real.mecs),
    mecanicosAtivos: ((mecsRes.data ?? []) as unknown as Array<{ nome_completo: string | null }>)
      .map((m) => String(m.nome_completo ?? "").trim())
      .filter(Boolean),
    dreBase: asRows(real.dreBase),
    fluxo: asRows(real.fluxo),
    ref: typeof real.ref === "string" ? real.ref : "",
    prem: [],
    prem27Desp: [],
    prem27Mes: [],
    feriados: [],
    metas27: [],
    dre27: [],
    dre27ind: [],
    tri27: [],
    oper27: [],
    acoes: [],
    metasMes:
      metasMesRaw && typeof metasMesRaw === "object" && !Array.isArray(metasMesRaw)
        ? (metasMesRaw as Record<string, number>)
        : {},
    metasMensais,
  };
  for (const k of PLAN_LIST_KEYS) out[k] = asRows(plan.get(k));

  type GgNota = { data: string; nota: number | string; total: number; meta: number | string; nome: string | null; link: string | null };
  type GgAval = {
    autor: string;
    nota: number;
    comentario: string | null;
    data_aprox: string;
    data_texto: string | null;
    resposta_dono: string | null;
    servicos: string[] | null;
    preco: string | null;
    local_guide: boolean;
    coletado_em: string;
  };
  const ggNotas = ((ggNotasRes.data ?? []) as unknown as GgNota[]).map((r) => [
    r.data,
    Number(r.nota),
    Number(r.total),
    Number(r.meta),
    r.nome ?? "",
    r.link ?? "",
  ]);
  const ggAval = ((ggAvalRes.data ?? []) as unknown as GgAval[]).map((r) => [
    r.autor,
    Number(r.nota),
    r.comentario ?? "",
    r.data_aprox,
    r.data_texto ?? "",
    r.resposta_dono ?? "",
    r.servicos ?? [],
    r.preco ?? "",
    r.local_guide,
    r.coletado_em,
  ]);
  if (ggNotas.length > 0 || ggAval.length > 0) {
    out.google = { notas: ggNotas, avaliacoes: ggAval };
  }
  return out;
}
