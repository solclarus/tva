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
import { ambientLoop } from "@/lib/ambient-loop";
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

// A normal deviate from two of the seeded numbers (Box–Muller).
const gauss = (i: number, n: number) =>
  Math.sqrt(-2 * Math.log(Math.max(1e-6, seeded(i, n)))) * Math.cos(2 * Math.PI * seeded(i, n + 1));

// A spiral galaxy seen from above and a little to the side, made of fine
// grains rather than clouds: a round soft bulge in the middle; two arms
// wound out from it, densest along their spines and toward the middle;
// a faint scatter of the disc between; and only a breath of haze along
// the arms. Cyan toward the middle, fading to violet at the rim.
function galaxyDust() {
  const positions: number[] = [];
  const sizes: number[] = [];
  const alphas: number[] = [];
  const colors: number[] = [];
  const [cr, cg, cb] = ACCENT;
  const rim = [0.6, 0.5, 0.95];
  const add = (x: number, y: number, z: number, size: number, alpha: number, t: number) => {
    positions.push(x, y, z);
    sizes.push(size);
    alphas.push(alpha);
    const k = Math.min(1, t);
    colors.push(cr + (rim[0] - cr) * k, cg + (rim[1] - cg) * k, cb + (rim[2] - cb) * k);
  };
  const RADIUS = 1.7;
  // How far round an arm has wound at radius r: a loose logarithmic spiral.
  const wind = (r: number) => Math.log(1 + r * 4) * 3.3;
  // The arms: most grains near the middle, thinning outward.
  for (let i = 0; i < 12000; i++) {
    const arm = i % 2;
    const r = 0.22 + (1 - Math.sqrt(1 - seeded(i, 1))) * (RADIUS - 0.22);
    const t = r / RADIUS;
    // Across the arm, wider the further out.
    const spread = gauss(i, 2) * (0.05 + t * 0.14);
    const a = arm * Math.PI + wind(r) + spread / Math.max(r, 0.3);
    const y = gauss(i, 4) * 0.012 * (1.4 - t);
    add(
      Math.cos(a) * r,
      y,
      Math.sin(a) * r,
      5 + seeded(i, 6) ** 3 * 14,
      (0.55 + seeded(i, 7) * 0.45) * (1 - t * 0.55),
      t,
    );
  }
  // The disc between the arms: sparse, dim grains.
  for (let i = 0; i < 3200; i++) {
    const r = Math.abs(gauss(i, 10)) * RADIUS * 0.45;
    const a = seeded(i, 12) * Math.PI * 2;
    add(
      Math.cos(a) * r,
      gauss(i, 13) * 0.01,
      Math.sin(a) * r,
      4 + seeded(i, 15) * 5,
      0.28,
      r / RADIUS,
    );
  }
  // The bulge: a round crowd of grains in the middle.
  for (let i = 0; i < 1500; i++) {
    const r = Math.abs(gauss(i, 20)) * 0.16;
    const a = seeded(i, 22) * Math.PI * 2;
    add(Math.cos(a) * r, gauss(i, 23) * 0.04, Math.sin(a) * r, 6 + seeded(i, 25) * 8, 0.7, 0);
  }
  // A breath of haze along the arms, barely there.
  for (let i = 0; i < 260; i++) {
    const arm = i % 2;
    const r = 0.3 + seeded(i, 30) * (RADIUS - 0.5);
    const a = arm * Math.PI + wind(r) + gauss(i, 31) * 0.12;
    add(Math.cos(a) * r, 0, Math.sin(a) * r, 110 + seeded(i, 33) * 70, 0.035, r / RADIUS);
  }
  // The core's glow, soft and round.
  for (const [size, alpha] of [
    [700, 0.1],
    [260, 0.3],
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

    const stop =
      motionMs(1) > 0
        ? ambientLoop(canvas, (now, elapsed) => {
            if (!drag.current && !still.current) turn.current += elapsed * 0.00006;
            for (const mesh of spheres.values()) {
              (mesh.material as ShaderMaterial).uniforms.time.value = now / 1000;
            }
            render();
          })
        : undefined;
    return () => {
      stop?.();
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
      {/* Drawn in light, which adds up to a glow on the dark; on the light
          theme's pale ground the same picture is turned to ink. */}
      <canvas
        ref={canvasRef}
        aria-hidden
        style={{ width: size, height: size }}
        className="in-[.light]:hue-rotate-180 in-[.light]:invert"
      />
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
              onClick={(event) => {
                event.stopPropagation();
                onPick(world.key);
              }}
              aria-label={name}
              aria-pressed={world.key === picked}
              className={cn(
                "group pointer-events-auto absolute top-0 left-0 -mt-3.5 -ml-3.5 flex size-7 items-center justify-center rounded-full opacity-(--depth) focus-visible:ring-2 focus-visible:ring-current focus-visible:outline-none",
                dim && "opacity-[calc(var(--depth)*0.5)]",
              )}
            >
              {world.key === picked && (
                <span
                  aria-hidden
                  className="select-ping pointer-events-none absolute inset-0 rounded-full text-marquee shadow-[0_0_10px_currentColor] ring-2 ring-marquee"
                />
              )}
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
