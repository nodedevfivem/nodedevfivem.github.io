// Pure plan geometry. Metres, x = east, y = north. No drawing code here, so it can be tested on its own.
export const R3=v=>Math.round(v*1000)/1000;
const K=(x,y)=>Math.round(x*200)+','+Math.round(y*200);           // 5 mm nodes
export const key=K;
export const len=w=>Math.hypot(w.bx-w.ax,w.by-w.ay);
export const dir=w=>{const l=len(w)||1;return[(w.bx-w.ax)/l,(w.by-w.ay)/l]};
export const SLAB=.2;
export const floorZ=(p,f)=>p.floors.slice(0,f).reduce((a,q)=>a+q.h+SLAB,0);
export function inPoly(x,y,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[a,b]=P[i],[d,e]=P[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)c=!c}return c}
export const area=P=>P.reduce((s,[x,y],i)=>{const[q,r]=P[(i+1)%P.length];return s+x*r-q*y},0)/2;
export function centroid(P){const A=area(P);if(Math.abs(A)<1e-6)return P[0];let x=0,y=0;P.forEach(([a,b],i)=>{const[c,d]=P[(i+1)%P.length],k=a*d-c*b;x+=(a+c)*k;y+=(b+d)*k});return[x/6/A,y/6/A]}
// a point that is really inside, even for L-shapes
export function inside(P){const c=centroid(P);if(inPoly(c[0],c[1],P))return c;const ys=P.map(p=>p[1]),lo=Math.min(...ys),hi=Math.max(...ys);let best=c,bw=0;
  for(let i=1;i<12;i++){const y=lo+(hi-lo)*i/12+.0007,xs=[];P.forEach(([a,b],j)=>{const[d,e]=P[(j+1)%P.length];if((b>y)!==(e>y))xs.push((d-a)*(y-b)/(e-b)+a)});xs.sort((a,b)=>a-b);for(let k=0;k+1<xs.length;k+=2)if(xs[k+1]-xs[k]>bw){bw=xs[k+1]-xs[k];best=[(xs[k]+xs[k+1])/2,y]}}return best}
export function project(px,py,w){const[dx,dy]=dir(w),l=len(w);const s=(px-w.ax)*dx+(py-w.ay)*dy,o=(py-w.ay)*dx-(px-w.ax)*dy,c=Math.max(0,Math.min(l,s));return{s,c,o,d:Math.hypot(px-w.ax-dx*c,py-w.ay-dy*c),x:w.ax+dx*c,y:w.ay+dy*c}}

/** Split walls where they meet or cross, then walk the loops. Returns rooms (closed loops) and outlines (outer edges). */
export function analyse(walls){
  walls=walls.filter(w=>len(w)>.02);
  const cuts=walls.map(w=>[0,len(w)]);
  for(let i=0;i<walls.length;i++)for(let j=0;j<walls.length;j++){if(i===j)continue;const a=walls[i],b=walls[j];
    for(const[x,y]of[[b.ax,b.ay],[b.bx,b.by]]){const q=project(x,y,a);if(q.d<.02)cuts[i].push(q.c)}
    if(j>i){const[dx,dy]=dir(a),[ex,ey]=dir(b),c=dx*ey-dy*ex;if(Math.abs(c)>1e-3){const t=((b.ax-a.ax)*ey-(b.ay-a.ay)*ex)/c,u=((b.ax-a.ax)*dy-(b.ay-a.ay)*dx)/c;if(t>0&&t<len(a)&&u>0&&u<len(b)){cuts[i].push(t);cuts[j].push(u)}}}}
  const N=new Map,E=new Set,adj=new Map;
  const node=(x,y)=>{const k=K(x,y);for(const q of[k])if(N.has(q))return q;for(const[q,p]of N)if(Math.hypot(p[0]-x,p[1]-y)<.02)return q;N.set(k,[x,y]);adj.set(k,new Set);return k};
  walls.forEach((w,i)=>{const[dx,dy]=dir(w),c=cuts[i].sort((a,b)=>a-b);let p=null;for(const s of c){const k=node(w.ax+dx*s,w.ay+dy*s);if(p&&p!==k&&!E.has(p+'|'+k)){E.add(p+'|'+k);E.add(k+'|'+p);adj.get(p).add(k);adj.get(k).add(p)}p=k}});
  let again=true;while(again){again=false;for(const[k,s]of adj)if(s.size===1){const o=[...s][0];adj.get(o).delete(k);s.clear();E.delete(k+'|'+o);E.delete(o+'|'+k);again=true}}
  const ang=(a,b)=>Math.atan2(N.get(b)[1]-N.get(a)[1],N.get(b)[0]-N.get(a)[0]),ord=new Map;
  for(const[k,s]of adj)ord.set(k,[...s].sort((a,b)=>ang(k,a)-ang(k,b)));
  const done=new Set,pos=[],neg=[];
  for(const e of E){if(done.has(e))continue;let[a,b]=e.split('|'),loop=[],g=0;const s=e;let c=e;
    do{done.add(c);loop.push(N.get(a));const o=ord.get(b),i=o.indexOf(a),n=o[(i-1+o.length)%o.length];a=b;b=n;c=a+'|'+b}while(c!==s&&g++<5000);
    const A=area(loop);(A>0?pos:neg).push(loop)}
  const simp=P=>P.filter((p,i)=>{const a=P[(i-1+P.length)%P.length],b=P[(i+1)%P.length];return Math.abs((p[0]-a[0])*(b[1]-p[1])-(p[1]-a[1])*(b[0]-p[0]))>1e-4});
  const rooms=pos.filter(P=>area(P)>.15).map(P=>({poly:simp(P),holes:[]})),outlines=[];
  for(const L of neg){const P=simp(L).reverse();if(P.length<3)continue;const[x,y]=inside(P);const host=rooms.filter(r=>area(r.poly)>area(P)+.01&&inPoly(P[0][0],P[0][1],r.poly)&&inPoly(x,y,r.poly)).sort((a,b)=>area(a.poly)-area(b.poly))[0];if(host)host.holes.push(P);else outlines.push(P)}
  for(const r of rooms){r.area=area(r.poly)-r.holes.reduce((s,h)=>s+area(h),0);r.at=inside(r.poly);r.c=centroid(r.poly);if(!inPoly(r.c[0],r.c[1],r.poly))r.c=r.at}
  return{rooms,outlines}}
export const roomAt=(x,y,A)=>{for(let i=0;i<A.rooms.length;i++){const r=A.rooms[i];if(inPoly(x,y,r.poly)&&!r.holes.some(h=>inPoly(x,y,h)))return i}return-1};

/** Mitred corners, so walls meet cleanly at any angle. L = left side of a->b, R = right side. */
export function joints(walls){
  const at=new Map;walls.forEach((w,i)=>{const[dx,dy]=dir(w);for(const[e,x,y,s]of[['a',w.ax,w.ay,1],['b',w.bx,w.by,-1]]){const k=K(x,y);if(!at.has(k))at.set(k,[]);at.get(k).push({i,e,x,y,dx:dx*s,dy:dy*s,t:w.t,g:Math.atan2(dy*s,dx*s)})}});
  const out=walls.map(()=>({}));
  for(const g of at.values()){g.sort((a,b)=>a.g-b.g);const n=g.length;
    g.forEach((q,i)=>{const corner=(o,side)=>{const h=q.t/2,base=[q.x-q.dy*h*side,q.y+q.dx*h*side];if(n<2)return base;const k=o.t/2,nx=o.x+o.dy*k*side,ny=o.y-o.dx*k*side,c=q.dx*o.dy-q.dy*o.dx;if(Math.abs(c)<.08)return base;
        const s=((nx-base[0])*o.dy-(ny-base[1])*o.dx)/c;if(Math.abs(s)>Math.max(q.t,o.t)*2.5)return base;return[base[0]+q.dx*s,base[1]+q.dy*s]};
      const l=corner(g[(i+1)%n],1),r=corner(g[(i-1+n)%n],-1),w=out[q.i];
      if(q.e==='a'){w.aL=l;w.aR=r;w.aFree=n<2}else{w.bR=l;w.bL=r;w.bFree=n<2}})}
  return out}

/** Solid rectangles of a wall face between s0..s1, leaving the openings out. */
export function pieces(s0,s1,H,ops){const o=ops.map(q=>[q.pos-q.w/2,q.pos+q.w/2,q.z,q.z+q.h]).sort((a,b)=>a[0]-b[0]),r=[];let s=s0;
  for(const[a,b,z0,z1]of o){if(a>s)r.push([s,a,0,H]);if(z0>.001)r.push([Math.max(a,s0),Math.min(b,s1),0,Math.min(z0,H)]);if(z1<H-.001)r.push([Math.max(a,s0),Math.min(b,s1),z1,H]);s=Math.max(s,b)}
  if(s<s1)r.push([s,s1,0,H]);return r.filter(q=>q[1]-q[0]>1e-4&&q[3]-q[2]>1e-4)}
export const fits=(w,o,all)=>{const l=len(w);return o.pos-o.w/2>=w.t*.5+.02&&o.pos+o.w/2<=l-w.t*.5-.02&&!all.some(q=>q.wall===w.id&&q.id!==o.id&&Math.abs(q.pos-o.pos)<(q.w+o.w)/2+.05)};

export const stairHole=s=>{const c=Math.cos(s.r),n=Math.sin(s.r),h=s.w/2+.03,l=s.run/2;return[[-h,-l],[h,-l],[h,l],[-h,l]].map(([x,y])=>[s.x+x*c-y*n,s.y+x*n+y*c])};
export const toLocal=(o,x,y)=>{const c=Math.cos(o.r),n=Math.sin(o.r),a=x-o.x,b=y-o.y;return[a*c+b*n,-a*n+b*c]};

/** The build checker: what would go wrong in-game, in plain words. */
export function check(p,info){
  const out=[],add=(lv,text,fix,at)=>out.push({lv,text,fix,at});let total=0,ext=0;const A=p.floors.map((_,f)=>analyse(p.walls.filter(w=>w.f===f)));
  const nodes=[];A.forEach((a,f)=>a.rooms.forEach((r,i)=>{nodes.push(f+':'+i);total++}));
  const link=new Map(nodes.concat('out').map(k=>[k,new Set]));const join=(a,b)=>{link.get(a)?.add(b);link.get(b)?.add(a)};
  if(!p.walls.length)add('stop','There are no walls yet','Draw a room first');
  else if(!total)add('stop','No closed room found','Join the wall ends so the walls make a closed loop');
  for(const o of p.openings){const w=p.walls.find(q=>q.id===o.wall);if(!w){continue}const[dx,dy]=dir(w),x=w.ax+dx*o.pos,y=w.ay+dy*o.pos,z={f:w.f,x,y};
    if(!fits(w,o,p.openings))add('stop',`A ${o.kind==='window'?'window':'door'} sticks out of its wall or touches another opening`,'Move it along the wall or make it narrower',z);
    if(o.z+o.h>p.floors[w.f].h-.04)add('stop',`A ${o.kind} is taller than its wall`,'Lower its height',z);
    if(o.kind==='window')continue;const side=s=>{const i=roomAt(x-dy*s*(w.t/2+.1),y+dx*s*(w.t/2+.1),A[w.f]);return i<0?'out':w.f+':'+i},a=side(1),b=side(-1);
    if(a!==b){if((a==='out'||b==='out')&&w.f>0)add('warn','An upstairs door opens to the outside','Add a balcony, or change it to a window',z);else{join(a,b);if(a==='out'||b==='out')ext++}}
    const block=p.props.find(q=>{const i=info(q.k);if(q.f!==w.f||!i||!i.solid||q.z>1.9)return false;const[lx,ly]=toLocal(q,x,y);return Math.abs(lx)<i.w*q.s/2+.15&&Math.abs(ly)<i.d*q.s/2+w.t/2+.1});if(block)add('warn',`${info(block.k).name} is blocking a door`,'Move it away from the doorway',z)}
  for(const s of p.stairs){const top=stairHole(s),u=toWorld(s,0,s.run/2+.3),d=toWorld(s,0,-s.run/2-.3),a=roomAt(d[0],d[1],A[s.f]),b=A[s.f+1]?roomAt(u[0],u[1],A[s.f+1]):-1,z={f:s.f,x:s.x,y:s.y};
    if(a>=0&&b>=0)join(s.f+':'+a,(s.f+1)+':'+b);else add('stop','Stairs do not reach a room at both ends','Leave 1 m of free floor at the bottom and the top',z)}
  if(total&&!ext)add('stop','There is no door to the outside','Add a door on an outside wall, or players cannot get in');
  const seen=new Set(['out']),q=['out'];while(q.length)for(const n of link.get(q.pop())||[])if(!seen.has(n)){seen.add(n);q.push(n)}
  if(ext)for(const k of nodes)if(!seen.has(k)){const[f,i]=k.split(':').map(Number),r=A[f].rooms[i];add('warn',f>0?'An upstairs room cannot be reached':'A room has no way in',f>0?'Add stairs or a door to it':'Add a door to it',{f,x:r.at[0],y:r.at[1]})}
  let tris=0,gta=0;const n=p.props.length;for(const q of p.props){const i=info(q.k);if(!i){add('stop','An uploaded model is missing','Upload it again or delete the empty prop',{f:q.f,x:q.x,y:q.y});continue}tris+=i.tris||0;if(i.gta)gta++;if((i.tris||0)>30000)add('warn',`${i.name} is very heavy (${i.tris.toLocaleString()} triangles)`,'Use a simpler model, or players will lose FPS',{f:q.f,x:q.x,y:q.y})}
  if(n>400)add('warn',`${n} props is a lot for one building`,'Keep it under 400 to protect FPS');
  if(p.walls.length&&p.roof.type==='none')add('warn','The building has no roof','Pick a roof type, or rain will fall inside');
  if(!p.loc)add('warn','No location set','Paste the coordinates from your server so the building knows where to go');
  return{list:out,rooms:total,tris,gta,props:n,lights:p.props.filter(q=>info(q.k)?.light).length}}
export const toWorld=(o,x,y)=>{const c=Math.cos(o.r),n=Math.sin(o.r);return[o.x+x*c-y*n,o.y+x*n+y*c]};
