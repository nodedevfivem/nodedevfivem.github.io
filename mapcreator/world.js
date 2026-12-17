// Turns a project into 3D. No mouse or menu code here.
import * as T from './three.min.js?v=1';
import * as G from './geo.js?v=1';
import * as L from './lib.js?v=1';
class Geo{constructor(){this.p=[];this.n=[];this.u=[]}
  tri(a,b,c,n,ua,ub,uc){this.p.push(...a,...b,...c);this.n.push(...n,...n,...n);this.u.push(...ua,...ub,...uc)}
  quad(a,b,c,d,n,ua,ub,uc,ud){this.tri(a,b,c,n,ua,ub,uc);this.tri(a,c,d,n,ua,uc,ud)}
  mesh(mat){if(!this.p.length)return null;const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));const m=new T.Mesh(g,mat);m.castShadow=m.receiveShadow=true;return m}}
const v=(x,y,z)=>[x,z,-y];
export const CAP=L.color('#3a3660'),TRIM=L.color('#e9e6df'),FRAME=L.color('#30333b');
const box=(m,w,d,h,x,y,z)=>{const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.position.set(x,z+h/2,-y);q.castShadow=q.receiveShadow=true;return q};
const glass=new T.MeshLambertMaterial({color:'#a9d3e4',transparent:true,opacity:.34,side:T.DoubleSide,depthWrite:false});
export const DOORS=[['wood','Wood door',.95,2.1],['white','White door',.9,2.1],['glass','Glass door',1,2.15],['metal','Metal door',1,2.1],['double','Double door',1.7,2.15],['gap','Open doorway',1.1,2.2]],WINDOWS=[['plain','Plain window',1.3,1.2,.9],['grid','Grid window',1.2,1.3,.85],['wide','Wide window',2.2,1.3,.8],['shop','Shop window',2.4,2.1,.3],['small','Small window',.6,.6,1.5]];
const LEAF={wood:'#85552f',white:'#e8e5dd',metal:'#6c747d',double:'#74462a'};

export function polyMesh(P,holes,z,mat,size,down){const s=new T.Shape(P.map(q=>new T.Vector2(...q)));for(const h of holes)s.holes.push(new T.Path(h.map(q=>new T.Vector2(...q))));const g=new T.ShapeGeometry(s),a=g.attributes,n=a.position.count,p=new Float32Array(n*3),u=new Float32Array(n*2),m=new Float32Array(n*3);
  for(let i=0;i<n;i++){const x=a.position.getX(i),y=a.position.getY(i);p.set([x,z,-y],i*3);u.set([x/size,y/size],i*2);m[i*3+1]=down?-1:1}
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(m,3));g.setAttribute('uv',new T.BufferAttribute(u,2));if(down){const ix=g.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+2];ix[i+2]=t}}const q=new T.Mesh(g,mat);q.receiveShadow=true;return q}
const oneSide={};const ceilMat=id=>oneSide[id]??=(()=>{const m=L.material(id).clone();m.side=T.FrontSide;return m})();

function wall(w,j,H,ops,ml,mr,low){const g=new T.Group,[dx,dy]=G.dir(w),l=G.len(w),s=q=>(q[0]-w.ax)*dx+(q[1]-w.ay)*dy,h=w.t/2,P=(a,o,z)=>v(w.ax+dx*a-dy*o,w.ay+dy*a+dx*o,z);
  for(const[side,o,a,b,id]of[['L',h,j.aL,j.bL,ml],['R',-h,j.aR,j.bR,mr]]){const q=new Geo,S=L.MAT[id]?.size||2,k=Math.sign(o),n=v(-dy*k,dx*k,0);
    for(const[s0,s1,z0,z1]of G.pieces(s(a),s(b),H,ops)){const A=[P(s0,o,z0),P(s1,o,z0),P(s1,o,z1),P(s0,o,z1)],U=[[s0/S,z0/S],[s1/S,z0/S],[s1/S,z1/S],[s0/S,z1/S]];if(k<0)q.quad(...A,n,...U);else q.quad(A[3],A[2],A[1],A[0],n,U[3],U[2],U[1],U[0])}
    const m=q.mesh(L.material(id));if(m){m.userData={kind:'wall',id:w.id,side};g.add(m)}}
  const c=new Geo,z0=[0,0],Z=[z0,z0,z0,z0],up=[0,1,0],ring=[j.aR,j.bR,[w.bx,w.by],j.bL,j.aL,[w.ax,w.ay]];
  const top=(R)=>{for(const t of T.ShapeUtils.triangulateShape(R.map(q=>new T.Vector2(...q)),[]))c.tri(...t.map(i=>v(R[i][0],R[i][1],H)),up,z0,z0,z0)};
  const cutAt=ops.filter(o=>o.z+o.h>H-.001&&o.z<H);if(!cutAt.length)top(ring);else{const E=[];let p=null;for(const[a,b,,q]of G.pieces(Math.min(s(j.aL),s(j.aR)),Math.max(s(j.bL),s(j.bR)),H,ops))if(q>H-.001)E.push([a,b]);for(const[a,b]of E){const c4=[[a,-h],[b,-h],[b,h],[a,h]].map(([x,o])=>[w.ax+dx*x-dy*o,w.ay+dy*x+dx*o]);top(c4)}}
  for(const[f,a,b,k]of[[j.aFree,j.aL,j.aR,-1],[j.bFree,j.bR,j.bL,1]])if(f)c.quad(v(...a,0),v(...b,0),v(...b,H),v(...a,H),v(dx*k,dy*k,0),...Z);
  const cm=c.mesh(CAP);if(cm){cm.userData={kind:'wall',id:w.id,side:'L'};g.add(cm)}
  const r=new Geo;for(const o of ops){const a=o.pos-o.w/2,b=o.pos+o.w/2,z=Math.min(o.z,H),t=Math.min(o.z+o.h,H);if(t-z<.001)continue;r.quad(P(a,-h,z),P(a,h,z),P(a,h,t),P(a,-h,t),v(dx,dy,0),...Z);r.quad(P(b,-h,z),P(b,h,z),P(b,h,t),P(b,-h,t),v(-dx,-dy,0),...Z);if(o.z+o.h<=H)r.quad(P(a,-h,t),P(b,-h,t),P(b,h,t),P(a,h,t),[0,-1,0],...Z);if(o.z<H)r.quad(P(a,-h,z),P(b,-h,z),P(b,h,z),P(a,h,z),up,...Z)}
  const rm=r.mesh(TRIM);if(rm){rm.userData={kind:'wall',id:w.id,side:'L'};g.add(rm)}
  g.visible=!low;return g}

export function opening(o,w,mine){const g=new T.Group,W=o.w,H=o.h,t=w.t+.03,f=.05,[dx,dy]=G.dir(w),win=o.kind==='window',fm=win||o.style==='glass'||o.style==='metal'?FRAME:TRIM;
  g.position.set(w.ax+dx*o.pos,o.z,-(w.ay+dy*o.pos));g.rotation.y=Math.atan2(dy,dx);
  for(const s of[-1,1])g.add(box(fm,f,t,H,s*(W/2-f/2),0,0));g.add(box(fm,W-f*2,t,f,0,0,H-f));if(win)g.add(box(fm,W-f*2,t+.04,f,0,0,0));
  const iw=W-f*2,ih=H-f-(win?f:0);
  if(win){const p=new T.Mesh(new T.PlaneGeometry(iw,ih),glass);p.position.y=f+ih/2;g.add(p);if(o.style==='grid'){for(const k of[-1/6,1/6])g.add(box(fm,.025,.035,ih,iw*k,0,f));for(const k of[1/3,2/3])g.add(box(fm,iw,.035,.025,0,0,f+ih*k))}else if(o.style==='wide'||o.style==='shop')g.add(box(fm,.04,.05,ih,0,0,f))}
  else if(o.style!=='gap'){const my=o.style.startsWith('my:')&&mine[o.style],n=o.style==='double'?2:1,lw=iw/n;
    for(let i=0;i<n;i++){const hinge=n===2?(i?1:-1):(o.flip?1:-1),pv=new T.Group,k=-hinge;pv.position.x=hinge*iw/2;pv.userData={pivot:true,k:k*(o.swing?-1:1)};
      if(my){const m=my.obj.clone();m.scale.set(m.scale.x*lw/my.w,m.scale.y*ih/my.h,m.scale.z*lw/my.w);m.position.x=k*lw/2;pv.add(m)}
      else if(o.style==='glass'){const q=new T.Mesh(new T.PlaneGeometry(lw-.12,ih-.16),glass);q.position.set(k*lw/2,ih/2,0);pv.add(q);for(const e of[.035,lw-.035])pv.add(box(FRAME,.07,.045,ih-.01,k*e,0,.005));for(const z of[.005,ih-.085])pv.add(box(FRAME,lw-.14,.045,.08,k*lw/2,0,z))}
      else{const m=L.color(LEAF[o.style]||LEAF.wood);pv.add(box(m,lw-.012,.045,ih-.015,k*lw/2,0,.01));if(o.style!=='metal'){const d=L.color(o.style==='white'?'#d3cfc5':'#633c20');for(const y of[-.026,.026])for(const[z,q]of[[.16,.72],[1.02,ih-1.2]])if(q>.1)pv.add(box(d,lw*.66,.008,q,k*lw/2,y,z))}}
      const hm=L.color('#c2c6cb');if(!my)for(const y of[-.055,.055])pv.add(box(hm,.12,.025,.025,k*(lw-.13),y,1));g.add(pv)}}
  g.traverse(q=>{if(q.isMesh)q.userData={kind:'open',id:o.id}});return g}

function stairs(s,rise){const g=new T.Group,n=Math.max(3,Math.round(rise/.185)),h=rise/n,d=s.run/n,m=L.material(s.mat||'oak'),e=L.color('#8f8a80');for(let i=0;i<n;i++){g.add(box(m,s.w,d+.02,.045,0,-s.run/2+d*(i+.5),h*(i+1)-.045));g.add(box(e,s.w-.04,.03,h,0,-s.run/2+d*i+.015,h*i))}
  for(const x of[-1,1]){const sh=new T.Shape;sh.moveTo(-s.run/2,0);sh.lineTo(s.run/2,rise-.05);sh.lineTo(s.run/2,rise-.35);sh.lineTo(-s.run/2+.3,0);sh.closePath();const q=new T.ExtrudeGeometry(sh,{depth:.04,bevelEnabled:false}),k=new T.Mesh(q,e);k.rotation.y=Math.PI/2;k.position.x=x*s.w/2-.02;g.add(k)}
  g.position.set(s.x,0,-s.y);g.rotation.y=s.r;g.traverse(q=>{if(q.isMesh){q.userData={kind:'stairs',id:s.id};q.castShadow=true}});return g}

function offset(P,d){const n=P.length;return P.map((p,i)=>{const a=P[(i-1+n)%n],b=P[(i+1)%n],u=[p[0]-a[0],p[1]-a[1]],w=[b[0]-p[0],b[1]-p[1]],lu=Math.hypot(...u),lw=Math.hypot(...w),n1=[u[1]/lu,-u[0]/lu],n2=[w[1]/lw,-w[0]/lw],k=1+n1[0]*n2[0]+n1[1]*n2[1],m=Math.max(k,.3);return[p[0]+(n1[0]+n2[0])*d/m,p[1]+(n1[1]+n2[1])*d/m]})}
function roof(p,O,z){const g=new T.Group,R=p.roof,mat=L.material(R.mat),S=L.MAT[R.mat]?.size||2,ov=R.over,t=.1;
  if(R.type==='flat'){const P=offset(O,ov),th=.18,q=new Geo;g.add(polyMesh(P,[],z+th,mat,S));g.add(polyMesh(P,[],z+.001,TRIM,1,true));P.forEach((a,i)=>{const b=P[(i+1)%P.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=v((b[1]-a[1])/l,-(b[0]-a[0])/l,0);q.quad(v(...a,z),v(...b,z),v(...b,z+th),v(...a,z+th),n,[0,0],[0,0],[0,0],[0,0])});g.add(q.mesh(TRIM))}
  else{const xs=O.map(q=>q[0]),ys=O.map(q=>q[1]),x0=Math.min(...xs)-.1,x1=Math.max(...xs)+.1,y0=Math.min(...ys)-.1,y1=Math.max(...ys)+.1,flip=(y1-y0)>(x1-x0),A=(x1-x0)/2,B=(y1-y0)/2,cx=(x0+x1)/2,cy=(y0+y1)/2,a=flip?B:A,b=flip?A:B,tn=Math.tan(R.pitch*Math.PI/180),rh=b*tn,e=-ov*tn,hip=R.type==='hip',P=(x,y,h)=>flip?v(cx-y,cy+x,z+h):v(cx+x,cy+y,z+h),q=new Geo,k=new Geo,X=a+ov,Y=b+ov,rx=hip?Math.max(0,a-b):X,cs=Math.cos(R.pitch*Math.PI/180),sl=Y/cs;
    const N=(x,y,h)=>{const r=P(x,y,h),o=P(0,0,0);return[r[0]-o[0],r[1]-o[1],r[2]-o[2]]},sn=Math.sin(R.pitch*Math.PI/180);
    for(const s of[-1,1]){q.quad(P(-X,s*Y,e+t),P(X,s*Y,e+t),P(rx,0,rh+t),P(-rx,0,rh+t),N(0,s*sn,cs),[-X/S,0],[X/S,0],[rx/S,sl/S],[-rx/S,sl/S]);k.quad(P(-X,s*Y,e),P(X,s*Y,e),P(X,s*Y,e+t),P(-X,s*Y,e+t),N(0,s,0),[0,0],[0,0],[0,0],[0,0]);
      if(hip){q.tri(P(s*X,-Y,e+t),P(s*X,Y,e+t),P(s*rx,0,rh+t),N(s*sn,0,cs),[-Y/S,0],[Y/S,0],[0,sl/S]);k.quad(P(s*X,-Y,e),P(s*X,Y,e),P(s*X,Y,e+t),P(s*X,-Y,e+t),N(s,0,0),[0,0],[0,0],[0,0],[0,0])}
      else{const W=new Geo,E=L.MAT[p.ext].size;W.tri(P(s*(a-.001),-b,0),P(s*(a-.001),b,0),P(s*(a-.001),0,rh),N(s,0,0),[-b/E,0],[b/E,0],[0,rh/E]);g.add(W.mesh(L.material(p.ext)));for(const u of[-1,1])k.quad(P(s*X,u*Y,e),P(s*X,0,rh),P(s*X,0,rh+t),P(s*X,u*Y,e+t),N(s,0,0),[0,0],[0,0],[0,0],[0,0])}}
    for(const s of[-1,1])k.quad(P(-X,s*Y,e),P(X,s*Y,e),P(hip?rx:X,0,rh),P(hip?-rx:-X,0,rh),N(0,0,-1),[0,0],[0,0],[0,0],[0,0]);if(hip)for(const s of[-1,1])k.tri(P(s*X,-Y,e),P(s*X,Y,e),P(s*rx,0,rh),N(0,0,-1),[0,0],[0,0],[0,0]);
    g.add(q.mesh(mat),k.mesh(TRIM))}
  g.traverse(q=>{if(q.isMesh){q.userData={kind:'roof'};q.castShadow=true}});return g}

const kill=g=>{g.traverse(o=>{if(o.isMesh&&!o.userData.keep&&!o.parent?.userData.prop)o.geometry.dispose?.()});g.clear()};
export function styleOf(p,f,r){return p.rooms.find(q=>q.f===f&&G.inPoly(q.x,q.y,r.poly)&&!r.holes.some(h=>G.inPoly(q.x,q.y,h)))}
/** Build walls, floors, openings, stairs and roof for every floor. */
export function structure(root,p,mine){kill(root);const out=[];
  p.floors.forEach((F,f)=>{const g=new T.Group,z=G.floorZ(p,f),ws=p.walls.filter(w=>w.f===f&&G.len(w)>.02),A=G.analyse(ws),J=G.joints(ws),last=f===p.floors.length-1,H=F.h+(last?0:G.SLAB),info=[];g.position.y=z;
    ws.forEach((w,i)=>{const[dx,dy]=G.dir(w),l=G.len(w),d=w.t/2+.06,side=s=>{for(const k of[.5,.2,.8]){const x=w.ax+dx*l*k-dy*d*s,y=w.ay+dy*l*k+dx*d*s,r=G.roomAt(x,y,A);if(r>=0)return r}return-1},rl=side(1),rr=side(-1),ops=p.openings.filter(o=>o.wall===w.id),ml=w.L||(rl<0?p.ext:'plaster'),mr=w.R||(rr<0?p.ext:'plaster'),b=new T.Group,full=wall(w,J[i],H,ops,ml,mr),low=wall(w,J[i],.32,ops,ml,mr,true),og=new T.Group;
      for(const o of ops)og.add(opening(o,w,mine));b.add(full,low,og);g.add(b);info.push({w,full,low,og,rl,rr,out:rl<0&&rr>=0?1:rr<0&&rl>=0?-1:0,cx:(w.ax+w.bx)/2,cy:(w.ay+w.by)/2,nx:-dy,ny:dx})});
    const below=f?p.stairs.filter(s=>s.f===f-1).map(G.stairHole):[],above=p.stairs.filter(s=>s.f===f).map(G.stairHole);
    A.rooms.forEach((r,i)=>{const st=styleOf(p,f,r),fm=st?.floor||'oak',cm=st?.ceil||'plaster',hs=below.filter(h=>h.every(q=>G.inPoly(...q,r.poly))),m=polyMesh(r.poly,[...r.holes,...hs],.006,L.material(fm),L.MAT[fm].size);m.userData={kind:'room',f,i};g.add(m);
      const c=polyMesh(r.poly,[...r.holes,...above.filter(h=>h.every(q=>G.inPoly(...q,r.poly)))],F.h-.002,ceilMat(cm),L.MAT[cm].size,true);c.userData={kind:'ceil',f,i};g.add(c)});
    for(const s of p.stairs)if(s.f===f)g.add(stairs(s,F.h+G.SLAB));
    root.add(g);out.push({g,A,walls:info,roof:null})});
  const t=[...out.keys()].reverse().find(f=>out[f].A.outlines.length)??0;out.top=t;
  if(p.roof.type!=='none'&&out[t]){const rg=new T.Group;for(const O of out[t].A.outlines)rg.add(roof(p,O,p.floors[t].h+(t<p.floors.length-1?G.SLAB:0)));out[t].g.add(rg);out[t].roof=rg}
  return out}
