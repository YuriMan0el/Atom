import {WIDTH,HEIGHT} from '../capture.js';
import {suppressShadows} from './shadows.js';
export async function createProcessor(maskCanvas, modelCanvas){
  const module=await import('@techstark/opencv-js');
  const candidate=module.default ?? module;
  const cv=await candidate;
  if(!cv.Mat) await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('OpenCV não inicializou')),30000);const previous=cv.onRuntimeInitialized;cv.onRuntimeInitialized=()=>{clearTimeout(timer);previous?.();resolve();};if(cv.Mat){clearTimeout(timer);resolve();}});
  const src=new cv.Mat(HEIGHT,WIDTH,cv.CV_8UC4), smooth=new cv.Mat(), gray=new cv.Mat(), diff=new cv.Mat(), mask=new cv.Mat(), bg=new cv.Mat(), bgColor=new cv.Mat();
  let kernel, kernelSize=0, calibrated=false, pending=false;
  return {
    calibrate(){pending=true;}, reset(){calibrated=false;pending=false;},
    process(frameCtx,config){
      src.data.set(frameCtx.getImageData(0,0,WIDTH,HEIGHT).data);
      const k=Math.max(1,Math.round(config.blur/2)*2-1);
      cv.GaussianBlur(src,smooth,new cv.Size(k,k),0,0,cv.BORDER_DEFAULT);
      cv.imshow(modelCanvas,smooth);
      cv.cvtColor(smooth,gray,cv.COLOR_RGBA2GRAY);
      if(!calibrated||pending){gray.copyTo(bg);smooth.copyTo(bgColor);calibrated=true;pending=false;}
      cv.absdiff(gray,bg,diff);
      cv.threshold(diff,mask,config.threshold,255,cv.THRESH_BINARY);
      suppressShadows(mask.data,smooth.data,bgColor.data,config.shadowTolerance,config.shadowRatio);
      const m=Math.max(1,Math.round(config.morphology/2)*2-1);
      if(m!==kernelSize){kernel?.delete();kernel=cv.getStructuringElement(cv.MORPH_ELLIPSE,new cv.Size(m,m));kernelSize=m;}
      cv.morphologyEx(mask,mask,cv.MORPH_OPEN,kernel);
      cv.morphologyEx(mask,mask,cv.MORPH_CLOSE,kernel);
      cv.imshow(maskCanvas,mask);
      return cv.countNonZero(mask)/(WIDTH*HEIGHT);
    },
    dispose(){[src,smooth,gray,diff,mask,bg,bgColor,kernel].forEach(mat=>mat?.delete());}
  };
}
