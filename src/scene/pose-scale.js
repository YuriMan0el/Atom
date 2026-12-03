export const BODY = Object.freeze({length:.96,shoulders:.64,hips:.48,anchorY:2.8});
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function estimateScale(span,length,previous=1){
  const candidates=[];
  if(Number.isFinite(span)&&span>.12)candidates.push(span/BODY.shoulders);
  if(Number.isFinite(length)&&length>.15)candidates.push(length/BODY.length);
  if(!candidates.length)return previous;
  return clamp(Math.max(...candidates),.25,8);
}
export function poseAnchor(x,y,scale){
  const z=Math.max(.25,scale);
  return [clamp(x/z,-1.5,1.5),BODY.anchorY+clamp((y-BODY.anchorY)/z,-1.3,.65),0];
}
