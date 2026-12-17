// Saving in this browser, sample buildings, uploaded models.
import * as T from './three.min.js?v=1';
export const uid=()=>Math.random().toString(36).slice(2,9);
const PK='nodemap:list',PP='nodemap:p:',LS=()=>{try{return window.localStorage}catch{return null}};
const mem={};const get=k=>{try{return LS()?.getItem(k)??mem[k]??null}catch{return mem[k]??null}},put=(k,v)=>{mem[k]=v;try{LS().setItem(k,v);return true}catch{return false}};
export const list=()=>{try{return JSON.parse(get(PK))||[]}catch{return[]}};
export function save(p){const ok=put(PP+p.id,JSON.stringify(p)),l=list().filter(q=>q.id!==p.id);l.unshift({id:p.id,name:p.name,at:Date.now()});return put(PK,JSON.stringify(l))&&ok}
export const load=id=>{try{return clean(JSON.parse(get(PP+id)))}catch{return null}};
export function drop(id){put(PK,JSON.stringify(list().filter(q=>q.id!==id)));delete mem[PP+id];try{LS().removeItem(PP+id)}catch{}}
export const blank=(name='New building')=>({v:1,id:uid(),name,floors:[{h:2.8}],walls:[],openings:[],props:[],stairs:[],rooms:[],roof:{type:'flat',over:.35,mat:'tar',pitch:28},ext:'brick',loc:null});
/** Accept only well-formed values, since project files can come from other people. */
export function clean(d){if(!d||typeof d!=='object'||!Array.isArray(d.walls))throw Error('This is not a Map Creator project file');
  const n=(x,a,b,e)=>{x=Number(x);return Number.isFinite(x)?Math.min(b,Math.max(a,x)):e},t=(x,m=48)=>String(x??'').slice(0,m),id=x=>/^[\w:-]{1,40}$/.test(x)?x:uid(),B=blank(t(d.name)||'Building'),arr=x=>Array.isArray(x)?x.slice(0,3000):[],nf=Math.min(4,Math.max(1,arr(d.floors).length));
  B.id=id(d.id);B.floors=Array.from({length:nf},(_,i)=>({h:n(d.floors?.[i]?.h,2.2,6,2.8)}));const fl=x=>n(x,0,nf-1,0)|0,mt=x=>/^[a-z]{2,12}$/.test(x)?x:null;
  B.walls=arr(d.walls).map(w=>({id:id(w.id),f:fl(w.f),ax:n(w.ax,-500,500,0),ay:n(w.ay,-500,500,0),bx:n(w.bx,-500,500,0),by:n(w.by,-500,500,0),t:n(w.t,.08,.6,.2),L:mt(w.L),R:mt(w.R)}));const W=new Set(B.walls.map(w=>w.id));
  B.openings=arr(d.openings).filter(o=>W.has(o.wall)).map(o=>({id:id(o.id),wall:o.wall,kind:o.kind==='window'?'window':'door',style:id(o.style),pos:n(o.pos,0,500,1),w:n(o.w,.3,8,1),h:n(o.h,.3,5,2.1),z:n(o.z,0,4,0),flip:!!o.flip,swing:!!o.swing}));
  B.props=arr(d.props).map(q=>({id:id(q.id),f:fl(q.f),k:id(q.k),x:n(q.x,-500,500,0),y:n(q.y,-500,500,0),z:n(q.z,-5,20,0),r:n(q.r,-1e3,1e3,0),s:n(q.s,.2,5,1)}));
  B.stairs=arr(d.stairs).map(q=>({id:id(q.id),f:fl(q.f),x:n(q.x,-500,500,0),y:n(q.y,-500,500,0),r:n(q.r,-1e3,1e3,0),w:n(q.w,.7,4,1),run:n(q.run,1.5,10,3.8),mat:mt(q.mat)||'oak'}));
  B.rooms=arr(d.rooms).map(q=>({f:fl(q.f),x:n(q.x,-500,500,0),y:n(q.y,-500,500,0),name:t(q.name,28),floor:mt(q.floor)||'oak',ceil:mt(q.ceil)||'plaster'}));
  B.roof={type:['none','flat','gable','hip'].includes(d.roof?.type)?d.roof.type:'flat',over:n(d.roof?.over,0,2,.35),mat:mt(d.roof?.mat)||'tar',pitch:n(d.roof?.pitch,8,55,28)};B.ext=mt(d.ext)||'brick';
  if(d.loc&&['x','y','z'].every(k=>Number.isFinite(Number(d.loc[k]))))B.loc={x:+d.loc.x,y:+d.loc.y,z:+d.loc.z,h:n(d.loc.h,-360,720,0)};
  B.gta=arr(d.gta).filter(g=>/^[a-z0-9_]{2,60}$/i.test(g.model)).map(g=>({model:g.model,w:n(g.w,.05,60,1),d:n(g.d,.05,60,1),h:n(g.h,.05,60,1)}));return B}

// ---- sample buildings ----
function maker(name){const p=blank(name);let f=0;const wall=(ax,ay,bx,by)=>{const w={id:uid(),f,ax,ay,bx,by,t:.2,L:null,R:null};p.walls.push(w);return w},o={p,floor:n=>{f=n;while(p.floors.length<=n)p.floors.push({h:2.8})},wall,
  rect:(x,y,w,h)=>[wall(x,y,x+w,y),wall(x+w,y,x+w,y+h),wall(x+w,y+h,x,y+h),wall(x,y+h,x,y)],
  open:(w,kind,style,pos,W,h,z=0,e={})=>p.openings.push({id:uid(),wall:w.id,kind,style,pos,w:W,h,z,flip:false,swing:false,...e}),
  put:(k,x,y,r=0,z=0)=>p.props.push({id:uid(),f,k,x,y,z,r:r*Math.PI/180,s:1}),room:(x,y,n,fl,c='plaster')=>p.rooms.push({f,x,y,name:n,floor:fl,ceil:c}),stairs:(x,y,r,run=3.8)=>p.stairs.push({id:uid(),f,x,y,r:r*Math.PI/180,w:1,run,mat:'oak'})};return o}
export const TEMPLATES=[
 ['house','Small house','Living room, kitchen, bedroom and bathroom',()=>{const m=maker('Small house'),[s,e,n,w]=m.rect(-5,-3.5,10,7),v=m.wall(1,-3.5,1,3.5),h=m.wall(1,.2,5,.2),b=m.wall(3.1,.2,3.1,3.5);
   m.open(s,'door','wood',2.2,.95,2.1);m.open(s,'window','wide',4.4,2,1.3,.85);m.open(s,'window','grid',8,1.3,1.3,.85);m.open(w,'window','plain',2,1.4,1.2,.9);m.open(w,'window','plain',5.1,1.4,1.2,.9);m.open(n,'window','plain',7.6,1.5,1.1,1.1);m.open(e,'window','plain',1.8,1.3,1.2,.9);m.open(n,'window','small',1,.6,.6,1.5);m.open(v,'door','white',2.9,.85,2.1,0,{flip:true});m.open(v,'door','white',4.5,.85,2.1);m.open(b,'door','white',1,.8,2.1);
   m.room(-2,0,'Living room','oak');m.room(3,-2,'Bedroom','ash');m.room(2,2,'Hall','oak');m.room(4,2,'Bathroom','marble');
   m.put('sofa',-3.6,-.2,90);m.put('rug',-2.2,-.2,90);m.put('coffee',-2.3,-.2,90);m.put('tvset',.66,-1.95,-90);m.put('plant',-4.5,-3);m.put('floorlamp',-4.55,1.1);m.put('picture',-4.87,-.2,90,1.35);
   m.put('fridge',-4.45,3.02);m.put('counter',-3.4,3.08);m.put('sink',-2.2,3.08);m.put('stove',-1.28,3.08);m.put('dining',-2.6,1.65);m.put('chair',-3,1.05,180);m.put('chair',-2.2,1.05,180);m.put('chair',-3,2.2,0);m.put('chair',-2.2,2.2,0);
   m.put('bed',3.7,-1,0);m.put('night',2.55,-.14);m.put('wardrobe',4.58,-2.5,-90);m.put('tlamp',2.55,-.12,0,.55);m.put('toilet',4.5,.68,180);m.put('basin',3.5,.46,180);m.put('shower',4.42,2.95);m.put('mirror',3.6,.33,180,1.15);m.put('dresser',2.1,3.14);
   m.put('ceil',-2,-.2,0,2.71);m.put('pendant',-2.6,1.65,0,1.9);m.put('ceil',3,-1.8,0,2.71);m.put('ceil',2,1.8,0,2.71);m.put('ceil',4.05,1.9,0,2.71);m.put('wlamp',-2.0,-3.71,0,2);
   m.put('tree',-7.5,-4.5);m.put('bush',-.3,-4.2);m.put('bush',.8,-4.2);m.put('bush',4.2,-4.2);m.put('bench',-4.4,-4.3);m.put('bin',-5.7,-3.9);Object.assign(m.p,{ext:'siding',roof:{type:'gable',over:.45,mat:'shingle',pitch:27}});return m.p}],
 ['shop','Corner shop','Shop floor with a back room',()=>{const m=maker('Corner shop'),[s,e,n,w]=m.rect(-5,-4,10,8),v=m.wall(-5,2.1,5,2.1);m.open(s,'door','glass',2,1.2,2.25);m.open(s,'window','shop',4.6,2.6,2.1,.3);m.open(s,'window','shop',7.9,2.6,2.1,.3);m.open(v,'door','metal',8.6,.95,2.1);m.open(n,'door','metal',2,1,2.1);
   m.room(0,0,'Shop floor','ftile');m.room(0,3,'Back room','fconc');m.put('checkout',-3.6,-.6,90);m.put('register',-3.6,-.9,90,1.01);m.put('gondola',-.8,-1.9,90);m.put('gondola',-.8,-.2,90);m.put('gondola',1.4,-1.9,-90);m.put('gondola',1.4,-.2,-90);for(const x of[-2.2,-.85,.5,1.85])m.put('cooler',x,1.6);m.put('crate',4.4,3.4,4);m.put('crate',4.4,2.65,-3);m.put('safe',-.2,3.5);m.put('cabinet',-1.2,3.55);m.put('desk',1.4,3.5);
   for(const[x,y]of[[-2.5,-2],[2,-2],[-2.5,.6],[2,.6],[0,3]])m.put('ceil',x,y,0,2.71);m.put('bin',-2.1,-4.6);m.put('street',6.5,-5.5,0);Object.assign(m.p,{ext:'wbrick'});return m.p}],
 ['office','Two-floor office','Reception, stairs and a meeting room',()=>{const m=maker('Two-floor office'),o=(s,e,n,w,g)=>{for(const x of[2,6,10])if(!(g&&x===6))m.open(s,'window','wide',x,2.2,1.4,.75);for(const q of[e,w])m.open(q,'window','wide',2.4,2,1.4,.75);m.open(n,'window','plain',3,1.5,1.2,.9)};
   let r=m.rect(-6,-4,12,8);o(...r,true);m.open(r[0],'door','glass',6,1.6,2.3);let v=m.wall(2.4,-4,2.4,4);m.open(v,'door','white',2,.95,2.1);m.room(0,0,'Reception','ftile');m.room(4,0,'Manager','walnut');m.stairs(-4.9,1.2,0);m.put('checkout',0,1.2,0);m.put('pc',.3,1.15,180,1.01);m.put('ochair',0,2.1);m.put('sofa',-4.7,-3.35,180);m.put('plant',1.9,-3.5);m.put('plant',-2.4,-3.5);m.put('desk',4.3,1.2,0);m.put('pc',4,1.15,180,.75);m.put('ochair',4,2.1);m.put('bookshelf',5.7,-1.6,-90);m.put('cabinet',2.8,3.55);for(const[x,y]of[[-3,-1.5],[.5,-1.5],[.5,2],[4.2,-1],[4.2,2]])m.put('ceil',x,y,0,2.71);
   m.floor(1);r=m.rect(-6,-4,12,8);o(...r);v=m.wall(.6,-4,.6,4);m.open(v,'door','white',2.4,.95,2.1);m.room(-3,-2,'Open office','carpet');m.room(3,0,'Meeting room','walnut');m.put('meeting',3.3,0);for(const x of[2.4,3.3,4.2]){m.put('ochair',x,-1.05,180);m.put('ochair',x,1.05,0)}m.put('board',3.3,3.87,0,.95);for(const x of[-4.8,-2]){m.put('desk',x,-2.2);m.put('pc',x-.2,-2.2,180,.75);m.put('ochair',x-.2,-1.3)}m.put('plant',0,3.4);for(const[x,y]of[[-3,-1.5],[-1,2],[3.3,-1.5],[3.3,1.5]])m.put('ceil',x,y,0,2.71);Object.assign(m.p,{ext:'conc',roof:{type:'flat',over:.3,mat:'tar',pitch:28}});return m.p}],
 ['empty','Empty lot','Start from nothing',()=>blank()]];

// ---- uploaded models (kept in this browser) ----
const open=()=>new Promise((ok,no)=>{const r=indexedDB.open('nodemap',1);r.onupgradeneeded=()=>r.result.createObjectStore('models',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(m,f)=>{const d=await open();return new Promise((ok,no)=>{const t=d.transaction('models',m),q=f(t.objectStore('models'));t.oncomplete=()=>ok(q.result);t.onerror=()=>no(t.error)})};
export const models={all:()=>tx('readonly',s=>s.getAll()),put:m=>tx('readwrite',s=>s.put(m)),del:id=>tx('readwrite',s=>s.delete(id))};
try{window.createImageBitmap=undefined}catch{}            // lets textures load from the file itself under strict page rules
export async function parse(buf){const g=await new T.GLTFLoader().parseAsync(buf.slice(0),'');let tris=0;const o=g.scene;o.updateMatrixWorld(true);o.traverse(q=>{if(q.isMesh){const a=q.geometry;tris+=(a.index?a.index.count:a.attributes.position.count)/3;q.castShadow=q.receiveShadow=true}});if(!tris)throw Error('This file has no 3D model in it');return{scene:o,tris:Math.round(tris)}}
/** Scale to the chosen height, turn the front to face -y and put the origin on the floor (or the hinge side for doors). */
export function fit(rec,scene){const t=new T.Group,q=scene.clone(),i=new T.Group,o=new T.Group;t.add(q);t.rotation.y=rec.turn*Math.PI/2;t.updateMatrixWorld(true);const b=new T.Box3().setFromObject(t),s=b.getSize(new T.Vector3),c=b.getCenter(new T.Vector3),k=rec.h/(s.y||1);t.position.set(-c.x,-b.min.y,-c.z);i.add(t);i.scale.setScalar(k);o.add(i);const L=rec.light?{c:'#ffe2b8',i:8,r:8,z:rec.h*.8}:null;
  return{id:rec.id,name:rec.name,cat:'mine',mine:true,type:rec.type,w:s.x*k,d:s.z*k,h:rec.h,tris:rec.tris,obj:o,solid:rec.type==='solid'||rec.type==='light',light:rec.type==='light'?{c:'#ffe2b8',i:8,r:8,z:rec.h*.8}:L,thumb:rec.thumb,rec}}
