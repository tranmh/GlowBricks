/**
 * WebGL: what a scene consists of (World) and how it gets onto the screen or into a picture (Renderer).
 * Nothing here knows about builds, steps or stories; that is the job of stage.ts.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type { Vec3 } from '../engine/index.js';
import { Backdrop, FLOOR, KEY_DIRECTION, type Surroundings } from './backdrop.js';
import { brickMaterial, PieceSet, uniforms } from './pieces.js';

/**
 * Drawing quality, best first. A slow GPU is moved down the list, see checkSpeed. `?quality=0` in the
 * address keeps full quality however slow it is; 3 is the lowest.
 */
const QUALITY = [
  { pixels: 3_000_000, bloom: true, samples: 4, plainStuds: false },
  { pixels: 1_500_000, bloom: true, samples: 4, plainStuds: false },
  { pixels: 1_000_000, bloom: true, samples: 0, plainStuds: true },
  { pixels: 500_000, bloom: false, samples: 0, plainStuds: true },
] as const;
const MAX_PIXEL_RATIO = 2;
/** Typical time between two drawn frames, in seconds, above which the quality is reduced. */
const SLOW_FRAME = 1 / 42;
const FRAMES_PER_CHECK = 45;

const query = new URLSearchParams(location.search);

/** Seconds for glow effects. The time of day, so that pages next to each other pulse together. */
const effectTime = (): number => (Date.now() / 1000) % 1000;

/**
 * Colours stay as they are up to 0.8; what is brighter is pressed into the rest and only slightly whitened. The
 * tone mappings of three.js either darken the dark colours or wash out the bright ones.
 */
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  /* glsl */ `vec3 CustomToneMapping( vec3 color ) {
    color *= toneMappingExposure;
    float peak = max( color.r, max( color.g, color.b ) );
    if ( peak < 0.8 ) return color;
    float pressed = 1.0 - 0.04 / ( peak - 0.6 );
    float white = 1.0 - 1.0 / ( 0.07 * ( peak - pressed ) + 1.0 );
    return mix( color * pressed / peak, vec3( pressed ), white );
  }`,
);

// ---------------------------------------------------------------------------------------------
// World
// ---------------------------------------------------------------------------------------------

const material = brickMaterial();
const ghostMaterial = brickMaterial(true);

/** Bricks, a ghost, surroundings, lights and a camera. */
export class World {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(30, 1, 0.1, 1000);
  readonly pieces = new PieceSet(material);
  readonly ghost = new PieceSet(ghostMaterial, true);
  /** For handles, frames and other things that are not bricks. */
  readonly overlay = new THREE.Group();
  /** Moves clouds, snow and bubbles, in seconds. */
  clock = 0;
  /** Seconds for the glow effects; undefined = now. */
  time: number | undefined;
  /** Pulse, blink and flicker are at their brightest, whatever the time is. */
  lit = false;
  ghostFits = true;
  private readonly backdrop = new Backdrop();
  private readonly hemisphere = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
  private readonly key = new THREE.DirectionalLight(0xffffff, 1);
  /** Light from the side of the viewer, so that no face is black. */
  private readonly fill = new THREE.DirectionalLight(0xbfcaff, 1);
  private readonly spill = new THREE.PointLight(0xffffff, 0, 0, 1.6);
  private surroundings: Surroundings = 'studio';
  private light = 0.8;
  /** When the light on the ground may be worked out again: not more than a small part of the time goes into it. */
  private floorDue = 0;
  private readonly area = { x: -16, z: -16, size: 32 };

  constructor() {
    this.key.position.copy(KEY_DIRECTION).multiplyScalar(100);
    this.scene.add(this.backdrop.group, this.pieces.group, this.ghost.group, this.overlay);
    this.scene.add(this.hemisphere, this.key, this.fill, this.fill.target, this.spill);
    this.ghost.group.renderOrder = 5;
    this.applyLights();
  }

  get lights(): number {
    return this.light;
  }

  setSurroundings(id: Surroundings, lights: number): void {
    if (id === this.surroundings && lights === this.light) return;
    this.surroundings = id;
    this.light = lights;
    this.applyLights();
  }

  private applyLights(): void {
    const l = this.light;
    const look = this.backdrop.apply(this.surroundings, l, this.hemisphere, this.key);
    this.hemisphere.intensity = 1.0 * look.ambient * l;
    this.key.intensity = look.keyStrength * l;
    this.fill.intensity = 0.55 * l;
    this.scene.environmentIntensity = 0.38 * look.ambient * l + 0.01;
  }

  set grid(on: boolean) {
    this.backdrop.grid = on;
  }

  set groundVisible(on: boolean) {
    this.backdrop.groundVisible = on;
  }

  /** Tells where the light on the ground is needed: the lowest corner and the size of a square, in the scene. */
  setArea(x: number, z: number, size: number): void {
    if (this.area.x === x && this.area.z === z && this.area.size === size) return;
    Object.assign(this.area, { x, z, size });
    this.backdrop.setArea(x, z, size);
    this.pieces.lightChanged = true;
  }

  /** Before each picture. */
  prepare(height: number): void {
    this.pieces.flush();
    this.ghost.flush();
    // A picture may take its time.
    this.pieces.chooseDetail(this.camera, height, this.time !== undefined);
    // While something large moves, its light may lag behind. In a picture (which has a fixed time) it must not.
    const now = performance.now();
    if (this.pieces.lightChanged && (this.time !== undefined || now >= this.floorDue)) {
      this.pieces.lightChanged = false;
      this.updateFloor();
      this.floorDue = now + 8 * (performance.now() - now);
    }
    this.camera.updateMatrixWorld();
    // From the camera, a bit from the right.
    this.fill.position.set(0.5, 0.1, 1).applyQuaternion(this.camera.quaternion).multiplyScalar(50);
    this.backdrop.update(this.camera, this.clock);
    uniforms.uTime.value = this.time ?? effectTime();
    uniforms.uLit.value = this.lit ? 1 : 0;
    uniforms.uLights.value = this.light;
    uniforms.uFits.value = this.ghostFits ? 1 : 0;
  }

  /** Light and contact shadow that the bricks throw on the ground, and the lamp in the middle of the glow. */
  private updateFloor(): void {
    const { x: left, z: back, size } = this.area;
    const texel = FLOOR / size;
    cells.fill(0);
    let [r, g, b, weight, px, py, pz] = [0, 0, 0, 0, 0, 0, 0];
    this.pieces.forEachSlot((at, light, width, depth, height) => {
      const x0 = Math.max(0, Math.round((at[0] - width / 2 - left) * texel));
      const x1 = Math.min(FLOOR, Math.max(x0 + 1, Math.round((at[0] + width / 2 - left) * texel)));
      const z0 = Math.max(0, Math.round((at[2] - depth / 2 - back) * texel));
      const z1 = Math.min(FLOOR, Math.max(z0 + 1, Math.round((at[2] + depth / 2 - back) * texel)));
      const shadow = Math.exp(-at[1] * 0.9);
      const share = Math.exp(-(at[1] + height * 0.3) * 0.32) / (width * depth || 1);
      const strength = light[0] + light[1] + light[2];
      if (strength > 0) {
        r += light[0];
        g += light[1];
        b += light[2];
        weight += strength;
        px += at[0] * strength;
        py += (at[1] + height / 2) * strength;
        pz += at[2] * strength;
      }
      for (let z = z0; z < z1; z++) {
        for (let x = x0; x < x1; x++) {
          const i = (z * FLOOR + x) * 4;
          cells[i] += light[0] * share;
          cells[i + 1] += light[1] * share;
          cells[i + 2] += light[2] * share;
          cells[i + 3] = Math.max(cells[i + 3], shadow);
        }
      }
    });
    const reach = Math.max(1, Math.round(texel * 1.1));
    const near = Math.max(1, Math.round(texel * 0.28));
    for (let pass = 0; pass < 2; pass++) {
      for (let c = 0; c < 4; c++) {
        blur(c, c === 3 ? near : reach, 4, FLOOR * 4);
        blur(c, c === 3 ? near : reach, FLOOR * 4, 4);
      }
    }
    const bytes = this.backdrop.floorLight.image.data as Uint8Array;
    for (let i = 0; i < cells.length; i += 4) {
      // Compressed: square roots make the most of 8 bits.
      const peak = Math.max(cells[i], cells[i + 1], cells[i + 2]);
      const k = 1 / (1 + peak * 0.6);
      for (let c = 0; c < 3; c++) bytes[i + c] = 255 * Math.sqrt(Math.min(1, cells[i + c] * k * 0.6));
      bytes[i + 3] = 255 * Math.min(1, cells[i + 3]);
    }
    this.backdrop.floorLight.needsUpdate = true;

    if (weight > 0) {
      const peak = Math.max(r, g, b);
      this.spill.color.setRGB(r / peak, g / peak, b / peak, THREE.LinearSRGBColorSpace);
      this.spill.position.set(px / weight, py / weight + 0.3, pz / weight);
      this.spill.intensity = 7 * Math.sqrt(Math.min(60, peak));
    } else this.spill.intensity = 0;
  }
}

/** Scratch space for the floor: linear rgb and shadow. */
const cells = new Float32Array(FLOOR * FLOOR * 4);
const line = new Float32Array(FLOOR);

/** Box blur of one channel along lines whose elements are `step` apart and that start `next` apart. */
function blur(channel: number, radius: number, step: number, next: number): void {
  const n = 2 * radius + 1;
  for (let l = 0; l < FLOOR; l++) {
    const start = l * next + channel;
    let sum = 0;
    for (let i = 0; i < FLOOR; i++) line[i] = cells[start + i * step];
    for (let i = 0; i < radius; i++) sum += line[i];
    for (let i = 0; i < FLOOR; i++) {
      if (i + radius < FLOOR) sum += line[i + radius];
      if (i - radius - 1 >= 0) sum -= line[i - radius - 1];
      cells[start + i * step] = Math.max(0, sum / n);
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Renderer
// ---------------------------------------------------------------------------------------------

/** The passes from bricks to a picture with bloom. */
class Pipeline {
  readonly composer: EffectComposer;
  readonly bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.3, 0.2, 0.9);
  private readonly pass: RenderPass;

  constructor(renderer: THREE.WebGLRenderer, samples: number) {
    // Half floats keep what is brighter than white, which is what blooms.
    this.composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples }));
    this.composer.setPixelRatio(1);
    this.pass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
    this.composer.addPass(this.pass);
    this.composer.addPass(this.bloom);
    // Three.js goes by luminance, in which pure blue hardly counts: it would never bloom.
    const highPass = this.bloom.materialHighPassFilter;
    const byLuminance = 'luminance( texel.xyz )';
    if (!highPass.fragmentShader.includes(byLuminance)) console.warn('Bloom: this three.js version has another high-pass shader');
    highPass.fragmentShader = highPass.fragmentShader.replace(byLuminance, 'max( texel.r, max( texel.g, texel.b ) )');
  }

  setSamples(samples: number): void {
    for (const target of [this.composer.renderTarget1, this.composer.renderTarget2]) {
      if (target.samples === samples) continue;
      target.samples = samples;
      target.dispose();
    }
  }

  draw(world: World, height: number): void {
    world.prepare(height);
    this.pass.scene = world.scene;
    this.pass.camera = world.camera;
    // The blur is as wide as a number of pixels, so that small pictures get less of it.
    this.bloom.radius = THREE.MathUtils.clamp((height - 300) / 2000, 0, 0.35);
    this.bloom.strength = THREE.MathUtils.lerp(0.3, 0.2, world.lights) * THREE.MathUtils.clamp(height / 500, 0.5, 1);
    this.composer.render(0);
  }
}

export class Renderer {
  readonly canvas: HTMLCanvasElement;
  /** Called before each frame of the screen with the seconds since the last one. True = draw it again. */
  onFrame: (dt: number) => boolean = () => false;
  onResize: (aspect: number) => void = () => {};
  private readonly gl: THREE.WebGLRenderer;
  private readonly screen: Pipeline;
  private studio: Pipeline | null = null;
  private readonly output = new OutputPass();
  private readonly picture = new THREE.WebGLRenderTarget(1, 1);
  private readonly environment: THREE.Texture;
  private dirty = true;
  private lastTime = 0;

  private quality = 0;
  private previousQuality = 0;
  private qualityFixed = false;
  /** Typical frame time before the last reduction of the quality. */
  private slowTime = Infinity;
  private readonly frameTimes = new Float32Array(FRAMES_PER_CHECK);
  private frames = 0;
  private readonly readout = query.has('fps') ? new Readout() : null;
  private readonly pixels = new THREE.Vector2();
  private readonly details = () => `${this.pixels.x}×${this.pixels.y}, quality ${this.quality}, ${this.gl.info.render.calls} calls`;

  /** Throws if WebGL is not available. */
  constructor(
    readonly container: HTMLElement,
    private readonly world: World,
  ) {
    this.gl = new THREE.WebGLRenderer({ powerPreference: 'high-performance', antialias: false });
    this.gl.toneMapping = THREE.CustomToneMapping;
    this.gl.info.autoReset = false;
    this.canvas = this.gl.domElement;
    container.append(this.canvas);
    if (this.readout) container.append(this.readout.node);
    const quality = query.get('quality') ?? '';
    if (/^\d$/.test(quality) && Number(quality) < QUALITY.length) {
      this.quality = Number(quality);
      this.qualityFixed = true;
    }
    const generator = new THREE.PMREMGenerator(this.gl);
    this.environment = generator.fromScene(new RoomEnvironment(), 0.04).texture;
    generator.dispose();
    world.scene.environment = this.environment;

    this.screen = new Pipeline(this.gl, QUALITY[this.quality].samples);
    this.screen.composer.addPass(new OutputPass());

    new ResizeObserver(() => this.resize()).observe(container);
    this.watchPixelRatio();
    this.resize();
    this.gl.setAnimationLoop((time) => this.animate(time));
  }

  /** Something has changed: the next frame is drawn. */
  invalidate(): void {
    this.dirty = true;
  }

  private animate(time: number): void {
    const elapsed = (time - this.lastTime) / 1000;
    this.lastTime = time;
    const start = performance.now();
    const again = this.onFrame(Math.min(elapsed, 0.1));
    // Nothing is redrawn while neither the bricks nor the camera change.
    if (!again && !this.dirty) return;
    if (this.container.clientWidth === 0) return;
    // Before drawing: another quality empties the canvas, which would be seen until the next frame.
    this.checkSpeed(elapsed);
    this.dirty = false;
    this.gl.info.reset();
    this.screen.draw(this.world, this.container.clientHeight);
    this.readout?.add(elapsed, performance.now() - start, this.details);
  }

  /**
   * Draws a world into a picture of its own, at once and without touching the screen: works in a hidden
   * tab, too. The rows run from top to bottom.
   */
  picture8(world: World, width: number, height: number): ImageData {
    world.scene.environment = this.environment;
    if (!this.studio) {
      this.studio = new Pipeline(this.gl, 4);
      this.studio.composer.renderToScreen = false;
    }
    const { composer } = this.studio;
    composer.setSize(width, height);
    this.picture.setSize(width, height);
    world.camera.aspect = width / height;
    world.camera.updateProjectionMatrix();
    this.studio.draw(world, height);
    this.output.renderToScreen = false;
    this.output.render(this.gl, this.picture, composer.readBuffer, 0, false);
    const bytes = new Uint8Array(width * height * 4);
    this.gl.readRenderTargetPixels(this.picture, 0, 0, width, height, bytes);
    this.gl.setRenderTarget(null);
    const image = new ImageData(width, height);
    const row = width * 4;
    for (let y = 0; y < height; y++) image.data.set(bytes.subarray((height - 1 - y) * row, (height - y) * row), y * row);
    return image;
  }

  // -------------------------------------------------------------------------------------------
  // Quality and size
  // -------------------------------------------------------------------------------------------

  /** Reduces the quality step by step while drawing is slow, unless that turns out not to help. */
  private checkSpeed(elapsed: number): void {
    // After a pause (hidden tab, nothing to draw) the time says nothing.
    if (this.qualityFixed || elapsed > 1) return;
    this.frameTimes[this.frames++] = elapsed;
    if (this.frames < FRAMES_PER_CHECK) return;
    this.frames = 0;
    // The median ignores hiccups, such as the first frames while shaders are compiled.
    const typical = this.frameTimes.sort()[FRAMES_PER_CHECK >> 1];
    const lower = this.lowerQuality();
    if (typical > this.slowTime * 0.9) {
      // Something else sets the pace, such as a 30 Hz screen or a busy machine.
      this.quality = this.previousQuality;
      this.qualityFixed = true;
    } else if (typical > SLOW_FRAME && lower !== null) {
      this.slowTime = typical;
      this.previousQuality = this.quality;
      this.quality = lower;
    } else {
      this.slowTime = Infinity;
      return;
    }
    this.resize();
  }

  /** The next quality that makes a difference at the current size, if any. */
  private lowerQuality(): number | null {
    const now = QUALITY[this.quality];
    const ratio = this.pixelRatio(this.quality);
    for (let q = this.quality + 1; q < QUALITY.length; q++) {
      const { bloom, samples } = QUALITY[q];
      if (bloom !== now.bloom || samples !== now.samples || this.pixelRatio(q) < ratio) return q;
    }
    return null;
  }

  private pixelRatio(quality: number): number {
    const area = this.container.clientWidth * this.container.clientHeight;
    return Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO, Math.sqrt(QUALITY[quality].pixels / area));
  }

  resize(): void {
    const { clientWidth: width, clientHeight: height } = this.container;
    if (width === 0 || height === 0) return;
    const { bloom, samples, plainStuds } = QUALITY[this.quality];
    const ratio = this.pixelRatio(this.quality);
    this.gl.setPixelRatio(ratio);
    this.gl.setSize(width, height);
    this.screen.setSamples(samples);
    this.screen.composer.setPixelRatio(ratio);
    this.screen.composer.setSize(width, height);
    this.screen.bloom.enabled = bloom;
    this.world.pieces.setPlainStuds(plainStuds);
    this.gl.getDrawingBufferSize(this.pixels);
    this.world.camera.aspect = width / height;
    this.world.camera.updateProjectionMatrix();
    this.onResize(width / height);
    this.dirty = true;
  }

  /** The ratio changes without a resize when the window moves to another screen. */
  private watchPixelRatio(): void {
    matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener(
      'change',
      () => {
        this.resize();
        this.watchPixelRatio();
      },
      { once: true },
    );
  }
}

/** The part of a camera that follows from where it looks from. */
export function aim(camera: THREE.PerspectiveCamera, eye: Vec3, target: Vec3): void {
  camera.position.set(...eye);
  camera.up.set(0, 1, 0);
  // Straight down, "up" is the back of the build.
  if (Math.hypot(eye[0] - target[0], eye[2] - target[2]) < 1e-4) camera.up.set(0, 0, -1);
  camera.lookAt(...target);
  setDepth(camera, camera.position.distanceTo(focus.set(...target)));
}
const focus = new THREE.Vector3();

/** Fits the range of depths to the distance of what is looked at. */
export function setDepth(camera: THREE.PerspectiveCamera, distance: number): void {
  const near = Math.max(0.05, distance * 0.02);
  if (Math.abs(near - camera.near) < near * 0.05) return;
  camera.near = near;
  camera.far = distance * 12 + 500;
  camera.updateProjectionMatrix();
}

/** Frame rate for development, shown with `?fps` in the address. */
class Readout {
  readonly node = document.createElement('output');
  private frames = 0;
  private seconds = 0;
  private script = 0;

  constructor() {
    this.node.className = 'fps';
  }

  /** `elapsed` in seconds since the previous frame, `script` in ms spent in this one (without the GPU). */
  add(elapsed: number, script: number, details: () => string): void {
    if (elapsed > 1) return;
    this.frames++;
    this.seconds += elapsed;
    this.script += script;
    if (this.seconds < 1) return;
    const { frames, seconds } = this;
    this.node.textContent =
      `${(frames / seconds).toFixed(1)} fps, ${((1000 * seconds) / frames).toFixed(1)} ms, ` +
      `script ${(this.script / frames).toFixed(2)} ms, ${details()}`;
    this.frames = this.seconds = this.script = 0;
  }
}
