// Sample the posed meshes on a common grid. A single solid mask removes
// intersections for STL. For 3MF the labels select four filament regions.
import {character,dispose} from './character.js?v=33';
import {pose} from './motion.js?v=33';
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
function solid(p,name){
  const r=character({...p,action:'Stand'});pose(r,0);
  const base=new T.Mesh(new T.CylinderGeometry(1.13,1.18,.19,80),new T.MeshBasicMaterial({color:p.pants}));
  base.position.y=-2.048;r.base.add(base);
  r.base.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(r.base,true),dim=bounds.getSize(new T.Vector3());
  const n=164,scale=(n-7)/Math.max(dim.x,dim.y,dim.z),grid=new Uint8Array(n**3);
  const origin=bounds.min.clone().addScaledVector(new T.Vector3(-3.137,-3.249,-3.361),1/scale);
  const palette=[p.skin,p.hair,p.shirt,p.pants];
  const colors=palette.map(c=>new T.Color(c).getRGB({},T.SRGBColorSpace));
  r.base.traverse(mesh=>{
    if(!mesh.isMesh||!mesh.visible||mesh.material.opacity<.25)return;
    const rgb=mesh.material.color.getRGB({},T.SRGBColorSpace);
    const ds=colors.map(c=>(rgb.r-c.r)**2+(rgb.g-c.g)**2+(rgb.b-c.b)**2);
    sample(mesh,grid,n,origin,scale,ds.indexOf(Math.min(...ds))+1);
  });
  dispose(r.base);
  // Raised lettering on the top face, in front of the shoes.
  if(name.trim()){
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    const W=canvas.width=Math.floor(1.48*scale),H=canvas.height=Math.round(.31*scale);
    ctx.font='bold '+H+'px Arial';ctx.textBaseline='middle';ctx.textAlign='center';
    ctx.fillText(name.trim(),W/2,H/2,W-2);
    const data=ctx.getImageData(0,0,W,H).data;
    const x0=Math.round(-origin.x*scale-W/2),z0=Math.round((.715-origin.z)*scale-H/2);
    for(let i=0;i<W*H;i++)if(data[4*i+3]>90)
      for(let y=8;y<=13;y++)grid[x0+i%W+y*n+(z0+Math.floor(i/W))*n*n]=3;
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
  return {grid,n,min,max,palette,centerX:-origin.x*scale,centerZ:-origin.z*scale};
}
// Consistent six-tetrahedron decomposition. Each crossing edge owns one
// vertex shared by adjacent triangles. Rotate Y-up into printer Z-up.
function surface(volume,mm,id){
  const {grid,n,min,max,centerX,centerZ}=volume,N=n*n;
  const verts=[],faces=[],cache=new Map(),step=mm/(max-min+1);
  const corners=[0,1,n,n+1,N,N+1,N+n,N+n+1];
  const wedges=[[0,1,3,7],[0,3,2,7],[0,2,6,7],[0,6,4,7],[0,4,5,7],[0,5,1,7]];
  const inside=i=>id?grid[i]===id:grid[i]!==0;
  const mid=(a,b)=>{
    const key=Math.min(a,b)*grid.length+Math.max(a,b);
    let v=cache.get(key);
    if(v===undefined){
      v=verts.length/3;cache.set(key,v);
      verts.push(((a%n+b%n)/2-centerX)*step,(centerZ-(Math.floor(a/N)+Math.floor(b/N))/2)*step,
        ((Math.floor(a/n)%n+Math.floor(b/n)%n)/2-min+.5)*step);
    }
    return v;
  };
  function face(a,b,c,dir){
    const i=3*a,j=3*b,k=3*c;
    const x=verts[j]-verts[i],y=verts[j+1]-verts[i+1],z=verts[j+2]-verts[i+2];
    const u=verts[k]-verts[i],v=verts[k+1]-verts[i+1],w=verts[k+2]-verts[i+2];
    if((y*w-z*v)*dir[0]+(z*u-x*w)*dir[1]+(x*v-y*u)*dir[2]>0)faces.push(a,b,c);
    else faces.push(a,c,b);
  }
  for(let z=0;z<n-1;z++)for(let y=0;y<n-1;y++)for(let x=0;x<n-1;x++){
    const a=x+y*n+z*N;
    let bits=0;
    for(let i=0;i<8;i++)if(inside(a+corners[i]))bits|=1<<i;
    if(!bits||bits===255)continue;
    for(const tet of wedges){
      const on=[],off=[];
      for(const k of tet)(bits&(1<<k)?on:off).push(k);
      if(!on.length||!off.length)continue;
      const i=on[0],j=off[0],dir=[(j&1)-(i&1),(i&4)-(j&4),((j&2)-(i&2))*2];
      const edge=(u,v)=>mid(a+corners[on[u]],a+corners[off[v]]);
      if(on.length===1)face(edge(0,0),edge(0,1),edge(0,2),dir);
      else if(off.length===1)face(edge(0,0),edge(1,0),edge(2,0),dir);
      else{
        const A=edge(0,0),B=edge(0,1),C=edge(1,0),D=edge(1,1);
        face(A,B,D,dir);face(A,D,C,dir);
      }
    }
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
    chunk+='<vertex x="'+verts[i].toFixed(4)+'" y="'+verts[i+1].toFixed(4)+'" z="'+verts[i+2].toFixed(4)+'"/>';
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
export async function figurine(p,mm,name,multi,progress){
  progress(5);await yieldUI();
  const volume=solid(p,name);progress(18);await yieldUI();
  if(!multi)return stl(surface(volume,mm,0));
  const parts=['<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources><basematerials id="1">'];
  volume.palette.forEach((c,i)=>parts.push('<base name="Filament '+(i+1)+'" displaycolor="'+c.toUpperCase()+'"/>'));
  parts.push('</basematerials>');
  const refs=[];
  for(let id=1;id<=4;id++){
    const obj=meshXML(surface(volume,mm,id),id);
    if(obj){parts.push(obj);refs.push('<component objectid="'+(id+1)+'"/>')}
    progress(18+id*15);await yieldUI();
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

