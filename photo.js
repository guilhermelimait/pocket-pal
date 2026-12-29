let detector;
async function setup(){
  const {FilesetResolver,FaceLandmarker}=await import('./vendor/vision.mjs');
  const files=await FilesetResolver.forVisionTasks('./vendor');
  return FaceLandmarker.createFromOptions(files,{
    baseOptions:{modelAssetPath:'./vendor/face.task'},runningMode:'IMAGE',numFaces:1
  });
}
export async function analyze(file){
  if(!['image/jpeg','image/webp','image/png'].includes(file.type)||file.size>15000000)
    throw Error('Choose a JPG, PNG or WebP under 15 MB.');
  const img=await createImageBitmap(file);
  const c=document.createElement('canvas'),ctx=c.getContext('2d',{willReadFrequently:true});
  const scale=Math.min(1,1024/Math.max(img.width,img.height));
  const w=c.width=Math.round(img.width*scale),h=c.height=Math.round(img.height*scale);
  ctx.drawImage(img,0,0,w,h); img.close();
  detector??=await setup();
  const face=detector.detect(c).faceLandmarks[0];
  if(!face)throw Error('No face found. Try a clear, front-facing portrait.');
  const distance=(i,j)=>Math.hypot((face[i].x-face[j].x)*w,(face[i].y-face[j].y)*h);
  const width=distance(234,454),height=distance(10,152);
  function color(indices,r,offset=0){
    const values=[[],[],[]];
    for(const i of indices){
      const x=Math.round(face[i].x*w),y=Math.round(face[i].y*h+offset);
      const pixels=ctx.getImageData(x-r,y-r,2*r+1,2*r+1).data;
      for(let j=0;j<pixels.length;j+=4)if(pixels[j+3])
        values.forEach((v,k)=>v.push(pixels[j+k]));
    }
    if(!values[0].length)return null;
    return '#'+values.map(v=>v.sort((a,b)=>a-b)[v.length>>1].toString(16).padStart(2,'0')).join('');
  }
  const hair=color([10,109,338],Math.ceil(width*.025),-.08*height);
  return {skin:color([50,280,101,330],Math.ceil(width*.02))||'#e3aa84',
    iris:color([468,473],Math.ceil(width*.014))||'#412f28',...(hair?{hair}:{}),
    width:Math.round(125*width/height),spacing:Math.round(79*distance(468,473)/width),
    eyes:Math.round(475*(distance(33,133)+distance(362,263))/(2*width)),
    smile:Math.round((face[13].y-(face[61].y+face[291].y)/2)*h/height*235+4)};
}
