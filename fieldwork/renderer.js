// Adapted from World Explorer src/main.js (MIT, see LICENSE).
import * as THREE from '../vendor/three.module.js';
export function createRendererWithFallback(initialCanvas) {
  let canvas = initialCanvas;
  const attempts = [
    {
      name: "high-performance",
      getOpts: () => ({
        canvas,
        antialias: true,
        logarithmicDepthBuffer: false,
        powerPreference: "high-performance",
      }),
    },
    {
      name: "default",
      getOpts: () => ({
        canvas,
        antialias: false,
        logarithmicDepthBuffer: false,
        powerPreference: "default",
        failIfMajorPerformanceCaveat: false,
      }),
    },
    {
      name: "low-power",
      getOpts: () => ({
        canvas,
        antialias: false,
        depth: true,
        stencil: false,
        alpha: false,
        powerPreference: "low-power",
        failIfMajorPerformanceCaveat: false,
      }),
    },
    {
      name: "minimal",
      getOpts: () => ({
        canvas,
      }),
    },
  ];

  let lastError = null;
  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i];
    if (i > 0) {
      const fresh = canvas.cloneNode(false);
      canvas.parentNode?.replaceChild(fresh, canvas);
      canvas = fresh;
    }
    try {
      const renderer = new THREE.WebGLRenderer(attempt.getOpts());
      canvas.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
        console.warn("[WebGL] Context lost; prevented default");
        canvas.dispatchEvent(new Event("fieldworkgraphicslost"));
      }, false);
      return { renderer, canvas };
    } catch (err) {
      lastError = err;
      console.warn(`[WebGL] Fallback attempt ${i + 1} (${attempt.name}) failed:`, err);
    }
  }
  throw lastError || new Error("Error creating WebGL context.");
}

