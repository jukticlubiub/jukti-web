"use client";

import { useEffect, useRef } from "react";

const GREEN = "#006A4E";
const RED = "#F42A41";
const FRAME_MS = 1000 / 30;

/**
 * The flag of Bangladesh waving from a pole. Drawn flat to its official spec (10:6, circle centred
 * at 45% of the length, radius one fifth of it), then copied column by column along a wave that
 * grows away from the pole. Runs only while on screen; stands still for reduced motion.
 */
export function WavingFlag() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    const flat = document.createElement("canvas");
    const flatCtx = flat.getContext("2d");
    if (!canvas || !ctx || !flatCtx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = 0;
    let visible = false;

    const draw = (ms: number) => {
      const { width, height } = canvas;
      const pole = Math.max(3, Math.round(width * 0.012));
      const length = flat.width;
      const top = (height - flat.height) / 2;
      const phase = ms / 520;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#d6d6d6";
      ctx.fillRect(0, 0, pole, height);
      for (let x = 0; x < length; x += 2) {
        const u = x / length;
        const angle = u * 8.5 - phase;
        const strength = Math.min(1, u * 1.6);
        const y = top + Math.sin(angle) * strength * top * 0.85;
        ctx.drawImage(flat, x, 0, 2, flat.height, pole + x, y, 2, flat.height);
        // Light on the slopes facing it, shade on the ones turned away.
        const light = Math.cos(angle) * strength;
        ctx.fillStyle = light > 0 ? `rgb(0 0 0 / ${light * 0.26})` : `rgb(255 255 255 / ${-light * 0.14})`;
        ctx.fillRect(pole + x, y, 2, flat.height);
      }
    };

    const loop = (ms: number) => {
      frame = requestAnimationFrame(loop);
      if (ms - last < FRAME_MS - 2) return;
      last = ms;
      draw(ms);
    };

    const update = () => {
      cancelAnimationFrame(frame);
      if (reduced.matches) draw(0);
      else if (visible) frame = requestAnimationFrame(loop);
    };

    const resize = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * scale);
      canvas.height = Math.round(canvas.clientHeight * scale);
      const pole = Math.max(3, Math.round(canvas.width * 0.012));
      flat.width = Math.max(2, Math.floor((canvas.width - pole) / 2) * 2);
      flat.height = Math.round(flat.width * 0.6);
      flatCtx.fillStyle = GREEN;
      flatCtx.fillRect(0, 0, flat.width, flat.height);
      flatCtx.fillStyle = RED;
      flatCtx.beginPath();
      flatCtx.arc(flat.width * 0.45, flat.height / 2, flat.width / 5, 0, Math.PI * 2);
      flatCtx.fill();
      draw(last);
    };

    const sizes = new ResizeObserver(resize);
    const views = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    resize();
    sizes.observe(canvas);
    views.observe(canvas);
    reduced.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      views.disconnect();
      reduced.removeEventListener("change", update);
    };
  }, []);

  return <canvas ref={ref} role="img" aria-label="The flag of Bangladesh, waving" className="block aspect-[10/7] w-full" />;
}
