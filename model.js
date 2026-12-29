// All dimensions are in scene units. Positive Z faces the camera.
const T = window.THREE;
export function studio(canvas) {
  const renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
  const scene = new T.Scene(), camera = new T.OrthographicCamera(-3,3,3,-3,.1,50);
  camera.position.set(0,.65,9); camera.lookAt(0,0,0);
  const root = new T.Group(); scene.add(root);
  scene.add(new T.HemisphereLight(0xfffaff,0xffdbcd,1.65));
  function light(color,power,x,y,z){
    const l=new T.DirectionalLight(color,power); l.position.set(x,y,z); scene.add(l);
  }
  light(0xfff2dd,2.1,-4,7,5); light(0xe4ddff,2.8,4,4,-4);
  const shadow=new T.Mesh(new T.CircleGeometry(1,64),new T.MeshBasicMaterial({color:0x493464,transparent:true,opacity:.18}));
  shadow.position.y=-1.98; shadow.scale.set(1.13,.14,1); scene.add(shadow);
  const ball=new T.SphereGeometry(1,40,28);
  function build(p){
    for(const obj of root.children){
      if(obj.geometry!==ball)obj.geometry.dispose();
      obj.material.dispose();
    }
    root.clear();
    function part(c,x,y,z,a,b,d,geo=ball){
      const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,roughness:.65}));
      m.scale.set(a,b,d); m.position.set(x,y,z);root.add(m);return m;
    }
    function line(c,points,r){
      const path=new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q)));
      part(c,0,0,0,1,1,1,new T.TubeGeometry(path,24,r,10,false));
      for(const q of [points[0],points.at(-1)])part(c,...q,r,r,r);
    }
    const {skin,hair,shirt,style}=p, w=p.width/100, ink='#29212c';
    const z=(x,y)=>.94*Math.sqrt(Math.max(.01,1-(x/w)**2-((y-.7)/1.07)**2));
    part(skin,0,.7,0,w,1.07,.94);
    part(shirt,0,-.8,0,.63,.74,.46);
    part(shirt,0,-.34,0,.48,.16,.43);
    for(const s of [-1,1]){
      part(skin,s*w,.58,0,.165,.235,.14);
      part('#df886e',s*w,.58,.11,.08,.135,.04);
      part('#383650',s*.265,-1.49,0,.225,.407,.25);
      part('#fff9ec',s*.278,-1.815,.076,.266,.17,.39);
      part(shirt,s*.62,-.80,0,.208,.47,.235).rotation.z=s*.33;
      part(skin,s*.764,-1.18,.025,.166,.216,.172);
      const x=s*p.spacing/100, r=p.eyes/100;
      part(p.iris,x,.675,z(x,.675),.101*r,.154*r,.065);
      part('#ffffff',x-.025,.727,z(x,.675)+.061,.026,.026,.015);
      line(hair,[[x-.107,.96,z(x-.107,.96)+.026],[x,1,z(x,1)+.026],[x+.107,.96,z(x+.107,.96)+.026]],.035);
      const cheek=s*.55*w;
      part(new T.Color(skin).lerp(new T.Color('#ff6774'),.42),cheek,.43,z(cheek,.43),.128,.059,.028).rotation.y=s*.6;
      if(p.frames!=='None'){
        const frame=p.frames==='Gold'?'#ca8b37':ink;
        part(frame,x,.67,1.004,1,1,1,new T.TorusGeometry(.279,.024,12,56));
        line(frame,[[x+s*.279,.67,1.004],[s*w,.68,.11]],.023);
        line(frame,[[x-s*.279,.67,1.004],[0,.69,1.004]],.022);
      }
    }
    part(skin,0,.49,.913,.092,.084,.093);
    const smile=p.smile/100;
    line(ink,[-1,-.5,0,.5,1].map(t=>{
      const x=t*.178,y=.238+smile*t*t;return [x,y,z(x,y)+.018];
    }),.024);
    if(style!=='Bald'){
      part(hair,0,.99,-.24,w*1.065,1.01,.92);
      if(style==='Bob')part(hair,0,.52,-.43,w*1.13,1.19,.76);
      for(const s of [-1,1])part(hair,s*.91*w,style==='Bob'?.62:1,.16,.176,style==='Bob'?.87:.42,.32);
      if(style==='Curls'){
        for(let i=0;i<11;i++){
          const a=Math.PI*i/10;
          part(hair,w*.915*Math.cos(a),1.2+.49*Math.sin(a),.434,.27,.29+i%2*.06,.34);
        }
      } else {
        part(hair,-.307*w,1.534,.525,.737*w,.344,.45).rotation.z=.28;
        part(hair,.58*w,1.46,.441,.48*w,.303,.415).rotation.z=-.49;
      }
    }
  }
  let zoom=1,spin=false,drag=null;
  function size(width,height){
    const h=Math.max(2.81,1.78*height/width)/zoom;
    camera.top=h; camera.bottom=-h; camera.right=h*width/height; camera.left=-camera.right;
    camera.updateProjectionMatrix();renderer.setSize(width,height,false);
  }
  function resize(){const d=Math.min(devicePixelRatio,2);size(canvas.clientWidth*d,canvas.clientHeight*d)}
  new ResizeObserver(resize).observe(canvas);
  function scale(f){zoom=Math.max(.68,Math.min(1.8,zoom*f));resize()}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX};
  canvas.onpointermove=e=>{if(drag!==null){root.rotation.y+=(e.clientX-drag)*.012;drag=e.clientX}};
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.001))};
  canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key))root.rotation.y+=e.key==='ArrowLeft'?-.15:.15};
  let last=0,previousAngle,previousZoom,previousWidth,previousHeight,previousMesh;
  renderer.setAnimationLoop(time=>{
    if(spin&&drag===null)root.rotation.y+=Math.min(50,time-last)*.00085;
    last=time;
    if(previousAngle===root.rotation.y && previousZoom===zoom && previousWidth===canvas.width &&
       previousHeight===canvas.height && previousMesh===root.children[0])return;
    previousAngle=root.rotation.y; previousZoom=zoom; previousWidth=canvas.width;
    previousHeight=canvas.height; previousMesh=root.children[0];
    renderer.render(scene,camera);
  });
  return {build,scale,rotate(value){spin=value},reset(){zoom=1;root.rotation.y=0;resize()},
    png(){
      size(1600,1600);shadow.visible=false;renderer.render(scene,camera);
      const data=canvas.toDataURL();shadow.visible=true;resize();previousAngle=null;return data;
    }};
}

