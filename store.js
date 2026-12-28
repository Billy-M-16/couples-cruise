/* One small data layer with two versions: Firebase for the real game, and this browser's storage for demo mode. */
(function(){
const isObj=v=>v&&typeof v==='object'&&!Array.isArray(v)&&!(v instanceof Date);
function merge(a,b){const o={...(a||{})};for(const k in b)o[k]=isObj(b[k])?merge(isObj(o[k])?o[k]:{},b[k]):b[k];return o}
function demo(){
  const K='cruise:',subs=[];const read=p=>{try{return JSON.parse(localStorage.getItem(K+p))}catch(e){return null}};
  const fire=p=>subs.filter(s=>s.p===p).forEach(s=>s.cb(read(p)));
  addEventListener('storage',e=>{if(e.key&&e.key.startsWith(K))fire(e.key.slice(K.length))});
  return {demo:true,get:async p=>read(p),
    set:async(p,d,m)=>{localStorage.setItem(K+p,JSON.stringify(m?merge(read(p),d):d));fire(p)},
    del:async p=>{localStorage.removeItem(K+p);fire(p)},
    on(p,cb){const s={p,cb};subs.push(s);setTimeout(()=>cb(read(p)));return()=>{const i=subs.indexOf(s);if(i>=0)subs.splice(i,1)}},
    onAuth:cb=>cb({email:'demo'}),signIn:async()=>{},signOut:async()=>{}};
}
function fire(){
  const app=firebase.initializeApp(FIREBASE_CONFIG),db=firebase.firestore();
  const d=(p,x)=>(x||db).doc(p);
  return {get:async p=>{const s=await d(p).get();return s.exists?s.data():null},
    set:(p,v,m)=>d(p).set(v,m?{merge:true}:{}),del:p=>d(p).delete(),
    on(p,cb,err){let off=()=>{},dead=false,t;const go=()=>{off=d(p).onSnapshot(s=>cb(s.exists?s.data():null),e=>{err&&err(e);if(!dead)t=setTimeout(go,4000)})};go();return()=>{dead=true;clearTimeout(t);off()}},
    onAuth:cb=>firebase.auth().onAuthStateChanged(cb),
    signIn:()=>firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider()),signOut:()=>firebase.auth().signOut(),
    guest(){let a=firebase.apps.find(x=>x.name==='guest')||firebase.initializeApp(FIREBASE_CONFIG,'guest');const g=a.firestore();
      return {get:async p=>{const s=await d(p,g).get({source:'server'});return s.exists?s.data():null},set:(p,v)=>d(p,g).set(v,{merge:true}),list:c=>g.collection(c).get({source:'server'})}}};
}
window.makeStore=()=>new URLSearchParams(location.search).has('demo')?demo():fire();
window.h=(s,...v)=>s.reduce((o,x,i)=>{let y=v[i];if(y==null||y===false)y='';o+=x;return o+(y&&y.raw!==undefined?y.raw:Array.isArray(y)?y.map(z=>z&&z.raw!==undefined?z.raw:esc(z)).join(''):esc(y))},'').trim();
window.esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
window.raw=s=>({raw:s||''});window.H=(...a)=>raw(h(...a));
window.first=n=>n.split(' ')[0];
})();
