// Sample the posed meshes on a common grid. A single solid mask removes
// intersections for STL. For 3MF the labels select four filament regions.
import {character,dispose} from './character.js?v=45';
import {pose} from './motion.js?v=45';
const T=window.THREE;
const yieldUI=()=>new Promise(resolve=>setTimeout(resolve,1));
function sample(mesh,grid,n,origin,scale,label){
  const g=mesh.geometry, pos=g.attributes.position,idx=g.index;
  const points=[],v=new T.Vector3();
  for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld).sub(origin).multiplyScalar(scale);
    points.push([v.x,v.y,v.z]);
  }
  const spans=new Map(),count=idx?idx.count:pos.count;
  const at=i=>points[idx?idx.getX(i):i];
  for(let j=0;j<count;j+=3){
    const [x,y,z]=at(j),[u,v,b]=at(j+1),[r,s,c]=at(j+2);
    const det=(u-x)*(s-y)-(v-y)*(r-x);
    if(Math.abs(det)<1e-8)continue;
    const xmax=Math.max(x,u,r),ymax=Math.max(y,v,s);
    for(let i=Math.ceil(Math.min(x,u,r));i<=xmax;i++)
      for(let k=Math.ceil(Math.min(y,v,s));k<=ymax;k++){
        const f=((i-x)*(s-y)-(k-y)*(r-x))/det,h=((k-y)*(u-x)-(i-x)*(v-y))/det;
        if(f<0||h<0||f+h>1)continue;
        const key=i+n*k;
        if(!spans.has(key))spans.set(key,[]);
        spans.get(key).push(z+f*(b-z)+h*(c-z));
      }
  }
  for(const [key,hits] of spans){
    hits.sort((a,b)=>a-b);
    for(let k=1;k<hits.length;k+=2){
      for(let i=Math.ceil(hits[k-1]);i<=hits[k];i++)grid[key+n*n*i]=label;
    }
  }
}
function solid(p,name,n){
  const r=character({...p,action:'Stand'});pose(r,0);
  const base=new T.Mesh(new T.CylinderGeometry(1.13,1.18,.19,80),new T.MeshBasicMaterial({color:p.pants}));
  base.position.y=-2.048;r.base.add(base);
  r.base.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(r.base,true),dim=bounds.getSize(new T.Vector3());
  const scale=(n-7)/Math.max(dim.x,dim.y,dim.z),grid=new Uint8Array(n**3);
  const origin=bounds.min.clone().addScaledVector(new T.Vector3(-3.137,-3.249,-3.361),1/scale);
  const palette=[p.skin,p.hair,p.shirt,p.pants];
  const colors=palette.map(c=>new T.Color(c).getRGB({},T.SRGBColorSpace));
  const sphere=new T.SphereGeometry(1,96,64);
  let head;
  r.base.traverseVisible(mesh=>{
    if(!mesh.isMesh||!mesh.visible||mesh.material.opacity<.25)return;
    if(mesh.name==='Face surface'){
      const center=new T.Vector3().setFromMatrixPosition(mesh.matrixWorld);
      const radius=new T.Vector3().setFromMatrixScale(mesh.matrixWorld).multiplyScalar(scale);
      head={center:center.sub(origin).multiplyScalar(scale),radius};
    }
    if(mesh.geometry.type==='SphereGeometry'&&Math.max(mesh.scale.x,mesh.scale.y,mesh.scale.z)>.3)mesh.geometry=sphere;
    const rgb=mesh.material.color.getRGB({},T.SRGBColorSpace);
    const ds=colors.map(c=>(rgb.r-c.r)**2+(rgb.g-c.g)**2+(rgb.b-c.b)**2);
    sample(mesh,grid,n,origin,scale,ds.indexOf(Math.min(...ds))+1);
  });
  dispose(r.base);
  // Raised lettering on the top face, in front of the shoes.
  if(name.trim()){
    const canvas=typeof document==='undefined'?new OffscreenCanvas(1,1):document.createElement('canvas'),ctx=canvas.getContext('2d');
    const W=canvas.width=Math.floor(1.48*scale),H=canvas.height=Math.round(.31*scale);
    ctx.font='bold '+H+'px Arial';ctx.textBaseline='middle';ctx.textAlign='center';
    ctx.fillText(name.trim(),W/2,H/2,W-2);
    const data=ctx.getImageData(0,0,W,H).data;
    const x0=Math.round(-origin.x*scale-W/2),z0=Math.round((.715-origin.z)*scale-H/2);
    for(let i=0;i<W*H;i++)if(data[4*i+3]>90)
      for(let y=Math.floor(3.249+.16*scale);y<=Math.round(3.249+.227*scale);y++)grid[x0+i%W+y*n+(z0+Math.floor(i/W))*n*n]=3;
  }
  // Discard detached decorations. Flood from inside the centre of the base.
  const queue=new Int32Array(grid.length),mask=new Uint8Array(grid.length);
  const seed=Math.round(-origin.x*scale)+6*n+Math.round(-origin.z*scale)*n*n;
  if(!grid[seed])throw Error('Missing base');
  queue[0]=seed;mask[seed]=1;
  let end=1,min=n,max=0;
  const dirs=[-1,1,-n,n,-n*n,n*n];
  for(let i=0;i<end;i++){
    const a=queue[i],y=Math.floor(a/n)%n;
    min=Math.min(min,y);max=Math.max(max,y);
    for(const d of dirs)if(grid[a+d]&&!mask[a+d]){mask[a+d]=1;queue[end++]=a+d}
  }
  if(max-min<.69*n)throw Error('Disconnected body');
  for(let i=0;i<grid.length;i++)if(!mask[i])grid[i]=0;
  return {grid,n,min,max,head,palette,centerX:-origin.x*scale,centerZ:-origin.z*scale};
}
// Partition each tetrahedron just once. At three- and four-material
// junctions the regions meet on shared face and cell centroids, so both
// sides of a color boundary use exactly the same triangles.
function surface(volume,mm,multi){
  const {grid,n,min,max,centerX,centerZ}=volume,N=n*n;
  const verts=[],faces=Array.from({length:5},()=>[]),outer=[],inner=[];
  const corners=[0,1,n,n+1,N,N+1,N+n,N+n+1];
  const wedges=[[0,1,3,7],[0,3,2,7],[0,2,6,7],[0,6,4,7],[0,4,5,7],[0,5,1,7]];
  const labels=new Uint8Array(8),stride=12*n;
  let x,y,z,cache=new Map(),next=new Map();
  function point(a,b,c,d){
    const count=d!==undefined?4:c!==undefined?3:2;
    // Coordinates in twelfths of a grid cell give unique integer keys.
    const u=x*12+((a&1)+(b&1)+(c&1)+(d&1))*12/count;
    const v=y*12+((a&2)+(b&2)+(c&2)+(d&2))*6/count;
    const w=z*12+((a&4)+(b&4)+(c&4)+(d&4))*3/count;
    const key=u+stride*(v+stride*w);
    let id=cache.get(key);
    if(id===undefined){
      id=verts.length/3;cache.set(key,id);
      if(w===(z+1)*12)next.set(key,id);
      verts.push(u/12-centerX,centerZ-w/12,v/12-min+.5);
    }
    return id;
  }
  function emit(a,b,c,i,j){
    const l=labels[i],r=labels[j],A=3*a,B=3*b,C=3*c;
    const dx=verts[B]-verts[A],dy=verts[B+1]-verts[A+1],dz=verts[B+2]-verts[A+2];
    const u=verts[C]-verts[A],v=verts[C+1]-verts[A+1],w=verts[C+2]-verts[A+2];
    const dot=(dy*w-dz*v)*((j&1)-(i&1))*4+(dz*u-dx*w)*((i&4)-(j&4))+(dx*v-dy*u)*((j&2)-(i&2))*2;
    if(dot<0){const tmp=b;b=c;c=tmp}
    if(l)faces[l].push(a,b,c);
    if(r)faces[r].push(a,c,b);
    (l&&r?inner:outer).push(a,b,c);
  }
  function quad(a,b,c,d,i,j){emit(a,b,c,i,j);emit(a,c,d,i,j)}
  function split(i,j,k,l){
    const a=labels[i],b=labels[j],c=labels[k],d=labels[l];
    if(a===b&&b===c&&c===d)return;
    // Put the repeated material first.
    if(a!==b){
      if(a===c)return split(i,k,j,l);
      if(a===d)return split(i,l,j,k);
      if(b===c)return split(j,k,i,l);
      if(b===d)return split(j,l,i,k);
      if(c===d)return split(k,l,i,j);
      const all=[i,j,k,l],center=point(i,j,k,l);
      for(let m=0;m<4;m++)for(let q=m+1;q<4;q++){
        const [u,v]=all.filter((_,t)=>t!==m&&t!==q),s=all[m],t=all[q];
        quad(point(s,t),point(s,t,u),center,point(s,t,v),s,t);
      }
    }else if(a===c)emit(point(i,l),point(j,l),point(k,l),i,l);
    else if(a===d)emit(point(i,k),point(j,k),point(l,k),i,k);
    else if(c===d)quad(point(i,k),point(j,k),point(j,l),point(i,l),i,k);
    else{
      const u=point(i,k,l),v=point(j,k,l);
      quad(point(i,k),point(j,k),v,u,i,k);
      quad(point(i,l),point(j,l),v,u,i,l);
      emit(point(k,l),u,v,k,l);
    }
  }
  for(z=0;z<n-1;z++){
    for(y=0;y<n-1;y++)for(x=0;x<n-1;x++){
      const a=x+y*n+z*N;
      let same=true;
      for(let i=0;i<8;i++){
        const raw=grid[a+corners[i]];
        labels[i]=multi?raw:raw?1:0;
        if(labels[i]!==labels[0])same=false;
      }
      if(!same)for(const tet of wedges)split(tet[0],tet[1],tet[2],tet[3]);
    }
    cache=next;next=new Map();
  }
  smooth(verts,outer,inner,mm,volume);
  return {verts,faces};
}
// Fair the connected skin first. Internal color boundaries follow its
// seams but never pull them inward. Limit travel to protect small features.
function smooth(v,outer,inner,mm,{head,centerX,centerZ,min}){
  const initial=Float32Array.from(v),sum=new Float64Array(v.length);
  const degree=new Uint16Array(v.length/3),skin=new Uint8Array(degree.length);
  for(const a of outer)skin[a]=1;
  function collect(tris,external,count){
    for(let i=0;i<tris.length;i+=3)for(let k=0;k<3;k++){
      const a=tris[i+k];if(!external&&skin[a])continue;
      if(count){degree[a]++;continue}
      const b=tris[i+(k+1)%3]*3,j=3*a;
      sum[j]+=v[b];sum[j+1]+=v[b+1];sum[j+2]+=v[b+2];
    }
  }
  collect(outer,true,true);collect(inner,false,true);
  for(let pass=0;pass<16;pass++){
    sum.fill(0);collect(outer,true,false);collect(inner,false,false);
    for(let a=0;a<degree.length;a++){
      const j=3*a,d=degree[a];
      if(!d||initial[j+2]===0)continue;
      const x=.65*(sum[j]/d-v[j])+v[j]-initial[j];
      const y=.65*(sum[j+1]/d-v[j+1])+v[j+1]-initial[j+1];
      const z=.65*(sum[j+2]/d-v[j+2])+v[j+2]-initial[j+2];
      const f=1/Math.sqrt(Math.max(1,(x*x+y*y+z*z)/1.44));
      v[j]=initial[j]+f*x;v[j+1]=initial[j+1]+f*y;v[j+2]=initial[j+2]+f*z;
    }
  }
  // Recover the analytic cheek and forehead curvature. Blend out before
  // reaching raised details such as freckles, lips, hair and eyewear.
  if(head){
    const {center:c,radius:r}=head;
    for(let i=0;i<skin.length;i++)if(skin[i]){
      const j=3*i,x=v[j]+centerX-c.x,y=v[j+1]-centerZ+c.z,z=v[j+2]+min-.5-c.y;
      const radius=Math.sqrt((x/r.x)**2+(y/r.z)**2+(z/r.y)**2);
      const distance=(radius-1)*r.z;
      if(Math.abs(distance)>.95)continue;
      const t=Math.min(1,(.95-Math.abs(distance))/.65);
      const adjust=(1/radius-1)*t*t*(3-2*t);
      v[j]+=x*adjust;v[j+1]+=y*adjust;v[j+2]+=z*adjust;
    }
  }
  let height=0;
  for(let j=2;j<v.length;j+=3)height=Math.max(height,v[j]);
  const scale=mm/height;
  for(let j=0;j<v.length;j++)v[j]*=scale;
}
function region(mesh,id){
  const remap=new Int32Array(mesh.verts.length/3),verts=[],faces=mesh.faces[id];
  for(let i=0;i<faces.length;i++){
    const a=faces[i],j=a*3;
    if(!remap[a]){verts.push(mesh.verts[j],mesh.verts[j+1],mesh.verts[j+2]);remap[a]=verts.length/3}
    faces[i]=remap[a]-1;
  }
  return {verts,faces};
}
function stl({verts,faces}){
  const out=new DataView(new ArrayBuffer(84+50*faces.length/3));
  out.setUint32(80,faces.length/3,true);
  let i=84;
  const put=v=>{out.setFloat32(i,v,true);i+=4};
  for(let f=0;f<faces.length;f+=3){
    const a=3*faces[f],b=3*faces[f+1],c=3*faces[f+2];
    const x=verts[b]-verts[a],y=verts[b+1]-verts[a+1],z=verts[b+2]-verts[a+2];
    const u=verts[c]-verts[a],v=verts[c+1]-verts[a+1],w=verts[c+2]-verts[a+2];
    const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u,len=Math.hypot(nx,ny,nz);
    put(nx/len);put(ny/len);put(nz/len);
    for(const j of [a,b,c]){put(verts[j]);put(verts[j+1]);put(verts[j+2])}
    i+=2;
  }
  return new Blob([out],{type:'model/stl'});
}
function meshXML({verts,faces},id){
  if(!faces.length)return null;
  const parts=['<object id="'+(id+1)+'" type="model" name="Filament '+id+'" pid="1" pindex="'+(id-1)+'"><mesh><vertices>'];
  let chunk='';
  for(let i=0;i<verts.length;i+=3){
    chunk+='<vertex x="'+verts[i].toFixed(6)+'" y="'+verts[i+1].toFixed(6)+'" z="'+verts[i+2].toFixed(6)+'"/>';
    if(chunk.length>65536){parts.push(chunk);chunk=''}
  }
  parts.push(chunk,'</vertices><triangles>');chunk='';
  for(let i=0;i<faces.length;i+=3){
    chunk+='<triangle v1="'+faces[i]+'" v2="'+faces[i+1]+'" v3="'+faces[i+2]+'"/>';
    if(chunk.length>65536){parts.push(chunk);chunk=''}
  }
  parts.push(chunk,'</triangles></mesh></object>');return new Blob(parts);
}
// Small ZIP writer for the three standard OPC entries of the 3MF package.
async function archive(files){
  const local=[],central=[],encoder=new TextEncoder();
  const table=Uint32Array.from({length:256},(_,c)=>{
    for(let i=0;i<8;i++)c=c&1?(c>>>1)^0xedb88320:c>>>1;
    return c;
  });
  let offset=0,bytes=0;
  for(const [name,file] of Object.entries(files)){
    const key=encoder.encode(name),src=file instanceof Blob?file:new Blob([file]);
    let crc=-1;
    const input=src.stream().pipeThrough(new TransformStream({transform(chunk,out){
      for(const b of chunk)crc=(crc>>>8)^table[(crc^b)&255];out.enqueue(chunk);
    }}));
    const compressed=await new Response(input.pipeThrough(new CompressionStream('deflate-raw'))).blob();
    const l=new DataView(new ArrayBuffer(30)),c=new DataView(new ArrayBuffer(46));
    const u16=(a,k,v)=>a.setUint16(k,v,true),u32=(a,k,v)=>a.setUint32(k,v,true);
    u32(l,0,0x04034b50);u16(l,4,20);u16(l,8,8);u16(l,12,33);u32(l,14,~crc);
    u32(l,18,compressed.size);u32(l,22,src.size);u16(l,26,key.length);
    u32(c,0,0x02014b50);u16(c,4,20);new Uint8Array(c.buffer).set(new Uint8Array(l.buffer,4),6);
    u32(c,42,offset);local.push(l,key,compressed);central.push(c,key);
    offset+=30+key.length+compressed.size;bytes+=46+key.length;
  }
  const end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);end.setUint16(8,central.length/2,true);end.setUint16(10,central.length/2,true);
  end.setUint32(12,bytes,true);end.setUint32(16,offset,true);
  return new Blob([...local,...central,end],{type:'model/3mf'});
}
export async function figurine(p,mm,name,multi,progress,n=232){
  if(![176,232,304].includes(n))throw Error('Invalid print resolution');
  if(typeof document!=='undefined'&&typeof Worker!=='undefined'&&typeof OffscreenCanvas!=='undefined'){
    const worker=new Worker(new URL('./print-worker.js?v=45',import.meta.url));
    try{
      return await new Promise((resolve,reject)=>{
        worker.onmessage=({data})=>{
          if(data.error)reject(Error(data.error));
          else if(data.file)resolve(data.file);
          else progress(data.percent);
        };
        worker.onerror=reject;
        worker.postMessage({p,mm,name,multi,n});
      });
    }finally{worker.terminate()}
  }
  progress(5);await yieldUI();
  const volume=solid(p,name,n);progress(18);await yieldUI();
  const mesh=surface(volume,mm,multi);progress(60);await yieldUI();
  if(!multi)return stl({verts:mesh.verts,faces:mesh.faces[1]});
  const parts=['<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources><basematerials id="1">'];
  volume.palette.forEach((c,i)=>parts.push('<base name="Filament '+(i+1)+'" displaycolor="'+c.toUpperCase()+'"/>'));
  parts.push('</basematerials>');
  const refs=[];
  for(let id=1;id<=4;id++){
    const obj=meshXML(region(mesh,id),id);
    if(obj){parts.push(obj);refs.push('<component objectid="'+(id+1)+'"/>')}
    progress(60+id*6);await yieldUI();
  }
  parts.push('<object id="6" type="model" name="Pocket Pal"><components>',...refs,
    '</components></object></resources><build><item objectid="6"/></build></model>');
  progress(85);await yieldUI();
  return archive({
    '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>',
    '_rels/.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>',
    '3D/3dmodel.model':new Blob(parts)
  });
}

