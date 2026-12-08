/**
 * Fundo animado do portal executivo: parallax da aurora, estrelas e "estrada" de luz.
 * Mesmo comportamento do painel HTML da Bem Vindo Car (porte do trecho FUNDO do engine).
 * Respeita `prefers-reduced-motion`. Retorna a função de limpeza.
 */
export function mountPortalBackground(root: HTMLElement): () => void {
  const par = root.querySelector<HTMLElement>("#par");
  const spot = root.querySelector<HTMLElement>("#spot");
  const cv = root.querySelector<HTMLCanvasElement>("#stars");
  const road = root.querySelector<HTMLElement>("#road");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let raf = 0;
  let alive = true;

  const onMove = (e: PointerEvent) => {
    if (reduced || !par || !spot) return;
    const x = e.clientX / window.innerWidth - 0.5;
    const y = e.clientY / window.innerHeight - 0.5;
    par.style.transform = `translate3d(${x * -40}px,${y * -40}px,0)`;
    spot.style.left = `${e.clientX}px`;
    spot.style.top = `${e.clientY}px`;
  };
  window.addEventListener("pointermove", onMove);

  type Star = { x: number; y: number; r: number; a: number; s: number; v: number; g: boolean };
  let W = 0;
  let H = 0;
  let stars: Star[] = [];
  const ctx = cv?.getContext("2d") ?? null;

  const size = () => {
    if (!cv) return;
    W = cv.width = window.innerWidth * dpr;
    H = cv.height = window.innerHeight * dpr;
    const n = Math.min(140, Math.floor((window.innerWidth * window.innerHeight) / 9000));
    stars = Array.from({ length: n }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: (Math.random() * 1.1 + 0.2) * dpr,
      a: Math.random(),
      s: Math.random() * 0.015 + 0.003,
      v: (Math.random() * 0.12 + 0.02) * dpr,
      g: Math.random() < 0.3,
    }));
  };

  const step = () => {
    if (!alive || !ctx) return;
    ctx.clearRect(0, 0, W, H);
    for (const p of stars) {
      p.a += p.s;
      p.y -= p.v;
      if (p.y < 0) {
        p.y = H;
        p.x = Math.random() * W;
      }
      const o = 0.25 + 0.55 * Math.abs(Math.sin(p.a));
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 7);
      ctx.fillStyle = p.g ? `rgba(248,194,8,${o})` : `rgba(170,205,255,${o})`;
      ctx.fill();
    }
    if (!reduced) raf = window.requestAnimationFrame(step);
  };

  size();
  window.addEventListener("resize", size);
  step();

  if (road) {
    road.innerHTML = Array.from({ length: 14 }, (_, i) => {
      const y = Math.random() * 100;
      const w = 20 + Math.random() * 35;
      const gold = i % 3 === 0;
      return `<i style="top:${y}%;width:${w}%;--c:${gold ? "rgba(248,194,8,.7)" : "rgba(26,134,224,.75)"};--d:${(5 + Math.random() * 7).toFixed(1)}s;--dl:-${(Math.random() * 10).toFixed(1)}s"></i>`;
    }).join("");
  }

  return () => {
    alive = false;
    window.cancelAnimationFrame(raf);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("resize", size);
  };
}
