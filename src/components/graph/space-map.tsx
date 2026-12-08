import { useEffect, useRef } from "react";
import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from "three";

import { EARTH, SPACE, type WorldSpot } from "@/data/locations";
import { useI18n } from "@/lib/i18n";
import { motionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { ACCENT } from "./globe";

// How far apart the map's worlds spread on the plane, and how far a world
// may sit above or below it.
const SPREAD = 1.25;
const HEIGHT = 0.16;

// A small height off the plane for each world, the same every time, so
// space has depth; Earth on the plane.
function heightOf(world: WorldSpot) {
  if (world.key === EARTH) return 0;
  let hash = 0;
  for (const char of world.key) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return ((((hash % 1000) + 1000) % 1000) / 1000 - 0.5) * 2 * HEIGHT;
}

// A world's place in the scene: the map's x across the plane, its y into
// it, and its height up from it.
const placeOf = (world: WorldSpot) =>
  new Vector3(world.x * SPREAD, heightOf(world), world.y * SPREAD);

function sphereMaterial() {
  return new ShaderMaterial({
    vertexShader: `
      varying vec3 vNormal;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 tint;
      uniform float strength;
      uniform float time;
      uniform float phase;
      varying vec3 vNormal;
      void main() {
        float rim = pow(1.0 - abs(dot(vNormal, vec3(0.0, 0.0, 1.0))), 2.0);
        // A gentle pulse, each world in its own time.
        float pulse = 0.78 + 0.22 * sin(time * 1.6 + phase);
        gl_FragColor = vec4(tint, (rim * 0.9 + 0.14) * strength * pulse);
      }`,
    uniforms: {
      tint: { value: ACCENT },
      strength: { value: 0.6 },
      time: { value: 0 },
      phase: { value: Math.random() * Math.PI * 2 },
    },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
}

// Soft round points, each its own size and brightness, added together: the
// galaxy's dust and core, and the stars.
function glowPoints(positions: number[], sizes: number[], alphas: number[], colors: number[]) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("size", new Float32BufferAttribute(sizes, 1));
  geometry.setAttribute("alpha", new Float32BufferAttribute(alphas, 1));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return new Points(
    geometry,
    new ShaderMaterial({
      vertexShader: `
        attribute float size;
        attribute float alpha;
        attribute vec3 color;
        uniform float scale;
        varying float vAlpha;
        varying vec3 vColor;
        void main() {
          vAlpha = alpha;
          vColor = color;
          vec4 view = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * scale / -view.z;
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: `
        varying float vAlpha;
        varying vec3 vColor;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float glow = pow(max(0.0, 1.0 - d), 2.2);
          gl_FragColor = vec4(vColor, glow * vAlpha);
        }`,
      uniforms: { scale: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
}

// The same random numbers every time, so space looks the same each visit.
const seeded = (i: number, n: number) => {
  const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

// A spiral galaxy seen from above and a little to the side: two arms of
// dust wound out from a bright core, cyan toward the middle and violet at
// the rim, over a faint disc.
function galaxyDust() {
  const positions: number[] = [];
  const sizes: number[] = [];
  const alphas: number[] = [];
  const colors: number[] = [];
  const [cr, cg, cb] = ACCENT;
  const rim = [0.62, 0.45, 1];
  const add = (x: number, y: number, z: number, size: number, alpha: number, t: number) => {
    positions.push(x, y, z);
    sizes.push(size);
    alphas.push(alpha);
    colors.push(cr + (rim[0] - cr) * t, cg + (rim[1] - cg) * t, cb + (rim[2] - cb) * t);
  };
  const RADIUS = 1.7;
  for (let i = 0; i < 3200; i++) {
    const arm = i % 2;
    const along = seeded(i, 1);
    const r = 0.08 + along * RADIUS;
    const scatter = (seeded(i, 2) - 0.5) * (0.5 + along * 0.9);
    const a = arm * Math.PI + r * 2.4 + scatter;
    const y = (seeded(i, 3) - 0.5) * 0.06 * (1.2 - along);
    add(
      Math.cos(a) * r,
      y,
      Math.sin(a) * r,
      24 + seeded(i, 4) * 48,
      0.07 + 0.17 * (1 - along * 0.7),
      along,
    );
  }
  // The disc between the arms, fainter.
  for (let i = 0; i < 900; i++) {
    const r = Math.sqrt(seeded(i, 5)) * RADIUS;
    const a = seeded(i, 6) * Math.PI * 2;
    add(Math.cos(a) * r, 0, Math.sin(a) * r, 70, 0.03, r / RADIUS);
  }
  // The core: a few large soft glows on top of one another.
  for (const [size, alpha] of [
    [1100, 0.16],
    [520, 0.26],
    [200, 0.5],
  ]) {
    add(0, 0, 0, size, alpha, 0);
  }
  return glowPoints(positions, sizes, alphas, colors);
}

// The sky round the galaxy: stars of different sizes and brightness.
function stars() {
  const positions: number[] = [];
  const sizes: number[] = [];
  const alphas: number[] = [];
  const colors: number[] = [];
  for (let i = 0; i < 700; i++) {
    const θ = seeded(i, 1) * Math.PI * 2;
    const φ = Math.acos(seeded(i, 2) * 2 - 1);
    const d = 5 + seeded(i, 3) * 3;
    positions.push(d * Math.sin(φ) * Math.cos(θ), d * Math.cos(φ), d * Math.sin(φ) * Math.sin(θ));
    sizes.push(6 + seeded(i, 4) ** 4 * 30);
    alphas.push(0.25 + seeded(i, 5) * 0.6);
    colors.push(0.85, 0.93, 1);
  }
  return glowPoints(positions, sizes, alphas, colors);
}

// Each world's halo, lit like its sphere (see light()).
function halo() {
  const [r, g, b] = ACCENT;
  return glowPoints([0, 0, 0], [90], [0.5], [r, g, b]);
}

function light(mesh: Mesh, strength: number, scale: number) {
  (mesh.material as ShaderMaterial).uniforms.strength.value = strength;
  mesh.scale.setScalar(scale);
  const glow = mesh.children[0] as Points | undefined;
  if (glow) {
    (glow.geometry.getAttribute("alpha") as Float32BufferAttribute).setX(0, 0.22 + strength * 0.3);
    glow.geometry.getAttribute("alpha").needsUpdate = true;
  }
}

export function SpaceMap({
  size,
  marked,
  picked,
  onPick,
}: {
  size: number;
  // The selected work's worlds; while there are any, or a world is picked,
  // space holds still.
  marked: Set<string>;
  picked: string | null;
  onPick: (key: string) => void;
}) {
  const { locale } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const turn = useRef(0);
  const still = useRef(false);
  useEffect(() => {
    still.current = marked.size > 0 || picked !== null;
  }, [marked, picked]);
  const drag = useRef<{ x: number; from: number } | null>(null);
  const scene = useRef<{
    render: () => void;
    spheres: Map<string, Mesh>;
  } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(size, size, false);
    const camera = new PerspectiveCamera(36, 1, 0.1, 100);
    // Far enough back for the whole galaxy, however it's turned.
    camera.position.set(0, 2.4, 4.6);
    camera.lookAt(0, -0.15, 0);
    const world = new Scene();
    const galaxy = new Group();
    const dust = galaxyDust();
    galaxy.add(dust);
    const spheres = new Map<string, Mesh>();
    const glows: Points[] = [dust];
    for (const spot of SPACE) {
      const mesh = new Mesh(
        new SphereGeometry(spot.key === EARTH ? 0.05 : 0.034, 32, 24),
        sphereMaterial(),
      );
      const glow = halo();
      mesh.add(glow);
      glows.push(glow);
      mesh.position.copy(placeOf(spot));
      spheres.set(spot.key, mesh);
      galaxy.add(mesh);
    }
    const sky = stars();
    glows.push(sky);
    // Point sizes are in pixels at a unit's distance: scale with the canvas.
    for (const points of glows) {
      (points.material as ShaderMaterial).uniforms.scale.value =
        (size / 640) * renderer.getPixelRatio();
    }
    world.add(sky, galaxy);

    const render = () => {
      galaxy.rotation.y = turn.current;
      galaxy.updateMatrixWorld();
      renderer.render(world, camera);
      for (const element of [...(labelsRef.current?.children ?? [])] as HTMLElement[]) {
        const mesh = spheres.get(element.dataset.key!);
        if (!mesh) continue;
        const point = mesh.getWorldPosition(new Vector3());
        const screen = point.clone().project(camera);
        const x = ((screen.x + 1) / 2) * size;
        const y = ((1 - screen.y) / 2) * size;
        element.style.transform = `translate(${x}px, ${y}px)`;
        // Nearer the camera, the larger z on the plane after turning.
        const depth = Math.max(0, Math.min(1, (point.z + SPREAD * 1.2) / (SPREAD * 2.4)));
        element.style.setProperty("--depth", String(0.45 + depth * 0.55));
        element.style.zIndex = String(Math.round(depth * 100));
      }
    };
    scene.current = { render, spheres };
    render();

    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      if (!drag.current && !still.current) turn.current += (now - last) * 0.00006;
      for (const mesh of spheres.values()) {
        (mesh.material as ShaderMaterial).uniforms.time.value = now / 1000;
      }
      last = now;
      render();
      frame = requestAnimationFrame(tick);
    };
    if (motionMs(1) > 0) frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      scene.current = null;
      world.traverse((object) => {
        const thing = object as Mesh;
        thing.geometry?.dispose();
        (thing.material as ShaderMaterial | undefined)?.dispose();
      });
      renderer.dispose();
    };
  }, [size]);

  useEffect(() => {
    const current = scene.current;
    if (!current) return;
    for (const [key, mesh] of current.spheres) {
      const on = marked.has(key) || key === picked;
      light(mesh, on ? 1.4 : marked.size > 0 ? 0.3 : 0.75, on ? 1.4 : 1);
    }
    current.render();
  }, [marked, picked, size]);

  return (
    <div
      className="relative cursor-grab touch-none text-marquee select-none active:cursor-grabbing"
      style={{ width: size, height: size }}
      onPointerDown={(event) => {
        if ((event.target as HTMLElement).closest("button")) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { x: event.clientX, from: turn.current };
      }}
      onPointerMove={(event) => {
        const start = drag.current;
        if (!start) return;
        turn.current = start.from + ((event.clientX - start.x) / size) * Math.PI;
        scene.current?.render();
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
    >
      <canvas ref={canvasRef} aria-hidden style={{ width: size, height: size }} />
      <div ref={labelsRef} className="pointer-events-none absolute inset-0">
        {SPACE.map((world) => {
          const on = marked.has(world.key) || world.key === picked;
          const dim = marked.size > 0 && !on;
          const name = locale === "ja" ? world.nameJa : world.name;
          // Named all the time: Earth, the busier worlds and what's lit; the
          // rest when pointed at, so the names don't pile up.
          const named = on || world.key === EARTH || world.works.length >= 2;
          return (
            <button
              key={world.key}
              type="button"
              data-key={world.key}
              onClick={() => onPick(world.key)}
              aria-label={name}
              aria-pressed={world.key === picked}
              className={cn(
                "group pointer-events-auto absolute top-0 left-0 -mt-3.5 -ml-3.5 flex size-7 items-center justify-center rounded-full opacity-(--depth) focus-visible:ring-2 focus-visible:ring-current focus-visible:outline-none",
                dim && "opacity-[calc(var(--depth)*0.5)]",
              )}
            >
              <span
                className={cn(
                  "absolute top-full mt-0.5 rounded-full bg-background/50 px-1.5 text-[11px] tracking-wide whitespace-nowrap backdrop-blur-sm transition-opacity",
                  on ? "font-medium text-foreground" : "text-foreground/70",
                  !named && "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100",
                )}
              >
                {name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
