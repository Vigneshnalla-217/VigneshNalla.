import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export type HeroModel = 'morph' | 'neural' | 'armillary' | 'lorenz' | 'vortex' | 'merkaba';

interface HeroBackgroundProps {
  model?: HeroModel;
  className?: string;
}

const PINK = 0xff4d8d;
const PURPLE = 0x8b5cf6;
const LIGHT_PINK = 0xf5a3c4;

interface Built {
  group: THREE.Group;
  tick: (t: number, dt: number) => void;
}

interface Ctx {
  sprite: THREE.Texture;
  isMobile: boolean;
}

const cA = new THREE.Color(PINK);
const cB = new THREE.Color(PURPLE);
const tmp = new THREE.Color();

function gradColors(n: number, f: (i: number) => number): Float32Array {
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    tmp.copy(cA).lerp(cB, f(i));
    a[i * 3] = tmp.r;
    a[i * 3 + 1] = tmp.g;
    a[i * 3 + 2] = tmp.b;
  }
  return a;
}

function fib(n: number, r: number): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  const ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2;
    const rr = Math.sqrt(1 - y * y);
    const t = ga * i;
    out.push(new THREE.Vector3(Math.cos(t) * rr * r, y * r, Math.sin(t) * rr * r));
  }
  return out;
}

function pointsMat(ctx: Ctx, size: number, extra: Partial<THREE.PointsMaterialParameters> = {}) {
  return new THREE.PointsMaterial({
    size,
    map: ctx.sprite,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    ...extra,
  });
}

function glowPoint(ctx: Ctx, color: number, size: number, opacity: number) {
  return new THREE.Points(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3()]),
    new THREE.PointsMaterial({
      color,
      size,
      map: ctx.sprite,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
}

const builders: Record<HeroModel, (ctx: Ctx) => Built> = {
  morph(ctx) {
    const group = new THREE.Group();
    const n = ctx.isMobile ? 2400 : 4500;
    const shapes: number[][] = [[], [], [], []];
    const sph = fib(n, 1.7);
    for (let i = 0; i < n; i++) {
      shapes[0].push(sph[i].x, sph[i].y, sph[i].z);

      const u = Math.random() * Math.PI * 2;
      const v = Math.random() * Math.PI * 2;
      shapes[1].push(
        (1.5 + 0.55 * Math.cos(v)) * Math.cos(u),
        0.55 * Math.sin(v),
        (1.5 + 0.55 * Math.cos(v)) * Math.sin(u)
      );

      const f = Math.floor(Math.random() * 6);
      const a = (Math.random() - 0.5) * 2.6;
      const b = (Math.random() - 0.5) * 2.6;
      const s = (f % 2 ? 1 : -1) * 1.3;
      const p = [0, 0, 0];
      p[Math.floor(f / 2)] = s;
      p[(Math.floor(f / 2) + 1) % 3] = a;
      p[(Math.floor(f / 2) + 2) % 3] = b;
      shapes[2].push(p[0], p[1], p[2]);

      const t = Math.random() * Math.PI * 2;
      const rr = 0.28 * (Math.random() * 0.6 + 0.7);
      const ph = Math.random() * Math.PI * 2;
      const kx = Math.sin(t) + 2 * Math.sin(2 * t);
      const ky = Math.cos(t) - 2 * Math.cos(2 * t);
      const kz = -Math.sin(3 * t);
      shapes[3].push(
        kx * 0.55 + Math.cos(ph) * rr,
        ky * 0.55 + Math.sin(ph) * rr,
        kz * 0.55 + Math.cos(ph * 2) * rr * 0.5
      );
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(shapes[0]), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(gradColors(n, (i) => ((i * 7) % n) / n), 3));
    group.add(new THREE.Points(geo, pointsMat(ctx, 0.075)));

    return {
      group,
      tick(t) {
        const T = 3.2;
        const safeT = Math.max(0, t);
        const k = Math.floor(safeT / T);
        const f = (safeT % T) / T;
        const e = f < 0.55 ? f / 0.55 : 1;
        const ee = e * e * (3 - 2 * e);
        const idxA = ((k % 4) + 4) % 4;
        const idxB = (idxA + 1) % 4;
        const A = shapes[idxA];
        const B = shapes[idxB];
        const p = geo.attributes.position.array as Float32Array;
        for (let i = 0; i < p.length; i++) p[i] = A[i] + (B[i] - A[i]) * ee;
        geo.attributes.position.needsUpdate = true;
        group.rotation.y = safeT * 0.3;
        group.rotation.x = Math.sin(safeT * 0.2) * 0.3;
      },
    };
  },

  neural(ctx) {
    const group = new THREE.Group();
    const n = ctx.isMobile ? 150 : 240;
    const link = 0.62 * Math.sqrt(240 / n);
    const nodes = fib(n, 2.1);
    const lp: number[] = [];
    const edges: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (nodes[i].distanceTo(nodes[j]) < link) {
          lp.push(nodes[i].x, nodes[i].y, nodes[i].z, nodes[j].x, nodes[j].y, nodes[j].z);
          edges.push([i, j]);
        }
      }
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(lp), 3));
    group.add(
      new THREE.LineSegments(
        lg,
        new THREE.LineBasicMaterial({
          color: PURPLE,
          transparent: true,
          opacity: 0.35,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );

    const np = new Float32Array(n * 3);
    nodes.forEach((v, i) => {
      np[i * 3] = v.x;
      np[i * 3 + 1] = v.y;
      np[i * 3 + 2] = v.z;
    });
    const ng = new THREE.BufferGeometry();
    ng.setAttribute('position', new THREE.BufferAttribute(np, 3));
    ng.setAttribute('color', new THREE.BufferAttribute(gradColors(n, (i) => i / n), 3));
    group.add(new THREE.Points(ng, pointsMat(ctx, 0.13)));

    const core = glowPoint(ctx, PINK, 1.6, 0.7);
    group.add(core);

    const P = 26;
    const pulses = Array.from({ length: P }, () => ({
      e: edges[Math.floor(Math.random() * edges.length)],
      t: Math.random(),
      s: 0.6 + Math.random() * 0.8,
    }));
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P * 3), 3));
    group.add(
      new THREE.Points(
        pg,
        new THREE.PointsMaterial({
          color: 0xffffff,
          size: 0.22,
          map: ctx.sprite,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )
    );

    return {
      group,
      tick(t, dt) {
        const p = pg.attributes.position.array as Float32Array;
        if (edges.length > 0) {
          pulses.forEach((u, i) => {
            u.t += dt * u.s;
            if (u.t > 1) {
              u.t = 0;
              u.e = edges[Math.floor(Math.random() * edges.length)];
            }
            if (!u.e) return;
            const a = nodes[u.e[0]];
            const b = nodes[u.e[1]];
            p[i * 3] = a.x + (b.x - a.x) * u.t;
            p[i * 3 + 1] = a.y + (b.y - a.y) * u.t;
            p[i * 3 + 2] = a.z + (b.z - a.z) * u.t;
          });
          pg.attributes.position.needsUpdate = true;
        }
        const s = 1 + 0.025 * Math.sin(t * 1.5);
        group.scale.set(s, s, s);
        (core.material as THREE.PointsMaterial).size = 1.4 + 0.4 * Math.sin(t * 2);
        group.rotation.y = t * 0.18;
        group.rotation.z = 0.25;
      },
    };
  },

  armillary(ctx) {
    const group = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 32, 32),
      new THREE.MeshBasicMaterial({ color: 0xffb3d1 })
    );
    group.add(core);
    const halo = glowPoint(ctx, PINK, 2.4, 0.8);
    group.add(halo);

    const defs: [number, number, number, number[]][] = [
      [0.9, PINK, 0.02, [0.9, 0.3, 0]],
      [1.3, LIGHT_PINK, 0.018, [0.2, 0.7, 0.4]],
      [1.7, PURPLE, 0.024, [-0.5, 0.4, 0.8]],
      [2.1, 0xc4b0ff, 0.016, [0.3, -0.6, 0.5]],
      [2.5, PINK, 0.02, [-0.2, 0.35, -0.7]],
    ];
    const rings: { piv: THREE.Group; inner: THREE.Group; axis: number[]; speed: number }[] = [];
    defs.forEach((d, i) => {
      const piv = new THREE.Group();
      piv.add(
        new THREE.Mesh(
          new THREE.TorusGeometry(d[0], d[2], 12, 140),
          new THREE.MeshBasicMaterial({ color: d[1] })
        )
      );
      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(0.07 + i * 0.01, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      bead.position.x = d[0];
      const inner = new THREE.Group();
      inner.add(bead);
      piv.add(inner);
      piv.rotation.set(i * 0.6, i * 0.9, i * 0.3);
      group.add(piv);
      rings.push({ piv, inner, axis: d[3], speed: 0.8 + i * 0.25 });
    });

    return {
      group,
      tick(t, dt) {
        rings.forEach((r) => {
          r.piv.rotation.x += r.axis[0] * dt * 0.36;
          r.piv.rotation.y += r.axis[1] * dt * 0.36;
          r.piv.rotation.z += r.axis[2] * dt * 0.36;
          r.inner.rotation.z = t * r.speed;
        });
        (halo.material as THREE.PointsMaterial).size = 2.2 + 0.4 * Math.sin(t * 2);
        core.scale.setScalar(1 + 0.08 * Math.sin(t * 3));
      },
    };
  },

  lorenz(ctx) {
    const group = new THREE.Group();
    const N = 9000;
    const pts: THREE.Vector3[] = [];
    let x = 0.1;
    let y = 0;
    let z = 0;
    for (let i = 0; i < N; i++) {
      const dt = 0.006;
      const dx = 10 * (y - x);
      const dy = x * (28 - z) - y;
      const dz = x * y - (8 / 3) * z;
      x += dx * dt;
      y += dy * dt;
      z += dz * dt;
      if (i > 200) pts.push(new THREE.Vector3(x * 0.1, (z - 25) * 0.1, y * 0.1));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    geo.setAttribute('color', new THREE.BufferAttribute(gradColors(pts.length, (i) => i / pts.length), 3));
    group.add(
      new THREE.Line(
        geo,
        new THREE.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    const head = glowPoint(ctx, 0xffffff, 0.5, 1);
    group.add(head);
    group.scale.setScalar(1.15);
    const M = pts.length;

    return {
      group,
      tick(t) {
        const c = Math.max(2, Math.min(M, Math.floor((t % 14) * 900)));
        geo.setDrawRange(0, c);
        head.position.copy(pts[c - 1]);
        group.rotation.y = t * 0.25;
      },
    };
  },

  vortex(ctx) {
    const group = new THREE.Group();
    const n = ctx.isMobile ? 1800 : 3600;
    const ang = new Float32Array(n);
    const hgt = new Float32Array(n);
    const spd = new Float32Array(n);
    const off = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      ang[i] = Math.random() * Math.PI * 2;
      hgt[i] = Math.random();
      spd[i] = 0.6 + Math.random() * 0.9;
      off[i] = (Math.random() - 0.5) * 0.4;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    group.add(new THREE.Points(geo, pointsMat(ctx, 0.08)));

    return {
      group,
      tick(_t, dt) {
        const p = geo.attributes.position.array as Float32Array;
        const c = geo.attributes.color.array as Float32Array;
        for (let i = 0; i < n; i++) {
          ang[i] += dt * (1.2 + (1 - hgt[i]) * 2.2) * spd[i];
          hgt[i] += dt * 0.07 * spd[i];
          if (hgt[i] > 1) hgt[i] -= 1;
          const r = 0.25 + Math.pow(hgt[i], 1.4) * 2.4 + off[i] * (0.4 + hgt[i]);
          p[i * 3] = Math.cos(ang[i]) * r;
          p[i * 3 + 1] = (hgt[i] - 0.5) * 5;
          p[i * 3 + 2] = Math.sin(ang[i]) * r;
          tmp.copy(cA).lerp(cB, hgt[i]);
          const f = 1 - Math.pow(Math.abs(hgt[i] - 0.5) * 2, 3);
          c[i * 3] = tmp.r * f;
          c[i * 3 + 1] = tmp.g * f;
          c[i * 3 + 2] = tmp.b * f;
        }
        geo.attributes.position.needsUpdate = true;
        geo.attributes.color.needsUpdate = true;
        group.rotation.z = 0.2;
        group.rotation.x = 0.15;
      },
    };
  },

  merkaba(ctx) {
    const group = new THREE.Group();
    const tetra = () => new THREE.TetrahedronGeometry(1.9);
    const e1 = new THREE.LineSegments(
      new THREE.EdgesGeometry(tetra()),
      new THREE.LineBasicMaterial({ color: PINK })
    );
    const e2 = new THREE.LineSegments(
      new THREE.EdgesGeometry(tetra()),
      new THREE.LineBasicMaterial({ color: 0xa78bfa })
    );
    e2.rotation.x = Math.PI;
    const faceMat = (c: number) =>
      new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.08,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
    const f1 = new THREE.Mesh(tetra(), faceMat(PINK));
    const f2 = new THREE.Mesh(tetra(), faceMat(PURPLE));
    f2.rotation.x = Math.PI;
    const gA = new THREE.Group();
    gA.add(e1, f1);
    const gB = new THREE.Group();
    gB.add(e2, f2);
    group.add(gA, gB);

    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.5, 0),
      new THREE.MeshBasicMaterial({ color: 0xffd0e3, wireframe: true })
    );
    group.add(core);
    const glow = glowPoint(ctx, PINK, 2.2, 0.7);
    group.add(glow);

    const hn = ctx.isMobile ? 350 : 700;
    const hg = new THREE.BufferGeometry().setFromPoints(fib(hn, 2.7));
    hg.setAttribute('color', new THREE.BufferAttribute(gradColors(hn, (i) => i / hn), 3));
    const halo = new THREE.Points(hg, pointsMat(ctx, 0.06, { opacity: 0.8 }));
    group.add(halo);

    return {
      group,
      tick(t) {
        gA.rotation.y = t * 0.6;
        gB.rotation.y = -t * 0.6;
        gA.rotation.x = Math.sin(t * 0.4) * 0.3;
        gB.rotation.x = -Math.sin(t * 0.4) * 0.3;
        core.rotation.x = t;
        core.rotation.y = t * 1.4;
        halo.rotation.y = t * 0.15;
        halo.rotation.x = t * 0.1;
        (glow.material as THREE.PointsMaterial).size = 2 + 0.5 * Math.sin(t * 2.5);
      },
    };
  },
};

function makeSprite(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.25, 'rgba(255,255,255,0.6)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export default function HeroBackground({ model = 'morph', className = '' }: HeroBackgroundProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isMobile = window.innerWidth < 768;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const speed = reduced ? 0.15 : 1;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 0, 7.5);

    const sprite = makeSprite();
    const built = builders[model]({ sprite, isMobile });
    const root = new THREE.Group();
    root.add(built.group);
    scene.add(root);

    const resize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.z = w / h < 0.9 ? 9.5 : 7.5;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    const mouse = { x: 0, y: 0 };
    const smooth = { x: 0, y: 0 };
    const onMove = (e: MouseEvent) => {
      mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('mousemove', onMove, { passive: true });

    let visible = true;
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
    });
    io.observe(mount);

    let raf = 0;
    let last = performance.now();
    let time = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.max(0, Math.min((now - last) / 1000, 0.05)) * speed;
      last = now;
      if (!visible || document.hidden) return;
      time += dt;
      built.tick(time, dt);
      smooth.x += (mouse.x - smooth.x) * 0.05;
      smooth.y += (mouse.y - smooth.y) * 0.05;
      root.rotation.y = smooth.x * 0.45;
      root.rotation.x = smooth.y * 0.3;
      root.position.x = smooth.x * 0.25;
      root.position.y = -smooth.y * 0.2;
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('mousemove', onMove);
      ro.disconnect();
      io.disconnect();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else if (mat) mat.dispose();
      });
      sprite.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, [model]);

  return <div ref={mountRef} className={`h-full w-full ${className}`} />;
}
