import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  LineBasicMaterial,
  LineLoop,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  NormalBlending,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  Shape,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import type { Theme } from '../theme.service';

/** Where the stack is in its story. The component derives this from scroll position. */
export interface StackState {
  /** 0 = closed stack, 1 = layers fully apart. */
  explode: number;
  /** Position of the request: -1 above the stack, 0..3 at a layer, 4 below it. */
  request: number;
  /** 0..1, how strongly the camera follows the request. */
  follow: number;
}

interface Layer {
  group: Group;
  glass: MeshPhysicalMaterial;
  edge: LineBasicMaterial;
  detail: MeshStandardMaterial;
  ring: MeshStandardMaterial;
}

const PALETTE = {
  dark: {
    glass: '#6fbfa6',
    edge: '#b5ecd9',
    detail: '#7fb5a4',
    signal: '#ffc83d',
    shadow: '#000000',
    glassAlpha: 0.16,
    rimAlpha: 0.5,
    edgeAlpha: 0.7,
    shadowAlpha: 0,
    environment: 0.7,
  },
  light: {
    glass: '#5fa891',
    edge: '#2f7d67',
    detail: '#4d8c79',
    signal: '#ffc000',
    shadow: '#26443a',
    glassAlpha: 0.3,
    rimAlpha: 0.35,
    edgeAlpha: 0.55,
    shadowAlpha: 0.28,
    environment: 1,
  },
} as const;

const WIDTH = 4.4;
const DEPTH = 3.1;
const THICKNESS = 0.16;
const CLOSED_GAP = 0.5;
const OPEN_GAP = 1.95;
const LAYERS = 4;
const VIEW_DIRECTION = new Vector3(1, 0.78, 1.12).normalize();

export class StackScene {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(26, 1, 0.1, 60);
  private readonly root = new Group();
  private readonly layers: Layer[] = [];
  private readonly request = new Group();
  private readonly requestCore = new MeshBasicMaterial({ transparent: true, toneMapped: false });
  private readonly halo: SpriteMaterial;
  private readonly trail = new MeshBasicMaterial({ transparent: true, opacity: 0.8 });
  private readonly trailMesh: Mesh;
  private readonly shadow: MeshBasicMaterial;
  private readonly shadowMesh: Mesh;

  private readonly detailColor = new Color();
  private readonly signalColor = new Color();
  private readonly edgeColor = new Color();
  private edgeAlpha = 0.6;
  /** How much more opaque the glass gets where it curves away from the viewer. */
  private readonly rim = { value: 0.5 };

  private width = 1;
  private height = 1;
  private readonly pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
  /** Rises from 0 to 1 once, while the layers drop into place. */
  intro = 0;

  constructor(canvas: HTMLCanvasElement, theme: Theme) {
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));

    const pmrem = new PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const key = new DirectionalLight('#ffffff', 1.6);
    key.position.set(3, 6, 2);
    this.scene.add(key, this.root);

    const details = [screenDetail(), apiDetail(), entityDetail(), databaseDetail()];
    const slab = slabGeometry();
    const outline = outlineGeometry();
    details.forEach((detail) => this.layers.push(this.addLayer(slab, outline, detail)));

    const glow = radialTexture();
    this.halo = new SpriteMaterial({ map: glow, transparent: true, depthWrite: false });
    const halo = new Sprite(this.halo);
    halo.scale.setScalar(1.5);
    const core = new Mesh(new SphereGeometry(0.1, 24, 16), this.requestCore);
    core.renderOrder = 2;
    halo.renderOrder = 1;
    this.request.add(core, halo);

    this.trailMesh = new Mesh(new CylinderGeometry(0.014, 0.014, 1, 8), this.trail);

    this.shadow = new MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false });
    this.shadowMesh = new Mesh(new PlaneGeometry(9, 7), this.shadow);
    this.shadowMesh.rotation.x = -Math.PI / 2;

    this.root.add(this.request, this.trailMesh, this.shadowMesh);
    this.setTheme(theme);
  }

  setTheme(theme: Theme): void {
    const p = PALETTE[theme];
    this.detailColor.set(p.detail);
    this.signalColor.set(p.signal);
    this.edgeColor.set(p.edge);
    this.edgeAlpha = p.edgeAlpha;
    this.scene.environmentIntensity = p.environment;

    for (const layer of this.layers) {
      layer.glass.color.set(p.glass);
      layer.glass.userData['alpha'] = p.glassAlpha;
      this.rim.value = p.rimAlpha;
      layer.ring.color.set(p.edge);
      layer.ring.emissive.set(p.signal);
      layer.detail.emissive.set(p.signal);
    }
    this.requestCore.color.set(theme === 'dark' ? '#ffe9a8' : p.signal);
    this.trail.color.set(p.signal);
    this.halo.color.set(p.signal);
    // Additive light disappears on a pale background, so the light theme blends normally.
    this.halo.blending = theme === 'dark' ? AdditiveBlending : NormalBlending;
    this.halo.needsUpdate = true;
    this.shadow.color.set(p.shadow);
    this.shadow.opacity = p.shadowAlpha;
    this.shadowMesh.visible = p.shadowAlpha > 0;
  }

  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.renderer.setSize(width, height, false);
  }

  /** Pointer position from -1 to 1 on both axes. */
  point(x: number, y: number): void {
    this.pointer.targetX = x;
    this.pointer.targetY = y;
  }

  render(state: StackState, seconds: number, delta: number): void {
    const gap = MathUtils.lerp(CLOSED_GAP, OPEN_GAP, state.explode);
    const layerY = (index: number) => (1.5 - index) * gap;

    this.layers.forEach((layer, index) => {
      // The bottom layer lands first, like the stack is being built up.
      const start = (LAYERS - 1 - index) * 0.16;
      const landed = easeOutCubic(MathUtils.clamp((this.intro - start) / 0.52, 0, 1));
      layer.group.position.y = layerY(index) + (1 - landed) * 2.4;

      const active = landed * Math.max(0, 1 - Math.abs(state.request - index) * 1.6);
      layer.glass.opacity = landed * (layer.glass.userData['alpha'] + active * 0.14);
      layer.edge.opacity = landed * MathUtils.lerp(this.edgeAlpha, 1, active);
      layer.edge.color.copy(this.edgeColor).lerp(this.signalColor, active);
      // Closed, only the top layer shows its contents; the rest reads as clear glass.
      const shown = landed * (index === 0 ? 1 : state.explode);
      layer.detail.opacity = shown;
      layer.detail.color.copy(this.detailColor).lerp(this.signalColor, active);
      layer.detail.emissiveIntensity = active * 0.25;
      layer.ring.opacity = shown;
      layer.ring.emissiveIntensity = active * 1.4;
    });

    const top = layerY(-1);
    const y = layerY(state.request);
    const visible = MathUtils.smoothstep(this.intro, 0.75, 1);
    this.request.position.y = y;
    this.request.scale.setScalar(Math.max(0.001, visible * (1 + Math.sin(seconds * 3) * 0.06)));
    this.trailMesh.scale.y = Math.max(0.001, (top - y) * visible);
    this.trailMesh.position.y = (top + y) / 2;
    this.shadowMesh.position.y = layerY(LAYERS - 1) - 0.7;

    this.pointer.x = MathUtils.damp(this.pointer.x, this.pointer.targetX, 4, delta);
    this.pointer.y = MathUtils.damp(this.pointer.y, this.pointer.targetY, 4, delta);
    this.root.rotation.y = this.pointer.x * 0.22 + Math.sin(seconds * 0.35) * 0.06;
    this.root.rotation.x = this.pointer.y * 0.06;

    this.placeCamera(state, layerY(MathUtils.clamp(state.request, 0, LAYERS - 1)));
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.scene.environment?.dispose();
    this.scene.traverse((object) => {
      if (object instanceof Mesh || object instanceof LineLoop) object.geometry.dispose();
    });
    this.renderer.dispose();
  }

  private placeCamera(state: StackState, focusY: number): void {
    const wide = this.width >= 900;
    const aspect = this.width / this.height;
    const halfFov = Math.tan(MathUtils.degToRad(this.camera.fov / 2));

    // Keep the full slab in frame on narrow screens, and beside the text on wide ones.
    const usableWidth = wide ? aspect * 0.56 : aspect;
    const distance = Math.max(wide ? 13.6 : 15.5, 6.1 / (2 * halfFov * usableWidth));

    const targetY = focusY * state.follow * 0.86;
    this.camera.position.copy(VIEW_DIRECTION).multiplyScalar(distance);
    this.camera.position.y += targetY;
    this.camera.lookAt(0, targetY, 0);
    this.camera.aspect = aspect;

    const shiftX = wide ? -this.width * 0.22 : 0;
    const shiftY = wide ? 0 : this.height * 0.23;
    this.camera.setViewOffset(this.width, this.height, shiftX, shiftY, this.width, this.height);
  }

  private addLayer(slab: BufferGeometry, outline: BufferGeometry, detail: BufferGeometry): Layer {
    const glass = new MeshPhysicalMaterial({
      transparent: true,
      depthWrite: false,
      roughness: 0.16,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
    });
    glass.onBeforeCompile = (shader) => {
      shader.uniforms['uRim'] = this.rim;
      shader.fragmentShader = `uniform float uRim;\n${shader.fragmentShader}`.replace(
        '#include <opaque_fragment>',
        `float facing = abs(dot(normalize(normal), normalize(vViewPosition)));
        diffuseColor.a += uRim * opacity * 4.0 * pow(1.0 - facing, 2.5);
        #include <opaque_fragment>`,
      );
    };
    const edge = new LineBasicMaterial({ transparent: true });
    const detailMaterial = new MeshStandardMaterial({
      transparent: true,
      roughness: 0.32,
      metalness: 0.1,
    });
    const ring = new MeshStandardMaterial({ transparent: true, roughness: 0.3 });

    const topEdge = new LineLoop(outline, edge);
    topEdge.position.y = THICKNESS / 2;
    const bottomEdge = new LineLoop(outline, edge);
    bottomEdge.position.y = -THICKNESS / 2;

    const detailMesh = new Mesh(detail, detailMaterial);
    detailMesh.position.y = THICKNESS / 2;

    const via = new Mesh(new TorusGeometry(0.2, 0.022, 10, 40), ring);
    via.rotation.x = Math.PI / 2;
    via.position.y = THICKNESS / 2 + 0.02;

    const group = new Group();
    group.add(new Mesh(slab, glass), topEdge, bottomEdge, detailMesh, via);
    this.root.add(group);
    return { group, glass, edge, detail: detailMaterial, ring };
  }
}

/* ---- Geometry: each layer carries a small model of what lives there ---- */

function roundedRect(width: number, depth: number, radius: number): Shape {
  const x = width / 2;
  const y = depth / 2;
  const shape = new Shape();
  shape.moveTo(-x + radius, -y);
  shape.lineTo(x - radius, -y).quadraticCurveTo(x, -y, x, -y + radius);
  shape.lineTo(x, y - radius).quadraticCurveTo(x, y, x - radius, y);
  shape.lineTo(-x + radius, y).quadraticCurveTo(-x, y, -x, y - radius);
  shape.lineTo(-x, -y + radius).quadraticCurveTo(-x, -y, -x + radius, -y);
  return shape;
}

function slabGeometry(): BufferGeometry {
  const bevel = 0.03;
  const geometry = new ExtrudeGeometry(roundedRect(WIDTH - bevel * 2, DEPTH - bevel * 2, 0.26), {
    depth: THICKNESS - bevel * 2,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 4,
    curveSegments: 16,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.center();
  return geometry;
}

function outlineGeometry(): BufferGeometry {
  const geometry = new BufferGeometry().setFromPoints(
    roundedRect(WIDTH, DEPTH, 0.28).getPoints(16),
  );
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

/** A box resting on the slab, positioned by its centre. */
function block(x: number, z: number, width: number, depth: number, height = 0.05): BufferGeometry {
  return new BoxGeometry(width, height, depth).translate(x, height / 2, z);
}

function disc(x: number, z: number, radius: number, y: number, height: number): BufferGeometry {
  return new CylinderGeometry(radius, radius, height, 40).translate(x, y + height / 2, z);
}

/** Interface: a page with a header, a side menu, cards and a list. */
function screenDetail(): BufferGeometry {
  return mergeGeometries([
    block(0, -1.22, 3.8, 0.2),
    block(-1.62, 0.2, 0.56, 2.2),
    block(-0.72, -0.62, 0.8, 0.58, 0.1),
    block(0.32, -0.62, 0.8, 0.58, 0.1),
    block(1.38, -0.62, 0.8, 0.58, 0.1),
    ...[0.42, 0.72, 1.02, 1.28].map((z) => block(0.36, z, 2.96, 0.13, 0.035)),
  ]);
}

/** API: rows of endpoints, each with a lead running to the central route. */
function apiDetail(): BufferGeometry {
  const parts: BufferGeometry[] = [
    block(0, -0.62, 0.05, 0.75, 0.03),
    block(0, 0.62, 0.05, 0.75, 0.03),
  ];
  for (const z of [-1, 0, 1]) {
    parts.push(block(-1.02, z, 1.4, 0.04, 0.03), block(1.02, z, 1.4, 0.04, 0.03));
    for (const x of [-1.72, -1.02, 1.02, 1.72]) parts.push(block(x, z, 0.36, 0.36, 0.16));
  }
  parts.push(block(0, -1, 0.7, 0.04, 0.03), block(0, 1, 0.7, 0.04, 0.03));
  return mergeGeometries(parts);
}

/** Domain and data access: entities joined by their relationships. */
function entityDetail(): BufferGeometry {
  const entity = (x: number, z: number) => [
    block(x, z - 0.27, 0.98, 0.16, 0.14),
    block(x, z + 0.02, 0.98, 0.09, 0.06),
    block(x, z + 0.19, 0.98, 0.09, 0.06),
    block(x, z + 0.36, 0.98, 0.09, 0.06),
  ];
  return mergeGeometries([
    ...entity(-1.45, -0.82),
    ...entity(1.45, -0.82),
    ...entity(-1.45, 0.82),
    ...entity(1.45, 0.82),
    block(0, -0.82, 1.92, 0.04, 0.03),
    block(0, 0.82, 1.92, 0.04, 0.03),
    block(-1.45, 0, 0.04, 0.72, 0.03),
    block(1.45, 0, 0.04, 0.72, 0.03),
  ]);
}

/** Database: stacked discs beside table rows. */
function databaseDetail(): BufferGeometry {
  const cylinder = (x: number, z: number, count: number) =>
    Array.from({ length: count }, (_, i) => disc(x, z, 0.46, i * 0.17, 0.13));
  return mergeGeometries([
    ...cylinder(-1.42, -0.75, 4),
    ...cylinder(-1.42, 0.75, 3),
    ...[-1.05, -0.7, -0.35, 0, 0.35, 0.7, 1.05].map((z) =>
      block(1.3, z, 1.35, 0.16, z === -1.05 ? 0.1 : 0.04),
    ),
  ]);
}

function radialTexture(): CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d')!;
  const gradient = context.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2,
  );
  gradient.addColorStop(0, 'rgba(255,255,255,0.9)');
  gradient.addColorStop(0.3, 'rgba(255,255,255,0.32)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  return new CanvasTexture(canvas);
}

function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3;
}
