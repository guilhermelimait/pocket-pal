import {character,dispose} from './character.js?v=31';
import {pose} from './motion.js?v=31';
// All dimensions are in scene units. Positive Z faces the camera.
const T = window.THREE;
export function studio(canvas) {
  const renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
  const scene = new T.Scene(), camera = new T.OrthographicCamera(-3,3,3,-3,.1,50);
  camera.position.set(0,.65,9); camera.lookAt(0,0,0);
  const root = new T.Group(); scene.add(root);
  scene.add(new T.HemisphereLight(0xfffaff,0xffdbcd,1.65));
  function light(color,power,x,y,z){
    const l=new T.DirectionalLight(color,power); l.position.set(x,y,z); scene.add(l);return l;
  }
  const key=light(0xfff2dd,2.1,-4,7,5); light(0xe4ddff,2.8,4,4,-4);

  const rigs=[],floor=new T.Group();root.add(floor);
  let zoom=1,spin=false,drag=null,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let clock=0,last=0,dirty=true,recording=false,angle=0,background=null,shadows=true;
  function build(...people){
    for(const r of rigs){dispose(r.base);root.remove(r.base)}
    rigs.length=0;dispose(floor);
    for(const p of people){
      const r=character(p);
      r.base.position.x=people.length===1?0:rigs.length?1.32:-1.32;
      root.add(r.base);rigs.push(r);
      const shadow=new T.Mesh(new T.CircleGeometry(1,48),new T.MeshBasicMaterial({color:0x493464,transparent:true,opacity:.18}));
      shadow.position.set(r.base.position.x,-1.996,0);shadow.rotation.x=-Math.PI/2;
      shadow.scale.set(1.11,.79,1);floor.add(shadow);
    }
    resize();draw();
  }
  function size(width,height){
    const h=Math.max(2.94, (rigs.length>1?3.05:1.75)*height/width)/zoom;
    camera.top=h;camera.bottom=-h;camera.right=h*width/height;camera.left=-camera.right;
    camera.updateProjectionMatrix();renderer.setSize(width,height,false);dirty=true;
  }
  function resize(){if(recording)return;const d=Math.min(devicePixelRatio,2);size(canvas.clientWidth*d,canvas.clientHeight*d)}
  new ResizeObserver(resize).observe(canvas);
  function scale(f){zoom=Math.max(.56,Math.min(2.1,zoom*f));resize()}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX};
  canvas.onpointermove=e=>{if(drag!==null){root.rotation.y+=(e.clientX-drag)*.012;drag=e.clientX;dirty=true}};
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.001))};
  canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key))root.rotation.y+=e.key==='ArrowLeft'?-.15:.15;dirty=true};

  function draw(t=clock,opaque=false){
    camera.position.set(0,.19+9*Math.sin(angle),9*Math.cos(angle));camera.lookAt(0,.19,0);
    rigs.forEach((r,i)=>{
      pose(r,t);
      const j=['Jump','Celebrate'].includes(r.p.action);
      floor.children[i].material.opacity=j?.18-.18*Math.max(0,r.body.position.y):.18;
    });
    floor.visible=shadows&&(!!background||!opaque);
    scene.background=background||(opaque?new T.Color('#ded7ff'):null);
    if(!opaque&&!background&&exporting)floor.visible=false;
    renderer.render(scene,camera);dirty=false;
  }
  let exporting=false;
  renderer.setAnimationLoop(time=>{
    const dt=Math.min(.06,(time-last)/1000);last=time;
    if(recording||document.hidden)return;
    if(spin&&drag===null){root.rotation.y+=dt*.85;dirty=true}
    if(!paused&&rigs.some(r=>r.p.action!=='Stand')){clock+=dt;dirty=true}
    if(dirty)draw();
  });
  const api={build,scale,rotate(value){spin=value},reset(){zoom=1;root.rotation.y=0;clock=0;resize()},
    pause(v){paused=v;dirty=true},get paused(){return paused},
    setView(color,tilt,brightness,shadow){
      background=color?new T.Color(color):null;angle=tilt*Math.PI/180;
      key.intensity=brightness/50;shadows=shadow;dirty=true;
    },
    png(){
      exporting=true;size(1600,1600);draw();
      try{return canvas.toDataURL()}finally{exporting=false;resize();draw()}
    },
    async movie(format,progress){
      recording=true;const start=clock,initial=root.rotation.y;
      const gif=format==='gif',pixels=gif?480:640;
      const frame=document.createElement('canvas');frame.width=frame.height=pixels;
      const ctx=frame.getContext('2d',{willReadFrequently:true});
      let stream,rec;
      try{
        size(pixels,pixels);
        function render(t){
          if(spin)root.rotation.y=initial+t*Math.PI/2;
          draw(start+t,true);ctx.drawImage(canvas,0,0);
        }
        if(gif){
          const {GIFEncoder,quantize,applyPalette}=await import('./vendor/gifenc.js');
          const enc=GIFEncoder();
          for(let i=0;i<50;i++){
            render(i*.08);
            const rgba=ctx.getImageData(0,0,pixels,pixels).data;
            const palette=quantize(rgba,192);
            enc.writeFrame(applyPalette(rgba,palette),pixels,pixels,{palette,delay:80,repeat:0});
            progress((i+1)*2);await new Promise(r=>setTimeout(r,0));
          }
          enc.finish();return new Blob([enc.bytes()],{type:'image/gif'});
        }
        const {video}=await import('./video.js');
        const result=await video(frame,render,progress);
        if(result)return result;
        const type=['video/webm;codecs=vp8','video/webm','video/mp4'].find(v=>MediaRecorder.isTypeSupported(v));
        if(!type)throw Error('No supported video encoder');
        render(0);stream=frame.captureStream(30);rec=new MediaRecorder(stream,{mimeType:type});
        const parts=[],done=new Promise((ok,fail)=>{
          rec.ondataavailable=e=>parts.push(e.data);rec.onstop=()=>ok(new Blob(parts,{type}));rec.onerror=fail;
        });
        rec.start();const then=performance.now();
        do{
          const elapsed=(performance.now()-then)/1000;render(elapsed);progress(Math.min(100,Math.round(elapsed*25)));
          await new Promise(r=>requestAnimationFrame(r));
        }while(performance.now()-then<4000);
        rec.stop();return await done;
      }finally{
        stream?.getTracks().forEach(x=>x.stop());root.rotation.y=initial;recording=false;resize();draw();
      }
    }};
  return api;
}
