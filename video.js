// A single WebM cluster with a millisecond time base. Each frame has a
// predetermined timestamp so slow GPUs do not shorten the motion sequence.
export async function video(canvas,render,progress){
  if(!window.VideoEncoder)return null;
  const fps=20,config={codec:'vp8',width:canvas.width,height:canvas.height,bitrate:2500000,framerate:fps};
  if(!(await VideoEncoder.isConfigSupported(config)).supported)return null;
  const bytes=(...x)=>new Uint8Array(x);
  function number(n){
    const a=[n&255];while(n>255){n=Math.floor(n/256);a.unshift(n&255)}
    return bytes(...a);
  }
  const str=s=>new TextEncoder().encode(s);
  function element(id,...data){
    const size=data.reduce((s,a)=>s+(a.size??a.length),0);
    return new Blob([number(id),number(0x10000000+size),...data]);
  }
  const int=(id,value)=>element(id,number(value));
  const header=element(0x1a45dfa3,int(0x4286,1),int(0x42f7,1),int(0x42f2,4),int(0x42f3,8),
    element(0x4282,str('webm')),int(0x4287,2),int(0x4285,2));
  const duration=new DataView(new ArrayBuffer(8));duration.setFloat64(0,4000);
  const info=element(0x1549a966,int(0x2ad7b1,1000000),element(0x4489,new Uint8Array(duration.buffer)),
    element(0x4d80,str('Pocket Pal')),element(0x5741,str('Pocket Pal')));
  const tracks=element(0x1654ae6b,element(0xae,int(0xd7,1),int(0x73c5,1),int(0x83,1),
    element(0x86,str('V_VP8')),int(0x23e383,1e9/fps),element(0xe0,int(0xb0,canvas.width),int(0xba,canvas.height))));
  const blocks=[];
  let error;
  const encoder=new VideoEncoder({error:e=>error=e,output:chunk=>{
    const data=new Uint8Array(chunk.byteLength);chunk.copyTo(data);
    const ms=Math.round(chunk.timestamp/1000);
    blocks.push(element(0xa3,bytes(0x81,ms>>8,ms&255,chunk.type==='key'?128:0),data));
  }});
  try{
    encoder.configure(config);
    for(let i=0;i<4*fps;i++){
      if(error)throw error;
      render(i/fps);
      const frame=new VideoFrame(canvas,{timestamp:i*1e6/fps,duration:1e6/fps});
      try{encoder.encode(frame,{keyFrame:i%fps===0})}finally{frame.close()}
      progress(Math.round(100*(i+1)/(4*fps)));
      if(encoder.encodeQueueSize>5)await encoder.flush();
      await new Promise(resolve=>setTimeout(resolve,1));
    }
    await encoder.flush();
    if(blocks.length!==4*fps)throw Error('Missing frames');
  }finally{if(encoder.state!=='closed')encoder.close()}
  const cluster=element(0x1f43b675,int(0xe7,0),...blocks);
  return new Blob([header,element(0x18538067,info,tracks,cluster)],{type:'video/webm'});
}
