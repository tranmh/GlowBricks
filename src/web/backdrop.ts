/** What is around the bricks: the sky and the ground of each backdrop, both worked out in shaders. */
import * as THREE from 'three';
import type { BackdropId } from '../engine/index.js';
import { toLinear } from './geometry.js';

/** `studio` is the dark room of the editors and galleries; stories cannot choose it. */
export type Surroundings = BackdropId | 'studio';

interface Look {
  /** Number in the shaders. */
  kind: number;
  top: string;
  horizon: string;
  /** Two tones of the ground. */
  ground: [string, string];
  /** Light from the sky, from the ground and from the lamp or the sun. */
  sky: string;
  bounce: string;
  key: string;
  keyStrength: number;
  /** How strong the sky and the reflections are. */
  ambient: number;
}

export const LOOKS: Readonly<Record<Surroundings, Look>> = {
  studio: { kind: 0, top: '#141030', horizon: '#3b2f78', ground: ['#3a3275', '#413880'], sky: '#cfd4ff', bounce: '#3a3260', key: '#fff4e6', keyStrength: 2.0, ambient: 0.9 },
  night: { kind: 1, top: '#050a22', horizon: '#24387a', ground: ['#152149', '#1a2a5a'], sky: '#a9bcff', bounce: '#24346e', key: '#cfdcff', keyStrength: 1.7, ambient: 0.85 },
  space: { kind: 2, top: '#020208', horizon: '#160f33', ground: ['#3a3947', '#4a4859'], sky: '#b9b6e6', bounce: '#3c3658', key: '#ffffff', keyStrength: 2.2, ambient: 0.65 },
  day: { kind: 3, top: '#2f86e0', horizon: '#a9d8f7', ground: ['#c9b48b', '#d6c39c'], sky: '#dcefff', bounce: '#a08c68', key: '#fff3da', keyStrength: 2.3, ambient: 1.0 },
  sunset: { kind: 4, top: '#3a2470', horizon: '#ff8a4c', ground: ['#6a4a63', '#7d566a'], sky: '#e6b8dc', bounce: '#7a4048', key: '#ffb070', keyStrength: 2.3, ambient: 0.85 },
  underwater: { kind: 5, top: '#0b6fa8', horizon: '#0a3f6e', ground: ['#8a8f76', '#9c9f82'], sky: '#8fe3ff', bounce: '#2f6d78', key: '#bff4ff', keyStrength: 1.7, ambient: 0.9 },
  cave: { kind: 6, top: '#0d0a10', horizon: '#33272f', ground: ['#3b3036', '#493b41'], sky: '#d8c0b4', bounce: '#4a3a40', key: '#ffdcb8', keyStrength: 1.7, ambient: 0.7 },
  snow: { kind: 7, top: '#5b86b8', horizon: '#c3d6ea', ground: ['#c5d3e6', '#d3deed'], sky: '#e4efff', bounce: '#9fb4d0', key: '#fff6ea', keyStrength: 1.8, ambient: 0.95 },
  meadow: { kind: 8, top: '#3d97e8', horizon: '#c4e8f2', ground: ['#4f9a3c', '#62ad47'], sky: '#e2f4ff', bounce: '#5c8a48', key: '#fff2d0', keyStrength: 2.3, ambient: 1.0 },
};

/** Direction towards the lamp or the sun. */
export const KEY_DIRECTION = new THREE.Vector3(-0.55, 0.85, 0.6).normalize();

const NOISE = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float hash3(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.3) * 0.3 + noise(p * 4.3 + 3.1) * 0.15; }`;

const SKY_FRAGMENT = /* glsl */ `
  varying vec2 vPos;
  uniform mat4 uRay;
  uniform int uKind;
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform float uLights;
  uniform float uClock;
  uniform float uAspect;
  ${NOISE}
  float hills(float a, float seed, float size) {
    return size * (0.5 + 0.28 * sin(a * 3.0 + seed) + 0.16 * sin(a * 7.0 + seed * 2.3) + 0.06 * sin(a * 17.0 + seed));
  }
  void main() {
    vec4 far = uRay * vec4(vPos, 1.0, 1.0);
    vec3 dir = normalize(far.xyz);
    float up = dir.y;
    float around = atan(dir.x, -dir.z);
    float day = mix(0.1, 1.0, uLights);
    // Space has no horizon.
    vec3 c = mix(uHorizon, uTop, pow(smoothstep(-0.02, 0.75, uKind == 2 ? abs(up) : up), 0.6)) * day;

    if (uKind <= 2) {
      // Stars, which stay where they are when the camera turns.
      vec3 p = dir * (uKind == 2 ? 70.0 : 55.0);
      vec3 cell = floor(p);
      float h = hash3(cell);
      vec3 off = fract(p) - 0.5;
      float limit = uKind == 0 ? 0.985 : uKind == 1 ? 0.94 : 0.92;
      float star = step(limit, h) * smoothstep(0.2, 0.0, length(off)) * (uKind == 2 ? 1.0 : smoothstep(0.0, 0.05, up));
      float strength = fract(h * 977.0);
      c += star * strength * mix(vec3(0.6, 0.75, 1.0), vec3(1.0, 0.9, 0.7), fract(h * 331.0)) * (uKind == 0 ? 0.35 : 0.8);
      if (uKind == 1) {
        float moon = length(dir - normalize(vec3(0.42, 0.24, -0.8)));
        c += vec3(0.95, 0.93, 0.8) * (smoothstep(0.066, 0.06, moon) * 0.75 + 0.05 * exp(-moon * 9.0));
      }
      if (uKind == 2) {
        float band = exp(-pow(dot(dir, normalize(vec3(0.4, 0.75, 0.5))) * 3.0, 2.0));
        float dust = fbm(dir.xy * 5.0 + dir.z * 3.0);
        c += band * dust * mix(vec3(0.10, 0.04, 0.20), vec3(0.03, 0.10, 0.20), noise(dir.xz * 4.0));
        vec3 centre = normalize(vec3(-0.55, 0.2, -0.8));
        float d = length(dir - centre);
        float disc = smoothstep(0.142, 0.138, d);
        float shade = clamp(dot(normalize(dir - centre + dir * 0.06), normalize(vec3(-0.6, 0.6, 0.2))) * 0.6 + 0.5, 0.04, 1.0);
        c = mix(c, mix(vec3(0.55, 0.22, 0.12), vec3(0.75, 0.42, 0.2), noise(vec2(3.0, dir.y * 38.0))) * shade * 0.7, disc);
      }
    } else if (uKind == 3 || uKind == 8 || uKind == 7) {
      float cloud = smoothstep(0.52, 0.8, fbm(dir.xz / max(0.06, up + 0.12) * 1.1 + uClock * 0.02)) * smoothstep(0.02, 0.25, up);
      c = mix(c, vec3(0.82, 0.86, 0.9) * day, cloud * (uKind == 7 ? 0.35 : 0.75));
      vec3 back = uKind == 7 ? vec3(0.42, 0.52, 0.66) : uKind == 8 ? vec3(0.12, 0.34, 0.16) : vec3(0.28, 0.42, 0.52);
      vec3 front = uKind == 7 ? vec3(0.60, 0.69, 0.80) : uKind == 8 ? vec3(0.13, 0.36, 0.09) : vec3(0.33, 0.45, 0.40);
      float soft = 0.004;
      c = mix(c, back * day, smoothstep(soft, -soft, up - hills(around, 1.0, 0.085)));
      c = mix(c, front * day, smoothstep(soft, -soft, up - hills(around + 2.0, 4.0, 0.04)));
    } else if (uKind == 4) {
      vec3 sun = normalize(vec3(0.25, 0.09, -1.0));
      float d = length(dir - sun);
      c += vec3(1.0, 0.42, 0.10) * 0.55 * exp(-d * 3.2) * day;
      c = mix(c, vec3(0.88, 0.66, 0.30) * mix(0.35, 1.0, uLights), smoothstep(0.105, 0.098, d));
      float streak = smoothstep(0.55, 0.75, fbm(vec2(around * 2.0, up * 26.0))) * smoothstep(0.02, 0.1, up) * smoothstep(0.6, 0.2, up);
      c = mix(c, vec3(0.80, 0.26, 0.22) * day, streak * 0.45);
      c = mix(c, vec3(0.13, 0.05, 0.12) * day, smoothstep(0.004, -0.004, up - hills(around, 2.0, 0.045)));
    } else if (uKind == 5) {
      float rays = pow(noise(vec2(around * 9.0 + up * 2.0, uClock * 0.15)), 3.0) * smoothstep(-0.05, 0.6, up);
      c += vec3(0.25, 0.65, 0.7) * rays * 0.6 * day;
      // Bubbles in columns.
      vec2 q = vec2(around * 7.0, up * 7.0 - uClock * 0.5);
      q.y += hash(vec2(floor(q.x), 1.0)) * 9.0;
      vec2 id = floor(q);
      vec2 f = fract(q) - 0.5 - (vec2(hash(id), hash(id + 5.0)) - 0.5) * 0.6;
      float size = 0.04 + 0.07 * hash(id + 9.0);
      float r = length(f);
      float on = step(0.6, hash(id + 2.0)) * smoothstep(0.0, 0.1, up);
      c += vec3(0.5, 0.8, 0.9) * day * on * (smoothstep(0.03, 0.0, abs(r - size)) * 0.3 + smoothstep(size, 0.0, r) * 0.06);
    } else if (uKind == 6) {
      float rock = fbm(vec2(around * 5.0, up * 6.0));
      c *= 0.55 + rock * 0.9;
      // Stalactites, two rows.
      for (int i = 0; i < 2; i++) {
        float k = float(i);
        float x = around * (6.0 + 4.0 * k) + k * 3.0;
        float column = floor(x);
        float w = abs(fract(x) - 0.5) * 2.0;
        float tip = (0.44 - 0.10 * k) - 0.30 * hash(vec2(column, k)) * (1.0 - w);
        c = mix(c, vec3(0.055 - 0.02 * k, 0.040 - 0.014 * k, 0.050 - 0.016 * k) * (0.4 + day), smoothstep(tip - 0.006, tip + 0.006, up));
      }
      vec2 g = vec2(around * 11.0, up * 14.0);
      float h = hash(floor(g));
      vec2 middle = 0.3 + 0.4 * vec2(hash(floor(g) + 3.0), hash(floor(g) + 8.0));
      float crystal = step(0.9, h) * smoothstep(0.08 + 0.16 * fract(h * 77.0), 0.0, abs(fract(g.x) - middle.x) * 1.4 + abs(fract(g.y) - middle.y) * 0.8) * smoothstep(0.03, 0.08, up) * smoothstep(0.34, 0.26, up);
      c += crystal * mix(vec3(0.05, 0.65, 0.60), vec3(0.50, 0.15, 0.75), step(0.95, h)) * 0.7;
    }
    if (uKind == 7) {
      for (int i = 0; i < 3; i++) {
        float k = 14.0 + 9.0 * float(i);
        vec2 q = vec2(vPos.x * uAspect, vPos.y) * k * 0.5;
        q += vec2(sin(uClock * 0.6 + float(i)) * 0.6, uClock * (1.6 + 0.4 * float(i)));
        vec2 id = floor(q);
        vec2 f = fract(q) - 0.5 - (vec2(hash(id), hash(id + 3.0)) - 0.5) * 0.7;
        c = mix(c, vec3(0.86) * day, smoothstep(0.10, 0.02, length(f)) * step(0.72, hash(id + 6.0)) * 0.8);
      }
    }
    // Below what blooms. Dithering hides the banding of dark gradients.
    gl_FragColor = vec4(min(c, 0.84) + (hash(gl_FragCoord.xy) - 0.5) * 0.004 * max(0.1, c.b), 1.0);
  }`;

const GROUND_VERTEX = /* glsl */ `
  varying vec2 vAt;
  void main() {
    vec4 p = modelMatrix * vec4(position, 1.0);
    vAt = p.xz;
    gl_Position = projectionMatrix * viewMatrix * p;
  }`;

const GROUND_FRAGMENT = /* glsl */ `
  varying vec2 vAt;
  uniform int uKind;
  uniform vec3 uGroundA;
  uniform vec3 uGroundB;
  uniform vec3 uAmbient;
  uniform float uLights;
  uniform float uClock;
  uniform float uGrid;
  uniform sampler2D uFloor;
  /** Lowest corner and size of what the texture covers. */
  uniform vec3 uArea;
  uniform vec2 uMiddle;
  uniform float uReach;
  ${NOISE}
  /** Distance to the edge of a regular hexagon with flats to the front and back. */
  float hexagon(vec2 p) { p = abs(p); return max(p.y, p.x * 0.8660 + p.y * 0.5); }
  void main() {
    float n = fbm(vAt * (uKind == 8 ? 1.7 : 0.45));
    vec3 base = mix(uGroundA, uGroundB, smoothstep(0.3, 0.7, n));
    if (uKind == 8) base *= 0.8 + 0.4 * noise(vAt * 9.0);
    if (uKind == 7) base += step(0.985, hash(floor(vAt * 9.0))) * 0.06;
    if (uKind == 2 || uKind == 6) {
      float pit = noise(vAt * 0.7 + 20.0);
      base *= 0.8 + 0.35 * smoothstep(0.18, 0.3, pit);
    }
    vec3 light = uAmbient;
    if (uKind == 5) {
      vec2 q = vAt * 0.55;
      float a = noise(q + uClock * 0.25), b = noise(q * 1.3 - uClock * 0.2 + 5.0);
      light *= 0.85 + 0.7 * pow(1.0 - abs(a - b), 7.0);
    }

    vec2 uv = (vAt - uArea.xy) / uArea.z;
    vec4 floorAt = texture2D(uFloor, uv);
    // Nothing is known outside the texture.
    vec2 edge = smoothstep(0.0, 0.06, uv) * smoothstep(1.0, 0.94, uv);
    floorAt *= edge.x * edge.y;
    vec3 glow = floorAt.rgb * floorAt.rgb * 4.0;
    vec3 c = base * light * (1.0 - 0.62 * floorAt.a);
    // Some of the light shows even on dark ground, or a glowing model would float in the dark.
    c += glow * (base * 1.1 + 0.05) * mix(1.0, 0.55, uLights);

    float soft = max(fwidth(vAt.x), fwidth(vAt.y));
    if (uGrid > 0.0) {
      vec2 cell = abs(fract(vAt) - 0.5);
      float line = smoothstep(0.5 - 0.02 - soft, 0.5, max(cell.x, cell.y));
      float hexa = hexagon(fract(vAt) - 0.5);
      float stud = smoothstep(0.035 + soft, 0.0, abs(hexa - 0.27));
      float clear = 1.0 - smoothstep(0.03, 0.14, soft);
      c += (vec3(0.30, 0.32, 0.55) * line * 0.13 + vec3(0.32, 0.36, 0.62) * stud * 0.075) * clear * uGrid * mix(0.25, 1.0, uLights);
    }
    float d = length(vAt - uMiddle);
    float a = uKind == 2 ? 1.0 - smoothstep(uReach * 0.94, uReach, d + n * 2.0) : 1.0 - smoothstep(uReach * 0.35, uReach, d);
    gl_FragColor = vec4(min(c, 0.84), a);
  }`;

const color = (hex: string) => new THREE.Color().setRGB(...toLinear(hex), THREE.LinearSRGBColorSpace);

/** Texels along each side of the light on the ground. */
export const FLOOR = 128;

export class Backdrop {
  readonly group = new THREE.Group();
  readonly floorLight = new THREE.DataTexture(new Uint8Array(FLOOR * FLOOR * 4), FLOOR, FLOOR);
  private readonly uniforms = {
    uKind: { value: 0 },
    uTop: { value: new THREE.Color() },
    uHorizon: { value: new THREE.Color() },
    uGroundA: { value: new THREE.Color() },
    uGroundB: { value: new THREE.Color() },
    uAmbient: { value: new THREE.Color() },
    uLights: { value: 1 },
    uClock: { value: 0 },
    uGrid: { value: 0 },
    uAspect: { value: 1 },
    uRay: { value: new THREE.Matrix4() },
    uFloor: { value: this.floorLight },
    uArea: { value: new THREE.Vector3(-16, -16, 32) },
    uMiddle: { value: new THREE.Vector2() },
    uReach: { value: 80 },
  };
  private readonly ground: THREE.Mesh;
  private shown: Surroundings | null = null;
  private size = 32;
  private readonly keyColor = new THREE.Color();
  private readonly skyColor = new THREE.Color();
  private readonly turn = new THREE.Matrix4();

  constructor() {
    this.floorLight.minFilter = this.floorLight.magFilter = THREE.LinearFilter;
    this.floorLight.needsUpdate = true;
    const triangle = new THREE.BufferGeometry();
    triangle.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const sky = new THREE.Mesh(
      triangle,
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: 'varying vec2 vPos; void main() { vPos = position.xy; gl_Position = vec4(position.xy, 1.0, 1.0); }',
        fragmentShader: SKY_FRAGMENT,
        depthTest: false,
        depthWrite: false,
      }),
    );
    sky.frustumCulled = false;
    sky.renderOrder = -10;
    this.ground = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: GROUND_VERTEX,
        fragmentShader: GROUND_FRAGMENT,
        transparent: true,
        depthWrite: false,
      }),
    );
    this.ground.frustumCulled = false;
    // Transparent things are drawn after the bricks; the depth test keeps it behind them.
    this.ground.renderOrder = -1;
    this.group.add(sky, this.ground);
  }

  /** Lights of the scene that belong to the backdrop. */
  apply(id: Surroundings, lights: number, hemisphere: THREE.HemisphereLight, key: THREE.DirectionalLight): Look {
    const look = LOOKS[id];
    const u = this.uniforms;
    if (this.shown !== id) {
      this.shown = id;
      u.uKind.value = look.kind;
      u.uTop.value.copy(color(look.top));
      u.uHorizon.value.copy(color(look.horizon));
      u.uGroundA.value.copy(color(look.ground[0]));
      u.uGroundB.value.copy(color(look.ground[1]));
      hemisphere.color.copy(this.skyColor.copy(color(look.sky)));
      hemisphere.groundColor.copy(color(look.bounce));
      key.color.copy(this.keyColor.copy(color(look.key)));
      this.reach();
    }
    u.uLights.value = lights;
    // What a flat white surface gets from both.
    u.uAmbient.value
      .copy(this.keyColor)
      .multiplyScalar((look.keyStrength * KEY_DIRECTION.y) / Math.PI)
      .add(this.keyColor.clone().copy(this.skyColor).multiplyScalar(0.35 * look.ambient))
      .multiplyScalar(lights * 1.15);
    return look;
  }

  /** Before each picture. `clock` moves clouds, snow and bubbles. */
  update(camera: THREE.PerspectiveCamera, clock: number): void {
    const u = this.uniforms;
    u.uClock.value = clock;
    u.uAspect.value = camera.aspect;
    this.turn.extractRotation(camera.matrixWorld);
    u.uRay.value.copy(this.turn).multiply(camera.projectionMatrixInverse);
  }

  set grid(on: boolean) {
    this.uniforms.uGrid.value = on ? 1 : 0;
  }

  set groundVisible(on: boolean) {
    this.ground.visible = on;
  }

  /** The square that the floor texture covers, in scene coordinates. */
  setArea(x: number, z: number, size: number): void {
    const u = this.uniforms;
    u.uArea.value.set(x, z, size);
    this.size = size;
    this.reach();
    u.uMiddle.value.set(x + size / 2, z + size / 2);
    this.ground.position.set(x + size / 2, 0, z + size / 2);
  }

  /** How far the ground goes. In space it is a small moon, with stars around it. */
  private reach(): void {
    const reach = this.shown === 'space' ? this.size * 0.85 : Math.max(70, this.size * 2.2);
    this.uniforms.uReach.value = reach;
    this.ground.scale.set(reach, 1, reach);
  }
}
