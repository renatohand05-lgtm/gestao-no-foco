"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef } from "react";

import type { PainelDados } from "@/lib/painel-executivo/build-data";
import type { PainelMenuGroup } from "@/lib/painel-executivo/engine";

import "./painel-executivo.css";
import { painelShellHtml } from "./painel-shell-html";

type Props = {
  dados: PainelDados;
  nome: string;
  logoUrl: string | null;
  /** `null` esconde o "Voltar ao portal" (portal executivo). */
  voltarHref: string | null;
  /** Grupos de links para as demais telas do portal (tributário, despesas, notas, sistema). */
  extras?: PainelMenuGroup[];
  /** Tela aberta ao entrar (id de uma das telas do painel). */
  view?: string;
};

/**
 * Painel Executivo — 15 telas (visão geral, OS, mecânicos, serviços, clientes, veículos, peças,
 * despesas, DRE, caixa, 4º tri, orçamento/DRE 2027, metas e plano de ação) no visual do painel
 * da Bem Vindo Car. Renderiza em tela cheia por cima do shell do portal; o botão
 * "Voltar ao portal" devolve ao sistema.
 */
export function PainelExecutivo({
  dados,
  nome,
  logoUrl,
  voltarHref,
  extras,
  view,
}: Props) {
  const router = useRouter();
  // `extras` chega do servidor como objeto novo a cada render: compara pelo conteúdo para não remontar o painel.
  const extrasKey = JSON.stringify(extras ?? []);
  const stableExtras = useMemo(
    () => JSON.parse(extrasKey) as PainelMenuGroup[],
    [extrasKey],
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const html = useMemo(
    () => painelShellHtml({ nome, logoUrl, voltarHref }),
    [nome, logoUrl, voltarHref],
  );

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;

    void (async () => {
      const [{ default: Chart }, { mountPainel }] = await Promise.all([
        import("chart.js/auto"),
        import("@/lib/painel-executivo/engine"),
      ]);
      if (cancelled) return;
      dispose = mountPainel(root, dados, Chart, {
        extras: stableExtras,
        view,
        navigate: (href) => router.push(href),
      });
    })();

    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [dados, stableExtras, view, router]);

  return (
    <div
      ref={rootRef}
      className="pe-root"
      data-testid="painel-executivo"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
