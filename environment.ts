import * as THREE from 'three';

export function createEnvironment(scene: THREE.Scene, mobile: boolean) {
  scene.fog = new THREE.Fog(0xb9cde0, 70, 320);
  const sunDir = new THREE.Vector3(0.5, 0.75, 0.35).normalize();

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(450, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { time: { value: 0 }, sunDir: { value: sunDir } },
      vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `
        uniform float time; uniform vec3 sunDir; varying vec3 d;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+1.),f.x), f.y); }
        void main(){
          vec3 v=normalize(d);
          vec3 c=mix(vec3(.73,.81,.88), vec3(.18,.42,.78), pow(max(v.y,0.),.6));
          vec2 p=v.xz/(v.y+.15)*2.+time*.008;
          float f=n(p)*.55+n(p*2.3)*.28+n(p*5.1)*.17;
          c=mix(c, vec3(1.), smoothstep(.5,.8,f)*smoothstep(.02,.25,v.y));
          c+=vec3(1.,.85,.6)*pow(max(dot(v,sunDir),0.),600.);
          gl_FragColor=vec4(c,1.);
        }`,
    }),
  );
  scene.add(sky);
  scene.add(new THREE.HemisphereLight(0xcfe4ff, 0x59524a, 1.4));

  const sun = new THREE.DirectionalLight(0xffedd0, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, far: 250 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);

  return (time: number, focus: THREE.Vector3) => {
    sky.material.uniforms.time.value = time;
    sky.position.copy(focus);
    sun.target.position.copy(focus);
    sun.position.copy(focus).addScaledVector(sunDir, 110);
  };
}
