export const WIDTH = 320, HEIGHT = 240;
export async function startCamera(video) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('Use localhost ou HTTPS para acessar a webcam.');
  const stream = await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},aspectRatio:{ideal:4/3}},audio:false});
  video.srcObject=stream;
  try { await video.play(); } catch(error) { stopCamera(video); throw error; }
}
export function stopCamera(video) {
  video.srcObject?.getTracks().forEach(track=>track.stop());
  video.pause(); video.srcObject=null;
}
export function makeCanvas(){const canvas=document.createElement('canvas');canvas.width=WIDTH;canvas.height=HEIGHT;return canvas;}
export function captureFrame(video,ctx){
  const w=video.videoWidth,h=video.videoHeight;
  if(!w||!h)return false;
  const ratio=WIDTH/HEIGHT,sw=Math.min(w,h*ratio),sh=Math.min(h,w/ratio);
  ctx.drawImage(video,(w-sw)/2,(h-sh)/2,sw,sh,0,0,WIDTH,HEIGHT);return true;
}
