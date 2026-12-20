import { geoEquirectangular, geoGraticule10, geoPath } from "d3-geo";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  AdditiveBlending,
  NormalBlending,
  BackSide,
  FrontSide,
  CanvasTexture,
  Group,
  Mesh,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import land110m from "world-atlas/land-110m.json";

import { ambientLoop } from "@/lib/ambient-loop";
import { holdBoot } from "@/lib/boot";
import { motionMs } from "@/lib/motion";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

import { ScreenLoader } from "./screen-loader";

// The land, once: 110m Natural Earth outlines, small enough to ship.
const topology = land110m as unknown as Topology<{ land: GeometryCollection }>;
const LAND = feature(topology, topology.objects.land);

export interface Pin {
  key: string;
  lat: number;
  lon: number;
  label: string;
  // The name shown beside it on the globe, the city alone; none, unnamed.
  name?: string;
  // Drawn hollow: a fictional place, only roughly placed.
  fictional?: boolean;
  // Drawn larger and named: the places of what's selected.
  emphasis?: boolean;
  // Drawn faint: places of anything else, while something is selected.
  dim?: boolean;
  // The colors of the Earths it's on: its point takes the first, and a fine
  // ring each of the rest. None, and it's in the accent.
  colors?: string[];
  // The place picked itself: a ring of light spreads from it now and then.
  picked?: boolean;
}

// The rings round a place on two, three and four or more Earths: how far
// in from its 24px button each stands.
export const RINGS = [7, 4, 1];

// The camera: far enough back for the globe to fill about 85% of the canvas.
const CAMERA = { fov: 30, distance: 4.4 };

// Where the globe faces: a new one turns it there smoothly.
export interface GlobeView {
  lat: number;
  lon: number;
}

const toRad = (deg: number) => (deg * Math.PI) / 180;

// The middle of some points, as the mean of their directions on the sphere.
export function middleOf(points: Array<{ lat: number; lon: number }>): GlobeView {
  let x = 0;
  let y = 0;
  let z = 0;
  for (const { lat, lon } of points) {
    x += Math.cos(toRad(lat)) * Math.cos(toRad(lon));
    y += Math.cos(toRad(lat)) * Math.sin(toRad(lon));
    z += Math.sin(toRad(lat));
  }
  return {
    lat: (Math.atan2(z, Math.hypot(x, y)) * 180) / Math.PI,
    lon: (Math.atan2(y, x) * 180) / Math.PI,
  };
}

// A point on the unit sphere, matching how SphereGeometry lays an
// equirectangular map: longitude 0 (the map's middle) on +x, east toward −z.
function toVector(lat: number, lon: number) {
  const φ = toRad(lat);
  const λ = toRad(lon);
  return new Vector3(Math.cos(φ) * Math.cos(λ), Math.sin(φ), -Math.cos(φ) * Math.sin(λ));
}

// The hologram's light, a cool cyan: the same as --marquee in globals.css.
export const ACCENT = [0.36, 0.84, 1];
// On the light theme's pale ground light can't add up to a glow, so the
// same drawing is laid on in ink: the light theme's deeper cyan.
export const INK = [0.03, 0.4, 0.6];

// The hologram's surface, an equirectangular map wrapped round the sphere:
// the land as a field of dots, the graticule as fine lines, on nothing.
function surface() {
  const width = 2048;
  const height = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  const [r, g, b] = ACCENT.map((v) => Math.round(v * 255));
  const projection = geoEquirectangular()
    .scale(width / (2 * Math.PI))
    .translate([width / 2, height / 2]);
  const draw = geoPath(projection, context);
  context.beginPath();
  draw(geoGraticule10());
  context.strokeStyle = `rgba(${r},${g},${b},0.16)`;
  context.lineWidth = 1;
  context.stroke();
  // Dots where there's land, spaced evenly on the ground: wider apart in
  // the map toward the poles, as the map stretches there.
  const land = new Path2D(geoPath(projection)(LAND) ?? "");
  context.fillStyle = `rgb(${r},${g},${b})`;
  // A soft glow round each dot.
  context.shadowColor = `rgba(${r},${g},${b},0.9)`;
  context.shadowBlur = 4;
  const step = 8;
  for (let y = step / 2; y < height; y += step) {
    const lat = 90 - (y / height) * 180;
    const stretch = 1 / Math.max(0.15, Math.cos(toRad(lat)));
    for (let x = step / 2; x < width; x += step * stretch) {
      if (context.isPointInPath(land, x, y)) {
        context.fillRect(x - 1.1, y - 1.1, 2.2, 2.2);
      }
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const VERTEX = `
  varying vec3 vNormal;
  varying vec2 vUv;
  varying float vHeight;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vUv = uv;
    // Height on screen, for the band of light sweeping up the globe.
    vHeight = (modelMatrix * vec4(position, 1.0)).y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

// The hologram's shell: the surface map, a crisp rim of light (fresnel), a
// band of light sweeping slowly up it, a faint flicker, over a nearly clear
// fill; its far side, seen through, dimmer.
function shell(near: boolean, light: boolean) {
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: `
      uniform sampler2D map;
      uniform vec3 tint;
      uniform float strength;
      uniform float time;
      uniform float fill;
      varying vec3 vNormal;
      varying vec2 vUv;
      varying float vHeight;
      void main() {
        float facing = abs(dot(vNormal, vec3(0.0, 0.0, 1.0)));
        float rim = pow(1.0 - facing, 4.0);
        vec4 surface = texture2D(map, vUv);
        // The band: rising from below to above every few seconds.
        float sweep = mod(time * 0.28, 2.8) - 1.4;
        float band = smoothstep(0.16, 0.0, abs(vHeight - sweep));
        float flicker = 0.97 + 0.03 * sin(time * 31.0 + vHeight * 9.0);
        float glow = surface.a * (0.7 + band * 0.9) + rim * 0.45 + band * 0.06 + fill;
        gl_FragColor = vec4(tint, glow * strength * flicker);
      }`,
    uniforms: {
      map: { value: surface() },
      tint: { value: light ? INK : ACCENT },
      strength: { value: near ? (light ? 1.1 : 1) : light ? 0.22 : 0.15 },
      time: { value: 0 },
      // The barest tint across the shell.
      fill: { value: light ? 0.03 : 0.008 },
    },
    side: near ? FrontSide : BackSide,
    transparent: true,
    depthWrite: false,
    blending: light ? NormalBlending : AdditiveBlending,
  });
}

function disposeMaterial(mesh: Mesh) {
  const material = mesh.material as ShaderMaterial;
  (material.uniforms?.map?.value as CanvasTexture | undefined)?.dispose();
  material.dispose();
}

function dispose(mesh: Mesh) {
  disposeMaterial(mesh);
  mesh.geometry.dispose();
}

// A globe as a hologram in the accent: dots of land and fine lines on a
// see-through shell, glowing toward its rim, its far side faint. Pins
// are buttons over it, hidden on the far side, named where the names fit.
// Dragging turns it; a new `target` turns it smoothly to face that place.
export function Globe({
  pins,
  target,
  onPin,
  size,
  still = false,
  interactive = true,
}: {
  pins: Pin[];
  target: GlobeView;
  onPin?: (key: string) => void;
  size: number;
  still?: boolean;
  // Off, it's a picture: no dragging, and its pins are marks, not buttons.
  interactive?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pinsRef = useRef<HTMLDivElement>(null);
  const facing = useRef<GlobeView>({ ...target });
  const [drawn, setDrawn] = useState(false);
  const [theme] = useTheme();
  // While the app boots it holds the boot screen until it's drawn, so it
  // never arrives a beat after everything else (see lib/boot.ts).
  const releaseBoot = useRef<(() => void) | null>(null);
  useEffect(() => {
    const release = holdBoot();
    releaseBoot.current = release;
    return release;
  }, []);
  useEffect(() => {
    if (drawn) releaseBoot.current?.();
  }, [drawn]);
  // The size it's drawn at, read by the frame: a new size redraws it at
  // that size rather than building it again.
  const sizeRef = useRef(size);
  const scene = useRef<{
    renderer: WebGLRenderer;
    camera: PerspectiveCamera;
    globe: Group;
    meshes: { far: Mesh; near: Mesh };
    render: () => void;
  } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(sizeRef.current, sizeRef.current, false);
    const camera = new PerspectiveCamera(CAMERA.fov, 1, 0.1, 100);
    camera.position.set(0, 0, CAMERA.distance);
    const world = new Scene();
    const globe = new Group();
    const sphere = new SphereGeometry(1, 96, 64);
    const meshes = {
      // The far side drawn first, seen through the near.
      far: new Mesh(sphere),
      near: new Mesh(sphere),
    };
    meshes.far.renderOrder = 0;
    meshes.near.renderOrder = 1;
    globe.add(meshes.far, meshes.near);
    world.add(globe);

    // Turns the globe to face `facing`, draws it, and moves each pin over
    // its place: hidden on the far side, named where the name fits.
    const render = () => {
      const { lat, lon } = facing.current;
      const size = sizeRef.current;
      // Turned about its axis to bring the longitude round to the camera
      // (+z), then tipped to bring the latitude level with it.
      globe.rotation.set(toRad(lat), -Math.PI / 2 - toRad(lon), 0, "XYZ");
      globe.updateMatrixWorld();
      renderer.render(world, camera);
      const boxes: Array<{ left: number; right: number; top: number; bottom: number }> = [];
      const elements = [...(pinsRef.current?.children ?? [])] as HTMLElement[];
      // Named pins last in the list, so first here: their names come first.
      for (const element of elements.reverse()) {
        const point = toVector(Number(element.dataset.lat), Number(element.dataset.lon));
        point.applyMatrix4(globe.matrixWorld);
        const near = point.dot(camera.position.clone().sub(point)) > 0.05;
        const screen = point.clone().project(camera);
        const x = ((screen.x + 1) / 2) * size;
        const y = ((1 - screen.y) / 2) * size;
        element.style.transform = `translate(${x}px, ${y}px)`;
        element.style.visibility = near ? "visible" : "hidden";
        const label = element.querySelector<HTMLElement>("[data-label]");
        if (!label) continue;
        // Measured once and kept: reading every name's size on every frame
        // made turning the globe stutter on a phone.
        let width = Number(label.dataset.w);
        let height = Number(label.dataset.h);
        if (!width) {
          width = label.offsetWidth || 80;
          height = label.offsetHeight || 18;
          label.dataset.w = String(width);
          label.dataset.h = String(height);
        }
        const box = {
          left: x - width / 2,
          right: x + width / 2,
          top: y - 8 - height,
          bottom: y - 6,
        };
        const clear =
          near &&
          boxes.every(
            (b) =>
              box.right < b.left || b.right < box.left || box.bottom < b.top || b.bottom < box.top,
          );
        label.style.visibility = clear ? "visible" : "hidden";
        if (clear) boxes.push(box);
      }
    };
    scene.current = { renderer, camera, globe, meshes, render };
    // It fades in once a frame's drawn, rather than showing up half made.
    const frame = requestAnimationFrame(() => setDrawn(true));
    return () => {
      cancelAnimationFrame(frame);
      scene.current = null;
      for (const mesh of Object.values(meshes)) dispose(mesh);
      renderer.dispose();
    };
  }, []);

  useLayoutEffect(() => {
    sizeRef.current = size;
    const current = scene.current;
    if (!current) return;
    current.renderer.setSize(size, size, false);
    current.render();
  }, [size]);

  useEffect(() => {
    const current = scene.current;
    if (!current) return;
    const { far, near } = current.meshes;
    for (const mesh of [far, near]) disposeMaterial(mesh);
    far.material = shell(false, theme === "light");
    near.material = shell(true, theme === "light");
    current.render();
  }, [theme]);

  useEffect(() => scene.current?.render(), [pins]);

  // While it's alive: the light sweeps and flickers, and the globe turns
  // slowly eastward, but while it's held still, dragged, or turning to a
  // place.
  const busyUntil = useRef(0);
  const stillRef = useRef(still);
  useEffect(() => {
    stillRef.current = still;
  }, [still]);
  // Dragging turns it: the land follows the finger, about.
  const drag = useRef<{ x: number; y: number; from: GlobeView } | null>(null);
  useEffect(() => {
    if (motionMs(1) === 0 || !canvasRef.current) return;
    return ambientLoop(canvasRef.current, (now, elapsed) => {
      const current = scene.current;
      if (!current) return;
      for (const mesh of [current.meshes.far, current.meshes.near]) {
        const material = mesh.material as ShaderMaterial;
        if (material.uniforms?.time) material.uniforms.time.value = now / 1000;
      }
      if (!drag.current && !stillRef.current && now > busyUntil.current) {
        facing.current = { ...facing.current, lon: facing.current.lon - elapsed * 0.004 };
      }
      current.render();
    });
  }, []);

  // Turn smoothly to each new target, the shorter way round.
  useEffect(() => {
    const from = { ...facing.current };
    const dλ = ((((target.lon - from.lon) % 360) + 540) % 360) - 180;
    const duration = motionMs(700);
    const start = performance.now();
    busyUntil.current = start + duration;
    let frame = 0;
    const step = (now: number) => {
      const t = duration ? Math.min(1, (now - start) / duration) : 1;
      const ease = 1 - (1 - t) ** 3;
      facing.current = {
        lat: from.lat + (target.lat - from.lat) * ease,
        lon: from.lon + dλ * ease,
      };
      scene.current?.render();
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  // The globe's radius on screen, for the scan lines over it.
  const globeRadius =
    size / 2 / (Math.tan(toRad(CAMERA.fov / 2)) * Math.sqrt(CAMERA.distance ** 2 - 1));

  const degreesPerPixel = 180 / (Math.PI * size * 0.42);

  // Where pins crowd (Europe), one's button reaches over its neighbours'
  // dots: a tap takes the dot nearest to it. From the keyboard, its own.
  const nearestPin = (event: React.MouseEvent) => {
    if (event.detail === 0) return undefined;
    let nearest: string | undefined;
    let least = Infinity;
    for (const element of [...(pinsRef.current?.children ?? [])] as HTMLElement[]) {
      if (element.style.visibility === "hidden") continue;
      const box = element.getBoundingClientRect();
      const away = Math.hypot(
        event.clientX - (box.left + box.width / 2),
        event.clientY - (box.top + box.height / 2),
      );
      if (away < least) [nearest, least] = [element.dataset.key, away];
    }
    return nearest;
  };

  // Named pins drawn last, on top.
  const ordered = [...pins].sort((a, b) => Number(!!a.emphasis) - Number(!!b.emphasis));

  return (
    // The loader stands outside the fading globe, so it shows while the
    // globe is still drawing (on a visit after the first, nothing holds
    // the boot screen for it).
    <div className="relative" style={{ width: size, height: size }}>
      {!drawn && <ScreenLoader fill={false} className="absolute inset-0" />}
      <div
        // In the hologram's cyan, for the instruments round it and the pins.
        className={cn(
          "relative text-marquee transition-opacity duration-700 select-none",
          interactive ? "cursor-grab touch-none active:cursor-grabbing" : "pointer-events-none",
          drawn ? "opacity-100" : "opacity-0",
        )}
        style={{ width: size, height: size }}
        aria-hidden={interactive ? undefined : true}
        onPointerDown={(event) => {
          if (!interactive || (event.target as HTMLElement).closest("button")) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { x: event.clientX, y: event.clientY, from: { ...facing.current } };
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (!start) return;
          facing.current = {
            lon: start.from.lon - (event.clientX - start.x) * degreesPerPixel,
            lat: Math.max(
              -80,
              Math.min(80, start.from.lat + (event.clientY - start.y) * degreesPerPixel),
            ),
          };
          scene.current?.render();
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <canvas ref={canvasRef} aria-hidden style={{ width: size, height: size }} />
        {/* Scan lines over the hologram, drifting slowly, within its disc. */}
        <Hud size={size} radius={globeRadius} />
        <div ref={pinsRef} className="pointer-events-none absolute inset-0">
          {ordered.map((pin) => (
            <button
              key={pin.key}
              type="button"
              data-key={pin.key}
              data-lat={pin.lat}
              data-lon={pin.lon}
              onClick={(event) => {
                event.stopPropagation();
                onPin?.(nearestPin(event) ?? pin.key);
              }}
              disabled={!interactive}
              tabIndex={interactive ? undefined : -1}
              aria-label={pin.label}
              title={interactive ? pin.label : undefined}
              className={cn(
                "group pointer-events-auto absolute top-0 left-0 -mt-3 -ml-3 flex size-6 items-center justify-center rounded-full text-marquee transition-opacity focus-visible:ring-2 focus-visible:ring-current focus-visible:outline-none",
                pin.dim && "opacity-40",
              )}
            >
              {/* In the hologram's own light: a point, ringed when it's one of
                  what's selected; a fictional place's ring dashed. */}
              {pin.picked && (
                <span
                  aria-hidden
                  className="select-ping pointer-events-none absolute inset-0 rounded-full shadow-[0_0_10px_currentColor] ring-2 ring-current"
                />
              )}
              {!pin.emphasis &&
                RINGS.slice(0, (pin.colors?.length ?? 1) - 1).map((inset, n) => (
                  <span
                    key={inset}
                    aria-hidden
                    className="absolute rounded-full border opacity-80"
                    style={{ inset, borderColor: pin.colors![n + 1] }}
                  />
                ))}
              <span
                className={cn(
                  "relative flex items-center justify-center rounded-full",
                  pin.emphasis && "size-4 border border-current",
                  pin.emphasis && pin.fictional && "border-dashed",
                )}
              >
                <span
                  className={cn(
                    "rounded-full bg-current shadow-[0_0_6px_currentColor]",
                    pin.emphasis ? "size-2" : pin.colors ? "size-1.5" : "size-1",
                    pin.fictional && !pin.emphasis && "opacity-60",
                  )}
                  style={pin.colors && { color: pin.colors[0] }}
                />
              </span>
              {/* Every place on the near side is named where its name fits,
                  the busiest and what's selected first: the city alone. */}
              {pin.name && (
                <span
                  data-label
                  className={cn(
                    "pointer-events-none absolute bottom-full mb-2 flex items-center rounded-item border bg-background/80 px-2 py-0.5 whitespace-nowrap shadow-[0_2px_8px_rgb(0_0_0/0.3)] backdrop-blur-sm",
                    pin.emphasis ? "border-marquee/50" : "border-tint/15",
                    pin.dim && !pin.emphasis && "opacity-60",
                  )}
                >
                  <span
                    className={cn(
                      "text-xs/4 tracking-wide",
                      pin.emphasis
                        ? "font-semibold text-foreground"
                        : "font-medium text-foreground/85",
                    )}
                  >
                    {pin.name}
                  </span>
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// The instruments round the hologram: thin rings with degree ticks, held
// still, and below, the projector's pool of light.
function Hud({ size, radius }: { size: number; radius: number }) {
  const c = size / 2;
  const tick = (i: number, r: number) => {
    const a = (i * 5 * Math.PI) / 180;
    const long = i % 6 === 0;
    const inner = r - (long ? 7 : 3.5);
    return (
      <line
        key={i}
        x1={c + Math.cos(a) * inner}
        y1={c + Math.sin(a) * inner}
        x2={c + Math.cos(a) * r}
        y2={c + Math.sin(a) * r}
        strokeOpacity={long ? 0.55 : 0.28}
      />
    );
  };
  const arc = (r: number, from: number, to: number) => {
    const p = (deg: number) => [
      c + Math.cos((deg * Math.PI) / 180) * r,
      c + Math.sin((deg * Math.PI) / 180) * r,
    ];
    const [x1, y1] = p(from);
    const [x2, y2] = p(to);
    return `M ${x1} ${y1} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}`;
  };
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,currentColor,transparent)] opacity-25 blur-[2px]"
        style={{
          left: c,
          top: c + radius * 1.13,
          width: radius * 1.5,
          height: radius * 0.16,
        }}
      />
      <svg
        aria-hidden
        width={size}
        height={size}
        className="pointer-events-none absolute inset-0 fill-none stroke-current"
        strokeWidth={1}
      >
        <g>
          <circle cx={c} cy={c} r={radius * 1.07} strokeOpacity={0.18} />
          {Array.from({ length: 72 }, (_, i) => tick(i, radius * 1.07))}
        </g>
        <g>
          <path d={arc(radius * 1.13, -40, 35)} strokeOpacity={0.5} strokeWidth={1.5} />
          <path d={arc(radius * 1.13, 140, 200)} strokeOpacity={0.5} strokeWidth={1.5} />
          <circle cx={c} cy={c} r={radius * 1.13} strokeOpacity={0.1} strokeDasharray="2 6" />
        </g>
      </svg>
    </>
  );
}
