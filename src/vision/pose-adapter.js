export const BLAZE_TO_COCO=[0,2,5,7,8,11,12,13,14,15,16,23,24,25,26,27,28];
export function adaptPose(pose){
  if(!pose)return [];
  const point=i=>{
    const p=pose.keypoints?.[i],w=pose.keypoints3D?.[i];
    if(!p)return {x:NaN,y:NaN,score:0,world:null};
    const world=w&&[w.x,w.y,w.z].every(Number.isFinite)?{x:-w.x,y:-w.y,z:-w.z,score:w.score??p.score??0}:null;
    return {...p,world};
  };
  return BLAZE_TO_COCO.map((i,j)=>{
    const p=point(i);
    if(j===9||j===10){const side=j===9?0:1;p.hand={pinky:point(17+side),index:point(19+side),thumb:point(21+side)};}
    return p;
  });
}
