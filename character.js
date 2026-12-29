const T=window.THREE, PI=Math.PI;
const ball=new T.SphereGeometry(1,32,22);
function joint(parent,x=0,y=0,z=0){
  const node=new T.Group();node.position.set(x,y,z);parent.add(node);return node;
}
export function dispose(group){
  group.traverse(o=>{if(o.isMesh){if(o.geometry!==ball)o.geometry.dispose();o.material.dispose()}});
  group.clear();
}
export function character(p){
  const base=new T.Group(),body=joint(base),head=joint(body,0,-.27),legs=[],arms=[],eyes=[];
  const covered=['Cap','Beanie'].includes(p.hat);
  const style=p.style,phones=p.hat==='Headphones';
  const {skin,hair,shirt,accent}=p, w=p.width/100, ink='#29212c',gold='#ecb044';
  const tee=p.top==='T-shirt',coat=p.top==='Jacket',hood=p.top==='Hoodie';
  const breadth=p.build/100,height=p.height/100;
  const trunk=joint(body);trunk.scale.x=breadth;
  let parent=trunk;
  function part(c,x,y,z,a,b,d,geo=ball){
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,roughness:.7,side:T.DoubleSide}));
    m.scale.set(a,b,d);m.position.set(x,y,z);parent.add(m);return m;
  }
  function box(c,x,y,z,a,b,d){return part(c,x,y,z,a,b,d,new T.BoxGeometry(2,2,2))}
  function line(c,points,r){
    const curve=new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q)));
    part(c,0,0,0,1,1,1,new T.TubeGeometry(curve,Math.max(6,points.length*4),r,8,false));
    for(const q of [points[0],points.at(-1)])part(c,...q,r,r,r);
  }
  function shape(c,rings,depth=1){
    const pts=rings.map(([r,y])=>new T.Vector2(r,y));
    return part(c,0,0,0,1,1,depth,new T.LatheGeometry(pts,36));
  }
  const dress=p.bottom==='Dress', skirt=dress||p.bottom==='Skirt';
  const lower=dress?shirt:p.pants;
  shape(shirt,[[0,-1.08],[.55,-1.08],[.61,-1.03],[.62,-.91],[.59,-.64],[.55,-.49],[.46,-.36],[0,-.24]],.76);
  part(shirt,0,-.34,0,.48,.16,.43);
  shape(lower,[[0,-1.35],[.36,-1.34],[.51,-1.27],[.56,-1.14],[.55,-1.01],[0,-1.01]],.72);
  if(skirt)shape(lower,[[0,-1.42],[.73,-1.42],[.72,-1.38],[.59,-.98],[.54,-.94],[0,-.94]],.81);
  if(hood){
    part(shirt,0,-.38,-.31,.61,.32,.4);
    part(shirt,0,-.9,.41,.32,.13,.084);
    for(const s of [-1,1])line('#fff4de',[[s*.108,-.37,.415],[s*.14,-.68,.46]],.018);
  }
  if(coat){
    box(ink,0,-.735,.415,.04,.325,.06);
    for(const s of [-1,1])line(accent,[[s*.23,-.33,.36],[s*.09,-.62,.45]],.033);
  }
  if(p.pattern==='Stripes')for(const [y,r] of [[-.64,.59],[-.81,.615],[-.98,.62]])
    shape(accent,[[0,y-.034],[r+.008,y-.034],[r+.008,y+.034],[0,y+.034]],.77);
  if(p.pattern==='Dots')for(let j=0;j<3;j++)for(let i=-2;i<=2;i++){
    const x=i*.176+.03*(j%2);part(accent,x,-.62-j*.16,.456*Math.sqrt(1-(x/.6)**2),.038,.038,.03);
  }
  if(p.pattern==='Star'){
    const star=new T.Shape();
    for(let i=0;i<10;i++){
      const a=i*PI/5,r=i%2?.1:.21;star[i?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a));
    }
    star.closePath();part(accent,0,-.73,.39,1,1,1,new T.ExtrudeGeometry(star,{depth:.1,bevelEnabled:false}));
  }
  if(p.pattern==='Heart'){
    for(const s of [-1,1])part(accent,s*.069,-.726,.454,.104,.176,.052).rotation.z=-s*.56;
  }
  if(p.bag==='Backpack'){
    part(accent,0,-.78,-.56,.54,.56,.295);box(accent,0,-.8,-.555,.428,.369,.23);
    part(ink,0,-.93,-.781,.34,.19,.115);
    for(const s of [-1,1])line(accent,[[s*.37,-.91,.37],[s*.415,-.465,.326],[s*.434,-.32,-.02],[s*.38,-.62,-.56]],.059);
  }
  if(['Shoulder bag','Handbag'].includes(p.bag)){
    const cross=p.bag==='Shoulder bag';
    line(ink,cross?[[-.43,-.35,.20],[-.17,-.55,.47],[.23,-.83,.47],[.65,-1.04,.375]]:
      [[.5,-1.19,.39],[.7,-.91,.39],[.91,-1.19,.39]],.037);
    box(accent,.70,-1.31,.4,.247,.202,.101);part(gold,.70,-1.29,.50,.057,.048,.025);
  }
  if(p.neck==='Scarf'){
    part(accent,0,-.33,0,.598,.17,.549);box(accent,-.28,-.61,.457,.10,.245,.052).rotation.z=-.16;
  }else if(p.neck==='Necklace'){
    line(gold,[[-.4,-.33,.3],[0,-.62,.474],[.4,-.33,.3]],.026);part(gold,0,-.645,.48,.076,.085,.03);
  }
  for(const s of [-1,1]){
    // Keep the shoes apart even at the narrowest body setting.
    const hip=joint(body,s*Math.max(.27,.276*breadth),-1.18),knee=joint(hip,0,-.318),foot=joint(knee,0,-.31);
    const bare=skirt||p.bottom==='Shorts',boot=p.shoes==='Boots',sandal=p.shoes==='Sandals';
    const leg=bare?skin:lower;
    parent=hip;
    // Round the thigh into the knee instead of rotating a square trouser hem.
    if(bare)shape(lower,[[0,-.203],[.196,-.203],[.217,-.184],[.239,-.063],[.225,.05],[0,.105]],1.08);
    else shape(lower,[[0,-.351],[.129,-.33],[.185,-.275],[.23,-.145],[.244,-.04],
      [.223,.045],[.149,.104],[0,.12]],1.08);
    parent=knee;
    const radius=bare?.157:.193;
    part(leg,0,0,0,radius,radius,radius);
    if(bare){parent=hip;part(skin,0,-.246,0,.158,.147,.158);parent=knee}
    // End the fabric inside the boot, without the external denim cuff.
    const hem=boot?.145:.272;
    shape(leg,[[0,-hem],[radius*.8,-hem],[radius*.94,-hem+.035],
      [radius,-.025],[radius,0],[0,.025]],1.02);
    if(boot){
      // Shaft and rim follow the tibia. The rounded ankle overlaps the shoe
      // throughout flexion, while the sole can stay planted independently.
      const rim=new T.Color(p.sole).multiplyScalar(.69);
      shape(p.sole,[[0,-.328],[.169,-.323],[.201,-.287],[.214,-.155],
        [.221,-.096],[.211,-.081],[0,-.081]],1.04).name='boot-shaft';
      shape(rim,[[0,-.138],[.226,-.138],[.233,-.128],[.233,-.083],
        [.224,-.071],[0,-.071]],1.04);
    }else if(p.bottom==='Jeans'){
      box('#d39761',s*.18,-.116,.038,.012,.093,.017);
      shape(new T.Color(p.pants).lerp(new T.Color('#ffffff'),.29),
        [[0,-.227],[.194,-.227],[.202,-.212],[.202,-.164],[.195,-.159],[0,-.159]],1.03);
    }
    parent=foot;
    const upper=sandal?skin:p.sole;
    part(upper,0,.005,-.015,.217,.151,.221);
    part(upper,0,-.025,.082,.251,.142,.358);
    const tread=part(sandal?accent:boot?new T.Color(p.sole).multiplyScalar(.42):'#fff9ec',
      0,-.119,.08,.258,.069,.372);
    legs.push({hip,knee,foot,s,tread});
    if(sandal)part(p.sole,0,-.014,.22,.254,.151,.105);
    if(p.shoes==='Sneakers')for(const z of [.19,.254])box('#ffffff',0,.094,z,.094,.016,.024);
    const arm=joint(body,s*.505*breadth,-.49),elbow=joint(arm,0,-.359),hand=joint(elbow,0,-.354);
    arms.push({arm,elbow,hand,s});
    parent=arm;part(shirt,0,-.156,0,.199,.328,.211);
    parent=elbow;part(tee?skin:shirt,0,-.119,0,tee?.133:.17,.239,tee?.148:.18);
    if(s<0&&p.watch==='On'){
      part(ink,0,-.266,0,.18,.07,.19);box(gold,0,-.266,.173,.088,.071,.027);
    }
    parent=hand;
    const glove=p.gloves==='On'?accent:skin;
    part(glove,0,0,0,.155,.187,.158);
    const thumb=part(glove,-s*.104,.027,.097,.077,.101,.078);
    arms.at(-1).thumb=thumb;
    if(s>0&&p.prop!=='None'){
      if(p.prop==='Coffee'){
        part('#fff2d6',0,.083,.237,.144,.19,.144,new T.CylinderGeometry(1,.8,2,24));
        part(ink,0,.267,.237,.16,.038,.16);
      }else if(p.prop==='Phone'){
        box(ink,0,.095,.16,.117,.21,.03);box('#8fe0dc',0,.101,.193,.098,.17,.01);
      }else{
        box(accent,.037,.04,.189,.19,.222,.06);box('#ffedc5',.05,.04,.189,.184,.198,.049);
      }
    }
  }
  parent=joint(head,0,.27);
  const z=(x,y)=>.94*Math.sqrt(Math.max(.01,1-(x/w)**2-((y-.7)/1.07)**2));
  part(skin,0,.7,0,w,1.07,.94);
  for(const s of [-1,1]){
    part(skin,s*w,.58,0,.165,.235,.14);
    part('#df886e',s*w,.58,.11,.08,.135,.04);
    if(p.earrings==='On')part(gold,s*w,.395,.12,.064,.08,.063);
    const x=s*p.spacing/100,r=p.eyes/100;
    const eye=joint(parent,x,.675,z(x,.675));eyes.push(eye);
    const face=parent;parent=eye;
    part(p.iris,0,0,0,.101*r,.154*r,.065);
    part('#ffffff',-.025,.052,.061,.026,.026,.015);
    parent=face;
    const tilt=p.brows==='Angled'?.06:p.mood==='Sad'?-.055:0;
    line(hair,[-1,0,1].map(t=>{
      const u=x+t*.109,v=.955+tilt*s*t+(!t&&p.brows!=='Straight'?.044:0);
      return [u,v,z(u,v)+.021];
    }),p.brows==='Bold'?.056:.032);
    const cheek=s*.55*w;
    if(p.cheeks==='Blush')part(new T.Color(skin).lerp(new T.Color('#ff6774'),.42),cheek,.43,z(cheek,.43),.128,.059,.028).rotation.y=s*.6;
    if(p.cheeks==='Freckles')for(let i=0;i<6;i++){
      const u=cheek+(i%3-1)*.075,v=.414+Math.sin(i*4)*.06;
      part('#954d33',u,v,z(u,v),.018,.018,.018);
    }
    if(p.frames!=='None'){
      const shade=p.frames==='Shades',clear=p.frames==='Crystal';
      const frame=p.frames==='Gold'?gold:clear?'#c4e5e9':ink;
      part(frame,x,.67,1.004,1,1,1,new T.TorusGeometry(.279,.024,10,40));
      if(shade||clear){
        const lens=part('#272b44',x,.67,1.004,.279,.279,.027);
        if(clear){lens.material.transparent=true;lens.material.opacity=.085;lens.material.depthWrite=false}
      }
      line(frame,[[x+s*.279,.67,1.004],[s*w,.68,.11]],.023);
      line(frame,[[x-s*.279,.67,1.004],[0,.69,1.004]],.022);
    }
    if(['Mustache','Beard'].includes(p.beard))
      part(hair,s*.097,.35,z(.097,.35)+.035,.13,.048,.045).rotation.z=-s*.22;
  }
  if(p.beard==='Beard'||p.beard==='Stubble'){
    const c=p.beard==='Stubble'?new T.Color(skin).lerp(new T.Color(hair),.43):hair;
    for(let i=-14;i<=14;i++){
      const x=w*i*.05,y=.019+.35*(i/14)**2;
      part(c,x,y,z(x,y),.109,p.beard==='Beard'?.159:.075,.083);
    }
  }
  const nose=p.nose/100;
  part(skin,0,.49,.913,.092*nose,.084*nose,.093*nose);
  const mouth=joint(parent,0,.238,z(0,.238));
  const face=parent;parent=mouth;
  const smile=p.mood==='Happy'?.128:p.mood==='Sad'?-.087:p.mood==='Calm'?0:p.smile/100;
  if(p.mood==='Surprised')part(ink,0,0,.017,.079,.084,.041);
  else line(ink,[-1,-.5,0,.5,1].map(t=>{
    const x=t*.178,y=smile*t*t;return [x,y,z(x,y+.238)-z(0,.238)+.018];
  }),.024);
  const open=part(ink,0,.017,.019,.158,.093,.042);open.visible=false;parent=face;
  // A continuous scalp follows the ellipsoid, down to a lower hairline
  // at the nape. Close the underside inside the head for the print sampler.
  function scalp(short){
    const verts=[],faces=[],sides=56,rows=20;
    const thickness=covered?.037:short?.048:.098;
    for(let i=0;i<=rows;i++){
      for(let j=0;j<sides;j++){
        const a=2*PI*j/sides,front=Math.cos(a);
        const edge=(short?.95:1.04)+.51*(1-front)+.21*Math.exp(-((front-.15)**2)/.035);
        const polar=i===rows?edge:edge*i/(rows-1);
        const r=i===rows?.91:1+thickness;
        verts.push(w*r*Math.sin(polar)*Math.sin(a),.7+1.07*r*Math.cos(polar),.94*r*Math.sin(polar)*front);
        if(i){
          const u=(i-1)*sides+j,v=(i-1)*sides+(j+1)%sides;
          faces.push(u,u+sides,v,v,u+sides,v+sides);
        }
      }
    }
    const center=verts.length/3;verts.push(0,.7,0);
    for(let j=0;j<sides;j++)faces.push(rows*sides+j,center,rows*sides+(j+1)%sides);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geo.setIndex(faces);geo.computeVertexNormals();
    part(hair,0,0,0,1,1,1,geo);
  }
  if(style!=='Bald'){
    const short=['Buzz','Fade','Mohawk'].includes(style);
    scalp(short);
    if(!covered&&style==='Fade')part(hair,0,1.541,.215,.858*w,.398,.58);
    if(!covered&&style==='Mohawk')for(let i=-3;i<=3;i++)
      part(hair,0,1.78-.05*i*i,i*.235,.177,.345,.216);
    if(!short){
      const long=['Bob','Long','Waves'].includes(style);
      const full=style==='Long'||style==='Waves';
      if(long)part(hair,0,full?.28:.49,-.43,w*1.082,full?1.12:.9,.695);
      for(const s of [-1,1]){
        const side=full?.23:long?.52:.968;
        part(hair,s*.89*w,side,.155,.165*w,full?.98:long?.73:.332,.305);
        if(style==='Pigtails'||(style==='Double buns'&&covered))
          part(hair,s*.994*w,covered?.61:.76,-.38,.354*w,covered?.493:.54,.39);
        if(style==='Double buns'&&!covered)part(hair,s*.846*w,1.59,-.267,.406*w,.407,.39);
        if(style==='Braids'||style==='Waves')for(let i=0;i<9;i++){
          const x=w*(.988+.048*Math.cos(i*2));
          part(hair,s*x,(covered?.968:1.072)-i*.184,phones?.415:.303,.17*w,.218,.193);
        }
      }
      if(style==='Bun')part(hair,0,covered?.652:1.862,covered?-1.045:-.32,.44*w,.432,.451);
      if(style==='Ponytail')part(hair,0,covered?.423:.604,-1.035,.407*w,covered?.721:.836,.389).rotation.x=.31;
      if(!covered){
        if(['Curls','Coils'].includes(style)){
          for(let i=0;i<11;i++){
            const a=PI*i/10;
            part(hair,w*.878*Math.cos(a),1.197+.49*Math.sin(a),.434,.27*w,.257+i%2*.06,.34);
            if(style==='Coils')part(hair,w*.981*Math.cos(a),1.232+.66*Math.sin(a),-.065,.342*w,.382,.543);
          }
        }else if(style==='Fringe'){
          for(let i=-3;i<=3;i++)part(hair,i*.233*w,1.48-.019*i*i,.68-.04*i*i,.231*w,.355,.27);
        }else{
          const s=style==='Side part'?-1:1;
          part(hair,-s*.307*w,1.475,.525,.737*w,.344,.45).rotation.z=s*.28;
          part(hair,s*.58*w,1.413,.441,.48*w,.303,.415).rotation.z=-s*.49;
        }
      }
    }
  }
  if(phones){
    const big=['Coils','Double buns'].includes(style);
    const radius=big?1.32:1.16,top=style==='Bun'?1.64:big?1.615:1.304;
    const arc=Array.from({length:25},(_,i)=>[w*radius*Math.cos(i*PI/24),.69+top*Math.sin(i*PI/24),0]);
    line(ink,arc,.073);
    for(const s of [-1,1]){
      part(ink,s*w*(radius-.04),.625,0,big?.335:.196,.345,.318);
      part(accent,s*w*(radius+.061),.625,0,big?.244:.159,.285,.255);
    }
  }else if(covered){
    const cap=p.hat==='Cap';
    const faceParent=parent;
    parent=joint(parent);parent.scale.set(w,1,.95);
    shape(accent,[[0,1.216],[1.047,1.216],[1.072,1.267],[1.057,1.415],
      [.99,1.627],[.848,1.806],[.643,1.946],[.367,2.053],[0,2.096]]);
    if(cap){
      part(accent,0,1.239,.91,.962,.072,.685);
      part(accent,0,2.084,0,.111,.063,.111);
    }else{
      shape(accent,[[0,1.15],[1.052,1.15],[1.105,1.19],[1.105,1.354],[1.068,1.398],[0,1.398]]);
      part('#fff9ec',0,2.178,0,.209,.198,.209);
    }
    parent=faceParent;
  }
  const kiss=joint(body);parent=kiss;
  if(p.action==='Blow kiss')for(const s of [-1,1])
    part('#ff486a',s*.06,0,0,.088,.148,.054).rotation.z=-s*.56;
  return {base,body,head,legs,arms,eyes,mouth,open,height,p,kiss};
}
