"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Fragment,
  Suspense,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

import { AiAssistantWidget } from "@/components/ai-assistant/ai-assistant-widget";
import { DemoModeProvider } from "@/components/demo/demo-mode-provider";
import { PageContainer } from "@/components/layout/page-container";
import { PlanSimulationBanner } from "@/components/layout/plan-simulation-banner";
import { UserNav } from "@/components/layout/user-nav";
import { PAINEL_DECOR_HTML } from "@/components/painel-executivo/painel-shell-html";
import { HelpWidget } from "@/components/support/help-widget";
import type { PortalLinkGroup } from "@/lib/portal-executivo/menu";
import {
  PORTAL_EXTRA_ICON_BG,
  PORTAL_GROUP_ICON_BG,
  PORTAL_VIEWS,
} from "@/lib/portal-executivo/portal";
import type { TenantWithRole } from "@/types";

import "@/components/painel-executivo/painel-executivo.css";
import "./portal-executivo-shell.css";
import { mountPortalBackground } from "./portal-background";

type ShellProps = {
  tenantSlug: string;
  tenantName: string;
  logoUrl: string | null;
  segment: TenantWithRole["segment"];
  /** Grupos de links (Tributário, Despesas e notas, Sistema), já filtrados por permissão. */
  groups: PortalLinkGroup[];
  user?: { email?: string; name?: string; avatarUrl?: string };
  aiAssistantUnlocked: boolean;
  planSimulationName?: string | null;
  children: ReactNode;
};

/** Cor/sombra do ícone de cada grupo de telas do painel (igual ao HTML). */
function viewIconStyle(group: string): CSSProperties {
  const background = PORTAL_GROUP_ICON_BG[group];
  if (group === "Operação") return { background, color: "#0a1428" };
  if (group === "Planejamento") {
    return {
      background,
      boxShadow: "inset 0 0 0 1px rgba(248,194,8,.45)",
      color: "#f8c208",
    };
  }
  return { background };
}

function initialsOf(name: string): string {
  return (
    name
      .split(/\s+/)
      .map((w) => w[0] ?? "")
      .join("")
      .slice(0, 2)
      .toUpperCase() || "GF"
  );
}

/**
 * Casca do portal executivo. Na tela do painel executivo (que já traz o próprio menu em tela
 * cheia) só repassa o conteúdo; nas demais telas mostra o mesmo menu e o mesmo fundo do painel.
 */
export function PortalExecutivoShell(props: ShellProps) {
  const pathname = usePathname();
  if (pathname?.startsWith(`/${props.tenantSlug}/painel-executivo`)) {
    return <>{props.children}</>;
  }
  return (
    <Suspense fallback={null}>
      <DemoModeProvider tenantSlug={props.tenantSlug}>
        <PortalChrome {...props} pathname={pathname ?? ""} />
      </DemoModeProvider>
    </Suspense>
  );
}

function PortalChrome({
  tenantSlug,
  tenantName,
  logoUrl,
  segment,
  groups,
  user,
  aiAssistantUnlocked,
  planSimulationName,
  children,
  pathname,
}: ShellProps & { pathname: string }) {
  const [open, setOpen] = useState(false);
  const bgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = bgRef.current;
    if (!el) return;
    return mountPortalBackground(el);
  }, []);

  // Item do menu aceso: o link mais específico que contém o caminho atual.
  let activeHref = "";
  for (const g of groups) {
    for (const it of g.items) {
      const hit = pathname === it.href || pathname.startsWith(`${it.href}/`);
      if (hit && it.href.length > activeHref.length) activeHref = it.href;
    }
  }

  const brand = logoUrl ? (
    <div className="brand" style={{ padding: "4px 4px 14px" }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- logo externa do tenant, mesmo markup do painel */}
      <img
        src={logoUrl}
        alt={tenantName}
        style={{
          width: "100%",
          maxWidth: 210,
          display: "block",
          margin: "0 auto",
          filter: "drop-shadow(0 6px 18px rgba(248,194,8,.18))",
        }}
      />
    </div>
  ) : (
    <div className="brand">
      <div className="brand-ic">
        <svg viewBox="0 0 100 100" width="22" height="22" aria-hidden="true">
          <use href="#gearShape" />
        </svg>
      </div>
      <div>
        <b>{tenantName}</b>
        <small>Painel executivo</small>
      </div>
    </div>
  );

  return (
    <div className="px-shell" data-testid="portal-executivo">
      <div
        ref={bgRef}
        className="pe-root px-bg"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: PAINEL_DECOR_HTML }}
      />

      {open ? (
        <div
          className="px-scrim"
          aria-hidden="true"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <div className="pe-root px-aside">
        <aside className={`side${open ? " open" : ""}`} id="side">
          {brand}
          <div id="navs" onClick={() => setOpen(false)}>
            {PORTAL_VIEWS.map((v, i) => (
              <Fragment key={v.id}>
                {i === 0 || PORTAL_VIEWS[i - 1].group !== v.group ? (
                  <div className="grp">{v.group}</div>
                ) : null}
                <Link
                  className="nav"
                  href={`/${tenantSlug}/painel-executivo?v=${v.id}`}
                >
                  <span className="ni" style={viewIconStyle(v.group)}>
                    {v.icon}
                  </span>
                  {v.title}
                </Link>
              </Fragment>
            ))}
            {groups.map((g, gi) => (
              <Fragment key={g.title}>
                <div className="grp">{g.title}</div>
                {g.items.map((it) => (
                  <Link
                    key={it.id}
                    className={`nav${it.href === activeHref ? " on" : ""}`}
                    href={it.href}
                    aria-current={it.href === activeHref ? "page" : undefined}
                  >
                    <span
                      className="ni"
                      style={{
                        background:
                          PORTAL_EXTRA_ICON_BG[gi % PORTAL_EXTRA_ICON_BG.length],
                        color: "#0a1428",
                      }}
                    >
                      {it.icon}
                    </span>
                    {it.title}
                  </Link>
                ))}
              </Fragment>
            ))}
          </div>
          <div className="side-foot">
            <div className="av">{initialsOf(tenantName)}</div>
            <div>
              <b>{tenantName}</b>
              <small>Gestão no Foco</small>
            </div>
          </div>
        </aside>
      </div>

      <div className="px-main">
        <header className="px-top">
          <button
            type="button"
            className="px-menu"
            aria-label="Menu"
            onClick={() => setOpen((v) => !v)}
          >
            ☰
          </button>
          <div className="px-eyebrow">
            <span className="px-live" />
            <span>{tenantName}</span>
          </div>
          <div className="px-spacer" />
          <UserNav
            email={user?.email}
            name={user?.name}
            avatarUrl={user?.avatarUrl}
          />
        </header>
        <div className="px-content">
          <PageContainer>
            {planSimulationName ? (
              <PlanSimulationBanner planName={planSimulationName} />
            ) : null}
            {children}
          </PageContainer>
        </div>
      </div>

      <HelpWidget tenantSlug={tenantSlug} />
      {aiAssistantUnlocked ? (
        <AiAssistantWidget tenantSlug={tenantSlug} segment={segment} />
      ) : null}
    </div>
  );
}
