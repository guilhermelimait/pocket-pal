export const actions=['Idle','Walk','Run','Jump','Wave','Laugh','Celebrate','Sit','Sleep','Arms crossed','Dance','Think','Hands on hips','Sneak','Thumbs up','Spin','Blow kiss','Stand'];
const {sin,cos,PI}=Math;
// The toes point toward +Z. At phase zero the heel lands in front.
// The grounded foot moves back while the lifted foot swings forward.
function strideLeg(hip,knee,foot,phase,run,sneak){
  const swing=Math.max(0,-sin(phase));
  const reach=run?.35:sneak?.215:.274;
  const forward=reach*Math.asin(.985*cos(phase))/Math.asin(.985);
  const drop=(run?.495:sneak?.453:.546)+.043*sin(phase)**2
    -(run?.25:sneak?.108:.153)*swing**2;
  const thigh=-knee.position.y,shin=-foot.position.y;
  const cosine=(drop**2+forward**2-thigh**2-shin**2)/(2*thigh*shin);
  const flex=Math.acos(Math.max(-1,Math.min(1,cosine)));
  const angle=-Math.atan2(forward,drop)-Math.atan2(shin*sin(flex),thigh+shin*cos(flex));
  hip.rotation.set(angle,0,0);
  knee.rotation.x=flex;
  foot.rotation.x=-angle-flex;
}
export function pose(r,t){
  const {body,head,legs,arms,eyes,mouth,open,height,p}=r,a=p.action;
  const cycle=t*2*PI,run=a==='Run',sneak=a==='Sneak',stride=run||sneak||a==='Walk';
  const gait=cycle*(run?2:sneak?.75:1),sit=a==='Sit'||a==='Sleep';
  const dance=a==='Dance',still=a==='Stand',laugh=a==='Laugh',cheer=a==='Celebrate';
  const jump=a==='Jump'||cheer,u=(t*(cheer?1.5:1))%1;
  const lift=jump&&u<.72?4*u*(.72-u)/(.72*.72):0;
  const crouch=jump&&u>=.72?sin(PI*(u-.72)/.28):0;
  body.scale.y=height;
  body.position.set(dance?.16*sin(cycle):0,1.996*(height-1)+height*(
    sit?-.51:sneak?-.115:stride?(run?.107:.043)*sin(gait)**2:
    jump?lift*.55-crouch*.116:still?0:laugh?.055*sin(3*cycle):dance?.088*cos(2*cycle):.016*sin(.5*cycle)),0);
  body.rotation.set(0,a==='Spin'?cycle/2:stride?.065*cos(gait):dance?.35*sin(cycle):0,dance?.078*sin(cycle):0);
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
  for(const {hip,knee,foot,s} of legs){
    if(stride)strideLeg(hip,knee,foot,gait+(s<0?PI:0),run,sneak);
    else{
    hip.rotation.set(sit?-1.49:
      jump?-.62*crouch-.43*lift:dance?-.34*Math.max(0,s*sin(cycle)):0,0,dance?s*.21:0);
    knee.rotation.x=sit?1.41:jump?1.18*crouch+.87*lift:0;
    foot.rotation.x=-(knee.rotation.x+hip.rotation.x);
    }
    lowest=Math.min(lowest,hip.position.y-.318*cos(hip.rotation.x)-.31*cos(hip.rotation.x+knee.rotation.x)-.188);
  }
  if(stride||sit||jump)body.position.y=-1.996-height*lowest+height*(
    run?.09*cos(gait)**6:jump?.55*lift:0);
  for(const {arm,elbow,hand,thumb,s} of arms){
    let spread=.32,pitch=0,bend=-.086,twist=0;
    if(stride){pitch=(run?.98:.64)*s*cos(gait)+(run?.48:.12);bend=run?-1.34:sneak?-1.04:-.32}
    if(jump){spread=.45+1.67*lift;bend=-.35}
    if(dance){spread=1.38+s*.63*sin(cycle);bend=-.71+.39*cos(cycle)}
    if(sit){pitch=-.49;bend=-.95;spread=.17}
    if(laugh){pitch=-.54;bend=-1.24}
    if(a==='Arms crossed'){pitch=-1.13;spread=-.49;bend=-.24;twist=-1.16}
    if(a==='Hands on hips'){spread=.936;bend=-.38;twist=-1.98}
    if(s>0){
      if(a==='Wave'){spread=1.44;twist=.85+.41*sin(2*cycle);bend=-.34}
      if(a==='Thumbs up'){pitch=-1.22;bend=-1.39;spread=.72}
      if(a==='Think'||a==='Blow kiss'){
        const reach=a==='Think'?0:(1-cos(cycle/2))*.5;
        pitch=-1.51;spread=-.42;bend=-1.03+reach*1.08;twist=-.51;
      }
    }
    arm.rotation.set(pitch,0,spread*s,'ZXY');
    elbow.rotation.set(bend,0,s*twist);hand.rotation.x=p.prop!=='None'&&s>0?-(pitch+bend):0;
    thumb.position.y=s>0&&a==='Thumbs up'?-.179:.027;
  }
}
