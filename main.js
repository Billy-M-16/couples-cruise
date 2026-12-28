(function(){const app=document.getElementById('app'),hash=location.hash.slice(1);addEventListener('hashchange',()=>location.reload());
let S;try{if(!new URLSearchParams(location.search).has('demo')&&/PASTE/.test(FIREBASE_CONFIG.projectId))throw Error('Add your Firebase details to config.js first.');S=makeStore()}catch(e){app.innerHTML=h`<header><h1>Not set up yet</h1><p>${e.message}</p></header>`;return}
if(hash==='host')return startHost(S,app);
let t=hash.startsWith('p=')?hash.slice(2):'';const K=S.demo?'demolink':'mylink';try{if(t)localStorage.setItem(K,t);else t=localStorage.getItem(K)||''}catch(e){}
if(/^[a-z0-9]{12}$/.test(t))startPlayer(S,app,t);else app.innerHTML=h`<header><h1>MV Island Romance</h1><p>Open the private link your host sent you.</p></header>`;
})();
