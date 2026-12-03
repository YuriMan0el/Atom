export function suppressShadows(mask, current, background, tolerance=12, minRatio=.48){
  if(tolerance<=0)return 0;
  let removed=0;
  for(let i=0,j=0;i<mask.length;i++,j+=4){
    if(!mask[i])continue;
    const r=background[j],g=background[j+1],b=background[j+2];
    const sum=r+g+b;if(sum<75)continue;
    const cr=current[j],cg=current[j+1],cb=current[j+2];
    const ratio=(cr+cg+cb)/sum;
    if(ratio<minRatio||ratio>.96)continue;
    if(Math.max(Math.abs(cr-r*ratio),Math.abs(cg-g*ratio),Math.abs(cb-b*ratio))<=tolerance){mask[i]=0;removed++;}
  }
  return removed;
}
