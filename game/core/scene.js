/* BASIC-STRIKE · Sahne
   Çizici (renderer), kamera, gökyüzü, güneş ışığı, gölge ve havadaki toz. */
'use strict';

var renderer = new THREE.WebGLRenderer({ antialias: window.videoAa !== false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('app').appendChild(renderer.domElement);

var scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xd9c9a4, 55, 235);

var camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, 900);
camera.rotation.order = 'YXZ';
scene.add(camera);

// gökyüzü (basit gradyan shader)
var skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: {
    cTop: { value: new THREE.Color(0x4a7db5) },
    cMid: { value: new THREE.Color(0xbcd2e6) },
    cBot: { value: new THREE.Color(0xe6d7b6) }
  },
  vertexShader: 'varying float vh; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vh = normalize(wp.xyz).y; gl_Position = projectionMatrix * viewMatrix * wp; }',
  fragmentShader: 'uniform vec3 cTop; uniform vec3 cMid; uniform vec3 cBot; varying float vh; void main(){ vec3 c = vh > 0.10 ? mix(cMid, cTop, smoothstep(0.10, 0.7, vh)) : mix(cBot, cMid, smoothstep(-0.1, 0.10, vh)); gl_FragColor = vec4(c, 1.0); }'
});
var sky = new THREE.Mesh(new THREE.SphereGeometry(600, 24, 16), skyMat);
sky.userData.noHit = true;
scene.add(sky);

// ışıklar
var hemi = new THREE.HemisphereLight(0xcfe0f5, 0x8a7550, 0.75);
scene.add(hemi);
var sun = new THREE.DirectionalLight(0xffeccb, 1.1);
sun.position.set(70, 110, 55);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
var sc = sun.shadow.camera;
sc.left = -110; sc.right = 110; sc.top = 110; sc.bottom = -110; sc.near = 20; sc.far = 380;
sc.updateProjectionMatrix();
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.03;
var shadowDirty = true;            // harita değişti: basit gölgede yeniden çizilsin (video.js)
scene.add(sun);
scene.add(sun.target);

// havada uçuşan toz
var PCOUNT = 600, pPos = new Float32Array(PCOUNT * 3), pi;
for (pi = 0; pi < PCOUNT; pi++) {
  pPos[pi * 3] = rnd(-58, 52);
  pPos[pi * 3 + 1] = rnd(0.3, 14);
  pPos[pi * 3 + 2] = rnd(-64, 68);
}
var dustDot = canvas2d(32, 32), dustGrad = dustDot.g.createRadialGradient(16, 16, 0, 16, 16, 16);      // toz tanesi: yumuşak nokta
dustGrad.addColorStop(0, 'rgba(255,255,255,1)'); dustGrad.addColorStop(0.4, 'rgba(255,255,255,0.5)'); dustGrad.addColorStop(1, 'rgba(255,255,255,0)');
dustDot.g.fillStyle = dustGrad; dustDot.g.fillRect(0, 0, 32, 32);
var pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
var dustPoints = new THREE.Points(pGeo, new THREE.PointsMaterial({
  color: 0xe8dcbc, size: 0.075, map: new THREE.CanvasTexture(dustDot.c), transparent: true, opacity: 0.4, depthWrite: false
}));
scene.add(dustPoints);
