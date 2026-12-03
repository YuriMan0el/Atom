import * as THREE from 'three';
import {WIDTH,HEIGHT} from '../capture.js';
import {solveArm} from './arm-constraints.js';
import {BODY,estimateScale,poseAnchor} from './pose-scale.js';

const Y=new THREE.Vector3(0,1,0);
const mid=(a,b)=>a.clone().add(b).multiplyScalar(.5);
const clamp=THREE.MathUtils.clamp;
const neutral=[[160,35],[155,32],[165,32],[149,36],[171,36],[140,65],[180,65],[130,98],[190,98],[126,130],[194,130],[145,125],[175,125],[143,170],[177,170],[141,218],[179,218]];
const world=p=>new THREE.Vector3((WIDTH/2-p.x)*.016,(HEIGHT-p.y)*.016,0);
const down=()=>new THREE.Vector3(0,-1,0);
function direction(a,b,fallback=down()){
  const v=b.clone().sub(a);return v.lengthSq()>1e-6?v.normalize():fallback.clone();
}
function bounded(a,b,nominal){
  const length=clamp(a.distanceTo(b),nominal*.32,nominal*1.25);
  return a.clone().addScaledVector(direction(a,b),length);
}
function visible(p,threshold,margin=4){
  return !!p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&(p.score??0)>=threshold&&p.x>=margin&&p.x<=WIDTH-margin&&p.y>=margin&&p.y<=HEIGHT-margin;
}

export function createAvatar(scene){
  const root=new THREE.Group();scene.add(root);
  const metal=new THREE.MeshStandardMaterial({color:0xa9afb1,metalness:.57,roughness:.38});
  const dark=new THREE.MeshStandardMaterial({color:0x343a40,metalness:.42,roughness:.48});
  const glow=new THREE.MeshStandardMaterial({color:0x9de8df,emissive:0x39b4a6,emissiveIntensity:.8,roughness:.28});
  const black=new THREE.MeshStandardMaterial({color:0x171d23,roughness:.45});
  const accent=new THREE.MeshStandardMaterial({color:0xb58b53,metalness:.48,roughness:.45});
  const fastener=new THREE.MeshStandardMaterial({color:0x727a80,metalness:.65,roughness:.4});
  function mesh(geometry,material,parent=root){const m=new THREE.Mesh(geometry,material);parent.add(m);return m;}
  function joint(radius,mat=dark){return mesh(new THREE.SphereGeometry(radius,18,12),mat);}
  function limb(radius1,radius2){return mesh(new THREE.CylinderGeometry(radius1,radius2,1,12),metal);}
  function plate(w,h,d,bevel,mat,parent,taper=1){
    const s=new THREE.Shape();s.moveTo(-w*taper/2,-h/2);s.lineTo(w*taper/2,-h/2);s.lineTo(w/2,h/2);s.lineTo(-w/2,h/2);s.closePath();
    const g=new THREE.ExtrudeGeometry(s,{depth:d-2*bevel,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,steps:1});g.translate(0,0,-(d-2*bevel)/2);return mesh(g,mat,parent);
  }
  const segments=[[5,7,.095,.12],[7,9,.11,.085],[6,8,.095,.12],[8,10,.11,.085],[11,13,.12,.15],[13,15,.14,.10],[12,14,.12,.15],[14,16,.14,.10]].map(([a,b,r1,r2])=>({a,b,m:limb(r1,r2)}));
  for(const {m} of segments){
    const radius=m.geometry.parameters.radiusBottom;
    const ring=mesh(new THREE.CylinderGeometry(radius*1.04,radius*1.06,.07,12),dark,m);ring.position.y=-.40;
  }
  const joints=new Map([5,6,7,8,9,10,11,12,13,14,15,16].map(i=>[i,joint([5,6,11,12].includes(i)?.13:.095)]));
  const torso=new THREE.Group();root.add(torso);
  const chest=plate(.76,.48,.52,.055,metal,torso,.72);chest.position.y=.22;
  const abdomen=mesh(new THREE.CylinderGeometry(.33,.26,.40,16),dark,torso);abdomen.scale.z=.80;abdomen.position.y=-.19;
  for(const y of [-.08,-.18,-.28]){
    const rib=plate(.45,.052,.075,.016,metal,torso,.96);rib.position.set(0,y,.235);
  }
  const panel=plate(.53,.26,.075,.025,dark,torso,.79);panel.position.set(0,.23,.285);
  const core=mesh(new THREE.SphereGeometry(.095,20,12),glow,torso);core.position.set(0,.23,.335);
  for(const side of [-1,1]){
    const vent=plate(.095,.20,.075,.018,black,torso);vent.position.set(side*.27,.19,.275);vent.rotation.z=side*-.18;
    const trim=plate(.15,.055,.065,.012,glow,torso);trim.position.set(side*.23,.36,.285);
  }
  const badge=plate(.23,.065,.025,.007,black,torso);badge.position.set(0,.085,.310);
  const stencil=document.createElement('canvas');stencil.width=256;stencil.height=64;
  const ink=stencil.getContext('2d');ink.fillStyle='#171d23';ink.fillRect(0,0,256,64);
  ink.fillStyle='#e7d2ad';ink.font='bold 42px monospace';ink.textAlign='center';ink.textBaseline='middle';ink.fillText('ATOM',128,34);
  const stencilTexture=new THREE.CanvasTexture(stencil);stencilTexture.colorSpace=THREE.SRGBColorSpace;
  const lettering=mesh(new THREE.PlaneGeometry(.205,.052),new THREE.MeshBasicMaterial({map:stencilTexture}),torso);lettering.position.set(0,.085,.332);
  for(const side of [-1,1]){
    const bolt=mesh(new THREE.CylinderGeometry(.023,.023,.018,6),fastener,torso);bolt.rotation.x=Math.PI/2;bolt.position.set(side*.30,.365,.28);
    const stripe=plate(.035,.11,.026,.007,accent,torso);stripe.position.set(side*.19,.25,.338);stripe.rotation.z=side*.15;
  }
  const collar=mesh(new THREE.CylinderGeometry(.17,.22,.095,18),dark,torso);collar.position.y=.49;
  const back=plate(.48,.34,.12,.035,dark,torso,.83);back.position.set(0,.20,-.27);
  const spine=plate(.13,.33,.095,.025,metal,torso);spine.position.set(0,-.18,-.23);
  const pelvis=plate(.58,.19,.40,.045,metal,torso,.85);pelvis.position.y=-.46;
  const belt=plate(.28,.08,.07,.018,black,torso);belt.position.set(0,-.44,.22);
  const head=new THREE.Group();root.add(head);
  const helmet=mesh(new THREE.SphereGeometry(.29,28,18),metal,head);helmet.scale.set(1,1.05,.93);
  const visor=plate(.37,.12,.09,.025,black,head);visor.position.set(0,.035,.245);
  for(const x of [-.105,.105]){const eye=mesh(new THREE.SphereGeometry(.037,12,8),glow,head);eye.position.set(x,.035,.30);const ear=mesh(new THREE.CylinderGeometry(.085,.085,.06,16),dark,head);ear.rotation.z=Math.PI/2;ear.position.set(x<0?-.285:.285,0,0);}
  const brow=plate(.32,.035,.042,.009,fastener,head);brow.position.set(0,.13,.248);
  const crown=plate(.085,.12,.024,.008,accent,head);crown.position.set(0,.219,.175);crown.rotation.x=-.52;
  const neck=limb(.075,.075);
  function createHand(side){
    const hand=new THREE.Group();root.add(hand);
    const cuff=mesh(new THREE.CylinderGeometry(.113,.105,.09,16),dark,hand);cuff.position.y=-.045;
    const palm=plate(.17,.145,.105,.022,metal,hand,.84);palm.position.y=.067;
    const palmPanel=plate(.115,.065,.035,.009,black,hand);palmPanel.position.set(0,.07,.065);
    for(let j=0;j<4;j++){
      const finger=plate(.031,.073-(j===3?.014:0),.047,.008,metal,hand);finger.position.set((j-1.5)*.043,.17,.005);
      const hinge=mesh(new THREE.SphereGeometry(.019,8,6),dark,hand);hinge.position.set((j-1.5)*.043,.126,.005);
    }
    const thumb=plate(.046,.088,.058,.012,dark,hand);thumb.position.set(side*.105,.085,.012);thumb.rotation.z=-side*.47;
    return hand;
  }
  const hands=[createHand(1),createHand(-1)];
  const feet=[plate(.18,.09,.33,.025,metal,root),plate(.18,.09,.33,.025,metal,root)];
  let points=neutral.map(([x,y])=>world({x:WIDTH-x,y}));
  let displayPoints=points.map(p=>p.clone());
  const palmTargets=[null,null];
  const headOrientation=new THREE.Quaternion();
  let faceAge=Infinity;
  const armSeen=new Map();
  const armBend=[{},{}];
  const armConfidence=[1,1];
  let lastFrame=0, cameraScale=1, spatialScale=1, faceTracked=false;
  const bodyOrientation=new THREE.Quaternion();
  let torsoLength=.96,hipWidth=.48,up=new THREE.Vector3(0,1,0),lastUpper=-Infinity,tracking=false,initialized=false;
  function align(m,a,b,size){const delta=b.clone().sub(a);m.position.copy(mid(a,b));m.scale.set(size,Math.max(.001,delta.length()),size);if(delta.lengthSq()>1e-8)m.quaternion.setFromUnitVectors(Y,delta.normalize());}
  function paint(dt=1){
    const p=displayPoints;const size=clamp(torsoLength/.96,.55,1.65);
    const shoulders=mid(p[5],p[6]),hips=mid(p[11],p[12]);const axis=direction(hips,shoulders,Y);
    const center=mid(shoulders,hips);
    const lateral=p[6].clone().sub(p[5]);lateral.addScaledVector(axis,-lateral.dot(axis));
    if(lateral.lengthSq()>1e-5){
      lateral.normalize();const front=new THREE.Vector3().crossVectors(lateral,axis).normalize();
      const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(lateral,axis,front));
      bodyOrientation.slerp(q,1-Math.exp(-dt/.055));
    }
    torso.position.copy(center);torso.quaternion.copy(bodyOrientation);torso.scale.set(BODY.shoulders/.87,BODY.length,size);
    const lifted=p.map(v=>v.clone());
    for(const [i,[s,e,w]] of [[5,7,9],[6,8,10]].entries()){
      const anchor=shoulders.clone().add(new THREE.Vector3((i===0?-1:1)*BODY.shoulders/2,0,0).applyQuaternion(bodyOrientation));
      const shift=anchor.clone().sub(p[s]);lifted[s].copy(anchor);
      const solution=solveArm(anchor.toArray(),p[e].clone().add(shift).toArray(),p[w].clone().add(shift).toArray(),.53*torsoLength,armBend[i],{confidence:armConfidence[i],dt,measured3D:true});
      lifted[e].fromArray(solution.elbow);lifted[w].fromArray(solution.wrist);
    }
    for(const {a,b,m} of segments)align(m,lifted[a],lifted[b],size);
    for(const [i,m] of joints){m.position.copy(lifted[i]);m.scale.setScalar(size);}
    hands.forEach((m,i)=>{
      m.position.copy(lifted[9+i]);m.scale.setScalar(size);
      const fore=direction(lifted[7+i],lifted[9+i]);
      let desired=new THREE.Quaternion().setFromUnitVectors(Y,fore);
      const palm=palmTargets[i];
      if(palm&&performance.now()-palm.time<350){
        const aim=palm.aim.clone();const angle=fore.angleTo(aim);
        if(angle>Math.PI/3){const turn=new THREE.Quaternion().setFromUnitVectors(fore,aim);aim.copy(fore).applyQuaternion(new THREE.Quaternion().slerp(turn,(Math.PI/3)/angle));}
        const x=palm.across.clone().addScaledVector(aim,-palm.across.dot(aim));
        if(x.lengthSq()>1e-5){x.normalize();const z=new THREE.Vector3().crossVectors(x,aim).normalize();desired.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,aim,z));}
      }
      m.quaternion.slerp(desired,1-Math.exp(-dt/.085));
    });
    feet.forEach((m,i)=>{m.position.copy(p[15+i]);m.position.y-=.035*size;m.position.z+=.075*size;m.scale.setScalar(size);m.quaternion.copy(bodyOrientation);});
    const restHead=shoulders.clone().addScaledVector(axis,.43*size);
    const nose=p[0];const headOffset=nose.clone().sub(restHead);if(headOffset.length()>.18*size)headOffset.setLength(.18*size);
    head.position.copy(restHead).add(headOffset);head.scale.setScalar(size*1.08);
    if(faceTracked){
      const faceRight=p[4].clone().sub(p[3]);const faceFront=p[0].clone().sub(mid(p[3],p[4]));
      if(faceRight.lengthSq()>.002&&faceFront.lengthSq()>.002){
        faceRight.normalize();faceFront.addScaledVector(faceRight,-faceFront.dot(faceRight));
        if(faceFront.lengthSq()>.002){faceFront.normalize();const faceUp=new THREE.Vector3().crossVectors(faceFront,faceRight).normalize();
          const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(faceRight,faceUp,faceFront));
          if(q.angleTo(bodyOrientation)<Math.PI*.75)headOrientation.copy(q);
        }
      }
    }else if(performance.now()-faceAge>450)headOrientation.copy(bodyOrientation);
    head.quaternion.slerp(headOrientation,1-Math.exp(-dt/.10));
    align(neck,shoulders,head.position.clone().addScaledVector(axis,-.25*size),size);
    const lift=Math.max(0,-.075-Math.min(p[15].y,p[16].y)+.085*size);
    root.position.y=THREE.MathUtils.lerp(root.position.y,lift,1-Math.exp(-dt/.11));
  }
  paint();
  return {
    animate(now){
      const dt=lastFrame?clamp((now-lastFrame)/1000,0,.10):1/60;lastFrame=now;
      if(!tracking||!root.visible)return;
      for(let i=0;i<17;i++){
        const arm=i>=7&&i<=10;
        const error=displayPoints[i].distanceTo(points[i]);
        const tau=arm?THREE.MathUtils.lerp(.105,.035,clamp(error/.24,0,1)):.055;
        displayPoints[i].lerp(points[i],1-Math.exp(-dt/tau));
      }
      paint(dt);
    },
    update(input,config,activity){
      const now=performance.now();const valid=input.filter(p=>visible(p,config.confidence,0)&&(p.world&&p.world.score>=config.confidence)).length;
      const ok=(i,lower=false)=>{const threshold=lower?Math.max(config.confidence,.42):config.confidence;return visible(input[i],threshold,lower?9:3)&&(input[i].world&&input[i].world.score>=threshold);};
      const spatial=i=>new THREE.Vector3(input[i].world.x,input[i].world.y,input[i].world.z);
      const measured=i=>world(input[i]);const response=clamp(config.response,.1,1);
      if(ok(5)&&ok(6)){
        lastUpper=now;
        const cameraCenter=mid(measured(5),measured(6));
        const hasHips=ok(11,true)&&ok(12,true);
        const span=measured(5).distanceTo(measured(6));
        const cameraHip=hasHips?mid(measured(11),measured(12)):null;
        const length=cameraHip?cameraCenter.distanceTo(cameraHip):undefined;
        const estimate=estimateScale(span,length,cameraScale);
        cameraScale=initialized?THREE.MathUtils.lerp(cameraScale,estimate,estimate>cameraScale?.50:.25):estimate;
        const s=new THREE.Vector3().fromArray(poseAnchor(cameraCenter.x,cameraCenter.y,cameraScale));
        const spatialCenter=mid(spatial(5),spatial(6));
        const spatialHip=hasHips?mid(spatial(11),spatial(12)):null;
        {
          const span3=spatial(5).distanceTo(spatial(6)),length3=spatialHip?spatialHip.distanceTo(spatialCenter):undefined;
          const factor=estimateScale(span3,length3,spatialScale);
          spatialScale=initialized?THREE.MathUtils.lerp(spatialScale,factor,.18):factor;
          if(spatialHip&&length3>.15)up.lerp(direction(spatialHip,spatialCenter,Y),initialized?.22:1).normalize();
        }
        const raw=i=>spatial(i).sub(spatialCenter).divideScalar(spatialScale).add(s);
        const offset=(i,parent)=>spatial(i).sub(spatial(parent)).divideScalar(spatialScale);
        torsoLength=BODY.length;hipWidth=BODY.hips;
        const target=points.map(p=>p.clone());
        const shoulderAxis=direction(spatial(6),spatial(5),new THREE.Vector3(-1,0,0));
        const projectedSpan=BODY.shoulders;
        target[5]=s.clone().addScaledVector(shoulderAxis,projectedSpan/2);
        target[6]=s.clone().addScaledVector(shoulderAxis,-projectedSpan/2);
        const predictedHip=s.clone().addScaledVector(up,-torsoLength);
        const hipAxis=hasHips?direction(spatial(12),spatial(11),shoulderAxis):shoulderAxis;
        const projectedHip=hipWidth;
        for(const [i,sign] of [[11,1],[12,-1]])target[i]=predictedHip.clone().addScaledVector(hipAxis,sign*projectedHip/2);
        const size=clamp(torsoLength/.96,.55,1.65);
        faceTracked=ok(0)&&ok(3)&&ok(4);if(faceTracked)faceAge=now;
        for(let i=0;i<2;i++){
          const wrist=input[9+i],h=wrist?.hand;
          const good=q=>visible(q,Math.max(config.confidence,.4),3)&&q.world?.score>=Math.max(config.confidence,.4);
          if(ok(9+i)&&good(h?.index)&&good(h?.pinky)){
            const vec=q=>new THREE.Vector3(q.world.x,q.world.y,q.world.z);
            const index=vec(h.index),pinky=vec(h.pinky),aim=mid(index,pinky).sub(vec(wrist));
            const across=index.clone().sub(pinky).multiplyScalar(i===0?1:-1);
            if(aim.lengthSq()>.0001&&across.lengthSq()>.0001)palmTargets[i]={aim:aim.normalize(),across:across.normalize(),time:now};
          }
        }
        for(let i=0;i<5;i++){target[i]=ok(i)?raw(i):s.clone().addScaledVector(up,.44*size);}
        if(!(ok(1)&&ok(2))){target[1]=target[0].clone().add(new THREE.Vector3(.07*size,0,0));target[2]=target[0].clone().add(new THREE.Vector3(-.07*size,0,0));}
        const modes=[];let missingArms=0;
        const confidenceAt=i=>Math.min(input[i]?.score??0,input[i]?.world?.score??0);
        armConfidence[0]=Math.min(confidenceAt(7),confidenceAt(9));
        armConfidence[1]=Math.min(confidenceAt(8),confidenceAt(10));
        for(const [shoulder,elbow,wrist,hip,knee,ankle] of [[5,7,9,11,13,15],[6,8,10,12,14,16]]){
          const upper=.53*torsoLength,fore=.53*torsoLength;
          for(const [i,parent,nominal,detected] of [[elbow,shoulder,upper,ok(elbow)],[wrist,elbow,fore,ok(elbow)&&ok(wrist)]]){
            const last=armSeen.get(i);if(!detected)missingArms++;
            if(detected){
              target[i]=bounded(target[parent],target[parent].clone().add(offset(i,parent)),nominal);
              armSeen.set(i,{time:now,offset:target[i].clone().sub(target[parent]).applyQuaternion(bodyOrientation.clone().invert())});
            }else if(last&&now-last.time<500){
              target[i]=target[parent].clone().add(last.offset.clone().applyQuaternion(bodyOrientation));
            }else{
              target[i]=target[parent].clone().addScaledVector(down(),nominal);
            }
          }
          const thigh=.78*torsoLength,shin=.80*torsoLength;
          const hasKnee=hasHips&&ok(knee,true)&&offset(knee,hip).length()<thigh*1.55;
          const hasAnkle=hasKnee&&ok(ankle,true)&&offset(ankle,knee).length()<shin*1.55;
          target[knee]=hasKnee?bounded(target[hip],target[hip].clone().add(offset(knee,hip)),thigh):target[hip].clone().addScaledVector(down(),thigh);
          target[ankle]=hasAnkle?bounded(target[knee],target[knee].clone().add(offset(ankle,knee)),shin):target[knee].clone().addScaledVector(down(),shin);
          modes.push(hasKnee&&hasAnkle);
        }
        for(let i=0;i<17;i++){
          const arm=i>=7&&i<=10;
          const motion=clamp(points[i].distanceTo(target[i])/Math.max(.12,torsoLength*.35),0,1);
          const alpha=initialized?(arm?THREE.MathUtils.lerp(response*.65,Math.max(response,.80),motion):response):1;
          points[i].lerp(target[i],alpha);
        }
        if(!initialized)displayPoints=points.map(p=>p.clone());
        initialized=true;tracking=true;root.visible=true;
        glow.emissiveIntensity=.65+activity*5;
        return {valid,tracking,missingArms,lowerBody:modes.every(Boolean)?'full':'fallback'};
      }
      faceTracked=false;tracking=now-lastUpper<700;root.visible=tracking;glow.emissiveIntensity=.65+activity*5;
      return {valid,tracking,lowerBody:'unknown'};
    },
    reset(){points=neutral.map(([x,y])=>world({x:WIDTH-x,y}));displayPoints=points.map(p=>p.clone());armSeen.clear();armBend.forEach(a=>delete a.pole);armConfidence.fill(1);palmTargets.fill(null);headOrientation.identity();faceAge=Infinity;lastFrame=0;cameraScale=1;spatialScale=1;faceTracked=false;bodyOrientation.identity();torsoLength=.96;hipWidth=.48;up.set(0,1,0);lastUpper=-Infinity;tracking=false;initialized=false;root.position.y=0;root.visible=true;glow.emissiveIntensity=.8;paint();}
  };
}
