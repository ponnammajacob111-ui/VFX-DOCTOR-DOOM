import * as THREE from 'three';
import { createCity, Box } from './city';
import { createEnvironment } from './environment';
import { Input } from './input';
import { Player } from './player';

export class Game {
  readonly input: Input;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(65, 1, 0.1, 600);
  private player = new Player();
  private boxes: Box[];
  private env: ReturnType<typeof createEnvironment>;
  private playing = false;
  private last = 0;
  private time = 0;
  private frames = 0;
  private since = 0;

  constructor(private canvas: HTMLCanvasElement, private onFps: (n: number) => void) {
    const mobile = matchMedia('(pointer: coarse)').matches;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.25 : 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.input = new Input(canvas);
    this.env = createEnvironment(this.scene, mobile);
    this.boxes = createCity(this.scene);
    this.scene.add(this.player.body);
    addEventListener('resize', this.resize);
    this.resize();
    this.renderer.setAnimationLoop(this.tick);
  }

  play() { this.playing = true; }

  private resize = () => {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  private tick = (now: number) => {
    const raw = this.last ? (now - this.last) / 1000 : 0;
    const dt = Math.min(raw, 0.05);
    this.last = now; this.time += dt;
    this.frames++; this.since += raw;
    if (this.since >= 0.5) { this.onFps(Math.round(this.frames / this.since)); this.frames = 0; this.since = 0; }

    const p = this.player.body.position;
    if (this.playing) this.player.update(dt, this.input.axis(), this.input.yaw, this.boxes);
    const yaw = this.playing ? this.input.yaw : this.time * 0.08;
    const pitch = this.playing ? this.input.pitch : 0.4;
    const target = new THREE.Vector3(p.x, p.y + 1.7, p.z);
    const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    // pull the camera in before it enters a building or tree trunk
    const max = this.playing ? 7 : 16;
    let dist = 0.8;
    while (dist < max) {
      const q = target.clone().addScaledVector(dir, dist + 0.4);
      if (this.boxes.some(b => q.y < b.h && q.x > b.minX - 0.2 && q.x < b.maxX + 0.2 && q.z > b.minZ - 0.2 && q.z < b.maxZ + 0.2)) break;
      dist += 0.4;
    }
    this.camera.position.copy(target).addScaledVector(dir, dist);
    this.camera.lookAt(target);
    this.env(this.time, p);
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    this.renderer.setAnimationLoop(null);
    removeEventListener('resize', this.resize);
    this.input.dispose();
    this.renderer.dispose();
  }
}
