const COLORS = ["#e0312f", "#2f6fe0", "#7c3aed", "#9d174d", "#e07a1f", "#16a34a"];

function confetti(originX, originY) {
  const canvas = document.createElement("canvas");
  canvas.style.cssText =
    "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999";
  const dpr = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);

  const pieces = Array.from({ length: 130 }, () => {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.9;
    const speed = 7 + Math.random() * 10;
    return {
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      w: 6 + Math.random() * 6,
      h: 9 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.3,
      tilt: Math.random() * Math.PI * 2,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      life: 0,
      maxLife: 100 + Math.random() * 60,
    };
  });

  let last = performance.now();

  function frame(now) {
    const step = Math.min((now - last) / 16.67, 3);
    last = now;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    let alive = 0;
    for (const p of pieces) {
      p.life += step;
      if (p.life >= p.maxLife) continue;
      alive++;

      p.vx *= Math.pow(0.985, step);
      p.vy = p.vy * Math.pow(0.985, step) + 0.35 * step;
      p.x += p.vx * step;
      p.y += p.vy * step;
      p.rot += p.vr * step;
      p.tilt += 0.15 * step;

      const fadeStart = p.maxLife * 0.7;
      ctx.globalAlpha = p.life > fadeStart
        ? 1 - (p.life - fadeStart) / (p.maxLife - fadeStart)
        : 1;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, Math.cos(p.tilt));
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }

    if (alive > 0) {
      requestAnimationFrame(frame);
    } else {
      canvas.remove();
    }
  }

  requestAnimationFrame(frame);
}

window.confetti = confetti;

document.querySelectorAll("[data-confetti]").forEach((el) => {
  el.addEventListener("click", () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = el.getBoundingClientRect();
    confetti(rect.left + rect.width / 2, rect.top + rect.height / 2);
  });
});