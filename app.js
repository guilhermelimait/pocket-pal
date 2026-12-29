import {studio} from './model.js';
import {analyze} from './photo.js';
const $=id=>document.getElementById(id);
const groups={
  Face:['skin','width','eyes','spacing','smile'],
  Style:['style','hair','iris','frames'],
  Outfit:['shirt','pants']
};
const settings={
  skin:['Skin tone','#ffdfbf','#f8c298','#e7a477','#bf7853','#965238','#68392c','#452d27'],
  width:['Face width',84,114,100],eyes:['Eye size',72,132,100],
  spacing:['Eye spacing',30,41,35],smile:['Smile',-5,14,9],
  style:['Haircut','Sweep','Curls','Bob','Bald'],
  hair:['Hair color','#402832','#211d22','#804226','#b55d3b','#f4be69','#c5bec8','#8952bc'],
  iris:['Eye color','#39272a','#171621','#77442d','#5f7647','#426a85','#64546b'],
  frames:['Glasses','None','Black','Gold'],
  pants:['Pants','#344268','#262733','#487bb0','#966345','#4c6352','#804059','#dac7a4'],
  shirt:['Sweater','#ff643b','#6979fe','#3cab91','#f3ac32','#fa83aa','#363449','#faf3de']
};
const defaults=Object.fromEntries(Object.entries(settings).map(([k,a])=>[k,typeof a[1]==='number'?a[3]:a[1]]));
let p={...defaults},tab='Face',scene;
try{scene=studio($('view'))}catch(e){$('status').textContent='3D preview needs WebGL. Enable graphics acceleration and reload.';throw e}
function update(values){
  const next={...p};
  for(const [key,[,a,b,...rest]] of Object.entries(settings)){
    if(!Object.hasOwn(values,key))continue;
    const v=values[key];
    if(typeof a==='number'&&Number.isFinite(v))next[key]=Math.max(a,Math.min(b,Math.round(v)));
    else if(typeof a==='string'&&(a.startsWith('#')?typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v):[a,b,...rest].includes(v)))next[key]=v;
    else throw Error('Invalid setting');
  }
  p=next;scene.build(p);panel();
}
function button(parent,label,action,selected){
  const el=document.createElement('button');el.textContent=label;el.onclick=action;
  el.setAttribute('aria-pressed',selected);parent.append(el);return el;
}
function panel(){
  const nav=document.querySelector('nav'),box=$('panel');
  nav.replaceChildren();box.replaceChildren();
  for(const group in groups)button(nav,group,()=>{tab=group;panel()},tab===group);
  for(const key of groups[tab]){
    const [label,...options]=settings[key],row=document.createElement('label');
    row.className='row';row.htmlFor=key;row.textContent=label;box.append(row);
    const el=document.createElement(typeof p[key]==='string'&&!p[key].startsWith('#')?'select':'input');
    el.id=key;
    if(typeof p[key]==='number'){
      const out=document.createElement('output');row.append(out);out.value=p[key];
      el.type='range';el.min=options[0];el.max=options[1];
      el.oninput=()=>{out.value=p[key]=+el.value;scene.build(p)};
    }else if(p[key].startsWith('#')){
      el.type='color';const colors=document.createElement('div');colors.className='colors';box.append(colors);
      for(const value of options){
        const swatch=button(colors,'',()=>update({[key]:value}),value===p[key]);
        swatch.style.background=value;swatch.setAttribute('aria-label',label+' '+value);
      }
      el.oninput=()=>{p[key]=el.value;scene.build(p);colors.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false'))};
      colors.append(el);
    }else{
      for(const value of options)el.add(new Option(value,value));
      el.onchange=()=>{p[key]=el.value;scene.build(p)};
    }
    el.value=p[key];if(!el.parentNode)box.append(el);
  }
}
function spin(value){scene.rotate(value);$('spin').setAttribute('aria-pressed',value)}
$('spin').onclick=()=>spin($('spin').getAttribute('aria-pressed')!=='true');
$('minus').onclick=()=>scene.scale(.9);$('plus').onclick=()=>scene.scale(1.11);
let request=0;
$('reset').onclick=()=>{request++;spin(false);scene.reset();update(defaults);$('status').textContent='Reset to the original design.'};
$('random').onclick=()=>{
  request++;
  const values={};
  for(const [key,[,...a]] of Object.entries(settings))
    values[key]=typeof a[0]==='number'?a[0]+Math.random()*(a[1]-a[0]):a[Math.floor(Math.random()*a.length)];
  update(values);$('status').textContent='New look ready to edit.';
};
async function photo(file){
  if(!file)return;
  const id=++request;
  $('status').textContent='Reading facial landmarks on this device…';
  try{
    const result=await analyze(file);
    if(id!==request)return;
    update(result);$('status').textContent='Portrait applied. Adjust the colors and haircut to taste.';
  }catch(e){if(id===request)$('status').textContent=/^(No face|Choose a)/.test(e.message)?e.message:'Could not read the portrait. Check the image and local model files.'}
}
$('photo').onchange=e=>{photo(e.target.files[0]);e.target.value=''};
window.ondragover=e=>e.preventDefault();
window.ondrop=e=>{e.preventDefault();photo(e.dataTransfer.files[0])};
function download(name,url){
  const link=document.createElement('a');link.download=name;link.href=url;link.click();
}
$('save').onclick=()=>download('pocket-pal.png',scene.png());
$('export').onclick=()=>download('pocket-pal.json','data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify({version:1,avatar:p},null,2)));
$('load').onclick=()=>$('json').click();
$('json').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;e.target.value='';
  try{
    if(file.size>50000)throw Error();
    const data=JSON.parse(await file.text());
    // Original version 1 designs predate the pants palette.
    if(data.avatar && !Object.hasOwn(data.avatar, "pants"))data.avatar.pants=defaults.pants;
    if(data.version!==1||!Object.keys(settings).every(k=>Object.hasOwn(data.avatar,k)))throw Error();
    request++;update(data.avatar);$('status').textContent='Design opened.';
  }catch{$('status').textContent='Choose a valid Pocket Pal JSON design.'}
};
update(defaults);
