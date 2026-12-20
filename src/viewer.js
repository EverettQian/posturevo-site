import * as T from 'three';
import {makeVest} from './garment.js';
import {gsap} from 'gsap';

const soft=matchMedia('(prefers-reduced-motion: reduce)').matches;
const {lerp,clamp,smoothstep}=T.MathUtils;
const scene=new T.Scene();
scene.add(new T.HemisphereLight(0xfffefa,0x959696,1.15));
function lamp(color,power,x,y,z){
  const light=new T.DirectionalLight(color,power);light.position.set(x,y,z);scene.add(light);
}
lamp(0xffffff,3.2,-5,7,4);
lamp(0xeff4fb,3.8,4,3,-4);
lamp(0xf4f5f7,1.5,-5,-1,-2);
lamp(0xfffdf8,.85,1,2,5);
const camera=new T.OrthographicCamera(-1,1,1,-1,1,3500);
camera.position.set(0,137,1700);camera.lookAt(0,0,0);
const pivot=new T.Group();scene.add(pivot);
const vest=makeVest();pivot.add(vest.model);vest.model.position.y=-280;
const output=document.createElement('canvas');
const gl=output.getContext('webgl2',{antialias:true,alpha:true});
const renderer=gl&&new T.WebGLRenderer({canvas:output,context:gl,alpha:true,antialias:true});
const bounds=new T.Box3(),center=new T.Vector3(),size=new T.Vector3();
const viewers=[];
const posters={vest:'./vest.webp',sensor:'./sensor.webp',open:'./open.webp'};

export function viewer(selector,kind,onTap){
  const host=document.querySelector(selector),mount=host.querySelector('.mount');
  const node=document.createElement(renderer?'canvas':'img');mount.append(node);
  const ctx=renderer&&node.getContext('2d');
  const state={turn:0,open:0,hover:0};
  const hero=kind==='hero';
  let visible=false,dirty=true,drag=null,w=0,h=0,still='';
  const redraw=()=>{dirty=true;};
  const animate=(prop,value)=>gsap.to(state,{[prop]:value,duration:soft?0:.44,ease:'power3.out',overwrite:'auto',onUpdate:redraw});
  const resize=()=>{
    const ratio=Math.min(2,Math.max(1.4,devicePixelRatio));
    w=Math.round(mount.clientWidth*ratio);h=Math.round(mount.clientHeight*ratio);
    if(ctx){node.width=w;node.height=h;}
    redraw();
  };
  new ResizeObserver(resize).observe(mount);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;redraw();}).observe(mount);
  resize();
  if(onTap){
    let touch;
    node.addEventListener('pointerdown',e=>{touch=e.isPrimary&&e.button===0?[e.clientX,e.clientY]:null;});
    node.addEventListener('pointermove',e=>{
      if(touch&&Math.hypot(e.clientX-touch[0],e.clientY-touch[1])>6)touch=null;
    });
    node.addEventListener('pointercancel',()=>{touch=null;});
    node.addEventListener('click',()=>{if(touch)onTap();touch=null;});
  }
  if(!renderer){
    node.alt='SpineTwin 马甲结构示意';
    node.dataset.copyAlt='model.poster';
    host.querySelectorAll('.turn,.tools .reset').forEach(el=>el.style.display='none');
    node.style.cursor=onTap?'pointer':'default';
  }else{
    node.setAttribute('aria-label','SpineTwin 马甲三维模型');
    node.dataset.copyAria='model.canvas';
    node.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      gsap.killTweensOf(state,'turn');drag=[e.clientX,state.turn];node.setPointerCapture(e.pointerId);
    });
    node.addEventListener('pointermove',e=>{
      if(!drag)return;state.turn=drag[1]+(e.clientX-drag[0])*.011;redraw();
    });
    node.onlostpointercapture=()=>{drag=null;};
    host.querySelector('.reset')?.addEventListener('click',()=>animate('turn',0));
    host.querySelector('.prev')?.addEventListener('click',()=>animate('turn',state.turn-.85));
    host.querySelector('.next')?.addEventListener('click',()=>animate('turn',state.turn+.85));
    if(hero&&!soft){
      const point=gsap.quickTo(state,'hover',{duration:.65,ease:'power2.out',onUpdate:redraw});
      host.closest('.hero').addEventListener('pointermove',e=>{if(!drag&&e.pointerType==='mouse')point((e.clientX/innerWidth-.5)*.22);});
      host.closest('.hero').addEventListener('pointerleave',()=>point(0));
    }
  }
  let last=-1;
  viewers.push(time=>{
    if(!visible||!w||!h||(!dirty&&(!hero||soft||time-last<1/25)))return;
    last=time;dirty=false;
    const t=state.open;
    if(!renderer){
      const src=t>.76?'open':t>.2?'sensor':'vest';
      if(src!==still){node.src=posters[src];still=src;}
      return;
    }
    vest.pose(t);
    pivot.rotation.y=state.turn+(hero?.53+state.hover+(soft?0:.075*Math.sin(time*.57)):lerp(.24,1.12,smoothstep(t,0,.48)));
    pivot.position.set(0,0,0);
    bounds.setFromObject(pivot);bounds.getCenter(center);bounds.getSize(size);
    pivot.position.x=-center.x;pivot.position.y=hero&&!soft?Math.sin(time*.9)*4:0;
    // Size to the entire moving assembly, including its furthest outlying cover.
    const span=Math.max(hero?665:760,(size.x+34)*h/w,640+.165*size.z);
    camera.top=span/2;camera.right=span*w/(2*h);camera.left=-camera.right;camera.bottom=-camera.top;camera.updateProjectionMatrix();
    if(output.width!==w||output.height!==h)renderer.setSize(w,h,false);
    renderer.render(scene,camera);ctx.clearRect(0,0,w,h);ctx.drawImage(output,0,0);
  });
  return open=>{state.open=clamp(open,0,1);redraw();};
}
gsap.ticker.add(time=>{if(!document.hidden)for(const draw of viewers)draw(time);});

// A sheet of sampled points echoes the three sensor traces behind the product.
export function field(canvas){
  const context=canvas.getContext('2d');let active=true,last=-1;
  new IntersectionObserver(([e])=>{active=e.isIntersecting;}).observe(canvas);
  function paint(time){
    const w=canvas.width,h=canvas.height;
    context.clearRect(0,0,w,h);
    const mobile=canvas.clientWidth<=720;
    for(let r=0;r<42;r++){
      const v=r/41;
      context.fillStyle=`rgba(${135+r},${150+r},215,${.05+.27*v**3})`;
      context.beginPath();
      for(let col=0;col<w;col+=mobile?8:10){
        const u=col/w;
        const s=Math.sin(6*u+v*1.9+time*.22),y=mobile?.73+.08*s+.07*v:.81-.36*u+.11*s+.21*v+.035*Math.cos(10*u-3*v+time*.34);
        context.rect(col+Math.sin(v*3+time*.3)*5,y*h,1.8,1.8);
      }
      context.fill();
    }
  }
  new ResizeObserver(()=>{canvas.width=canvas.clientWidth*2;canvas.height=canvas.clientHeight*2;paint(0);}).observe(canvas);
  if(!soft)gsap.ticker.add(t=>{if(active&&t-last>.065){last=t;paint(t);}});
}
