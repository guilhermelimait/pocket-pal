// Run with Node 22.12+ from the repository root: node tests/movement.cjs
const assert=require('node:assert/strict');
const THREE=require('../vendor/three.min.js');
global.window={THREE};
async function check(){
  const {pose,actions}=await import('../motion.js');
  const {character,dispose}=await import('../character.js');
  const avatar={...require('../gallery/pal-01.json').avatar,
    nose:100,mood:'Calm',top:'Sweater',pattern:'Plain',beard:'None',hat:'None',
    neck:'None',bag:'None',prop:'None',accent:'#faad41',sole:'#a44a25'};
  let count=0;
  const shaftPoint=new THREE.Vector3(),ankle=new THREE.Vector3();
  for(const shoes of ['Boots','Sneakers','Sandals'])
  for(const bottom of ['Jeans','Pants','Shorts','Skirt','Dress'])
  for(const [height,build] of [[85,83],[100,100],[114,120]]){
    const rig=character({...avatar,height,build,shoes,bottom});
    for(const action of actions){
      rig.p.action=action;
      for(let i=0;i<120;i++){
        pose(rig,i/30);
        rig.base.updateMatrixWorld(true);
        count++;
        let floor=Infinity;
        for(const {foot,knee,tread} of rig.legs){
          const e=tread.matrixWorld.elements;
          floor=Math.min(floor,e[13]-Math.hypot(e[1],e[5],e[9]));
          if(shoes==='Boots'){
            const shaft=knee.getObjectByName('boot-shaft');
            assert(shaft);
            shaftPoint.set(0,foot.position.y,0).applyMatrix4(shaft.matrixWorld);
            assert(shaftPoint.distanceTo(foot.getWorldPosition(ankle))<1e-6,'boot slipped');
          }
          for(const node of [...knee.children,...foot.children]){
            if(!node.isMesh||node===tread)continue;
            const a=node.matrixWorld.elements,pos=node.geometry.attributes.position;
            for(let j=0;j<pos.count;j++){
              const y=a[1]*pos.getX(j)+a[5]*pos.getY(j)+a[9]*pos.getZ(j)+a[13];
              if(!(y>=-1.996001))throw Error([action,shoes,bottom,i,'below floor',y].join(' '));
            }
          }
        }
        assert(Math.abs(floor+1.996-height/100*rig.airborne)<1e-6,action+' foot contact');
        for(const {hand} of rig.arms)assert(hand.matrixWorld.elements.every(Number.isFinite));
      }
    }
    dispose(rig.base);
  }
  console.log(count,'motion samples passed');
}
check().catch(e=>{console.error(e);process.exitCode=1});
