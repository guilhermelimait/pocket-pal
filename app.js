import {studio} from './model.js?v=4';
import {analyze} from './photo.js';
const $=id=>document.getElementById(id);
import {actions} from './motion.js?v=4';
import {icon} from './icons.js?v=4';
const groups={
 Start:['sex','nickname','skin'],
 Face:['mood','cheeks','width','nose','smile','skin'],
 Hair:['style','hair','beard','brows'],
 Eyes:['frames','iris','eyes','spacing'],
 Body:['height','build'],
 Outfit:['bottom','cut','pants','top','shirt','pattern','shoes','sole'],
 Extras:['hat','bag','prop','neck','watch','earrings','gloves','accent'],
 Studio:[]
};
const titles=['Create your pal','Shape the face','Choose a hairstyle','Eyes & glasses','Set the proportions','Pick an outfit','Add accessories','Set the scene'];
const steps=Object.keys(groups);
const presets={
 Male:{style:'Sweep',shirt:'#ff643b',hair:'#402832',bottom:'Pants',pants:'#344268',height:100,build:100},
 Female:{style:'Bob',shirt:'#9b83ed',hair:'#623b32',bottom:'Skirt',pants:'#485997',height:98,build:94},
 Custom:{style:'Curls',shirt:'#24aa97',hair:'#392d43',bottom:'Jeans',pants:'#487bb0',height:100,build:100}
};
const settings={
  sex:['Sex','Custom','Male','Female'],nickname:['Name',''],
  cut:['Skirt shape','Pleated','Smooth','Flared'],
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
  pants:['Bottom color','#344268','#262733','#487bb0','#966345','#4c6352','#804059','#dac7a4'],
  shirt:['Top color','#ff643b','#6979fe','#3cab91','#f3ac32','#fa83aa','#363449','#faf3de']
};
const defaults=Object.fromEntries(Object.entries(settings).map(([k,a])=>[k,typeof a[1]==='number'?a[3]:a[1]]));
const tileKeys=['sex','mood','style','beard','frames','bottom','cut','top','pattern','shoes','hat','bag','prop','neck'];
let p={...defaults,...presets.Custom},tab='Start',scene;
try{scene=studio($('view'))}catch(e){$('status').textContent='3D preview needs WebGL. Enable graphics acceleration and reload.';throw e}
let other=null,slot=1;
function render(){
  const pals=slot===1?[p,other]:[other,p];
  scene.build(...pals.filter(Boolean));
  updateName();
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
  $('pause').replaceChildren(icon(scene.paused?'play':'pause'));$('pause').setAttribute('aria-label',scene.paused?'Play':'Pause');
}
function validate(values,base){
  const next={...base};
  for(const [key,[,a,b,...rest]] of Object.entries(settings)){
    if(!Object.hasOwn(values,key))continue;
    const v=values[key];
    if(key==='nickname'&&typeof v==='string')next[key]=v.slice(0,24);
    else if(typeof a==='number'&&Number.isFinite(v))next[key]=Math.max(a,Math.min(b,Math.round(v)));
    else if(typeof a==='string'&&(a.startsWith('#')?typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v):[a,b,...rest].includes(v)))next[key]=v;
    else throw Error('Invalid setting');
  }
  return next;
}
function update(values){p=validate(values,p);render();panel();
}
const tilePositions=new Map();
let offset=0;
for(const key of tileKeys)for(const value of settings[key].slice(1))tilePositions.set(key+value,offset++);
const rows=Math.ceil(offset/10);
function element(tag,parent,cls,text){
  const node=document.createElement(tag);node.className=cls||'';
  if(text!==undefined)node.textContent=text;parent.append(node);return node;
}
function selectTab(name){
  tab=name;panel();
  if(innerWidth<=999)window.scrollTo({top:document.querySelector('header').offsetHeight});
  else window.scrollTo({top:0});
}
const nav=document.querySelector('nav');
for(const name of steps){
  const b=element('button',nav,'',name);
  b.prepend(icon(name));b.onclick=()=>selectTab(name);
}
for(const el of document.querySelectorAll('[data-icon]'))el.prepend(icon(el.dataset.icon));
$('prev').onclick=()=>selectTab(steps[steps.indexOf(tab)-1]);
$('next').onclick=()=>tab==='Studio'?$('out').showModal():selectTab(steps[steps.indexOf(tab)+1]);
$('download').onclick=()=>$('out').showModal();
$('close').onclick=()=>$('out').close();
$('out').addEventListener('click',e=>{if(e.target===$('out')&&e.clientX<$('out').getBoundingClientRect().left)$('out').close()});
function panel(){
  const box=$('panel'),i=steps.indexOf(tab);
  box.replaceChildren();
  [...nav.children].forEach((b,j)=>b.setAttribute('aria-current',i===j?'step':'false'));
  $('counter').textContent='STEP 0'+(i+1)+' / 08';
  $('title').textContent=titles[i];
  $('prev').hidden=i===0;
  $('next').replaceChildren(i===7?'Export':'Next · '+steps[i+1],icon(i===7?'download':'next'));
  $('cameraBox').hidden=tab!=='Studio';$('photoBox').hidden=tab!=='Start';
  if(tab==='Studio'){
    element('p',box,'help','Drag the preview to rotate. Pick a motion below your pal or pause to capture a pose.');
  }
  for(const key of groups[tab]){
    if(key==='cut'&&!['Skirt','Dress'].includes(p.bottom))continue;
    if(key==='pants'&&p.bottom==='Dress')continue;
    if(key==='top'&&p.bottom==='Dress')continue;
    const [label,...options]=settings[key],row=element('label',box,'row',key==='shirt'&&p.bottom==='Dress'?'Dress color':label);
    const el=document.createElement('input');el.id=key;row.htmlFor=key;
    if(key==='nickname'){
      el.type='text';el.placeholder='Give your pal a name';el.maxLength=24;el.autocomplete='off';
      el.oninput=()=>{p.nickname=el.value;updateName()};
    }else if(typeof p[key]==='number'){
      const out=element('output',row);out.value=p[key];
      el.type='range';el.min=options[0];el.max=options[1];
      el.oninput=()=>{
        out.value=p[key]=+el.value;
        if(key==='smile'){p.mood='Custom';mark('mood')}
        render();
      };
    }else if(options[0].startsWith('#')){
      el.type='color';const colors=element('div',box,'colors');colors.id=key+'List';
      for(const value of options){
        const b=element('button',colors);b.style.background=value;
        b.setAttribute('aria-label',label+' '+value);b.dataset.value=value;
        b.onclick=()=>{p[key]=value;el.value=value;render();mark(key)};
      }
      el.title='Custom color';el.oninput=()=>{p[key]=el.value;render();mark(key)};
      colors.append(el);mark(key);
    }else{
      row.removeAttribute('for');row.id=key+'Label';
      const tiled=tileKeys.includes(key);
      const list=element('div',box,tiled?'tiles '+key:'segments');
      list.id=key+'List';list.setAttribute('role','group');list.setAttribute('aria-labelledby',row.id);
      for(const value of key==='sex'?['Male','Female','Custom']:options){
        const b=element('button',list);b.dataset.value=value;
        if(tiled){
          const index=tilePositions.get(key+value);
          const preview=element('span',b,'preview');
          preview.style.backgroundSize='1000% '+rows*100+'%';
          preview.style.backgroundPosition=(index%10)*100/9+'% '+Math.floor(index/10)*100/(rows-1)+'%';
        }
        element('span',b,'caption',value);
        if(tiled)b.append(icon('check'));
        b.onclick=()=>{
          if(key==='sex'){
            if(value!==p.sex)Object.assign(p,presets[value]);
          }
          p[key]=value;
          if(key==='bottom'&&value==='Jeans')p.pants='#487bb0';
          render();
          if(key==='bottom'||key==='sex'){
            panel();document.querySelector('#'+key+'List [aria-pressed=true]').focus({preventScroll:true});
          }else mark(key);
        };
      }
      mark(key);
      if(key==='sex')element('p',box,'help','Switching presets resets hair, clothing and proportions. All styles stay available.');
      continue;
    }
    el.value=p[key];if(!el.parentNode)box.append(el);
  }
}
function mark(key){
  for(const b of $(key+'List').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.value===p[key]);
}
function updateName(){
  $('heading').textContent=(other?'Pal '+slot+' · ':'')+(p.nickname||'');
}
function spin(value){scene.rotate(value);$('spin').setAttribute('aria-pressed',value)}
$('spin').onclick=()=>spin($('spin').getAttribute('aria-pressed')!=='true');
$('minus').onclick=()=>scene.scale(.9);$('plus').onclick=()=>scene.scale(1.11);
let request=0;
$('reset').onclick=()=>{request++;spin(false);scene.reset();tab='Start';update({...defaults,...presets.Custom});$('status').textContent='Reset to the original design.'};
$('random').onclick=()=>{
  request++;
  const values={};
  for(const [key,[,...a]] of Object.entries(settings)){
    if(['action','nickname','sex'].includes(key))continue;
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
$('save').onclick=()=>{download('pocket-pal.png',scene.png());$('out').close()};
$('export').onclick=()=>download('pocket-pal.json','data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify({version:4,avatar:slot===1?p:other,partner:slot===1?other:p},null,2)));
$('load').onclick=()=>$('json').click();
$('json').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;e.target.value='';
  try{
    if(file.size>50000)throw Error();
    const data=JSON.parse(await file.text());
    if(![1,3,4].includes(data.version)||!data.avatar||!['skin','shirt','hair','style'].every(k=>Object.hasOwn(data.avatar,k)))throw Error();
    const first=validate(data.avatar,defaults);
    const second=data.partner?validate(data.partner,defaults):null;
    request++;p=first;other=second;slot=1;render();panel();$('status').textContent='Design opened.';
  }catch{$('status').textContent='Choose a valid Pocket Pal JSON design.'}
};
for(const name of actions)$('motion').add(new Option(name,name));
$('motion').onchange=e=>{p.action=e.target.value;scene.pause(false);render()};
$('pause').onclick=()=>{scene.pause(!scene.paused);$('pause').replaceChildren(icon(scene.paused?'play':'pause'));$('pause').setAttribute('aria-label',scene.paused?'Play':'Pause')};
$('pair').onclick=()=>{
  request++;
  if(other){other=null;slot=1}
  else{other=p;slot=2;tab='Start';p={...defaults,...presets.Custom,action:'Wave'}}
  render();panel();
};
$('switcher').onclick=()=>{request++;[p,other]=[other,p];slot=3-slot;render();panel()};
function view(){scene.setView($('transparent').checked?null:$('bg').value,+$('tilt').value,+$('light').value,$('shadow').checked)}
for(const id of ['tilt','bg','shadow','transparent','light'])$(id).oninput=()=>{if(id==='bg')$('transparent').checked=false;view()};
$('center').onclick=()=>{spin(false);scene.reset();$('tilt').value=4;view()};
for(const id of ['gif','video','stl','mf'])$(id).onclick=async()=>{
  $('out').close();$('job').textContent='Preparing export…';$('busy').showModal();
  const progress=n=>$('job').textContent='Creating file · '+n+'%';
  try{
    const movie=id==='gif'||id==='video';
    const blob=movie?await scene.movie(id,progress):
      await (await import('./print.js?v=4')).figurine(p,+$('mm').value,$('name').value,id==='mf',progress);
    const ext=id==='video'?(blob.type.includes('mp4')?'mp4':'webm'):id==='mf'?'3mf':id;
    const url=URL.createObjectURL(blob);download('pocket-pal.'+ext,url);
    setTimeout(()=>URL.revokeObjectURL(url),60000);$('status').textContent='Export ready · '+ext.toUpperCase();
  }catch(e){console.error(e);$('status').textContent='Export failed. Try another browser or a simpler design.'}
  finally{$('busy').close()}
};
let hideStatus;
new MutationObserver(()=>{
  $('status').classList.add('show');clearTimeout(hideStatus);
  hideStatus=setTimeout(()=>$('status').classList.remove('show'),3700);
}).observe($('status'),{childList:true});
view();render();panel();
