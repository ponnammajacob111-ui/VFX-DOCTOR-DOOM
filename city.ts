import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface Box { minX: number; maxX: number; minZ: number; maxZ: number; h: number }
const PITCH = 54, BLOCK = 40, N = 5;
export const HALF = (N * PITCH + 14) / 2;

// seeded random, so the city is the same on every load
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function facade(wall: string, glass: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = wall; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    g.fillStyle = glass; g.fillRect(x * 32 + 3, y * 32 + 5, 26, 22);
    g.fillStyle = `rgba(220,240,255,${rand() * 0.45})`; g.fillRect(x * 32 + 3, y * 32 + 5, 26, 22);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function createCity(scene: THREE.Scene) {
  const boxes: Box[] = [];
  const std = (color: number, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness });
  const dummy = new THREE.Object3D();
  const instances = (geo: THREE.BufferGeometry, mat: THREE.Material, list: number[][], shadow = true) => {
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach(([x, y, z, ry = 0, s = 1], i) => {
      dummy.position.set(x, y, z); dummy.rotation.y = ry; dummy.scale.setScalar(s);
      dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix);
    });
    m.castShadow = shadow; m.receiveShadow = true;
    m.computeBoundingSphere();
    scene.add(m);
  };

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, HALF * 2), std(0x34373c));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  scene.add(ground);

  const styles = [['#8b99a8', '#24486b'], ['#c9bca6', '#374550'], ['#59636e', '#1d6470'], ['#9a6253', '#2b3340']];
  const facades: THREE.BufferGeometry[][] = styles.map(() => []);
  const roofs: THREE.BufferGeometry[] = [];

  const tower = (x: number, z: number, w: number, d: number, h: number, base: number, style: number) => {
    const g = new THREE.BoxGeometry(w, h, d);
    const uv = g.attributes.uv, p = g.attributes.position, n = g.attributes.normal;
    // windows keep a constant real size (one tile = 12 m); roofs sample plain wall
    for (let i = 0; i < uv.count; i++) {
      if (n.getY(i)) uv.setXY(i, 0, 0);
      else uv.setXY(i, (n.getX(i) ? p.getZ(i) + d / 2 : p.getX(i) + w / 2) / 12, (p.getY(i) + h / 2) / 12);
    }
    g.translate(x, base + h / 2, z);
    facades[style].push(g);
    roofs.push(new THREE.BoxGeometry(w + 0.5, 0.6, d + 0.5).translate(x, base + h, z));
    roofs.push(new THREE.BoxGeometry(w * 0.3, 1.6, d * 0.3).translate(x, base + h + 1, z));
  };

  const walks: number[][] = [], dashes: number[][] = [], zebra: number[][] = [];
  const poles: number[][] = [], lamps: number[][] = [], trunks: number[][] = [], leaves: number[][] = [];
  const tree = (x: number, z: number) => {
    const s = 0.85 + rand() * 0.4;
    trunks.push([x, 1.4 * s, z, 0, s]); leaves.push([x, 3.6 * s, z, rand() * 6, s]);
    boxes.push({ minX: x - 0.3, maxX: x + 0.3, minZ: z - 0.3, maxZ: z + 0.3, h: 3 });
  };

  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const cx = (i - 2) * PITCH, cz = (j - 2) * PITCH;
    walks.push([cx, 0.06, cz]);
    for (let t = -12; t <= 12; t += 12) {
      tree(cx + t, cz - 18); tree(cx + t, cz + 18);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      poles.push([cx + sx * 19, 2.8, cz + sz * 8]);
      lamps.push([cx + sx * 19, 5.7, cz + sz * 8]);
      if (i === 2 && j === 2) { tree(cx + sx * 9, cz + sz * 9); continue; } // spawn plaza
      const x = cx + sx * 7.8, z = cz + sz * 7.8;
      const w = 10 + rand() * 3, d = 10 + rand() * 3;
      const h = 14 + rand() * rand() * 65, style = Math.floor(rand() * 4);
      tower(x, z, w, d, h, 0, style);
      if (h > 40) tower(x, z, w * 0.65, d * 0.65, h * 0.3, h, style); // setback crown
      boxes.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, h: h * (h > 40 ? 1.3 : 1) });
    }
  }

  // lane dashes and crosswalks
  for (let r = 0; r <= N; r++) {
    const road = (r - N / 2) * PITCH;
    for (let b = 0; b < N; b++) {
      const c = (b - 2) * PITCH;
      for (let t = -14; t <= 14; t += 7) {
        dashes.push([road, 0.02, c + t], [c + t, 0.02, road, Math.PI / 2]);
      }
      for (let s = -5; s <= 5; s += 2) for (const e of [-22, 22]) {
        zebra.push([road + s, 0.03, c + e], [c + e, 0.03, road + s, Math.PI / 2]);
      }
    }
  }

  styles.forEach(([wall, glass], i) => {
    const m = new THREE.Mesh(mergeGeometries(facades[i]),
      new THREE.MeshStandardMaterial({ map: facade(wall, glass), roughness: 0.4, metalness: 0.2 }));
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  });
  const roof = new THREE.Mesh(mergeGeometries(roofs), std(0x7d828a));
  roof.castShadow = true;
  scene.add(roof);

  instances(new THREE.BoxGeometry(BLOCK, 0.12, BLOCK), std(0xa9a49c), walks, false);
  instances(new THREE.BoxGeometry(0.25, 0.02, 3), std(0xf2c14e), dashes, false);
  instances(new THREE.BoxGeometry(1, 0.02, 3.2), std(0xe8e8e4), zebra, false);
  instances(new THREE.CylinderGeometry(0.1, 0.16, 5.6, 6), std(0x2b2f36), poles);
  instances(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff1b8 }), lamps, false);
  instances(new THREE.CylinderGeometry(0.18, 0.28, 2.8, 6), std(0x6b4a32), trunks);
  instances(new THREE.IcosahedronGeometry(1.8, 1), new THREE.MeshStandardMaterial({ color: 0x3f7d42, flatShading: true }), leaves);
  return boxes;
}
