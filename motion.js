export const actions=['Idle','Walk','Run','Jump','Wave','Laugh','Celebrate','Sit','Sleep','Arms crossed','Dance','Think','Hands on hips','Sneak','Thumbs up','Spin','Blow kiss','Stand'];
const {sin,cos,PI}=Math;
const rollAxis=new window.THREE.Vector3(0,0,1);
const roll=new window.THREE.Quaternion();
// The toes point toward +Z. At phase zero the heel lands in front.
// The grounded foot moves back while the lifted foot swings forward.
function strideLeg(hip,knee,foot,phase,run,sneak){
  const swing=Math.max(0,-sin(phase));
  const reach=run?.326:sneak?.207:.274;
  const forward=reach*Math.asin(.985*cos(phase))/Math.asin(.985);
  const drop=(run?.518:sneak?.484:.546)+.043*sin(phase)**2
    -(run?.238:sneak?.108:.153)*swing**2;
  const thigh=-knee.position.y,shin=-foot.position.y;
  const cosine=(drop**2+forward**2-thigh**2-shin**2)/(2*thigh*shin);
  const flex=Math.acos(Math.max(-1,Math.min(1,cosine)));
  const angle=-Math.atan2(forward,drop)-Math.atan2(shin*sin(flex),thigh+shin*cos(flex));
  hip.rotation.set(angle,0,0);
  knee.rotation.x=flex;
  // Angle the toe down on lift-off and ease back to level before landing.
  foot.rotation.set(-angle-flex+(run?.40:.24)*swing**2*(1-.6*cos(phase)),0,0);
}
export function pose(r,t){
  const {body,head,legs,arms,eyes,mouth,open,height,p}=r,a=p.action;
  const cycle=t*2*PI,run=a==='Run',sneak=a==='Sneak',stride=run||sneak||a==='Walk';
  const gait=cycle*(run?2:sneak?.75:1),sit=a==='Sit'||a==='Sleep';
  const dance=a==='Dance',still=a==='Stand',laugh=a==='Laugh',cheer=a==='Celebrate';
  const jump=a==='Jump'||cheer,u=(t*(cheer?1.5:1))%1;
  const lift=jump&&u<.72?4*u*(.72-u)/(.72*.72):0;
  const crouch=jump&&u>=.72?sin(PI*(u-.72)/.28):0;
  // Put breathing and laughter in the upper body, keeping the support
  // foot grounded. Height is measured from the sole rather than the hip.
  const bob=still||stride||sit||jump?0:laugh?.033*sin(3*cycle):.012*sin(.5*cycle);
  body.scale.y=height;
  body.position.set(dance?.12*sin(cycle):0,0,0);
  head.position.y=-.27+bob;
  body.rotation.set(0,a==='Spin'?cycle/2:stride?.065*cos(gait):dance?.35*sin(cycle):0,0);
  head.rotation.set(a==='Sleep'?.265:laugh?-.147+.079*sin(cycle*3):run?.085:0,0,
    a==='Sleep'?.251:a==='Think'?-.181:a==='Wave'?.082:dance?.104*cos(cycle):0);
  const close=a==='Sleep'||laugh?1:still?0:Math.max(0,1-Math.abs(t%4-2)/.115);
  for(const eye of eyes)eye.scale.y=1-.93*close;
  mouth.scale.x=a==='Blow kiss'?.32:1;
  open.visible=laugh;open.scale.y=.092+.035*sin(3*cycle);
  const heart=t%2/2;
  r.kiss.visible=a==='Blow kiss'&&heart>.1&&heart<.93;
  r.kiss.position.set(.13+1.25*heart,.24+.86*heart,1.08+.35*heart);
  r.kiss.scale.setScalar(Math.sin(heart*PI));
  let lowest=Infinity;
  for(const {hip,knee,foot,s,tread} of legs){
    if(stride)strideLeg(hip,knee,foot,gait+(s<0?PI:0),run,sneak);
    else{
      const step=dance?Math.max(0,s*sin(cycle))**2:0;
      const flex=dance?.28+step*.86:0;
      hip.rotation.set(sit?-1.49:jump?-.62*crouch-.43*lift:-flex*.5,0,dance?s*.16:0,'ZXY');
      knee.rotation.x=sit?1.41:jump?1.18*crouch+.87*lift:flex;
      foot.rotation.set(-(knee.rotation.x+hip.rotation.x),0,0);
      // Cancel the outward leg splay in the foot's local frame.
      if(dance)foot.quaternion.multiply(roll.setFromAxisAngle(rollAxis,-hip.rotation.z));
    }
    const drop=knee.position.y*cos(hip.rotation.x)+foot.position.y*cos(hip.rotation.x+knee.rotation.x);
    const ankleY=hip.position.y+drop*cos(hip.rotation.z);
    const pitch=stride?hip.rotation.x+knee.rotation.x+foot.rotation.x:0;
    const bottom=tread.position.y*cos(pitch)-tread.position.z*sin(pitch)
      -Math.hypot(tread.scale.y*cos(pitch),tread.scale.z*sin(pitch));
    lowest=Math.min(lowest,ankleY+bottom);
  }
  r.airborne=run?.09*cos(gait)**6:jump?.55*lift:0;
  body.position.y=-1.996-height*lowest+height*r.airborne;
  const occupied=p.prop!=='None',handsFull=occupied&&p.bag==='Handbag';
  const gestureSide=occupied&&!handsFull?-1:1;
  r.kiss.position.x*=gestureSide;
  for(const {arm,elbow,hand,thumb,grip,s} of arms){
    let spread=.32,pitch=0,bend=-.086,twist=0;
    if(stride){pitch=(run?.98:.64)*s*cos(gait)+(run?.48:.12);bend=run?-1.34:sneak?-1.04:-.32}
    if(jump){spread=.45+1.67*lift;bend=-.35}
    if(dance){spread=1.38+s*.63*sin(cycle);bend=-.71+.39*cos(cycle)}
    if(sit){pitch=-.49;bend=-.95;spread=.17}
    if(laugh){pitch=-.54;bend=-1.24}
    if(a==='Arms crossed'){pitch=-1.13;spread=-.49;bend=-.24;twist=-1.16}
    if(a==='Hands on hips'){spread=.936;bend=-.38;twist=-1.98}
    if(s===gestureSide){
      if(a==='Wave'){spread=1.44;twist=.85+.41*sin(2*cycle);bend=-.34}
      if(a==='Thumbs up'){pitch=-1.22;bend=-1.39;spread=.72}
      if(a==='Think'||a==='Blow kiss'){
        const reach=a==='Think'?0:(1-cos(cycle/2))*.5;
        pitch=-1.51;spread=-.42;bend=-1.03+reach*1.08;twist=-.51;
      }
    }
    if(grip){
      // A loaded hand uses a shorter swing. Bend the elbow to keep the
      // item in front of the hip and clear of the legs while sitting.
      const bag=grip.name==='Handbag',wave=a==='Wave'&&handsFull&&!bag;
      const swing=stride?s*cos(gait)*(run?.24:.15):dance?.135*sin(cycle):0;
      const raised=jump?.24*lift:wave?.23+.1*sin(2*cycle):0;
      spread=bag?.776:.571;
      pitch=(sit?-.55:bag?-.15:-.37)+swing-raised;
      bend=bag?(sit?-.48:-.255):(sit?-.89:-.813)-raised;
      twist=0;
    }else if(s<0&&p.bag==='Shoulder bag'&&!(s===gestureSide&&['Wave','Thumbs up','Think','Blow kiss'].includes(a))){
      // Leave space between the swinging wrist and the satchel.
      spread=Math.max(spread,.665);
    }
    arm.rotation.set(pitch,0,spread*s,'ZXY');
    elbow.rotation.set(bend,0,s*twist);
    hand.quaternion.identity();
    const thumbsUp=!grip&&s===gestureSide&&a==='Thumbs up';
    if(grip||thumbsUp){
      // Invert the full shoulder/elbow rotation, including sideways roll.
      // Keep yaw from the body so props turn with their owner.
      hand.quaternion.multiplyQuaternions(arm.quaternion,elbow.quaternion).invert();
    }
    if(grip){
      const sway=stride?.115*sin(gait):dance?.142*sin(cycle):0;
      grip.rotation.set(grip.name==='Handbag'?sway:0,grip.name==='Phone'?-.23:0,
        grip.name==='Handbag'?-.087:0);
    }
    else {
      // Raised fists point up in body space. Resting thumbs follow the wrist.
      thumb.position.set(s*(thumbsUp?.064:.044),thumbsUp?.181:.018,thumbsUp?.053:.145);
      thumb.rotation.set(thumbsUp?0:.22,0,thumbsUp?0:s*.13);
      thumb.scale.y=thumbsUp?.139:.105;
    }
  }
}
