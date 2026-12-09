import type { PainelDados } from "./build-data";

/** Link de outra tela do portal exibido no menu do painel. */
export type PainelMenuLink = { id: string; title: string; href: string; icon: string };
export type PainelMenuGroup = { title: string; items: PainelMenuLink[] };

export type MountPainelOptions = {
  /** Grupos de links extras no menu (tributário, despesas, notas, sistema). */
  extras?: PainelMenuGroup[];
  /** Tela inicial (id de uma das telas do painel). */
  view?: string;
  /** Navegação para os links extras (ex.: router.push). Sem ela, o link abre normalmente. */
  navigate?: (href: string) => void;
  /** Troca o mecânico de uma OS na tabela de Lançamentos; sem ela a coluna é somente leitura. */
  trocarMecanico?: (
    osCodigo: string,
    mecanicoNome: string,
  ) => Promise<{ success: boolean; error?: string; mecanico?: string }>;
};

/** Monta as telas do Painel Executivo dentro de `root` e devolve a função de limpeza. */
export function mountPainel(
  root: HTMLElement,
  dados: PainelDados,
  chart: unknown,
  opts?: MountPainelOptions,
): () => void;
