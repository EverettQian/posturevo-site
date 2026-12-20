import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import logo from './posturevo-mark.svg?raw';

const {sin, cos, exp, PI} = Math;
const mix = T.MathUtils.lerp;
const smooth = T.MathUtils.smoothstep;
const vec = (x,y,z) => new T.Vector3(x,y,z);
const material = (color,roughness=.65,metalness=.05) => new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide});
const group = parent => { const obj=new T.Group(); parent.add(obj); return obj; };
function mesh(parent, geo, mat, x=0,y=0,z=0) {
  const m=new T.Mesh(geo,mat); m.position.set(x,y,z); parent.add(m); return m;
}
function box(parent,mat,w,h,d,r,x,y,z) {
  return mesh(parent,new RoundedBoxGeometry(w,h,d,3,r),mat,x,y,z);
}

function textile(base,open=false) {
  const c=document.createElement('canvas'); c.width=c.height=256;
  const ctx=c.getContext('2d'); ctx.fillStyle=open?'#666':'#aaa'; ctx.fillRect(0,0,256,256);
  for(let y=-8;y<=264;y+=8) for(let x=-8;x<=264;x+=8){
    const off=(y%16?4:0)+x;
    ctx.fillStyle=open?'#181818':'#646464'; ctx.beginPath();ctx.ellipse(off,y,2.7,3.4,.36,0,2*PI);ctx.fill();
    ctx.strokeStyle=open?'#909090':'#dadada';ctx.lineWidth=1.6;
    ctx.beginPath();ctx.moveTo(off-3,y-3);ctx.lineTo(off,y+2);ctx.lineTo(off+3,y-3);ctx.stroke();
  }
  const texture=new T.CanvasTexture(c); texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.repeat.set(open?1.25:2,open?2.5:3.7);texture.anisotropy=4;
  const mat=material(base,.92,0);mat.map=texture;mat.bumpMap=texture;mat.bumpScale=.42;
  return mat;
}

// Half patterns meet at the shoulder ridge. Above the underarm the two edges
// part to form an armhole, then turn inwards around the open neckline.
function panel(side,face,u,y,lift=0) {
  const arm=smooth(y,307,479)**.46;
  const a=u*(PI/2-.72*arm);
  const top=smooth(y,441,530), neck=Math.min(u/.475,1)*PI/2;
  const shoulder=Math.max(0,(u-.475)/.525);
  const width=171+43*exp(-(((y-365)/131)**2))+10*exp(-((y/55)**2));
  const depth=105+26*exp(-(((y-348)/118)**2))+6*exp(-((y/52)**2));
  const x=mix(width*sin(a),78*sin(neck)+102*shoulder,top);
  const z=mix(depth*cos(a),65*cos(neck),top);
  const hem=-10*cos(PI*u/2)*exp(-((y/56)**2));
  const slope=top*(-31*shoulder**1.33-(face<0?23:4)*cos(neck));
  const tension=sin(PI*u)**.8;
  const creases=(3.2*sin(.073*y+8*u+side*.6)+1.45*sin(.152*y+13*u)+1.2*sin(.048*y-10*u))*exp(-(((y-115)/94)**2))
    + (3.4*sin(y*.12-14*u)+1.6*sin(y*.22-22*u))*exp(-(((y-312)/48)**2))*u
    +1.1*sin(22*u+sin(y*.019)+.5*side)*exp(-(((y-440)/95)**2));
  const relief=lift+tension*creases;
  return vec(side*(x+relief*sin(a)),y+hem+slope+lift*top,face*(z+relief*cos(a)*(1-top)));
}

function sheet(parent,mat,fn,cols,rows,reverse=false) {
  const pos=[],uv=[],idx=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=i/cols,v=j/rows;
    pos.push(...fn(u,v).toArray());uv.push(u,v);
    if(i&&j){const d=j*(cols+1)+i,b=d-cols-1;idx.push(b-1,b,d,d,d-1,b-1);}
  }
  if(reverse)idx.reverse();
  const geo=new T.BufferGeometry();geo.setIndex(idx);
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.computeVertexNormals();mesh(parent,geo,mat);
}
function trim(parent,mat,r,fn,n=72) {
  const pts=Array.from({length:n+1},(_,i)=>fn(i/n));
  const curve=new T.CatmullRomCurve3(pts);
  mesh(parent,new T.TubeGeometry(curve,n*2,r,7),mat);
}
function batch(parent) {
  const bins=new Map();
  for(const m of [...parent.children]) if(m.isMesh){
    m.updateMatrix();const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry;
    if(!bins.has(m.material))bins.set(m.material,[]);
    bins.get(m.material).push(g.applyMatrix4(m.matrix));parent.remove(m);
  }
  for(const [mat,parts] of bins)mesh(parent,mergeGeometries(parts),mat);
}

// Print the same vector artwork on the three covers, independent of image loading.
function coverPrint() {
  const svg=new DOMParser().parseFromString(logo,'image/svg+xml');
  const canvas=document.createElement('canvas');canvas.width=canvas.height=144;
  const ctx=canvas.getContext('2d');
  ctx.lineWidth=Number(svg.querySelector('[stroke-width]').getAttribute('stroke-width'));
  ctx.lineCap=ctx.lineJoin='round';ctx.strokeStyle='#edf1f5';
  for(const path of svg.querySelectorAll('path'))ctx.stroke(new Path2D(path.getAttribute('d')));
  for(const dot of svg.querySelectorAll('circle')){
    ctx.fillStyle=dot.parentElement.getAttribute('fill');
    ctx.beginPath();ctx.arc(+dot.getAttribute('cx'),+dot.getAttribute('cy'),+dot.getAttribute('r'),0,2*PI);ctx.fill();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.65});
}

export function makeVest() {
  const model=new T.Group(),front=group(model),back=group(model),bases=group(model);
  const pods=group(model),boards=group(model),power=group(model),lid=group(power);
  front.name='Pullover front';back.name='Back panel';bases.name='Sensor mounts';
  pods.name='Three sensor covers';boards.name='Inertial boards';power.name='Waist unit';lid.name='Power cover';
  const main=textile(0x81817f),meshKnit=textile(0x71716f,true),rib=textile(0x4e4e4d),yoke=textile(0x888886);
  const edge=material(0x343433),thread=material(0x989896),welt=material(0x555554),black=material(0x262626,.68);
  const metal=material(0x9d9e9d,.42,.38),satin=material(0x696a69,.53,.19);
  const pcb=material(0x365450),gold=material(0xc9ae79,.37,.36);
  for(const side of [-1,1])for(const face of [-1,1]){
    const shell=face===1?back:front;
    const p=(u,y,l)=>panel(side,face,u,y,l);
    const rev=side!==face;
    sheet(shell,main,(u,v)=>p(u,530*v),66,108,rev);
    const seam=y=>.57+.17*smooth(y,185,352)+.04*cos(y*.016);
    sheet(shell,meshKnit,(u,v)=>p(mix(seam(520*v),1,u),520*v,1.3),28,94,rev);
    trim(shell,edge,2,t=>p(seam(t*520),t*520,1.7));
    trim(shell,thread,.55,t=>p(seam(t*520)-.018,t*520,1.5));
    const line=u=>380+85*u**1.45;
    sheet(shell,yoke,(u,v)=>p(u,mix(line(u),530,v),2.25),64,38,rev);
    trim(shell,edge,1.8,t=>p(t,line(t),2.6));
    trim(shell,thread,.65,t=>p(t,line(t)+4,2.8));
    trim(shell,edge,5,t=>p(1,mix(304,530,t),1));
    trim(shell,welt,2,t=>p(.97,mix(309,530,t),3));
    trim(shell,thread,.6,t=>p(.94,mix(315,530,t),3));
    sheet(shell,rib,(u,v)=>p(u,23*v,2.4),64,6,rev);
    trim(shell,edge,2.8,t=>p(t,1,2.7));trim(shell,thread,.7,t=>p(t,19,2.9));
    sheet(shell,rib,(u,v)=>p(.475*u,530,2).add(vec(-side*2*v*sin(u*PI/2),v*36,-face*2*v*cos(u*PI/2))),42,9,rev);
    trim(shell,edge,3,t=>p(.475*t,530,2).add(vec(-side*2*sin(t*PI/2),36,-face*2*cos(t*PI/2))));
    trim(shell,thread,.7,t=>p(.475*t,530,2).add(vec(0,30,0)));
    trim(shell,edge,2.3,t=>p(.475*t,530,2));
    sheet(shell,rib,(u,v)=>p(.49+.51*u,84+v*36,5),36,8,rev);
    for(const y of [87,116])trim(shell,welt,1,t=>p(.49+.51*t,y,5.5));
    if(face===1){
      const buckle=p(.515,102,9);box(shell,black,22,44,7,3,...buckle.toArray()).rotation.y=side*.65;
    }
  }
  const print=coverPrint();
  for(const y of [420,280,140]){
    const z=panel(1,1,0,y).z;
    box(bases,edge,56,64,12,6,0,y,z+7);box(bases,welt,49,56,11,5,0,y,z+11);
    box(bases,black,44,50,10,5,0,y,z+14);
    box(boards,pcb,35,40,3,1,0,y,z+20);box(boards,black,14,14,4,2,0,y,z+23);
    for(const s of [-1,1]) for(let i=-3;i<=3;i++)box(boards,gold,3,2,2,.6,s*13,y+i*4,z+22);
    box(pods,black,44,50,10,5,0,y,z+26);
    box(pods,satin,43,49,11,5,0,y,z+29);
    mesh(pods,new T.PlaneGeometry(19,19),print,0,y,z+34.65);
  }
  power.position.set(-171,110,4);power.rotation.y=-PI/2;
  box(power,rib,114,155,24,10,0,0,0);box(power,black,100,145,32,12,0,0,15);
  box(power,pcb,82,68,4,2,0,31,32);box(power,metal,39,32,5,2,-12,32,35);
  box(power,satin,82,52,7,3,0,-33,33);
  for(let i=0;i<13;i++)box(power,gold,4,3,2,.5,31,6+i*4,36);
  box(lid,edge,99,144,18,9,0,0,44);box(lid,satin,95,140,18,9,0,0,46);
  box(lid,edge,27,7,2,1,0,43,55);box(lid,metal,17,2,1,.5,0,43,56);
  for(let i=0;i<5;i++) box(lid,welt,41,2,3,1,0,-44+5*i,55);
  for(const parent of model.children)batch(parent);
  batch(lid);
  return {model,pose(t){
    // Move attached parts together until their own layer starts to separate.
    const cloth=smooth(t,.03,.43), mounts=smooth(t,.16,.51);
    const electronics=smooth(t,.29,.59), covers=smooth(t,.35,.66);
    const release=smooth(t,.63,.91);
    front.position.z=-238*cloth;
    bases.position.z=128*mounts;
    boards.position.z=bases.position.z+105*electronics;
    pods.position.z=boards.position.z+110*covers;
    power.position.set(-171-120*release,110,4-119*cloth-234*release);
    const lidOpen=smooth(t,.75,.98);
    lid.position.set(-66*lidOpen,0,148*lidOpen);
  }};
}
