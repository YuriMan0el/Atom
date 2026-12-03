import * as THREE from 'three';
export function createMaskMaterial(texture){
  return new THREE.ShaderMaterial({
    uniforms:{uMask:{value:texture},uTexel:{value:new THREE.Vector2(1/320,1/240)},uEdges:{value:0},uGain:{value:1.4}},
    side:THREE.DoubleSide,
    vertexShader:`varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`
      uniform sampler2D uMask; uniform vec2 uTexel; uniform float uEdges; uniform float uGain;
      varying vec2 vUv;
      float sampleMask(float x,float y){return texture2D(uMask,vUv+vec2(x,y)*uTexel).r;}
      void main(){
        float v=sampleMask(0.0,0.0);
        if(uEdges>0.5){
          float a=sampleMask(-1.0,1.0), b=sampleMask(0.0,1.0), c=sampleMask(1.0,1.0);
          float d=sampleMask(-1.0,0.0), f=sampleMask(1.0,0.0);
          float g=sampleMask(-1.0,-1.0),h=sampleMask(0.0,-1.0),i=sampleMask(1.0,-1.0);
          float gx=c+2.0*f+i-a-2.0*d-g;float gy=a+2.0*b+c-g-2.0*h-i;
          v=clamp(length(vec2(gx,gy))*uGain,0.0,1.0);
          gl_FragColor=vec4(mix(vec3(0.025,0.055,0.08),vec3(0.23,1.0,0.76),v),1.0);
        }else{gl_FragColor=vec4(vec3(v),1.0);}
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}
