import {studio} from './model.js?v=33';
import {analyze} from './photo.js';
const $=id=>document.getElementById(id);
import {actions} from './motion.js?v=33';
const groups={
  Face:['skin','mood','cheeks','width','nose','smile'],
  Style:['style','hair','beard','brows','hat'],
  Eyes:['iris','frames','eyes','spacing'],
  Outfit:['top','shirt','bottom','pants','shoes','sole','pattern'],
  Extras:['accent','bag','prop','neck','watch','earrings','gloves'],
  Body:['height','build']
};
const settings={
  skin:['Skin tone','#ffdfbf','#f8c298','#e7a477','#bf7853','#965238','#68392c','#452d27'],
  width:['Face width',84,114,100],eyes:['Eye size',72,132,100],
  spacing:['Eye spacing',30,41,35],smile:['Smile',-5,14,9],
  style:['Haircut','Sweep','Curls','Bob','Bald','Long','Side part','Buzz','Fade','Braids','Coils','Bun','Double buns','Ponytail','Pigtails','Mohawk','Waves','Fringe'],
  beard:['Facial hair','None','Mustache','Stubble','Beard'],
  brows:['Brows','Arch','Straight','Bold','Angled'],
  nose:['Nose size',55,155,100],height:['Height',85,114,100],build:['Body width',83,120,100],
  mood:['Expression','Custom','Happy','Sad','Surprised','Calm'],
  cheeks:['Cheeks','Blush','Freckles','None'],
  top:['Top','Sweater','T-shirt','Jacket','Hoodie'],
  bottom:['Bottom','Pants','Jeans','Shorts','Skirt','Dress'],
  shoes:['Shoes','Sneakers','Boots','Sandals'],
  sole:['Shoe color','#fff9ec','#313048','#ae572d','#679ea3','#f48265'],
  pattern:['Pattern or logo','Plain','Stripes','Dots','Heart','Star'],
  accent:['Accessory & motif color','#faad41','#394971','#c25b41','#99ceaf','#f7cced','#ebebf3'],
  hat:['Headwear','None','Cap','Beanie','Headphones'],
  bag:['Bag','None','Backpack','Shoulder bag','Handbag'],
  prop:['Hold','None','Phone','Coffee','Book'],
  watch:['Watch','Off','On'],earrings:['Earrings','Off','On'],gloves:['Gloves','Off','On'],
  neck:['Neckwear','None','Scarf','Necklace'],
  action:['Motion',...actions],
  hair:['Hair color','#402832','#211d22','#804226','#b55d3b','#f4be69','#c5bec8','#8952bc'],
  iris:['Eye color','#39272a','#171621','#77442d','#5f7647','#426a85','#64546b'],
  frames:['Glasses','None','Black','Gold','Crystal','Shades'],
  pants:['Pants or skirt color','#344268','#262733','#487bb0','#966345','#4c6352','#804059','#dac7a4'],
  shirt:['Top color','#ff643b','#6979fe','#3cab91','#f3ac32','#fa83aa','#363449','#faf3de']
};
const defaults=Object.fromEntries(Object.entries(settings).map(([k,a])=>[k,typeof a[1]==='number'?a[3]:a[1]]));
let p={...defaults},tab='Face',scene;
try{scene=studio($('view'))}catch(e){$('status').textContent='3D preview needs WebGL. Enable graphics acceleration and reload.';throw e}
let other=null,slot=1;
function render(){
  const pals=slot===1?[p,other]:[other,p];
  scene.build(...pals.filter(Boolean));
  $('heading').textContent=other?'Editing pal '+slot:'Make it yours';
  $('motion').value=p.action;
  const full=p.bag==='Handbag'&&p.prop!=='None';
  const needBoth=['Arms crossed','Hands on hips'].includes(p.action);
  const needOne=['Wave','Think','Thumbs up','Blow kiss'].includes(p.action);
  const hint=$('carryHint');
  hint.hidden=!(needOne&&full||needBoth&&(p.bag==='Handbag'||p.prop!=='None'));
  hint.textContent=needBoth?'For the full pose, free both hands in Extras.':'For the full gesture, set Hold or Handbag to None in Extras.';
  $('switcher').hidden=!other;
  $('switcher').textContent='Edit pal '+(3-slot);
  $('pair').textContent=other?'Keep this pal':'+ Add pal';
  $('pause').textContent=scene.paused?'Play':'Pause';
}
function validate(values,base){
  const next={...base};
  for(const [key,[,a,b,...rest]] of Object.entries(settings)){
    if(!Object.hasOwn(values,key))continue;
    const v=values[key];
    if(typeof a==='number'&&Number.isFinite(v))next[key]=Math.max(a,Math.min(b,Math.round(v)));
    else if(typeof a==='string'&&(a.startsWith('#')?typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v):[a,b,...rest].includes(v)))next[key]=v;
    else throw Error('Invalid setting');
  }
  return next;
}
function update(values){p=validate(values,p);render();panel();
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
      el.oninput=()=>{out.value=p[key]=+el.value;if(key==='smile'){p.mood='Custom';$('mood').value=p.mood}render()};
    }else if(p[key].startsWith('#')){
      el.type='color';const colors=document.createElement('div');colors.className='colors';box.append(colors);
      for(const value of options){
        const swatch=button(colors,'',()=>update({[key]:value}),value===p[key]);
        swatch.style.background=value;swatch.setAttribute('aria-label',label+' '+value);
      }
      el.oninput=()=>{p[key]=el.value;render();colors.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false'))};
      colors.append(el);
    }else{
      for(const value of options)el.add(new Option(value,value));
      el.onchange=()=>{p[key]=el.value;if(key==='bottom'&&el.value==='Jeans'){p.pants='#487bb0';panel()}render()};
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
  for(const [key,[,...a]] of Object.entries(settings)){
    if(key==='action')continue;
    if(['hat','bag','beard','neck','prop','watch','earrings','gloves'].includes(key)&&Math.random()<.57){values[key]=a[0];continue}
    values[key]=typeof a[0]==='number'?a[0]+Math.random()*(a[1]-a[0]):a[Math.floor(Math.random()*a.length)];
  }
  update(values);$('status').textContent='New look ready to edit.';
};
$('busy').oncancel=e=>e.preventDefault();
async function photo(file){
  if(!file||$('busy').open)return;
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
$('export').onclick=()=>download('pocket-pal.json','data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify({version:3,avatar:slot===1?p:other,partner:slot===1?other:p},null,2)));
$('load').onclick=()=>$('json').click();
$('json').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;e.target.value='';
  try{
    if(file.size>50000)throw Error();
    const data=JSON.parse(await file.text());
    if(![1,3].includes(data.version)||!data.avatar||!['skin','shirt','hair','style'].every(k=>Object.hasOwn(data.avatar,k)))throw Error();
    const first=validate(data.avatar,defaults);
    const second=data.partner?validate(data.partner,defaults):null;
    request++;p=first;other=second;slot=1;render();panel();$('status').textContent='Design opened.';
  }catch{$('status').textContent='Choose a valid Pocket Pal JSON design.'}
};
for(const name of actions)$('motion').add(new Option(name,name));
$('motion').onchange=e=>{p.action=e.target.value;scene.pause(false);render()};
$('pause').onclick=()=>{scene.pause(!scene.paused);$('pause').textContent=scene.paused?'Play':'Pause'};
$('pair').onclick=()=>{
  request++;
  if(other){other=null;slot=1}
  else{other=p;slot=2;p={...defaults,style:'Bob',shirt:'#6979fe',action:'Wave',hair:'#804226'}}
  render();panel();
};
$('switcher').onclick=()=>{request++;[p,other]=[other,p];slot=3-slot;render();panel()};
function view(){scene.setView($('transparent').checked?null:$('bg').value,+$('tilt').value,+$('light').value,$('shadow').checked)}
for(const id of ['tilt','bg','shadow','transparent','light'])$(id).oninput=()=>{if(id==='bg')$('transparent').checked=false;view()};
$('center').onclick=()=>{spin(false);scene.reset();$('tilt').value=4;view()};
for(const id of ['gif','video','stl','mf'])$(id).onclick=async()=>{
  $('job').textContent='Preparing export…';$('busy').showModal();
  const progress=n=>$('job').textContent='Creating file · '+n+'%';
  try{
    const movie=id==='gif'||id==='video';
    const blob=movie?await scene.movie(id,progress):
      await (await import('./print.js?v=33')).figurine(p,+$('mm').value,$('name').value,id==='mf',progress);
    const ext=id==='video'?(blob.type.includes('mp4')?'mp4':'webm'):id==='mf'?'3mf':id;
    const url=URL.createObjectURL(blob);download('pocket-pal.'+ext,url);
    setTimeout(()=>URL.revokeObjectURL(url),60000);$('status').textContent='Export ready · '+ext.toUpperCase();
  }catch(e){console.error(e);$('status').textContent='Export failed. Try another browser or a simpler design.'}
  finally{$('busy').close()}
};
view();update(defaults);
