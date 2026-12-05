import React, { useEffect, useRef } from "react";

interface DotInteractiveCanvasProps {
  theme: "light" | "dark";
  className?: string;
  dotSpacing?: number;
  speedMultiplier?: number;
}

interface ParticleNode {
  x: number;
  y: number;
  originX: number;
  originY: number;
  vx: number;
  vy: number;
  radius: number;
  activeFactor: number;
}

/**
 * Quiet interactive dot grid field without noisy background polyhedra overlapping foreground copy.
 */
export const DotInteractiveCanvas: React.FC<DotInteractiveCanvasProps> = ({
  theme,
  className = "",
  dotSpacing = 44,
  speedMultiplier = 1.0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let animationFrameId = 0;
    let isVisible = true;
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    const mouse = { x: -9999, y: -9999, active: false };
    const isLight = theme === "light";
    let gridNodes: ParticleNode[] = [];

    const initCanvas = () => {
      const parent = canvas.parentElement;
      const isFixedCanvas =
        className.includes("!fixed") ||
        (typeof window !== "undefined" && window.getComputedStyle(canvas).position === "fixed");
      const width = isFixedCanvas ? window.innerWidth : (parent?.clientWidth || window.innerWidth);
      const height = isFixedCanvas ? window.innerHeight : (parent?.clientHeight || window.innerHeight);

      canvas.width = width;
      canvas.height = height;

      gridNodes = [];
      const spacing = Math.max(40, dotSpacing);
      const cols = Math.ceil(width / spacing) + 1;
      const rows = Math.ceil(height / spacing) + 1;

      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const originX = i * spacing;
          const originY = j * spacing;
          gridNodes.push({
            x: originX,
            y: originY,
            originX,
            originY,
            vx: 0,
            vy: 0,
            radius: 1.1,
            activeFactor: 0,
          });
        }
      }
    };

    const drawStatic = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.beginPath();
      for (let i = 0; i < gridNodes.length; i++) {
        const node = gridNodes[i];
        ctx.moveTo(node.originX + node.radius, node.originY);
        ctx.arc(node.originX, node.originY, node.radius, 0, Math.PI * 2);
      }
      ctx.fillStyle = isLight ? "rgba(15, 23, 42, 0.08)" : "rgba(148, 163, 184, 0.12)";
      ctx.fill();
    };

    initCanvas();
    if (prefersReducedMotion) {
      drawStatic();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible && !animationFrameId) {
          animationFrameId = requestAnimationFrame(render);
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(canvas);

    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    const handleResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(initCanvas, 150);
    };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = true;
    };

    const handleMouseLeave = () => {
      mouse.active = false;
      mouse.x = -9999;
      mouse.y = -9999;
    };

    window.addEventListener("resize", handleResize, { passive: true });
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave);

    const render = () => {
      if (!isVisible) {
        animationFrameId = 0;
        return;
      }

      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      const radiusSq = 125 * 125;
      ctx.beginPath();
      const activeNodes: ParticleNode[] = [];
      let hasMotion = false;

      for (let i = 0; i < gridNodes.length; i++) {
        const node = gridNodes[i];
        if (mouse.active) {
          const dx = node.x - mouse.x;
          const dy = node.y - mouse.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < radiusSq && distSq > 0.01) {
            const dist = Math.sqrt(distSq);
            const force = ((125 - dist) / 125) * 1.4 * speedMultiplier;
            node.vx += (dx / dist) * force;
            node.vy += (dy / dist) * force;
            node.activeFactor = Math.min(1, node.activeFactor + 0.25);
          }
        }

        const dxOrigin = node.originX - node.x;
        const dyOrigin = node.originY - node.y;
        if (
          Math.abs(dxOrigin) > 0.05 ||
          Math.abs(dyOrigin) > 0.05 ||
          Math.abs(node.vx) > 0.05 ||
          Math.abs(node.vy) > 0.05 ||
          node.activeFactor > 0.08
        ) {
          hasMotion = true;
          node.vx += dxOrigin * 0.04;
          node.vy += dyOrigin * 0.04;
          node.vx *= 0.84;
          node.vy *= 0.84;
          node.x += node.vx;
          node.y += node.vy;
        } else {
          node.x = node.originX;
          node.y = node.originY;
          node.vx = 0;
          node.vy = 0;
          node.activeFactor = 0;
        }

        if (node.activeFactor > 0.08) {
          node.activeFactor *= 0.92;
          activeNodes.push(node);
        } else {
          ctx.moveTo(node.x + node.radius, node.y);
          ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        }
      }

      ctx.fillStyle = isLight ? "rgba(15, 23, 42, 0.08)" : "rgba(148, 163, 184, 0.11)";
      ctx.fill();

      if (activeNodes.length > 0) {
        ctx.beginPath();
        for (let i = 0; i < activeNodes.length; i++) {
          const d = activeNodes[i];
          ctx.moveTo(d.x + d.radius + 0.8, d.y);
          ctx.arc(d.x, d.y, d.radius + 0.8, 0, Math.PI * 2);
        }
        ctx.fillStyle = isLight ? "rgba(79, 70, 229, 0.45)" : "rgba(129, 140, 248, 0.5)";
        ctx.fill();
      }

      if (hasMotion || mouse.active) {
        animationFrameId = requestAnimationFrame(render);
      } else {
        animationFrameId = 0;
      }
    };

    const wakeAnimation = () => {
      if (isVisible && !animationFrameId) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    const handleMouseMoveWake = (e: MouseEvent) => {
      handleMouseMove(e);
      wakeAnimation();
    };

    window.removeEventListener("mousemove", handleMouseMove);
    window.addEventListener("mousemove", handleMouseMoveWake, { passive: true });
    drawStatic();

    return () => {
      observer.disconnect();
      if (resizeTimer) clearTimeout(resizeTimer);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mousemove", handleMouseMoveWake);
      document.removeEventListener("mouseleave", handleMouseLeave);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [theme, dotSpacing, speedMultiplier, className]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`absolute inset-0 w-full h-full pointer-events-none z-0 ${className}`}
    />
  );
};
