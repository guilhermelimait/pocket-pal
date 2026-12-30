// node tests/accessories.cjs (Node 22.12+)
const assert=require('node:assert/strict');
const T=require('../vendor/three.min.js');global.window={THREE:T};
async function check(){
  const {character,dispose}=await import('../character.js');
  const {pose,actions}=await import('../motion.js');
  const avatar=require('../gallery/pal-01.json').avatar;
  const handPos=new T.Vector3(),anchor=new T.Vector3(),up=new T.Vector3(),bounds=new T.Box3();
  const options={
    hat:['None','Cap','Beanie','Headphones'],neck:['None','Scarf','Necklace'],
    watch:['On','Off'],gloves:['Off','On'],earrings:['On','Off'],
    style:['Sweep','Curls','Bob','Bald','Long','Side part','Buzz','Fade','Braids','Coils','Bun','Double buns','Ponytail','Pigtails','Mohawk','Waves','Fringe'],
    frames:['None','Black','Gold','Crystal','Shades'],pattern:['Plain','Heart','Star','Dots','Stripes'],
    shoes:['Boots','Sandals','Sneakers'],bottom:['Pants','Jeans','Skirt','Shorts','Dress'],
    top:['Hoodie','Jacket','T-shirt','Sweater'],beard:['Beard','Stubble','Mustache','None']
  };
  const seen=new Set();
  let builds=0,frames=0;
  for(const bag of ['None','Backpack','Shoulder bag','Handbag'])
  for(const prop of ['None','Phone','Coffee','Book'])
  for(const [height,build,width] of [[85,83,84],[100,100,100],[114,120,114]])
  for(const action of actions){
    const p={...avatar,action,bag,prop,height,build,width,nose:100,accent:'#faad41',sole:'#ae572d'};
    let i=0;
    for(const [key,values] of Object.entries(options))p[key]=values[(builds+Math.floor(builds/(i++ + 2)))%values.length];
    for(const key in options)seen.add(key+'='+p[key]);
    const r=character(p);
    builds++;
    const grips=r.arms.filter(a=>a.grip);
    assert.equal(grips.length,Number(prop!=='None')+Number(bag==='Handbag'));
    if(bag!=='None')assert(r.base.getObjectByName(bag));
    if(prop!=='None')assert(r.base.getObjectByName(prop));
    for(let frame=0;frame<60;frame++){
      pose(r,frame/15);r.base.updateMatrixWorld(true);frames++;
      r.base.traverse(o=>{if(!o.matrixWorld.elements.every(Number.isFinite))throw Error('Invalid transform '+action)});
      for(const {s,thumb,hand,grip} of r.arms){
        assert(thumb.position.x*s>0,'Reversed thumb '+action);
        if(!grip&&action==='Stand')assert(thumb.position.z>Math.abs(thumb.position.x)*2,'Resting thumb should face forward');
        if(!grip&&action==='Thumbs up'&&s===(prop==='None'?1:-1)){
          up.setFromMatrixPosition(thumb.matrixWorld).sub(handPos.setFromMatrixPosition(hand.matrixWorld));
          assert(up.y>.14,'Thumb must point up');
        }
      }
      for(const {hand,grip} of grips){
        handPos.setFromMatrixPosition(hand.matrixWorld);
        anchor.setFromMatrixPosition(grip.matrixWorld);
        assert(handPos.distanceTo(anchor)<.06,'Lost grip '+grip.name);
        bounds.setFromObject(grip);
        assert(bounds.min.y>=-1.99601,[bag,prop,action,frame,bounds.min.y].join(' '));
        up.setFromMatrixColumn(grip.matrixWorld,1).normalize();
        assert(up.y>(grip.name==='Handbag'?.95:.9999),'Tilted '+grip.name);
      }
    }
    dispose(r.base);
  }
  for(const key in options)for(const value of options[key])assert(seen.has(key+'='+value),key+' '+value);
  console.log(builds,'outfits and poses,',frames,'frames passed');
}
check().catch(e=>{console.error(e);process.exitCode=1});
