import * as THREE from 'three';
import WebGL from 'three/addons/capabilities/WebGL.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderTarget = new THREE.WebGLRenderTarget(512, 512, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBFormat
});

// Fix camera position - move it back and up
camera.position.set(-4, 2, 4);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer();
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const grayMat = new THREE.MeshStandardMaterial({color: 0x222222})

// Lights
const ambientLight = new THREE.AmbientLight(0xCEF0FB, 2);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
directionalLight.position.set(5, 10, 5);
scene.add(directionalLight);

// Ground
const groundGeo = new THREE.PlaneGeometry(10, 10, 1);
const whiteMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF });
const ground = new THREE.Mesh(groundGeo, whiteMat);
ground.rotateX(-Math.PI / 2);
scene.add(ground);

// Cube
const cubeGeo = new THREE.BoxGeometry(1, 1, 1);
const redMat = new THREE.MeshStandardMaterial({ color: 0xFF0000 });
const testCube = new THREE.Mesh(cubeGeo, redMat);
testCube.position.y = 0.5;
scene.add(testCube);

// Text
const loader = new FontLoader();
const font = await loader.loadAsync('optimer_regular.typeface.json');
const textGeo = new TextGeometry("Look in the mirror.", {font});
const greenMat = new THREE.MeshStandardMaterial({ color: 0x00FF00 });
const text = new THREE.Mesh(textGeo, greenMat);
text.position.y = 1;
text.scale.set(0.005,0.005,0.005);
text.position.x = -5;
text.rotation.y = -5;
scene.add(text);

// Mirror

const mirGeo = new THREE.PlaneGeometry(2, 2, 2);
const mirMat = new THREE.MeshPhongMaterial({ map: renderTarget.texture });
const mirCube = new THREE.Mesh(mirGeo, mirMat);
const mirCam = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);
mirCube.rotateY(-Math.PI / 2);
mirCube.position.y = 2;
mirCube.position.x = 5;
mirCam.position.copy(mirCube.position);
mirCam.lookAt(0,0,0);
scene.add(mirCube);

const nonMirrors = [
    testCube,
    ground,
    text
]

const correspondingMats = [
    redMat,
    whiteMat,
    greenMat
]

// Controls
let isDragging = false;
let previousMousePosition = { x: 0, y: 0 };
let cameraRotation = { x: 0, y: 0 };
let cameraDistance = 5;

renderer.domElement.addEventListener('mousedown', (e) => {
  isDragging = true;
  previousMousePosition = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener('mousemove', (e) => {
  if (isDragging) {
    const deltaX = e.clientX - previousMousePosition.x;
    const deltaY = e.clientY - previousMousePosition.y;
    
    cameraRotation.y += deltaX * 0.005;
    cameraRotation.x += deltaY * 0.005;
    
    // Limit vertical rotation
    cameraRotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, cameraRotation.x));
    
    previousMousePosition = { x: e.clientX, y: e.clientY };
  }
});

renderer.domElement.addEventListener('mouseup', () => {
  isDragging = false;
});

// Zoom with mouse wheel
const minDistance = 1;
const maxDistance = 100;

// Make sure you update the controls target, not just camera position
renderer.domElement.addEventListener('wheel', (e) => {
  e.preventDefault();
  const zoomSpeed = 0.01;
  cameraDistance += e.deltaY * zoomSpeed;
  
  // Clamp the distance
  cameraDistance = Math.max(1, Math.min(20, cameraDistance));
});

function interpolate(v1, v2, p) {
    return v1 + (v2 - v1) * p;
}

let frames = 0;

function animate() {
  // Apply camera rotation
  frames++;
  camera.position.x = cameraDistance * Math.cos(cameraRotation.y) * Math.cos(cameraRotation.x);
  camera.position.y = cameraDistance * Math.sin(cameraRotation.x) + 2;
  camera.position.z = cameraDistance * Math.sin(cameraRotation.y) * Math.cos(cameraRotation.x);
  camera.lookAt(0, 0, 0);

  testCube.rotateY(0.02);
  testCube.position.y = interpolate(1, 1.5, Math.sin(frames / 50));

  nonMirrors.forEach((mesh, i) => {
     mesh.material = correspondingMats[i]
  })

  renderer.setRenderTarget(renderTarget);
  renderer.render(scene, mirCam);
  
  nonMirrors.forEach((mesh) => {
     mesh.material = grayMat
  })

  renderer.setRenderTarget(null);
  renderer.render(scene, camera);
  
}

if ( !WebGL.isWebGL2Available() ) {

  const warning = WebGL.getWebGL2ErrorMessage();
  document.getElementById( 'container' ).appendChild( warning );
}

renderer.setAnimationLoop(animate);