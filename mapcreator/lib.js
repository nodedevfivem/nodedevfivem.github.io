// Surfaces and the NODE prop set. Every model here is original and built from code, so it is free to use and export.
import * as T from './three.min.js?v=1';
let seed=1;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const px=(g,n,a,S)=>{const d=g.getImageData(0,0,S,S),q=d.data;for(let i=0;i<q.length;i+=4){const r=(rnd()-.5)*n;q[i]+=r;q[i+1]+=r;q[i+2]+=r}g.putImageData(d,0,0);if(a)for(let i=0;i<26;i++){const x=rnd()*S,y=rnd()*S,r=20+rnd()*60,h=g.createRadialGradient(x,y,0,x,y,r);h.addColorStop(0,`rgba(${rnd()<.5?0:255},${rnd()<.5?0:255},${0},0)`);h.addColorStop(0,`rgba(0,0,0,${a*rnd()})`);h.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=h;g.fillRect(0,0,S,S)}};
const mul=(c,k)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(c.substr(i,2),16)*k))).toString(16).padStart(2,'0')).join('');
const D={
  flat:(g,S,c)=>{g.fillStyle=c;g.fillRect(0,0,S,S);px(g,5,.025,S)},
  rough:(g,S,c)=>{g.fillStyle=c;g.fillRect(0,0,S,S);px(g,22,.09,S)},
  brick:(g,S,c,m)=>{g.fillStyle=m;g.fillRect(0,0,S,S);const r=8,n=4,h=S/r,w=S/n;for(let j=0;j<r;j++)for(let i=-1;i<n;i++){g.fillStyle=mul(c,.84+rnd()*.3);g.fillRect(i*w+(j%2?w/2:0)+2,j*h+2,w-4,h-4)}px(g,14,0,S)},
  plank:(g,S,c)=>{const n=5,w=S/n;for(let i=0;i<n;i++){const k=.86+rnd()*.26;g.fillStyle=mul(c,k);g.fillRect(i*w,0,w,S);g.strokeStyle=mul(c,k*.86);g.lineWidth=1;for(let j=0;j<7;j++){const x=i*w+rnd()*w;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+6*rnd(),S*.3,x-6*rnd(),S*.6,x,S);g.stroke()}g.fillStyle=mul(c,.5);g.fillRect(i*w,0,1.5,S);g.fillRect(i*w,rnd()*S,w,1.5)}px(g,8,0,S)},
  tile:(g,S,c,m,n=4)=>{g.fillStyle=m;g.fillRect(0,0,S,S);const w=S/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){g.fillStyle=mul(c,.95+rnd()*.1);g.fillRect(i*w+1.5,j*w+1.5,w-3,w-3)}px(g,5,0,S)},
  check:(g,S,c,m)=>{const w=S/4;for(let i=0;i<4;i++)for(let j=0;j<4;j++){g.fillStyle=(i+j)%2?c:m;g.fillRect(i*w,j*w,w,w)}px(g,5,0,S)},
  siding:(g,S,c)=>{const n=8,h=S/n;for(let i=0;i<n;i++){g.fillStyle=mul(c,1);g.fillRect(0,i*h,S,h);g.fillStyle=mul(c,.72);g.fillRect(0,i*h,S,3);g.fillStyle=mul(c,.9);g.fillRect(0,i*h+3,S,4)}px(g,6,0,S)},
  ribs:(g,S,c)=>{const n=12,w=S/n;for(let i=0;i<n;i++){const h=g.createLinearGradient(i*w,0,i*w+w,0);h.addColorStop(0,mul(c,.7));h.addColorStop(.5,mul(c,1.12));h.addColorStop(1,mul(c,.7));g.fillStyle=h;g.fillRect(i*w,0,w+1,S)}px(g,6,0,S)},
  shingle:(g,S,c)=>{g.fillStyle=mul(c,.6);g.fillRect(0,0,S,S);const r=8,n=6,h=S/r,w=S/n;for(let j=0;j<r;j++)for(let i=-1;i<n;i++){g.fillStyle=mul(c,.82+rnd()*.35);g.fillRect(i*w+(j%2?w/2:0)+1,j*h,w-2,h-3)}px(g,12,0,S)}};
const m=(id,name,cat,k,c,size,extra)=>({id,name,cat,k,c,size,extra});
export const MATS=[
  m('plaster','White plaster','wall','flat','#ece7dc',2),m('cream','Cream paint','wall','flat','#ddcfae',2),m('grey','Soft grey paint','wall','flat','#a9adb4',2),m('sage','Sage paint','wall','flat','#98a88c',2),m('navy','Navy paint','wall','flat','#33415f',2),m('coral','Coral paint','wall','flat','#c9785f',2),m('charcoal','Charcoal paint','wall','flat','#3b3e45',2),
  m('brick','Red brick','wall','brick','#96503b',1.2,'#c3b9a9'),m('wbrick','White brick','wall','brick','#dcd9d2',1.2,'#b4b0a7'),m('stucco','Rough stucco','wall','rough','#d1bd98',2),m('conc','Concrete','wall','rough','#9b9c9d',2.5),m('siding','White siding','wall','siding','#dfe2e2',1.6),m('bsiding','Blue siding','wall','siding','#6f8ba3',1.6),m('metal','Metal sheet','wall','ribs','#8e959d',1.6),m('wpanel','Wood panel','wall','plank','#8a5f3c',1),m('wtile','White wall tile','wall','tile','#eef1f2',.8,'#bfc4c7'),
  m('oak','Oak planks','floor','plank','#b2804f',1),m('walnut','Walnut planks','floor','plank','#70492f',1),m('ash','Grey planks','floor','plank','#8d8880',1),m('ftile','Grey tile','floor','tile','#a6a9ab',1.6,'#7d8082'),m('marble','White tile','floor','tile','#e9e8e4',1.6,'#c2c0ba'),m('check','Checker tile','floor','check','#24262b',1.6,'#e4e2dd'),m('fconc','Polished concrete','floor','rough','#8b8c8e',3),m('carpet','Blue carpet','floor','rough','#46567a',1),m('rcarpet','Red carpet','floor','rough','#7d3434',1),m('grass','Grass','floor','rough','#5c7c45',2),
  m('shingle','Dark shingles','roof','shingle','#4a4c55',1.6),m('clay','Clay tiles','roof','shingle','#a85a3e',1.6),m('rmetal','Metal roof','roof','ribs','#5d7386',1.6),m('tar','Flat tar','roof','rough','#55565b',2.5)];
export const MAT=Object.fromEntries(MATS.map(q=>[q.id,q]));
const cv={},mt={};
export function canvasOf(id){if(cv[id])return cv[id];const q=MAT[id]||MATS[0],c=document.createElement('canvas');c.width=c.height=256;seed=[...q.id].reduce((a,h)=>a*31+h.charCodeAt(0)|0,7)&0x7ffffff||1;D[q.k](c.getContext('2d',{willReadFrequently:true}),256,q.c,q.extra);return cv[id]=c}
export function material(id){if(mt[id])return mt[id];const t=new T.CanvasTexture(canvasOf(id));t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return mt[id]=new T.MeshLambertMaterial({map:t,side:T.DoubleSide})}
const plain={};export const color=(c,o)=>plain[c+JSON.stringify(o||0)]??=new T.MeshLambertMaterial({color:c,side:T.DoubleSide,...o});

// ---- props: b = box, r = soft box, c = cylinder, s = ball. x,y centre, z bottom. Front faces -y, back is +y. ----
const W='#a87546',DW='#6b452c',BK='#26282d',ST='#b9bec4',WH='#eceae4',GR='#7d828a',SF='#4d6283',GN='#4f7a45',RD='#b23a35';
const b=(c,x,y,z,w,d,h)=>['b',c,x,y,z,w,d,h],r=(c,x,y,z,w,d,h)=>['r',c,x,y,z,w,d,h],c=(q,x,y,z,a,h,a2)=>['c',q,x,y,z,a,h,a2??a],s=(q,x,y,z,a,k)=>['s',q,x,y,z,a,k??1];
const legs=(q,w,d,h,t=.05)=>[-1,1].flatMap(i=>[-1,1].map(j=>b(q,i*(w/2-t/2),j*(d/2-t/2),0,t,t,h)));
const P=(id,name,cat,w,d,h,parts,o={})=>({id,name,cat,w,d,h,parts,solid:true,...o});
const shelf=(q,w,d,h,n)=>[b(q,-w/2+.015,0,0,.03,d,h),b(q,w/2-.015,0,0,.03,d,h),b(mul(q,.8),0,d/2-.01,0,w,.02,h),...Array.from({length:n+1},(_,i)=>b(q,0,0,.04+i*(h-.07)/n,w-.06,d,.03))];
const books=(w,h,n)=>{seed=99;const o=[];for(let i=0;i<n;i++){let x=-w/2+.06;while(x<w/2-.1){const t=.025+rnd()*.035,k=.17+rnd()*.09;if(rnd()>.14)o.push(b([RD,SF,GN,'#c99a3f','#ddd5c4',BK][rnd()*6|0],x+t/2,0,.07+i*(h-.07)/n,t-.003,.2,k));x+=t}}return o};
const goods=(w,d,h,n)=>{seed=42;const o=[];for(let i=0;i<n;i++)for(let x=-w/2+.1;x<w/2-.05;x+=.13){const q=[RD,'#e0b33c',SF,GN,'#e27c35',WH][(x*37+i*5+60|0)%6];for(const y of[-d/4,d/4])o.push(b(q,x,y,.2+i*(h-.2)/n,.1,.1,.14+rnd()*.06))}return o};
export const CATS=[['living','Living room'],['bed','Bedroom'],['kitchen','Kitchen'],['bath','Bathroom'],['office','Office'],['shop','Shop'],['light','Lights'],['out','Outdoor']];
export const PROPS=[
  P('sofa','Sofa','living',2.1,.92,.82,[r(SF,0,0,.1,2.1,.92,.32),r(mul(SF,1.1),-.45,-.08,.36,.88,.72,.18),r(mul(SF,1.1),.45,-.08,.36,.88,.72,.18),r(SF,0,.36,.3,2.1,.2,.52),r(SF,-.95,0,.2,.2,.92,.42),r(SF,.95,0,.2,.2,.92,.42),...legs(BK,1.9,.8,.1)]),
  P('armchair','Armchair','living',.95,.9,.84,[r('#a0643f',0,0,.1,.95,.9,.32),r('#b3764d',0,-.07,.36,.6,.7,.16),r('#a0643f',0,.35,.3,.95,.2,.54),r('#a0643f',-.38,0,.2,.19,.9,.42),r('#a0643f',.38,0,.2,.19,.9,.42),...legs(BK,.8,.76,.1)]),
  P('coffee','Coffee table','living',1.2,.65,.43,[b(W,0,0,.38,1.2,.65,.05),b(mul(W,.85),0,0,.14,1.05,.5,.025),...legs(BK,1.14,.59,.38)]),
  P('tvset','TV and stand','living',1.7,.45,1.36,[b(DW,0,0,.08,1.7,.45,.42),b(mul(DW,1.25),-.42,-.228,.13,.8,.01,.32),b(mul(DW,1.25),.42,-.228,.13,.8,.01,.32),b(BK,0,.05,.5,.4,.2,.03),b(BK,0,.08,.52,.06,.05,.1),b(BK,0,.06,.58,1.36,.05,.78),b('#16324f',0,.032,.61,1.3,.01,.72),...legs(BK,1.6,.38,.08)]),
  P('dining','Dining table','living',1.7,.9,.75,[b(W,0,0,.7,1.7,.9,.05),b(mul(W,.8),0,0,.62,1.5,.7,.08),...legs(mul(W,.8),1.6,.8,.7,.08)]),
  P('chair','Chair','living',.45,.5,.9,[b(W,0,-.02,.43,.45,.45,.04),...legs(mul(W,.85),.43,.45,.43,.04),b(mul(W,.85),-.2,.22,.45,.04,.04,.45),b(mul(W,.85),.2,.22,.45,.04,.04,.45),b(W,0,.22,.72,.4,.025,.16),b(W,0,.22,.56,.4,.025,.06)]),
  P('bookshelf','Bookshelf','living',.95,.32,1.95,[...shelf(DW,.95,.32,1.95,5),...books(.95,1.95,5)]),
  P('plant','Potted plant','living',.6,.6,1.3,[c('#c9c2b4',0,0,0,.15,.34,.2),c('#3c2c22',0,0,.31,.18,.04),c('#59442f',0,0,.3,.02,.5),...[[0,0,.95,.26],[.14,.08,.8,.2],[-.14,.06,.84,.2],[.02,-.15,.76,.19],[0,.02,1.1,.17]].map(q=>s(GN,...q))]),
  P('rug','Rug','living',2.4,1.6,.02,[b('#8b3f3a',0,0,0,2.4,1.6,.012),b('#d8c49c',0,0,.002,2.16,1.36,.012),b('#39506e',0,0,.004,1.96,1.16,.012)],{solid:false}),
  P('picture','Wall picture','living',.9,.05,.65,[b(BK,0,0,0,.9,.04,.65),b(WH,0,-.021,.05,.8,.01,.55),b('#39718c',0,-.028,.11,.66,.005,.43),b('#d89a4a',.1,-.032,.11,.46,.005,.16)],{on:'wall',at:1.35,solid:false}),
  P('bed','Double bed','bed',1.7,2.1,1.05,[b(DW,0,0,.12,1.7,2.1,.2),b(DW,0,1.02,.12,1.7,.07,.93),r(WH,0,-.03,.3,1.62,1.98,.24),r('#5a7397',0,-.35,.36,1.68,1.36,.22),r('#fff',-.4,.72,.5,.66,.4,.14),r('#fff',.4,.72,.5,.66,.4,.14),...legs(BK,1.6,2,.12,.07)]),
  P('single','Single bed','bed',1,2.05,.95,[b(W,0,0,.12,1,2.05,.18),b(W,0,1,.12,1,.06,.83),r(WH,0,-.02,.28,.94,1.95,.22),r('#7b9a77',0,-.3,.33,.98,1.36,.2),r('#fff',0,.72,.46,.6,.38,.13),...legs(BK,.94,1.96,.12,.06)]),
  P('night','Nightstand','bed',.48,.42,.55,[b(DW,0,0,.1,.48,.42,.45),b(mul(DW,1.3),0,-.212,.14,.42,.01,.17),b(mul(DW,1.3),0,-.212,.34,.42,.01,.17),b(ST,0,-.222,.22,.1,.015,.015),b(ST,0,-.222,.42,.1,.015,.015),...legs(BK,.44,.38,.1,.04)]),
  P('wardrobe','Wardrobe','bed',1.5,.6,2.1,[b(W,0,0,.06,1.5,.6,2.04),b(mul(W,1.14),-.372,-.305,.1,.72,.015,1.94),b(mul(W,1.14),.372,-.305,.1,.72,.015,1.94),b(ST,-.06,-.325,.95,.02,.03,.22),b(ST,.06,-.325,.95,.02,.03,.22),b(BK,0,0,0,1.42,.52,.06)]),
  P('dresser','Dresser','bed',1.2,.48,.85,[b(W,0,0,.06,1.2,.48,.79),...[0,1,2].flatMap(i=>[-.295,.295].flatMap(x=>[b(mul(W,1.14),x,-.245,.1+i*.25,.56,.015,.22),b(ST,x,-.26,.2+i*.25,.14,.015,.015)])),b(BK,0,0,0,1.1,.4,.06)]),
  P('fridge','Fridge','kitchen',.75,.72,1.85,[b(ST,0,.02,.04,.75,.66,1.81),b(mul(ST,1.06),0,-.325,.06,.74,.05,1.15),b(mul(ST,1.06),0,-.325,1.23,.74,.05,.61),b(GR,-.3,-.37,.75,.025,.04,.42),b(GR,-.3,-.37,1.27,.025,.04,.3),b(BK,0,.02,0,.7,.6,.04)]),
  P('stove','Stove','kitchen',.62,.64,.96,[b(ST,0,0,.08,.62,.6,.82),b(BK,0,-.305,.2,.5,.01,.42),b(GR,0,-.325,.66,.5,.025,.025),b(BK,0,0,.9,.62,.6,.015),...[[-.15,-.13],[.15,-.13],[-.15,.14],[.15,.14]].map(q=>c(GR,...q,.912,.085,.012)),...[-.2,-.07,.07,.2].map(x=>b(BK,x,-.315,.78,.045,.03,.045)),b(BK,0,0,0,.56,.5,.08)]),
  P('counter','Kitchen counter','kitchen',1.2,.62,.92,[b(WH,0,.02,.1,1.2,.56,.78),b('#4c4e54',0,0,.88,1.22,.62,.04),b(mul(WH,.95),-.3,-.265,.14,.56,.01,.7),b(mul(WH,.95),.3,-.265,.14,.56,.01,.7),b(GR,-.07,-.28,.6,.015,.02,.14),b(GR,.07,-.28,.6,.015,.02,.14),b(BK,0,.05,0,1.16,.48,.1)]),
  P('sink','Kitchen sink','kitchen',1.2,.62,1.2,[b(WH,0,.02,.1,1.2,.56,.78),b('#4c4e54',0,0,.88,1.22,.62,.04),b(ST,0,-.02,.915,.62,.42,.012),b(GR,0,-.02,.92,.54,.34,.01),c(ST,0,.22,.92,.02,.26),b(ST,0,.12,1.16,.03,.2,.025),b(mul(WH,.95),-.3,-.265,.14,.56,.01,.7),b(mul(WH,.95),.3,-.265,.14,.56,.01,.7),b(BK,0,.05,0,1.16,.48,.1)]),
  P('upper','Wall cabinet','kitchen',1.2,.36,.7,[b(WH,0,0,0,1.2,.34,.7),b(mul(WH,.95),-.3,-.175,.03,.57,.012,.64),b(mul(WH,.95),.3,-.175,.03,.57,.012,.64),b(GR,-.05,-.19,.06,.015,.02,.12),b(GR,.05,-.19,.06,.015,.02,.12)],{on:'wall',at:1.45}),
  P('stool','Bar stool','kitchen',.38,.38,.74,[c(DW,0,0,.68,.18,.06),c(ST,0,0,.03,.025,.65),c(ST,0,0,0,.18,.03),c(ST,0,0,.25,.13,.02)]),
  P('toilet','Toilet','bath',.4,.7,.78,[r('#f3f3f1',0,-.02,0,.26,.5,.34),r('#fff',0,-.1,.33,.38,.48,.08),b('#e7e7e4',0,-.11,.405,.3,.38,.015),r('#f3f3f1',0,.25,.3,.4,.18,.46),b(ST,0,.25,.755,.07,.04,.02)]),
  P('basin','Basin','bath',.6,.46,1.05,[c('#eee',0,.04,0,.09,.72),r('#fff',0,0,.7,.6,.46,.16),b('#d5dadc',0,-.03,.855,.44,.28,.008),c(ST,0,.17,.85,.018,.16),b(ST,0,.1,1,.028,.15,.022)]),
  P('tub','Bathtub','bath',1.7,.78,.58,[r('#f6f6f4',0,0,0,1.7,.78,.56),b('#cfe3e8',0,0,.553,1.45,.54,.01),c(ST,-.72,0,.55,.02,.16),b(ST,-.65,0,.69,.16,.03,.025)]),
  P('shower','Shower','bath',.9,.9,2.1,[b('#f1f1ef',0,0,0,.9,.9,.08),['b','#bfe0ea',0,-.44,.08,.9,.012,1.95,.28],['b','#bfe0ea',-.44,0,.08,.012,.9,1.95,.28],b(ST,0,.42,.9,.025,.025,1.15),b(ST,0,.3,2.03,.025,.26,.025),c(ST,0,.18,2,.1,.02)]),
  P('mirror','Wall mirror','bath',.6,.04,.8,[b(BK,0,0,0,.6,.03,.8),b('#c7dbe4',0,-.017,.025,.55,.006,.75)],{on:'wall',at:1.15,solid:false}),
  P('desk','Desk','office',1.5,.7,.75,[b(W,0,0,.71,1.5,.7,.04),b(WH,.53,0,.06,.38,.6,.65),...[0,1,2].map(i=>b(ST,.53,-.308,.17+i*.21,.14,.015,.015)),b(BK,-.7,0,0,.05,.6,.71)]),
  P('pc','Computer','office',.75,.42,.5,[b(BK,0,.1,0,.22,.16,.015),b(BK,0,.13,.01,.05,.03,.16),b(BK,0,.1,.12,.62,.03,.37),b('#2d66a8',0,.082,.14,.59,.006,.33),b('#33363c',-.05,-.12,0,.42,.14,.02),b('#33363c',.24,-.12,0,.06,.1,.025)],{stack:true,solid:false}),
  P('ochair','Office chair','office',.62,.62,1.1,[c(BK,0,0,.1,.03,.34),b(BK,0,0,.06,.58,.06,.04),b(BK,0,0,.06,.06,.58,.04),...[[.27,0],[-.27,0],[0,.27],[0,-.27]].map(q=>s(BK,...q,.035,.035)),r('#3a3f49',0,0,.44,.52,.5,.1),r('#3a3f49',0,.24,.56,.48,.09,.54),b(BK,-.28,0,.64,.05,.3,.03),b(BK,.28,0,.64,.05,.3,.03)]),
  P('cabinet','Filing cabinet','office',.46,.6,1.32,[b(GR,0,0,0,.46,.6,1.32),...[0,1,2,3].flatMap(i=>[b(mul(GR,1.14),0,-.303,.03+i*.32,.42,.012,.3),b(BK,0,-.315,.2+i*.32,.13,.02,.02)])]),
  P('meeting','Meeting table','office',2.6,1.15,.75,[b(DW,0,0,.7,2.6,1.15,.05),b(BK,-.85,0,0,.12,.7,.7),b(BK,.85,0,0,.12,.7,.7)]),
  P('board','Whiteboard','office',1.8,.06,1.1,[b(ST,0,0,0,1.8,.04,1.1),b('#fbfcfc',0,-.021,.04,1.72,.006,1.02),b(ST,0,-.05,0,1.2,.07,.02)],{on:'wall',at:.95,solid:false}),
  P('checkout','Checkout counter','shop',1.8,.7,1.02,[b('#3f5f8d',0,0,.08,1.8,.66,.88),b('#d8dbde',0,0,.96,1.84,.7,.05),b('#e7b23f',0,-.333,.5,1.8,.01,.08),b(BK,0,0,0,1.74,.6,.08)]),
  P('register','Cash register','shop',.4,.42,.4,[b('#3a3d44',0,0,0,.4,.42,.12),b('#4b4f57',0,.02,.12,.38,.3,.08),b(BK,0,.1,.2,.3,.03,.2),b('#59b27c',0,.083,.22,.26,.006,.15)],{stack:true,solid:false}),
  P('gondola','Store shelf','shop',1.6,.5,1.6,[...shelf('#d7dadd',1.6,.5,1.6,4),...goods(1.6,.5,1.6,4)]),
  P('cooler','Drinks cooler','shop',1.3,.72,2.05,[b('#e7e9eb',0,.05,0,1.3,.62,2.05),b('#14202c',0,-.262,.16,1.2,.01,1.62),...[0,1,2,3].flatMap(i=>Array.from({length:9},(_,j)=>c([RD,GN,'#e0b33c',SF][(i+j)%4],-.52+j*.13,-.285,.2+i*.4,.035,.2))),['b','#bfe0ea',0,-.33,.14,1.24,.015,1.66,.2],b(GR,0,-.35,.7,.03,.03,.5),b('#2f7cf0',0,-.262,1.82,1.28,.02,.18)]),
  P('crate','Wooden crate','shop',.8,.8,.8,[b('#a07d51',0,0,.02,.74,.74,.76),...[-.37,.37].flatMap(x=>[b('#7d5f3b',x,-.38,0,.08,.05,.8),b('#7d5f3b',x,.38,0,.08,.05,.8)]),...[.04,.72].flatMap(z=>[b('#7d5f3b',0,-.385,z,.8,.04,.08),b('#7d5f3b',0,.385,z,.8,.04,.08),b('#7d5f3b',-.385,0,z,.04,.8,.08),b('#7d5f3b',.385,0,z,.04,.8,.08)])]),
  P('safe','Safe','shop',.7,.65,.95,[b('#42464e',0,0,.03,.7,.62,.92),b('#535862',0,-.315,.09,.6,.03,.8),c(ST,-.15,-.345,.5,.03,.03),b(ST,.15,-.35,.4,.03,.04,.24),b(BK,0,0,0,.6,.5,.03)]),
  P('ceil','Ceiling light','light',.6,.6,.09,[b('#e8e8e6',0,0,.03,.6,.6,.05),['b','#fff3d6',0,0,0,.54,.54,.035,1,1]],{on:'ceil',solid:false,light:{c:'#ffe2b8',i:9,r:8,z:-.15}}),
  P('pendant','Pendant lamp','light',.42,.42,.9,[c(BK,0,0,.24,.008,.64),c(BK,0,0,.86,.05,.04),c('#2c2f35',0,0,.08,.21,.2,.06),['s','#fff0cc',0,0,.08,.07,1,1,1]],{on:'ceil',solid:false,light:{c:'#ffd9a0',i:7,r:7,z:-.05}}),
  P('floorlamp','Floor lamp','light',.4,.4,1.6,[c(BK,0,0,0,.15,.03),c(ST,0,0,.03,.014,1.3),['c','#ffe9c4',0,0,1.28,.2,.3,.14,1,1]],{light:{c:'#ffd39a',i:6,r:6,z:1.4}}),
  P('tlamp','Table lamp','light',.28,.28,.48,[c('#c98c4b',0,0,0,.07,.22,.045),['c','#ffe9c4',0,0,.22,.14,.22,.09,1,1]],{stack:true,solid:false,light:{c:'#ffd39a',i:4,r:5,z:.35}}),
  P('wlamp','Outdoor wall light','light',.18,.2,.32,[b(BK,0,.08,.04,.12,.03,.24),b(BK,0,0,.27,.18,.18,.04),['b','#ffe9c4',0,0,.05,.12,.12,.22,1,1],b(BK,0,0,.02,.15,.15,.03)],{on:'wall',at:2,solid:false,light:{c:'#ffd39a',i:7,r:8,z:.15,y:-.25}}),
  P('street','Street light','light',.4,1.5,4.6,[c('#4a4e56',0,.6,0,.09,4.4,.055),b('#4a4e56',0,.1,4.36,.07,1.1,.06),b('#4a4e56',0,-.45,4.34,.22,.5,.09),['b','#fff0cc',0,-.45,4.31,.17,.42,.04,1,1]],{light:{c:'#ffd9a0',i:40,r:16,z:4.2,y:-.45}}),
  P('bench','Park bench','out',1.7,.6,.85,[...[-.16,0,.16].map(y=>b(W,0,y-.04,.43,1.7,.13,.035)),b(W,0,.22,.56,1.7,.03,.11),b(W,0,.24,.72,1.7,.03,.11),...[-.7,.7].flatMap(x=>[b(BK,x,-.2,0,.05,.05,.43),b(BK,x,.22,0,.05,.05,.85),b(BK,x,0,.4,.05,.48,.03)])]),
  P('picnic','Picnic table','out',1.8,1.5,.76,[b(W,0,0,.71,1.8,.75,.05),b(W,0,-.6,.42,1.8,.27,.045),b(W,0,.6,.42,1.8,.27,.045),...[-.65,.65].flatMap(x=>[b(DW,x,0,.38,.08,1.45,.06),b(DW,x,-.3,0,.08,.08,.71),b(DW,x,.3,0,.08,.08,.71)])]),
  P('tree','Tree','out',2.6,2.6,4.2,[c('#6b4d34',0,0,0,.17,2.1,.11),...[[0,0,2.9,1.05],[.65,.2,2.5,.72],[-.6,.3,2.6,.75],[.1,-.65,2.5,.7],[0,.1,3.5,.72]].map(q=>s('#5b8a4a',...q))]),
  P('bush','Bush','out',1.1,.9,.8,[s(GN,0,0,.36,.42),s(GN,.3,.06,.28,.3),s(GN,-.3,-.04,.3,.31)]),
  P('fence','Wood fence','out',2,.1,1.1,[...[-.95,0,.95].map(x=>b(DW,x,.02,0,.09,.07,1.1)),b(W,0,0,.28,2,.03,.09),b(W,0,0,.8,2,.03,.09),...Array.from({length:12},(_,i)=>b(mul(W,1.08),-.915+i*.1664,-.025,.08,.12,.02,.95))]),
  P('wallfence','Concrete barrier','out',2,.55,.85,[b('#a2a3a3',0,0,0,2,.55,.2),b('#acadad',0,0,.2,2,.34,.25),b('#b5b6b6',0,0,.45,2,.2,.4)]),
  P('bin','Trash bin','out',.5,.5,.95,[c('#3f5c49',0,0,0,.2,.8,.24),c('#2c3f33',0,0,.8,.25,.06),s('#2c3f33',0,0,.86,.2,.4)]),
  P('barrel','Oil barrel','out',.58,.58,.88,[c('#3567a0',0,0,0,.28,.88),...[.02,.29,.58,.84].map(z=>c('#2a5385',0,0,z,.29,.03))]),
  P('tires','Tire stack','out',.68,.68,.72,[0,1,2].flatMap(i=>[c(BK,.02*(i-1),.01*i,i*.24,.33,.22),c('#4b4e55',.02*(i-1),.01*i,i*.24+.005,.18,.215)])),
  P('cone','Traffic cone','out',.38,.38,.62,[b('#d9622b',0,0,0,.38,.38,.04),c('#e26a30',0,0,.04,.14,.58,.025),c('#f4f2ee',0,0,.27,.092,.14,.063)]),
  P('umbrella','Patio umbrella','out',2.4,2.4,2.5,[c('#5a5d64',0,0,0,.25,.08),c(WH,0,0,.08,.025,2.35),['c','#c7503f',0,0,2.05,1.2,.4,.04]])];
for(const p of PROPS)p.tris=0;
/** Real GTA V model names. Their shapes belong to Rockstar, so the site only knows a name and a rough size. */
export const GTA=[['prop_atm_01','ATM',.8,.6,1.9],['prop_vend_soda_01','Soda machine',.95,.85,1.85],['prop_vend_snak_01','Snack machine',.95,.9,1.85],['prop_bench_01a','Bench',1.9,.75,.9],['prop_table_03','Plastic table',.95,.95,.75],['prop_chair_01a','Chair',.5,.55,.95],['prop_bin_05a','Trash bin',.6,.6,1],['prop_dumpster_01a','Dumpster',1.9,1.2,1.3],['prop_roadcone02a','Road cone',.4,.4,.65],['prop_barrier_work05','Work barrier',1.6,.6,1.05],['prop_mp_barrier_02b','Concrete barrier',3,.7,1],['prop_streetlight_01','Street light',.6,2.4,8],['prop_laptop_01a','Laptop',.35,.3,.25],['prop_tv_flat_01','Flat TV',1.3,.1,.8],['prop_toolchest_01','Tool chest',.75,.5,1],['prop_gas_pump_1a','Gas pump',1,.7,2.1],['prop_boxpile_07d','Box pile',1.5,1.2,1.4],['prop_generator_01a','Generator',1,.65,.75],['prop_elecbox_01a','Electric box',.9,.5,1.5],['prop_rub_tyre_01','Tire',.7,.7,.25]].map(q=>({id:'gta:'+q[0],name:q[1],model:q[0],w:q[2],d:q[3],h:q[4],gta:true,solid:true,cat:'gta'}));

const glassMat=new T.MeshLambertMaterial({color:'#bfe0ea',transparent:true,opacity:.28,side:T.DoubleSide,depthWrite:false}),vc=new T.MeshLambertMaterial({vertexColors:true}),glow=new T.MeshBasicMaterial({vertexColors:true});
const cache={};
function geoms(p){if(cache[p.id])return cache[p.id];const g={n:[],g:[],e:[]};
  for(const q of p.parts){let k=q[0],col=q[1],x=q[2],y=q[3],z=q[4],a,alpha=1,em=0;
    if(k==='b'||k==='r'){const[w,d,h]=q.slice(5);alpha=q[8]??1;em=q[9]||0;a=k==='b'?new T.BoxGeometry(w,h,d):new T.RoundedBoxGeometry(w,h,d,2,Math.min(w,h,d)*.24);a.translate(x,z+h/2,-y)}
    else if(k==='c'){const[r0,h,r1]=q.slice(5);em=q[9]||0;a=new T.CylinderGeometry(r1,r0,h,18);a.translate(x,z+h/2,-y)}
    else{const[r0,ky]=q.slice(5);em=q[8]||0;a=new T.IcosahedronGeometry(r0,2);if(!em)a=faceted(r0);a.scale(1,ky||1,1);a.translate(x,z,-y)}
    a=a.index?a.toNonIndexed():a;a.deleteAttribute('uv');const n=a.attributes.position.count,c=new T.Color(col),u=new Float32Array(n*3);for(let i=0;i<n;i++){u[i*3]=c.r;u[i*3+1]=c.g;u[i*3+2]=c.b}a.setAttribute('color',new T.BufferAttribute(u,3));g[em?'e':alpha<1?'g':'n'].push(a)}
  const o={};for(const k in g)if(g[k].length)o[k]=T.mergeGeometries(g[k]);p.tris=Object.values(o).reduce((s,q)=>s+q.attributes.position.count/3,0);return cache[p.id]=o}
const faceted=r=>{const g=new T.IcosahedronGeometry(r,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const k=1+Math.sin(p.getX(i)*23+p.getY(i)*31+p.getZ(i)*17)*.06;p.setXYZ(i,p.getX(i)*k,p.getY(i)*k,p.getZ(i)*k)}g.computeVertexNormals();return g};
export function build(p){const o=new T.Group,g=geoms(p);for(const k in g){const m=new T.Mesh(g[k],k==='n'?vc:k==='g'?glassMat:glow);m.castShadow=k==='n';m.receiveShadow=k!=='e';o.add(m)}return o}
for(const p of PROPS)geoms(p);
export function gtaBox(p){const o=new T.Group,g=new T.BoxGeometry(p.w,p.h,p.d);g.translate(0,p.h/2,0);o.add(new T.Mesh(g,color('#ffb547',{transparent:true,opacity:.28,depthWrite:false})),new T.LineSegments(new T.EdgesGeometry(g),new T.LineBasicMaterial({color:'#ffb547'})));const f=new T.Mesh(new T.ConeGeometry(.1,.2,3),color('#ffb547'));f.rotation.x=Math.PI/2;f.position.set(0,.02,p.d/2+.16);o.add(f);return o}
/** Small pictures for the library list. */
export async function thumbs(list,make,done,size=112){const c=document.createElement('canvas');c.width=c.height=size;let R;try{R=new T.WebGLRenderer({canvas:c,alpha:true,antialias:true,preserveDrawingBuffer:true})}catch{return}
  const S=new T.Scene;S.add(new T.HemisphereLight('#fff','#8880a8',2.3));const L=new T.DirectionalLight('#fff',2.4);L.position.set(-2,4,3);S.add(L);const C=new T.PerspectiveCamera(26,1,.05,60);
  for(let i=0;i<list.length;i++){const o=make(list[i]),b=new T.Box3().setFromObject(o),q=b.getCenter(new T.Vector3),r=b.getSize(new T.Vector3).length()/2||1;S.add(o);const d=r/Math.sin(13*Math.PI/180)*.92;C.position.set(q.x-d*.5,q.y+d*.42,q.z+d*.76);C.lookAt(q);R.render(S,C);done(list[i],c.toDataURL());S.remove(o);if(i%8===7)await new Promise(requestAnimationFrame)}
  R.dispose();R.forceContextLoss()}
