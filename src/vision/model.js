import * as tf from '@tensorflow/tfjs';
import * as poseDetection from '@tensorflow-models/pose-detection';
import {adaptPose} from './pose-adapter.js';
export const LINKS=[[5,6],[5,7],[7,9],[6,8],[8,10],[5,11],[6,12],[11,12],[11,13],[13,15],[12,14],[14,16],[0,1],[0,2],[1,3],[2,4]];
export async function createDetector(){
  try { if(!await tf.setBackend('webgl')) throw new Error('WebGL indisponível'); } catch {await tf.setBackend('cpu');}
  await tf.ready();
  const detector=await poseDetection.createDetector(poseDetection.SupportedModels.BlazePose,{runtime:'tfjs',modelType:'lite',enableSmoothing:true,enableSegmentation:false});
  return {
    async estimate(canvas){const poses=await detector.estimatePoses(canvas,{maxPoses:1,flipHorizontal:false});return adaptPose(poses[0]);},
    memory(){return tf.memory().numTensors;},
    dispose(){detector.dispose();},
    reset(){detector.reset?.();}
  };
}
export function drawPose(ctx,points,threshold){
  ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
  const visible=p=>p&&(p.score??0)>=threshold;
  ctx.strokeStyle='#4ff0cb';ctx.fillStyle='#baffeb';ctx.lineWidth=2;
  for(const [a,b] of LINKS){if(!visible(points[a])||!visible(points[b]))continue;ctx.beginPath();ctx.moveTo(points[a].x,points[a].y);ctx.lineTo(points[b].x,points[b].y);ctx.stroke();}
  for(const p of points){if(!visible(p))continue;ctx.beginPath();ctx.arc(p.x,p.y,3,0,Math.PI*2);ctx.fill();}
}
