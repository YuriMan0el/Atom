import './style.css';
import GUI from 'lil-gui';
import Stats from 'stats.js';
import {startCamera,stopCamera,makeCanvas,captureFrame} from './capture.js';
import {createProcessor} from './vision/opencv.js';
import {createDetector,drawPose} from './vision/model.js';
import {createScene} from './scene/scene.js';
import {createAvatar} from './scene/avatar.js';
const $=id=>document.getElementById(id);
const video=$('video'), overlay=$('overlay').getContext('2d'), mask=$('mask');
const raw=makeCanvas(), rawCtx=raw.getContext('2d',{willReadFrequently:true}), modelCanvas=makeCanvas();
const config={blur:5,threshold:25,morphology:5,confidence:.30,response:.45,interval:65,shadowTolerance:10,shadowRatio:.48,shaderGain:1.4};
const stats=new Stats();stats.showPanel(0);stats.dom.style.cssText='position:static;cursor:pointer';$('stats').appendChild(stats.dom);
const view=createScene($('scene'),mask);const avatar=createAvatar(view.scene);
const gui=new GUI({container:$('gui'),title:'Parâmetros'});
const pdi=gui.addFolder('Processamento de imagem');pdi.add(config,'blur',1,15,2).name('Gaussiano');pdi.add(config,'threshold',5,100,1).name('Limiar');pdi.add(config,'morphology',1,15,2).name('Morfologia');
pdi.add(config,'shadowTolerance',0,30,1).name('Supressão de sombras');pdi.add(config,'shadowRatio',.25,.85,.05).name('Razão mínima sombra');
const shaderGui=gui.addFolder('Shader GPU');shaderGui.add(config,'shaderGain',.2,3,.1).name('Ganho Sobel').onChange(v=>view.setEdges($('shader').checked,v));shaderGui.close();
const pose=gui.addFolder('Rastreamento');pose.add(config,'confidence',.1,.9,.05).name('Confiança');pose.add(config,'response',.1,1,.05).name('Resposta');pose.add(config,'interval',33,200,1).name('Intervalo (ms)');
let closed=false,running=false,busy=false,loading=false,processor,detector,last=0,count=0,rateStart=performance.now(),generation=0;
function release(){if(closed&&!busy&&!loading){processor?.dispose();detector?.dispose();processor=undefined;detector=undefined;}}
function state(text){$('state').textContent=text;}
function buttons(){ $('start').disabled=running||loading||busy;$('stop').disabled=!running;$('background').disabled=!running; }
function stop(){running=false;generation++;stopCamera(video);processor?.reset();avatar.reset();overlay.clearRect(0,0,320,240);mask.getContext('2d').clearRect(0,0,320,240);view.texture.needsUpdate=true;$('placeholder').hidden=false;$('points').textContent='0/17';$('activity').textContent='0%';$('rate').textContent='0';$('tracking').textContent='Aguardando captura';$('calibration').textContent='Saia do enquadramento antes de calibrar.';state('Câmera desligada');buttons();}
$('start').addEventListener('click',async()=>{
  loading=true;buttons();state('Solicitando acesso à câmera…');
  try{await startCamera(video);if(closed){stopCamera(video);return;}$('placeholder').hidden=true;state('Carregando OpenCV…');processor??=await createProcessor(mask,modelCanvas);if(closed)return;state('Carregando BlazePose Lite…');detector??=await createDetector();if(closed)return;detector.reset();avatar.reset();processor.reset();running=true;generation++;last=0;count=0;rateStart=performance.now();state('Aguardando pose…');}
  catch(error){stop();state('Erro: '+(error.message||error));console.error(error);}
  finally{loading=false;buttons();release();}
});
$('stop').addEventListener('click',stop);$('background').addEventListener('click',()=>{processor?.calibrate();$('calibration').textContent='Fundo: referência atualizada no próximo quadro.';});$('reset').addEventListener('click',()=>view.controls.reset());
$('shader').addEventListener('change',()=>{view.setEdges($('shader').checked,config.shaderGain);$('shader-state').textContent=$('shader').checked?'Textura: Sobel na GPU':'Textura: máscara OpenCV';});
$('board').addEventListener('change',()=>view.setBoardVisible($('board').checked));
$('front').addEventListener('click',()=>{view.camera.position.set(0,2.4,7.6);view.controls.target.set(0,1.8,0);view.controls.update();});
$('side').addEventListener('click',()=>{view.camera.position.set(7.6,2.4,0);view.controls.target.set(0,1.8,0);view.controls.update();});
$('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.querySelector('.stage').requestFullscreen();}catch(e){state('Tela cheia indisponível: '+e.message);}});
async function infer(now){
  if(busy||!running||now-last<config.interval||video.readyState<2)return;
  busy=true;last=now;const token=generation;
  try{
    if(!captureFrame(video,rawCtx))return;
    const activity=processor.process(rawCtx,config);view.texture.needsUpdate=true;
    const points=await detector.estimate(modelCanvas);
    if(!running||token!==generation)return;
    if($('skeleton').checked)drawPose(overlay,points,config.confidence);else overlay.clearRect(0,0,320,240);const result=avatar.update(points,config,activity);
    $('points').textContent=`${result.valid}/17`;$('activity').textContent=`${Math.round(activity*100)}%`;
    state(result.tracking?'Captura ativa • BlazePose':'Enquadre os ombros');$('tracking').textContent=result.tracking?(result.lowerBody==='fallback'?'Pernas em repouso':'Pose corporal rastreada')+(result.missingArms?' · Braços em recuperação':''):'Aguardando pose';count++;
    const elapsed=performance.now()-rateStart;if(elapsed>=1000){$('rate').textContent=(count*1000/elapsed).toFixed(1);$('tensors').textContent=detector.memory();count=0;rateStart=performance.now();}
  }catch(error){if(token===generation){stop();state('Falha no processamento: '+(error.message||error));console.error(error);}}
  finally{busy=false;buttons();release();}
}
view.renderer.setAnimationLoop(()=>{stats.begin();const now=performance.now();void infer(now);avatar.animate(now);view.render();stats.end();});
window.addEventListener('pagehide',()=>{closed=true;stop();view.renderer.setAnimationLoop(null);release();gui.destroy();view.dispose();},{once:true});
