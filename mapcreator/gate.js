// Only signed-in NODE owner and admins get the editor. Uses the same session as /admin/.
const API=(window.NODE_CONFIG?.apiBase||'').replace(/\/+$/,''),KEY='nd-token',$=q=>document.querySelector(q),gate=$('#gate'),form=$('#gate-form'),wait=$('#gate-wait'),retry=$('#gate-retry'),err=$('#gate-err');
const get=()=>{try{return localStorage.getItem(KEY)}catch{return null}},set=v=>{try{v?localStorage.setItem(KEY,v):localStorage.removeItem(KEY)}catch{}};
async function call(method,path,token,data){let r;try{r=await fetch(API+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:data&&JSON.stringify(data)})}catch{throw Object.assign(Error("Can't reach the NODE server. Check your connection and try again."),{offline:true})}const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(j.error||`Sign in failed (${r.status}).`),{status:r.status});return j}
function view(v,msg=''){wait.hidden=v!=='wait';form.hidden=v!=='login';retry.hidden=v!=='retry';err.textContent=msg;err.hidden=!msg;if(v==='login')form.username.focus()}
async function enter(){view('wait');try{await import('./app.js?v=1')}catch(e){console.error(e);if($('#gate').isConnected)view('retry','The editor could not load. Check your connection and try again.');return}gate.remove();document.body.classList.remove('locked')}
async function start(){view('wait');const t=get();if(!t)return view('login');try{await call('GET','/api/me',t)}catch(e){if(e.status===401||e.status===403){set(null);return view('login','Your session has ended. Sign in again.')}return view('retry',e.message)}enter()}
form.addEventListener('submit',async e=>{e.preventDefault();const b=form.querySelector('button');b.disabled=true;err.hidden=true;try{const r=await call('POST','/api/login',null,{username:form.username.value,password:form.password.value});if(!r.token)throw Error('Sign in failed. Try again.');set(r.token);form.reset();enter()}catch(x){view('login',x.message)}b.disabled=false});
retry.addEventListener('click',()=>location.reload());
window.__signout=async()=>{const t=get();set(null);try{await call('POST','/api/logout',t)}catch{}location.reload()};
start();
