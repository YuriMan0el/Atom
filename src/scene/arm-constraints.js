const add=(a,b)=>a.map((x,i)=>x+b[i]);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const mul=(a,k)=>a.map(x=>x*k);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const len=a=>Math.hypot(...a);
const unit=(a,f=[0,-1,0])=>len(a)>1e-7?mul(a,1/len(a)):f.slice();
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const project=(v,axis)=>sub(v,mul(axis,dot(v,axis)));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const rad=d=>d*Math.PI/180;

export function solveArm(shoulder,elbow,wrist,nominal,state={},options={}){
  const n=Math.max(.01,nominal);
  const confidence=clamp(options.confidence??1,0,1);
  const dt=clamp(options.dt??1/60,0,.1);
  const upper=clamp(len(sub(elbow,shoulder)),n*.45,n*1.75);
  const lower=clamp(len(sub(wrist,elbow)),n*.45,n*1.45);
  const chord=sub(wrist,shoulder);
  const axis=unit(chord,unit(sub(elbow,shoulder)));
  const distanceAt=angle=>Math.sqrt(Math.max(0,upper*upper+lower*lower+2*upper*lower*Math.cos(rad(angle))));
  const distance=clamp(len(chord),distanceAt(150),distanceAt(2));
  const end=add(shoulder,mul(axis,distance));
  const along=clamp((upper*upper-lower*lower+distance*distance)/(2*distance),-upper,upper);
  const height=Math.sqrt(Math.max(0,upper*upper-along*along));
  const rawPole=project(sub(elbow,shoulder),axis);
  const previous=state.pole?project(state.pole,axis):[0,0,0];
  const hasPrevious=len(previous)>1e-5;
  const old=unit(previous);
  const fallback=unit(project([0,0,1],axis),unit(project([1,0,0],axis),[0,1,0]));
  let pole=unit(rawPole,hasPrevious?old:fallback);
  const ambiguous=len(rawPole)<n*.15||confidence<.42;
  if(hasPrevious){
    const alignment=clamp(dot(old,pole),-1,1);
    if(ambiguous&&(alignment<.35||len(rawPole)<n*.07))pole=old;
    else if(alignment<.97 && !(options.measured3D&&!ambiguous)){
      const angle=Math.atan2(dot(axis,cross(old,pole)),alignment);
      const maxStep=dt*(ambiguous?4:14);
      const step=clamp(angle,-maxStep,maxStep);
      pole=unit(add(mul(old,Math.cos(step)),mul(cross(axis,old),Math.sin(step))),pole);
    }
  }
  const center=add(shoulder,mul(axis,along));
  const clearance=options.clearance;
  if(Number.isFinite(clearance)&&height>1e-6&&center[2]+height*pole[2]<clearance){
    const front=project([0,0,1],axis), maxZ=len(front);
    if(maxZ>1e-6){
      const f=unit(front), q=unit(cross(axis,f));
      const required=clamp((clearance-center[2])/(height*maxZ),-1,1);
      const side=dot(pole,q)<0?-1:1;
      pole=unit(add(mul(f,required),mul(q,side*Math.sqrt(Math.max(0,1-required*required)))),f);
    }
  }
  const observed=options.projectedPose??{shoulder,elbow,wrist};
  const projectedChord=sub(observed.wrist,observed.shoulder);
  const xyLength=Math.hypot(projectedChord[0],projectedChord[1]);
  const chordXY=Math.hypot(axis[0],axis[1]);
  if(!options.measured3D&&xyLength>n*.12&&chordXY>1e-5&&height>1e-6){
    const normal=[-axis[1]/chordXY,axis[0]/chordXY,0];
    const signed=dot(sub(observed.elbow,observed.shoulder),normal);
    const reliable=confidence>=.42&&Math.abs(signed)>=n*.08;
    const priorSide=hasPrevious?dot(old,normal):0;
    const sign=reliable?Math.sign(signed):Math.abs(priorSide)>.04?Math.sign(priorSide):0;
    if(sign){
      let minimum=reliable?clamp(.90*Math.abs(signed)/height,.18,.98):.06;
      const tangent=unit(cross(axis,normal));
      if(reliable&&Number.isFinite(clearance)&&Math.abs(tangent[2])>1e-6){
        const required=clamp((clearance-center[2])/(height*Math.abs(tangent[2])),0,1);
        minimum=Math.min(minimum,Math.max(.35,Math.sqrt(1-required*required)));
      }
      const component=sign*dot(pole,normal);
      if(component<minimum){
        const frontSign=tangent[2]>=0?1:-1;
        const tangentSign=Number.isFinite(clearance)?frontSign:(dot(pole,tangent)<0?-1:1);
        pole=add(mul(normal,sign*minimum),mul(tangent,tangentSign*Math.sqrt(1-minimum*minimum)));
      }
    }
  }
  state.pole=pole.slice();
  return {elbow:add(center,mul(pole,height)),wrist:end,upper,lower,flexion:Math.acos(clamp((distance*distance-upper*upper-lower*lower)/(2*upper*lower),-1,1))*180/Math.PI};
}
