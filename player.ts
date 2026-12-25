import * as THREE from 'three';
import { Box, HALF } from './city';

const RADIUS = 0.45, SPEED = 6;

export class Player {
  readonly body = new THREE.Group();
  private limbs: THREE.Mesh[] = [];
  private phase = 0;

  constructor() {
    const mat = (color: number) => new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
    const suit = mat(0x1e3a8a), red = mat(0xd93a2b), gold = mat(0xffc83d);
    const part = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z = 0) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      mesh.position.set(x, y, z); mesh.castShadow = true; this.body.add(mesh);
      return mesh;
    };
    part(0.7, 0.75, 0.38, suit, 0, 1.3);
    part(0.4, 0.4, 0.4, mat(0xc68a65), 0, 1.92);
    part(0.3, 0.2, 0.03, gold, 0, 1.43, 0.2);
    part(0.72, 1.1, 0.06, red, 0, 1.12, -0.25); // cape
    for (const [x, y, w, m] of [[-0.18, 0.92, 0.26, suit], [0.18, 0.92, 0.26, suit], [-0.47, 1.65, 0.2, red], [0.47, 1.65, 0.2, red]] as const) {
      const limb = part(w, 0.85, w, m, x, y);
      limb.geometry.translate(0, -0.45, 0); // swing from hip or shoulder
      this.limbs.push(limb);
    }
    this.body.position.set(0, 0.12, 0);
    this.body.rotation.y = Math.PI;
  }

  update(dt: number, axis: { x: number; y: number }, yaw: number, boxes: Box[]) {
    const p = this.body.position;
    const dx = -Math.sin(yaw) * axis.y + Math.cos(yaw) * axis.x;
    const dz = -Math.cos(yaw) * axis.y - Math.sin(yaw) * axis.x;
    const amount = Math.hypot(dx, dz);
    const blocked = (x: number, z: number) => Math.abs(x) > HALF - 1 || Math.abs(z) > HALF - 1 ||
      boxes.some(b => x > b.minX - RADIUS && x < b.maxX + RADIUS && z > b.minZ - RADIUS && z < b.maxZ + RADIUS);
    // each axis on its own, so the hero slides along walls
    const nx = p.x + dx * SPEED * dt, nz = p.z + dz * SPEED * dt;
    if (!blocked(nx, p.z)) p.x = nx;
    if (!blocked(p.x, nz)) p.z = nz;
    if (amount > 0.05) {
      const diff = Math.atan2(dx, dz) - this.body.rotation.y;
      this.body.rotation.y += Math.atan2(Math.sin(diff), Math.cos(diff)) * Math.min(1, dt * 12);
      this.phase += dt * 10 * amount;
    }
    const swing = Math.sin(this.phase) * 0.7 * Math.min(1, amount);
    this.limbs.forEach((l, i) => (l.rotation.x = i === 0 || i === 3 ? swing : -swing));
  }
}
