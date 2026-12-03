import * as THREE from 'three';
import {createMaskMaterial} from './mask-shader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
export function createScene(container,maskCanvas){
  const scene=new THREE.Scene();scene.background=new THREE.Color('#151b22');scene.fog=new THREE.Fog('#151b22',12,28);
  const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;container.appendChild(renderer.domElement);
  const camera=new THREE.PerspectiveCamera(42,1,.1,60);camera.position.set(0,2.4,7.6);
  const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,1.8,0);controls.enableDamping=true;controls.minDistance=3;controls.maxDistance=16;controls.update();controls.saveState();
  scene.add(new THREE.HemisphereLight(0xe9edf2,0x34383e,2.1));
  const key=new THREE.DirectionalLight(0xfff0dd,3);key.position.set(3,6,5);scene.add(key);
  const rim=new THREE.DirectionalLight(0x88d9e0,1.8);rim.position.set(-4,3,-3);scene.add(rim);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(50,50),new THREE.MeshStandardMaterial({color:0x202830,roughness:.85}));floor.rotation.x=-Math.PI/2;floor.position.y=-.15;scene.add(floor);
  const grid=new THREE.GridHelper(24,48,0x414c55,0x2d363e);grid.position.y=-.14;scene.add(grid);
  for(const [radius,width,color] of [[1.42,.026,0xb18b58],[1.57,.012,0x57636a]]){
    const ring=new THREE.Mesh(new THREE.RingGeometry(radius-width,radius,64),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=-.135;scene.add(ring);
  }
  const texture=new THREE.CanvasTexture(maskCanvas);texture.colorSpace=THREE.SRGBColorSpace;texture.minFilter=THREE.LinearFilter;
  const maskMaterial=createMaskMaterial(texture);
  const board=new THREE.Mesh(new THREE.PlaneGeometry(1.6,1.2),maskMaterial);board.position.set(-2.35,2.1,-.45);scene.add(board);
  const resize=()=>{const w=Math.max(container.clientWidth,1),h=Math.max(container.clientHeight,1);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};
  const observer=new ResizeObserver(resize);observer.observe(container);resize();
  return {scene,renderer,camera,controls,texture,setEdges(enabled,gain=1.4){maskMaterial.uniforms.uEdges.value=enabled?1:0;maskMaterial.uniforms.uGain.value=gain;},setBoardVisible(v){board.visible=v;},render(){controls.update();renderer.render(scene,camera);},dispose(){observer.disconnect();controls.dispose();const geometries=new Set(),materials=new Set(),textures=new Set([texture]);scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material){const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>{materials.add(m);if(m.map)textures.add(m.map);});}});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());renderer.dispose();}};
}
