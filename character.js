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
  const bagColor=p[p.bag==='Shoulder bag'?'satchelColor':p.bag==='Handbag'?'handbagColor':'packColor']||accent;
  const hatColor=p[p.hat==='Headphones'?'phonesColor':p.hat==='Beanie'?'beanieColor':'capColor']||accent;
  const top=p.bottom==='Dress'?'Sweater':p.top;
  const tee=top==='T-shirt',coat=top==='Jacket',hood=top==='Hoodie';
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
  const seated=['Sit','Sleep'].includes(p.action);
  const wide=['Run','Sneak','Walk','Dance','Jump','Celebrate'].includes(p.action);
  const lower=dress?shirt:p.pants;
  shape(shirt,[[0,-1.08],[.55,-1.08],[.61,-1.03],[.62,-.91],[.59,-.64],[.55,-.49],[.46,-.36],[0,-.24]],.76);
  part(shirt,0,-.34,0,.48,.16,.43);
  if(!skirt)shape(lower,[[0,-1.35],[.36,-1.34],[.51,-1.27],[.56,-1.14],[.55,-1.01],[0,-1.01]],.72);
  if(skirt){
    // Closed tailored shell. Each row describes height, side radius,
    // front depth and fold amplitude. Ease the hem forward over bent knees.
    const n=96,folds=p.cut==='Smooth'?0:p.cut==='Flared'?8:12;
    const flare=p.cut==='Flared'?.065:0;
    const ease=seated?.205:wide?.126:0;
    const hem=seated?1.365:1.442;
    const rings=[
      [.986,.551,.406,0],[1.046,.611,.463,.006],
      [1.124,.633,.485,.014],[1.235,.665+flare*.32,.506,.023],
      [hem-.055,.704+flare*.84,.542,.036],[hem-.017,.715+flare,.55,.039],
      [hem,.711+flare,.547,.038],[hem+.005,.684+flare,.52,.034],
      [hem-.055,.643+flare,.49,.024],[1.163,.517,.365,.006]
    ];
    const positions=[],indices=[];
    rings.forEach(([h,rx,rz,amp],row)=>{
      for(let j=0;j<n;j++){
        const a=2*PI*j/n,front=Math.cos(a),side=Math.sin(a);
        const fold=folds?amp*(Math.cos(folds*a)-.19*Math.cos(2*folds*a)):0;
        const f=Math.min(1,Math.max(0,(h-.986)/.20));
        const drape=(rx+fold)*side;
        const depth=(rz+fold)*front+ease*f*Math.max(0,front)**.65;
        const y=-h+.012*fold/.04+f*(seated?.056:0)*Math.max(0,front);
        positions.push(drape,y,depth);
        const k=row*n+j,next=row*n+(j+1)%n;
        if(row)indices.push(k-n,k,next,next,next-n,k-n);
      }
    });
    const end=(rings.length-1)*n;
    for(let i=1;i<n-1;i++)indices.push(0,i,i+1,end,end+i+1,end+i);
    const geo=new T.BufferGeometry();
    geo.setIndex(indices);geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.computeVertexNormals();
    part(lower,0,0,0,1,1,1,geo).name='Skirt';
    const belt=new T.Color(lower).multiplyScalar(.69);
    shape(belt,[[0,-1.079],[.618,-1.079],[.626,-1.062],[.629,-1.016],[.612,-1.003],[0,-1.003]],.763);
    if(dress)box(gold,0,-1.041,.481,.062,.032,.012);
  }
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
  // Rounded leather panels are solid meshes so they also work in print exports.
  function panel(c,x,y,z,w,h,d,r=.045){
    const q=new T.Shape();
    q.moveTo(r,0);q.lineTo(w-r,0);q.quadraticCurveTo(w,0,w,r);
    q.lineTo(w,h-r);q.quadraticCurveTo(w,h,w-r,h);q.lineTo(r,h);
    q.quadraticCurveTo(0,h,0,h-r);q.lineTo(0,r);q.quadraticCurveTo(0,0,r,0);
    const g=new T.ExtrudeGeometry(q,{depth:d,bevelEnabled:false,curveSegments:5});
    g.center();return part(c,x,y,z,1,1,1,g);
  }
  const leather=new T.Color(bagColor).multiplyScalar(.58);
  if(p.bag==='Backpack'){
    const pack=joint(trunk,0,-.871,-.543);pack.name='Backpack';parent=pack;
    panel(bagColor,0,0,0,.92,.897,.422,.198);
    panel(leather,0,-.156,-.24,.68,.406,.147,.102);
    panel(bagColor,0,-.185,-.264,.627,.299,.123,.082);
    box(gold,.19,-.065,-.341,.024,.052,.014);
    line(leather,[[-.139,.414,0],[0,.545,0],[.139,.414,0]],.04);
    parent=trunk;
    for(const s of [-1,1]){
      line(leather,[[s*.39,-1.08,-.525],[s*.552,-.996,0],[s*.392,-.94,.385],
        [s*.351,-.625,.394],[s*.381,-.398,.312],[s*.398,-.308,0],[s*.35,-.544,-.502]],.058);
      box(gold,s*.366,-.76,.425,.062,.032,.018);
    }
  }
  if(p.bag==='Shoulder bag'){
    // Both ends terminate inside the side tabs, including on wider torsos.
    const depth=skirt?(seated?.723:wide?.655:.568):.562;
    const satchel=joint(trunk,-.458,-1.114,depth);satchel.name='Shoulder bag';
    parent=satchel;
    panel(leather,0,0,0,.547,.405,.196,.075);
    panel(bagColor,0,.072,.054,.559,.239,.149,.061);
    box(gold,0,-.029,.142,.054,.043,.018);
    parent=trunk;
    line(ink,[[-.245,-.97,depth+.011],[.013,-.762,.558],[.31,-.502,.408],
      [.423,-.32,.08],[.386,-.456,-.342],[.075,-.739,-.479],
      [-.44,-.91,-.387],[-.654,-.943,.019],[-.684,-.96,depth-.012]],.039);
    for(const x of [-.68,-.242])part(gold,x,-.949,depth+.014,.043,.048,.045);
  }
  if(p.neck==='Scarf'){
    part(p.scarfColor||accent,0,-.33,0,.598,.17,.549);box(p.scarfColor||accent,-.28,-.61,.457,.10,.245,.052).rotation.z=-.16;
  }else if(p.neck==='Necklace'){
    line(p.chainColor||gold,[[-.4,-.33,.3],[0,-.62,.474],[.4,-.33,.3]],.026);part(p.chainColor||gold,0,-.645,.48,.076,.085,.03);
  }
  for(const s of [-1,1]){
    // Keep the shoes apart even at the narrowest body setting.
    const hip=joint(body,s*Math.max(.27,.276*breadth),-1.18),knee=joint(hip,0,-.318),foot=joint(knee,0,-.31);
    const bare=skirt||p.bottom==='Shorts',boot=p.shoes==='Boots',sandal=p.shoes==='Sandals';
    const leg=bare?skin:lower;
    parent=hip;
    // Round the thigh into the knee instead of rotating a square trouser hem.
    if(skirt)part(lower,0,-.116,0,.165,.209,.154);
    else if(bare)shape(lower,[[0,-.203],[.196,-.203],[.217,-.184],[.239,-.063],[.225,.05],[0,.105]],1.08);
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
      part(p.watchColor||ink,0,-.233,0,.176,.066,.181,new T.CylinderGeometry(1,.96,2,24));
      part(p.watchCase||gold,0,-.233,.164,.081,.081,.028);part('#313048',0,-.233,.184,.064,.064,.019);
    }
    parent=hand;
    const glove=p.gloves==='On'?(p.gloveColor||accent):skin;
    part(glove,0,0,0,.155,.187,.158);
    const thumb=part(glove,-s*.104,.027,.097,.077,.101,.078);
    arms.at(-1).thumb=thumb;
    const item=s>0?p.prop:p.bag==='Handbag'?'Handbag':'None';
    if(item!=='None'){
      const grip=joint(hand);grip.name=item;parent=grip;
      arms.at(-1).grip=grip;
      if(item==='Handbag'){
        // The middle of the handle is inside the palm.
        line(leather,[[-.17,-.223,.022],[-.115,-.016,0],[0,.013,0],
          [.115,-.016,0],[.17,-.223,.022]],.031);
        panel(bagColor,0,-.367,.028,.498,.352,.2,.068);
        panel(leather,0,-.291,.118,.492,.185,.057,.046);
        for(const x of [-.167,.167])part(gold,x,-.221,.133,.023,.023,.022);
        part(gold,0,-.377,.149,.039,.037,.018);
      }else if(item==='Coffee'){
        part('#fff2d6',0,.069,.205,.135,.18,.135,new T.CylinderGeometry(1,.79,2,24));
        part(p.cupColor||'#b46742',0,.043,.205,.128,.071,.128,new T.CylinderGeometry(1,.92,2,24));
        part(p.cupColor||ink,0,.243,.205,.148,.026,.148,new T.CylinderGeometry(.954,1,2,28));
        part(p.cupColor||ink,0,.269,.205,.121,.014,.121,new T.CylinderGeometry(.96,1,2,28));
        part('#fff3cb',0,.053,.331,.038,.049,.008);
      }else if(item==='Phone'){
        panel(p.phoneColor||ink,0,.069,.146,.237,.425,.059,.046);
        panel('#8fe0dc',0,.069,.178,.204,.387,.01,.031);
        panel(ink,0,.237,.184,.078,.018,.006,.008);
        part('#ffffff',0,-.096,.184,.039,.006,.004);
      }else if(item==='Book'){
        panel('#fff2cc',.024,.045,.155,.33,.396,.096,.014);
        for(const z of [.098,.215])panel(p.bookColor||accent,.015,.045,z,.364,.435,.03,.021);
        box(new T.Color(p.bookColor||accent).multiplyScalar(.58),-.143,.045,.16,.026,.218,.077);
        for(const y of [.103,.15])box('#fff1be',.026,y,.233,.091,.008,.006);
      }
      if(item!=='Handbag'){
        // Keep the thumb visible around the near edge of flat items.
        const book=item==='Book';
        if(book)grip.position.x=.055;
        thumb.position.set(book?-.108:-.112,0,book?.217:.146);
        if(book)part(glove,-.174,0,.135,.062,.088,.103);
      }
    }
  }
  parent=joint(head,0,.27);
  const z=(x,y)=>.94*Math.sqrt(Math.max(.01,1-(x/w)**2-((y-.7)/1.07)**2));
  part(skin,0,.7,0,w,1.07,.94);
  for(const s of [-1,1]){
    part(skin,s*w,.58,0,.165,.235,.14);
    part('#df886e',s*w,.58,.11,.08,.135,.04);
    if(p.earrings==='On')part(p.earColor||gold,s*w,.395,.12,.064,.08,.063);
    const x=s*p.spacing/100,r=p.eyes/100;
    const eye=joint(parent,x,.675,z(x,.675));eyes.push(eye);
    const face=parent;parent=eye;
    part(p.iris,0,0,0,.101*r,.154*r,.065);
    part('#ffffff',-.025,.052,.061,.026,.026,.015);
    parent=face;
    const tilt=p.brows==='Angled'?.06:p.mood==='Sad'?-.055:0;
    line(p.browColor||hair,[-1,0,1].map(t=>{
      const u=x+t*.12,v=.955+(p.browLift||0)*.006+tilt*s*t+(!t&&p.brows!=='Straight'?.044:0);
      return [u,v,z(u,v)+.021];
    }),(p.brows==='Bold'?.053:.032)*(p.browWeight||100)/100);
    const cheek=s*.55*w;
    if(p.cheeks==='Blush')part(new T.Color(skin).lerp(new T.Color('#ff6774'),.42),cheek,.43,z(cheek,.43),.128,.059,.028).rotation.y=s*.6;
    if(p.cheeks==='Freckles')for(let i=0;i<6;i++){
      const u=cheek+(i%3-1)*.075,v=.414+Math.sin(i*4)*.06;
      part('#954d33',u,v,z(u,v),.018,.018,.018);
    }
    if(p.frames!=='None'){
      const shade=p.frames==='Shades',clear=p.frames==='Crystal';
      const frame=shade?(p.shadesColor||ink):clear?(p.crystalColor||'#c4e5e9'):
        p.frames==='Gold'?(p.goldColor||gold):(p.frameColor||ink);
      part(frame,x,.67,1.004,1,1,1,new T.TorusGeometry(.279,.024,10,40));
      if(shade||clear){
        const lens=part((shade?p.lensColor:p.tintColor)||'#272b44',x,.67,1.004,.279,.279,.027);
        if(clear){lens.material.transparent=true;lens.material.opacity=.18;lens.material.depthWrite=false}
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
  // Update only the lip curve and end caps while dragging the slider.
  const lip=joint(mouth);
  function setSmile(value,surprised=false){
    dispose(lip);
    const previous=parent;parent=lip;
    if(surprised)part(ink,0,0,.017,.079,.084,.041);
    else line(ink,[-1,-.75,-.5,-.25,0,.25,.5,.75,1].map(t=>{
      const x=t*.195,y=value*.01*(t*t-.39);
      return [x,y,z(x,y+.238)-z(0,.238)+.021];
    }),.024);
    parent=previous;
  }
  setSmile(({Happy:13,Sad:-9,Calm:0})[p.mood]??p.smile,p.mood==='Surprised');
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
      part(hatColor,s*w*(radius+.061),.625,0,big?.244:.159,.285,.255);
    }
  }else if(covered){
    const cap=p.hat==='Cap';
    const faceParent=parent;
    parent=joint(parent);parent.scale.set(w,1,.95);
    shape(hatColor,[[0,1.216],[1.047,1.216],[1.072,1.267],[1.057,1.415],
      [.99,1.627],[.848,1.806],[.643,1.946],[.367,2.053],[0,2.096]]);
    if(cap){
      part(hatColor,0,1.239,.91,.962,.072,.685);
      part(hatColor,0,2.084,0,.111,.063,.111);
    }else{
      shape(hatColor,[[0,1.15],[1.052,1.15],[1.105,1.19],[1.105,1.354],[1.068,1.398],[0,1.398]]);
      part('#fff9ec',0,2.178,0,.209,.198,.209);
    }
    parent=faceParent;
  }
  const kiss=joint(body);parent=kiss;
  if(p.action==='Blow kiss')for(const s of [-1,1])
    part('#ff486a',s*.06,0,0,.088,.148,.054).rotation.z=-s*.56;
  return {base,body,head,legs,arms,eyes,mouth,open,height,p,kiss,setSmile};
}
