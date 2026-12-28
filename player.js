window.startPlayer=function(S,app,token){
let me=null,pub=null,st=null,secret=null,alibi=null,wal={},ex={},swap=null,notes=null,inp=null,tab='me',shown={},subs={},timer,seen={};
const mem=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
try{seen=JSON.parse(mem('seen:'+token))||{}}catch(e){}
app.innerHTML=h`<div id="top"></div><main id="v-me"></main><main id="v-sus" hidden></main><main id="v-ev" hidden></main><main id="v-ship" hidden></main><div id="over"></div><div id="gate"></div>
<nav aria-label="Sections">${[['me','Me'],['sus','Suspects'],['ev','Evidence'],['ship','Ship']].map(([a,b])=>H`<button data-tab="${a}">${b}</button>`)}</nav>`;
const $=q=>app.querySelector(q);
const fail=()=>{app.innerHTML=h`<header><h1>This link doesn't work</h1><p>Ask your host to send you your link again.</p></header>`};
S.on('players/'+token,d=>{if(!d){if(!me)fail();return}me=d;draw()});
S.on('game/public',d=>{pub=d;draw();names_()});
S.on('wallets/'+token,d=>{wal=d||{};draw()});
S.on('swaps/'+token,d=>{swap=d;over()},()=>{swap=null;over()});
S.on('inputs/'+token,d=>{const f=!inp;inp=d||{};if(f||!busy())me_();top_();gate_()});
S.on('notes/'+token,d=>{if(notes===null){notes=d||{};draw()}});
S.on('game/state',d=>{const was=st&&st.step;st=d||{released:{},flags:{}};const r=st.released||{};
  want('secret',r.secret,'secrets/'+token,v=>{secret=v;me_()});want('alibi',r.alibi,'alibis/'+token,v=>{alibi=v;me_()});
  for(const e of ((st.exhibitIds)||[]))want(e,r[e],'exhibits/'+e,v=>{if(v)ex[e]=v;else delete ex[e];ev_();top_()});
  if(was!==st.step&&was!==undefined)scrollTo(0,0);draw()});
function want(k,on,p,cb){if(on&&!subs[k])subs[k]=S.on(p,cb);else if(!on&&subs[k]){subs[k]();delete subs[k];cb(null)}}
const busy=()=>/TEXTAREA|SELECT|INPUT/.test((document.activeElement||{}).tagName)&&$('#v-me').contains(document.activeElement);
const nm=id=>id===(me&&me.id)&&inp&&inp.name||((pub&&pub.names)||{})[id]||'',full=c=>c.name+(nm(c.id)?` (${nm(c.id)})`:'');
function names_(){app.querySelectorAll('[data-nm]').forEach(e=>{const n=nm(e.dataset.nm);e.textContent=n?'Played by '+n:''})}
let gate=0;function gate_(edit){const g=$('#gate');if(!g||!me||!inp)return;if(inp.name&&!edit){if(gate!==2){g.innerHTML='';gate=0}return}if(gate)return;gate=edit?2:1;
  g.innerHTML=h`<div role="dialog" aria-modal="true" aria-labelledby="gt" style="position:fixed;inset:0;z-index:14;background:var(--navy);overflow:auto;padding:40px 16px"><form class="card" style="max-width:420px;margin:auto"><h2 id="gt">${edit?'Change your name':'Welcome aboard'}</h2><p>You're playing <b>${me.name}</b>. Everyone will see your real name next to your character.</p><label for="gn">Your first name</label><input id="gn" maxlength="30" autocomplete="given-name" value="${inp.name||''}"><p id="ge" class="mute" role="alert" style="margin-top:8px"></p><div class="row"><button type="submit">Save</button>${edit?H`<button type="button" class="alt" data-gx="1">Cancel</button>`:''}</div></form></div>`;
  $('#gn').focus();g.querySelector('form').onsubmit=e=>{e.preventDefault();const v=$('#gn').value.trim();if(!v){$('#ge').textContent='Type your name to continue.';return}inp.name=v;save('inputs/'+token,{name:v});flush('inputs/'+token);g.innerHTML='';gate=0;top_();me_();names_()}}
const others=()=>pub.characters.filter(c=>c.id!==me.id);
let q={};const save=(p,d)=>{q[p]=merge2(q[p]||{},d);clearTimeout(q[p+'t']);q[p+'t']=setTimeout(flush,600,p)};
function merge2(a,b){for(const k in b)a[k]=b[k]&&typeof b[k]==='object'?merge2(a[k]||{},b[k]):b[k];return a}
function flush(p){const d=q[p];if(!d)return;delete q[p];clearTimeout(q[p+'t']);S.set(p,d,true).catch(()=>{const e=$('#over');e.innerHTML='<div class="err" role="alert">That didn\'t save. Check your connection.</div>'})}
addEventListener('pagehide',()=>['notes/','inputs/'].forEach(p=>flush(p+token)));
function draw(){if(!me||!pub||!st)return;top_();me_();sus_();ev_();ship_();over();gate_()}
function top_(){if(!me||!st)return;const n=Object.keys(ex).length,b=n>(seen.ev||0);
  $('#top').innerHTML=h`<header><p>MV Island Romance</p><h1>${me.name}</h1><p>${inp&&inp.name?'Played by '+inp.name+'. ':''}${me.tag}</p></header>${st.title?H`<div class="stage" role="status">${st.title}${st.drink?H`<small>Cocktail ${st.drink} is being served</small>`:''}${st.ghost===me.id?H`<small>You're a ghost. Join the counsellor.</small>`:''}</div>`:''}`;
  app.querySelectorAll('[data-tab]').forEach(x=>{x.setAttribute('aria-current',x.dataset.tab===tab);x.classList.toggle('dot',x.dataset.tab==='ev'&&b)})}
const hid=(k,title,body)=>H`<section class="card"><h2>${title}</h2>${shown[k]?H`${body}<button class="alt" data-hide="${k}">Hide</button>`:H`<p>Make sure nobody can see your screen.</p><button data-show="${k}">Tap to read</button>`}</section>`;
function me_(){if(!me||!pub||!st||!inp||busy())return;const F=st.flags||{};
  $('#v-me').innerHTML=h`
  ${F.slips&&st.ghost!==me.id?H`<section class="card"><h2>Private counselling request</h2><p>Who would you most like a private session with? Only the counsellor will see this.</p>${sel('slip',inp.slip)}<p class="mute">${inp.slip?'Sent. You can change it until the counsellor closes requests.':'Pick a name to send it.'}</p></section>`:''}
  ${F.letters?H`<section class="card"><h2>Love letter</h2><label for="let">Write a short love letter to your partner</label><textarea id="let" data-in="letter" maxlength="1500">${inp.letter||''}</textarea><p class="mute">Saves as you type. The counsellor might read it out.</p></section>`:''}
  ${F.theories?H`<section class="card"><h2>Your final theory</h2><label>Who did it?</label>${sel('who',inp.who,true)}<label for="why">Why?</label><textarea id="why" data-in="why" maxlength="1500">${inp.why||''}</textarea><p class="mute">Saves as you type.</p></section>`:''}
  ${(wal.extra||[]).map((x,i)=>hid('x'+x.id,x.title,H`${x.lines.map(l=>H`<p>${l}</p>`)}`))}
  ${alibi?hid('alibi','Your alibi card',H`<p>${alibi.intro}</p><p class="lab">What you tell people</p><p>${alibi.claim}</p><p class="lab">Where you really were</p><p>${alibi.really}</p><p class="lab">What else you know</p><p>${alibi.saw}</p><p class="lab">Your mission</p><p>${alibi.mission}</p>`):''}
  ${secret?hid('secret','Your secret card',H`<p class="lab">Your secret</p><p>${secret.secret}</p><p class="lab">${secret.label}</p><p>${secret.motive}</p><p class="lab">What you've picked up on board</p><ul>${secret.heard.map(x=>H`<li>${x}</li>`)}</ul>`):''}
  ${st.step>0?H`<section class="card tok"><b>${wal.tokens||0}</b><div><h3>Counselling tokens</h3><p class="mute">Spend them with the counsellor. Prices are under Ship.</p></div></section>`:''}
  ${(wal.gossip||[]).length?hid('gossip','Gossip you\'ve bought',H`<ul>${wal.gossip.map(g=>H`<li>${g}</li>`)}</ul>`):''}
  <section class="card"><h2>About you</h2><p>${me.bio}</p><p class="lab">Your name</p><p>${inp.name||'Not set'} <button class="alt sm" data-rename="1">Change</button></p><p class="lab">Travelling with</p><p>${me.partner}</p><p class="lab">What to wear</p><p>${me.wear}</p><p class="lab">Your couple's cocktail</p><p>${me.cocktail}</p></section>
  ${!(st.step>0)?H`<section class="card"><h2>Before you board</h2><ul>${pub.ship.brief.map(b=>H`<li>${b}</li>`)}</ul></section>`:''}`}
function sel(k,v,all){return H`<select data-in="${k}" aria-label="Choose a passenger"><option value="">Choose a passenger</option>${others().filter(c=>all||c.id!==st.ghost).map(c=>raw(`<option value="${c.id}"${c.id===v?' selected':''}>${esc(full(c))}</option>`))}</select>`}
let susDone=0;
function sus_(){if(!notes||!me||!pub||susDone===pub.characters.length||$('#v-sus').contains(document.activeElement))return;susDone=pub.characters.length;const s=notes.s||{};
  $('#v-sus').innerHTML=h`<p style="color:#d9ecf0">Your notes save as you type. Someone may win a swap and read them, so don't write your own secret here.</p>${others().map(c=>{const n=s[c.id]||{};return H`<details><summary>${c.name}<span data-nm="${c.id}" style="font-weight:700;color:var(--pink)">${nm(c.id)?'Played by '+nm(c.id):''}</span><span>${c.tag}</span></summary><p>${pub.bios[c.id]}</p>${[['alibi','Alibi'],['hiding','Seems to be hiding'],['free','Other notes']].map(([k,l])=>H`<label for="${c.id+k}">${l}</label><textarea id="${c.id+k}" data-note="${c.id}.${k}" maxlength="2000">${n[k]||''}</textarea>`)}</details>`})}
  <section class="card"><label for="gen">General notes and theories</label><textarea id="gen" data-note="general" maxlength="4000">${notes.general||''}</textarea></section>`}
const exh=e=>H`<section class="card ex">${e.n?H`<p class="mute">Exhibit ${e.n}</p>`:''}<h2>${e.title}</h2>${e.svg?raw(e.svg):''}<div class="${e.mono?'mono':''}">${e.lines.map(l=>H`<p>${l}</p>`)}</div></section>`;
function ev_(){if(!st)return;const L=Object.values(ex).sort((a,b)=>(b.order||b.n)-(a.order||a.n));$('#v-ev').innerHTML=L.length?h`${L.map(exh)}`:h`<section class="card"><h2>No evidence yet</h2><p>New evidence appears here when the counsellor releases it.</p></section>`;if(tab==='ev'&&L.length)mark()}
function mark(){seen.ev=Object.keys(ex).length;mem('seen:'+token,JSON.stringify(seen))}
function ship_(){const p=pub.ship;$('#v-ship').innerHTML=h`<section class="card"><h2>Ship's programme</h2><p>${p.date}</p><table>${p.programme.map(r=>H`<tr><td>${r.t}</td><td>${r.w}</td></tr>`)}</table><p style="margin-top:10px"><b>Notice:</b> ${p.notice}</p></section>
<section class="card"><h2>Rules</h2><ul>${p.rules.map(r=>H`<li>${r}</li>`)}</ul></section><section class="card"><h2>What tokens buy</h2><table>${p.tokens.map(r=>H`<tr><td>${r.n}</td><td>${r.w}</td></tr>`)}</table></section><section class="card"><h2>Take a sip when</h2><p>${p.sip}</p></section>`}
let swapKey='';
function over(){const o=$('#over');if(!o||!st)return;clearInterval(timer);
  if(st.lights){swapKey='';o.innerHTML='<div class="dark" role="alert">The lights have gone out. Don\'t move.</div>';return}
  const left=()=>swap?Math.min(180,Math.ceil((swap.untilMs-Date.now())/1000)):0;
  if(!pub||left()<=0){o.innerHTML='';swapKey='';return}
  const s=swap.notes&&swap.notes.s||{},any=pub.characters.filter(c=>s[c.id]&&(s[c.id].alibi||s[c.id].hiding||s[c.id].free));
  if(swapKey!==swap.untilMs+''){swapKey=swap.untilMs+'';o.innerHTML=h`<div style="position:fixed;inset:0;z-index:15;background:var(--navy);overflow:auto;padding:16px"><div style="max-width:608px;margin:auto"><div class="stage" role="alert">You're reading ${swap.from}'s notes<small id="cd"></small></div><p style="color:#d9ecf0">They're reading yours too.</p>${any.map(c=>H`<section class="card"><h2>${full(c)}</h2>${[['alibi','Alibi'],['hiding','Seems to be hiding'],['free','Other notes']].map(([k,l])=>s[c.id][k]?H`<p class="lab">${l}</p><p>${s[c.id][k]}</p>`:'')}</section>`)}${swap.notes&&swap.notes.general?H`<section class="card"><h2>General notes</h2><p>${swap.notes.general}</p></section>`:''}${!any.length&&!(swap.notes&&swap.notes.general)?H`<section class="card"><p>They haven't written any notes.</p></section>`:''}</div></div>`}
  const tick=()=>{const n=left(),c=$('#cd');if(n<=0){over();return}if(c)c.textContent=`${Math.floor(n/60)}:${String(n%60).padStart(2,'0')} left`};timer=setInterval(tick,500);tick()}
app.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.tab){tab=d.tab;['me','sus','ev','ship'].forEach(t=>$('#v-'+t).hidden=t!==tab);if(tab==='ev')mark();if(tab!=='me')shown={};me_();top_();scrollTo(0,0)}
  if(d.show){shown[d.show]=1;if(d.show==='alibi'||d.show==='secret')save('inputs/'+token,{opened:{[d.show]:true}});me_()}
  if(d.rename)gate_(true);if(d.gx){$('#gate').innerHTML='';gate=0}
  if(d.hide){delete shown[d.hide];me_()}});
app.addEventListener('input',e=>{const d=e.target.dataset,v=e.target.value;
  if(d.note){const [c,k]=d.note.split('.');const n=()=>k?{s:{[c]:{[k]:v}}}:{general:v};merge2(notes,n());save('notes/'+token,n())}
  if(d.in){inp[d.in]=v;save('inputs/'+token,{[d.in]:v});if(e.target.tagName==='SELECT'){flush('inputs/'+token);e.target.blur();me_()}}});
app.addEventListener('focusout',e=>{if($('#v-me')&&$('#v-me').contains(e.target)&&e.target.dataset.in){flush('inputs/'+token);setTimeout(me_,150)}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){shown={};if($('#v-me')&&me)me_()}});
};
