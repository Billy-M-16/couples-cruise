window.startHost=function(S,app){
app.classList.add('host');let pub=null,story=null,keys=null,st=null,P={},W={},N={},sig=0,view=0,msg='',offs=[],checks=null;
S.onAuth(u=>{if(!u){app.innerHTML=h`<header><h1>Host sign-in</h1><p>Use the Google account named in your Firebase rules.</p></header><button id="in">Sign in with Google</button><p id="se" style="color:#fff;margin-top:12px"></p>`;app.querySelector('#in').onclick=()=>S.signIn().catch(e=>app.querySelector('#se').textContent=e.code==='auth/unauthorized-domain'?'Add this website\'s domain in Firebase: Authentication > Settings > Authorised domains.':e.message);return}
  load().catch(e=>{app.innerHTML=h`<header><h1>Can't open the host screen</h1></header><div class="err">You're signed in as ${u.email}, but the database said no. Check that this exact address is in your Firestore rules and that the rules are published.<br>(${e.message})</div><button id="so">Sign out</button>`;app.querySelector('#so').onclick=()=>S.signOut()})});
async function load(){const x=await S.get('host/story');if(!x)return setup();story=JSON.parse(x.json);keys=x.keys;view=-1;st=null;offs.forEach(f=>f());offs=[];
  offs.push(S.on('game/public',d=>{pub=d;sync()}),S.on('game/state',d=>{st=d;if(view<0||sig!==d.step){view=d.step;sig=d.step}draw()}));
  for(const c of story.characters){const t=keys[c.id];offs.push(S.on('inputs/'+t,d=>{P[c.id]=d||{};sync();draw()}),S.on('wallets/'+t,d=>{W[c.id]=d||{};draw()}))}}
const nm=id=>(P[id]||{}).name||'',full=c=>c.name+(nm(c.id)?` (${nm(c.id)})`:'');
/* Players can only write to their own file, so the host screen copies their names to the public list. */
function sync(){if(!pub||!story)return;const have=pub.names||{},n={};for(const c of story.characters)if(P[c.id]&&(P[c.id].name||'')!==(have[c.id]||''))n[c.id]=P[c.id].name||'';if(Object.keys(n).length){pub.names={...have,...n};S.set('game/public',{names:n},true).catch(()=>{})}}
/* The host screen never names the murderer, in case someone sees it. */
const hush=t=>t.replace('tap Release the truth','start the next step, The truth').replace(/ finds out she's the murderer/,' finds out').replace(/After she reads it/,'After they read it').split(first(C(story.murderer).name)).join('the murderer');
function setup(){app.innerHTML=h`<header><h1>Set up the game</h1><p>Choose the private story file. It goes into your database, not onto GitHub.</p></header><section class="card"><label for="f">Story file (story.json)</label><input id="f" type="file" accept=".json,application/json"><p id="m" class="mute" role="status"></p></section>`;
  app.querySelector('#f').onchange=async e=>{const m=app.querySelector('#m');try{m.textContent='Loading the story…';const s=JSON.parse(await e.target.files[0].text());if(!s.characters)throw Error('That isn\'t the story file.');await seed(s,{});await load()}catch(x){m.textContent='That didn\'t work: '+x.message}}}
const key=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join('');
async function seed(s,old){const keep={};s.characters.forEach(c=>keep[c.id]=nm(c.id));const k={};s.characters.forEach(c=>k[c.id]=old[c.id]||key());const J=[];
  J.push(S.set('game/state',{step:0,title:'',drink:0,released:{},flags:{},ghost:'',lights:false,exhibitIds:[...s.exhibits.map(e=>e.id),'ghost']}));
  J.push(S.set('game/public',pubOf(s,keep)));
  for(const c of s.characters){const t=k[c.id];const {id,name,partner,tag,bio,wear,cocktail}=c;
    J.push(S.set('players/'+t,{id,name,partner,tag,bio,wear,cocktail}),S.set('secrets/'+t,c.secret),S.set('alibis/'+t,c.alibi),S.set('wallets/'+t,{tokens:0,gossip:[],extra:[]}),S.set('notes/'+t,{}),S.set('inputs/'+t,keep[id]?{name:keep[id]}:{}),S.del('swaps/'+t))}
  for(const e of s.exhibits)J.push(S.set('exhibits/'+e.id,e));J.push(S.del('exhibits/ghost'));
  await Promise.all(J);await S.set('host/story',{json:JSON.stringify(s),keys:k})}
/* Loads a changed story without touching anyone's link, name, notes or tokens. */
async function update(s){if(!s.characters)throw Error('That isn\'t the story file.');const gone=story.characters.filter(c=>!s.characters.some(x=>x.id===c.id));if(gone.length)throw Error('That file is missing '+gone.map(c=>c.name).join(', ')+'.');
  const k={...keys},J=[],added=[];for(const c of s.characters){const fresh=!k[c.id];if(fresh){k[c.id]=key();added.push(c.name)}const t=k[c.id],{id,name,partner,tag,bio,wear,cocktail}=c;
    J.push(S.set('players/'+t,{id,name,partner,tag,bio,wear,cocktail}),S.set('secrets/'+t,c.secret),S.set('alibis/'+t,c.alibi));if(fresh)J.push(S.set('wallets/'+t,{tokens:0,gossip:[],extra:[]}),S.set('notes/'+t,{}),S.set('inputs/'+t,{}))}
  for(const e of s.exhibits)J.push(S.set('exhibits/'+e.id,e));
  J.push(S.set('game/public',pubOf(s,Object.fromEntries(s.characters.map(c=>[c.id,nm(c.id)])))),S.set('game/state',{exhibitIds:[...s.exhibits.map(e=>e.id),'ghost']},true));
  await Promise.all(J);await S.set('host/story',{json:JSON.stringify(s),keys:k});await load();return 'Story updated. '+(added.length?'Added '+added.join(' and ')+'. ':'')+'All existing links are the same.'}
const pubOf=(s,names)=>({names,ship:s.ship,characters:s.characters.map(({id,name,tag})=>({id,name,tag})),bios:Object.fromEntries(s.characters.map(c=>[c.id,'Travelling with '+c.partner+'.']))});
function pickFile(){const i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.id='upd';i.hidden=true;document.body.append(i);i.onchange=async()=>{try{msg='Updating the story…';draw();msg=await update(JSON.parse(await i.files[0].text()))}catch(x){msg='That didn\'t work: '+x.message}i.remove();draw();scrollTo(0,0)};i.click()}
const C=id=>story.characters.find(c=>c.id===id),tk=id=>keys[id];
const link=id=>location.origin+location.pathname+location.search+'#p='+tk(id);
async function go(i){const s=story.steps[i],rel={},fl={slips:false,letters:false,theories:false,...s.flags};story.steps.forEach((x,j)=>x.release.forEach(r=>rel[r]=j<=i));
  if(fl.confess){const m=story.murderer,w=W[m]||{};if(!(w.extra||[]).some(x=>x.id==='confess'))await S.set('wallets/'+tk(m),{extra:[...(w.extra||[]),{id:'confess',...story.confession}]},true)}
  delete fl.confess;await S.set('game/state',{step:i,title:i?s.title:'',drink:s.drink,released:rel,flags:fl,lights:false},true)}
async function kill(id){const c=C(id),w=W[id]||{};await S.set('exhibits/ghost',{id:'ghost',n:0,order:6.5,title:full(c)+' has been murdered',lines:['Their private file is now evidence.','Their secret: '+c.secret.secret,'Their history with Richard: '+c.secret.motive,'Where they said they were: '+c.alibi.claim,'Where they really were: '+c.alibi.really,'What they knew: '+c.alibi.saw]});
  if(!(w.extra||[]).some(x=>x.id==='ghost'))await S.set('wallets/'+tk(id),{extra:[...(w.extra||[]),{id:'ghost',...story.ghost}]},true);
  await S.set('game/state',{ghost:id,lights:false,released:{ghost:true},flags:{slips:false}},true)}
async function unkill(){const id=st.ghost;await S.set('game/state',{ghost:'',released:{ghost:false}},true);await S.set('wallets/'+tk(id),{extra:((W[id]||{}).extra||[]).filter(x=>x.id!=='ghost')},true)}
async function swap(a,b){const [x,y]=await Promise.all([S.get('notes/'+tk(a)),S.get('notes/'+tk(b))]),ms=Date.now()+183000,u=new Date(ms);
  await Promise.all([S.set('swaps/'+tk(a),{from:full(C(b)),notes:y||{},untilMs:ms,until:u}),S.set('swaps/'+tk(b),{from:full(C(a)),notes:x||{},untilMs:ms,until:u})])}
async function gossip(id){const w=W[id]||{},have=Object.values(W).flatMap(x=>x.gossip||[]);let pool=story.gossip.filter(g=>g.about!==id&&!(w.gossip||[]).includes(g.text));const fresh=pool.filter(g=>!have.includes(g.text));if(fresh.length)pool=fresh;if(!pool.length)return 'No gossip left.';const g=pool[Math.floor(Math.random()*pool.length)];
  await S.set('wallets/'+tk(id),{tokens:Math.max(0,(w.tokens||0)-2),gossip:[...(w.gossip||[]),g.text]},true);return 'Gossip sent to '+C(id).name+'.'}
async function check(){const g=S.guest(),r=[],t=tk(story.characters[0].id),no=async(n,f)=>{try{await f();r.push([false,n])}catch(e){r.push([e.code==='permission-denied',n+(e.code==='permission-denied'?'':' ('+e.code+')')])}},yes=async(n,f)=>{try{const v=await f();r.push([v!==null,n])}catch(e){r.push([false,n+' ('+(e.code||e.message)+')'])}};
  if(st.step!==0){checks=[[false,'Go back to "Before boarding" first, then run this again.']];return draw()}
  await yes('Players can open their own page',()=>g.get('players/'+t));await yes('Players can see the character list',()=>g.get('game/public'));await yes('Players can save notes',async()=>{await g.set('notes/'+t,{general:''});return 1});await yes('Swap checks work',async()=>{await g.get('swaps/'+t);return 1});
  await no('Secrets are locked until you release them',()=>g.get('secrets/'+t));await no('Alibis are locked until you release them',()=>g.get('alibis/'+t));await no('Evidence is locked until you release it',()=>g.get('exhibits/ex9'));await no('Your host file is locked',()=>g.get('host/story'));await no('Nobody can list the player links',()=>g.list('players'));await no('Players can\'t change the game',()=>g.set('game/state',{x:1}));await no('Players can\'t give themselves tokens',()=>g.set('wallets/'+t,{x:1}));checks=r;draw()}
const opts=(sel,skip)=>story.characters.filter(c=>c.id!==skip).map(c=>raw(`<option value="${c.id}"${c.id===sel?' selected':''}>${esc(full(c))}</option>`));
let open={links:false},form={a:'',b:'',v:''};
function draw(){if(!st||!story)return;const ae=document.activeElement;if(ae&&ae.tagName==='SELECT'&&app.contains(ae))return;const s=story.steps[view],now=view===st.step,mu=story.murderer,pick=(P[mu]||{}).slip,sent=story.characters.filter(c=>(P[c.id]||{}).slip).length,F=st.flags||{};
const valid=pick&&pick!==mu?pick:'';
app.innerHTML=h`<header><div class="row" style="justify-content:space-between"><div><p>Host screen. Keep this hidden.${S.demo?' Demo mode.':''}</p><h1>MV Island Romance</h1></div><div class="row"><button class="sm" data-a="files">Character files</button>${S.demo?'':H`<button class="sm alt" data-a="out">Sign out</button>`}</div></div></header>
${msg?H`<div class="card" role="status">${msg}</div>`:''}
<div class="cols"><div>
<section class="card"><p class="mute">${s.time}${s.drink?' · Cocktail '+s.drink:''}${now?' · Happening now':''}</p><h2>${s.title}</h2>${s.text.map(t=>H`<p>${hush(t)}</p>`)}${s.say?H`<p class="say">"${s.say}"</p>`:''}
${now?(view<story.steps.length-1?brief(view+1,'Coming up next: '+story.steps[view+1].title):H`<div class="brief"><h3>This is the last step</h3><p>There's nothing left to start.</p></div>`):brief(view,view<st.step?'If you go back to this step':'When you press Start')}
<div class="row">${now?(view<story.steps.length-1?H`<button data-a="view" data-v="${view+1}">Next: ${story.steps[view+1].title}</button><p class="mute" style="flex-basis:100%;margin:0">This only opens the next step so you can read it. Nothing changes until you press Start there.</p>`:''):H`<button class="hot" data-a="go" data-v="${view}">${view<st.step?'Go back to this step':'Start this step'}</button><button class="alt" data-a="view" data-v="${st.step}">Cancel</button>`}</div></section>
${F.slips||st.ghost||st.lights?H`<section class="card"><h2>Second murder</h2>${st.ghost?H`<p>${full(C(st.ghost))} is dead.</p><button class="alt sm" data-a="unkill">Undo</button>`:H`<p>${sent} of ${story.characters.length} names are in. The murderer picked: <b>${!pick?'nobody yet':pick===mu?'themselves, so choose someone below':full(C(pick))}</b></p><div class="row"><button data-a="lights">${st.lights?'Lights on':'Lights out'}</button></div><label for="v">Victim</label><select id="v" data-f="v"><option value="">Choose</option>${opts(form.v||valid)}</select><div class="row" style="margin-top:10px"><button class="hot" data-a="kill">Confirm the murder</button></div>`}</section>`:''}
<section class="card"><h2>Notes swap</h2><p>Each person reads the other's notes for 3 minutes. Secrets are never shown.</p><div class="row" style="flex-wrap:nowrap"><select data-f="a" aria-label="Winner"><option value="">Winner</option>${opts(form.a)}</select><select data-f="b" aria-label="Swaps with"><option value="">Swaps with</option>${opts(form.b)}</select></div><div class="row" style="margin-top:10px"><button data-a="swap">Start the swap</button><button class="alt" data-a="endswap">End it early</button></div></section>
<section class="card"><h2>Running order</h2>${story.steps.map((x,i)=>raw(`<button class="step ${i===st.step?'on':i<st.step?'done':''}" data-a="view" data-v="${i}"><b>${esc(x.time)}</b><span>${esc(x.title)}</span></button>`))}</section>
</div><div>
<section class="card"><h2>Players</h2>${story.characters.map(c=>{const p=P[c.id]||{},w=W[c.id]||{},o=p.opened||{};return H`<div class="pl"><div class="row" style="justify-content:space-between"><h3>${full(c)}${c.id===st.ghost?' (ghost)':''}</h3><span>${w.tokens||0} ${(w.tokens||0)===1?'token':'tokens'}</span></div>
<div class="row" style="margin:6px 0"><span class="chip ${o.secret?'ok':''}">Secret ${o.secret?'read':'unread'}</span><span class="chip ${o.alibi?'ok':''}">Alibi ${o.alibi?'read':'unread'}</span>${F.slips?H`<span class="chip ${p.slip?'ok':''}">Name ${p.slip?'sent':'not sent'}</span>`:''}</div>
<div class="row"><button class="sm" data-a="files" data-c="${c.id}" aria-label="Open ${c.name}'s file">File</button><button class="sm alt" data-a="tok" data-c="${c.id}" data-v="1" aria-label="Give ${c.name} a token">+1</button><button class="sm alt" data-a="tok" data-c="${c.id}" data-v="-1" aria-label="Take a token from ${c.name}">−1</button><button class="sm alt" data-a="name" data-c="${c.id}">${nm(c.id)?'Rename':'Add name'}</button><button class="sm alt" data-a="gos" data-c="${c.id}"${raw((w.tokens||0)<2?' disabled':'')}>Sell gossip (2)</button></div>
${p.letter?H`<p class="mute" style="margin-top:8px">Love letter: ${p.letter}</p>`:''}${p.who?H`<p style="margin-top:8px"><b>Theory: ${full(C(p.who))}.</b> ${p.why||''}</p>`:''}</div>`})}</section>
<section class="card"><h2>Player links</h2>${open.links?H`<p>Each link is private to one character. Send it only to the person playing them.</p>${story.characters.map(c=>H`<div class="pl"><h3>${full(c)}</h3><div class="row"><button class="sm" data-a="copy" data-c="${c.id}">Copy message</button><a class="btn sm alt" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(text(c))}">WhatsApp</a><a class="btn sm alt" target="_blank" rel="noopener" href="${link(c.id)}">Open</a></div></div>`)}<button class="alt sm" data-a="links">Hide links</button>`:H`<button data-a="links">Show links</button>`}</section>
<section class="card"><h2>Setup</h2>${S.demo?'':H`<p>Run this before you send the links.</p><button data-a="check">Check my setup</button>`}${checks?H`<ul style="margin-top:12px">${checks.map(([ok,n])=>H`<li><span class="chip ${ok?'ok':'bad'}">${ok?'OK':'Problem'}</span> ${n}</li>`)}</ul>`:''}<p style="margin-top:14px">Got a new story file? Updating keeps every link, name and note.</p><button class="alt" data-a="update">Update the story</button><p style="margin-top:14px">Resetting clears all notes, tokens and progress. Player links and names stay the same.</p><button class="alt" data-a="reset">Reset the game</button></section>
</div></div>`}
const text=c=>`${nm(c.id)?'Hi '+nm(c.id)+'. ':''}You're invited aboard the MV Island Romance. You're playing ${c.name}. Open this link for your character, and keep it private: ${link(c.id)}`;
/* Works out what pressing Start on step i will change, compared with the game right now. */
function effects(i){const s=story.steps[i],F=st.flags||{},R=st.released||{},t={},out=[],shut=[],nf=s.flags||{};story.steps.forEach((x,j)=>x.release.forEach(r=>t[r]=j<=i));
  const ex=id=>story.exhibits.find(e=>e.id===id),nameOf=id=>id==='secret'?"everyone's secret card":id==='alibi'?"everyone's alibi card":id==='truth'?'the full solution':`exhibit ${ex(id).n}, ${ex(id).title}`;
  const mins=x=>{const m=/^(\d+):(\d+)$/.exec(x.time);return m?+m[1]*60+ +m[2]:null},a=mins(s),b=story.steps[i+1]?mins(story.steps[i+1]):null;
  const when=a!==null?`Planned for ${s.time}`+(b!==null&&b>a?`, for about ${b-a} minutes.`:'.'):'';
  out.push(i?`Every phone shows "${s.title}" at the top.`:'The bar at the top of every phone disappears.');if(s.drink)out.push(`Phones say cocktail ${s.drink} is being served, so have it poured.`);
  for(const r in t)if(t[r]&&!R[r])out.push('Unlocks '+nameOf(r)+'.'+(r==='alibi'?' This is when the murderer finds out.':''));
  if(nf.letters&&!F.letters)out.push('A box opens on every phone for writing a love letter.');
  if(nf.slips&&!F.slips)out.push('Every phone asks for a name for a private session. Your Second murder panel appears on this page.');
  if(nf.theories&&!F.theories)out.push('A box opens on every phone for a final theory.');
  if(nf.confess)out.push("The confession appears on the murderer's phone and nobody else's.");
  for(const r in t)if(!t[r]&&R[r])shut.push('Locks '+nameOf(r)+' again.');
  if(F.letters&&!nf.letters)shut.push('The love letter box closes. Letters already written are kept.');
  if(F.slips&&!nf.slips)shut.push(st.ghost?'Name requests stay closed.':'Name requests close. You haven\'t confirmed the second murder yet, so do that first.');
  if(F.theories&&!nf.theories)shut.push('The theory box closes. Theories already sent are kept.');
  if(st.lights)shut.push('The lights come back on.');
  return {when,list:[...out,...shut],quiet:!s.release.some(r=>!R[r])&&!nf.letters&&!nf.slips&&!nf.theories&&!nf.confess&&!shut.length}}
const brief=(i,head)=>{const e=effects(i),s=story.steps[i];return H`<div class="brief"><h3>${head}</h3>${e.when?H`<p>${e.when}</p>`:''}<ul>${e.list.map(x=>H`<li>${x}</li>`)}</ul>${e.quiet?H`<p>Nothing new unlocks. You run this one in the room.</p>`:''}${i!==view?H`<p class="lab">What you'll do</p><p>${hush(s.text[0])}</p>`:''}<p class="mute">Notes, tokens and names aren't affected.</p></div>`};
const files=hostFiles(()=>({story,name:nm,released:(st&&st.released)||{},play:id=>P[id]||{},wallet:id=>W[id]||{},ghost:st&&st.ghost}));
let armed=0;
app.addEventListener('change',e=>{const f=e.target.dataset.f;if(f){form[f]=e.target.value;e.target.blur();draw()}});
app.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||!b.dataset.a)return;if(b.dataset.a==='files')return files.open(b.dataset.c);const {a,v,c}=b.dataset;msg='';b.disabled=true;
 try{if(a==='view'){view=+v;scrollTo(0,0)}
 else if(a==='go'){sig=+v;await go(+v);scrollTo(0,0)}
 else if(a==='tok')await S.set('wallets/'+tk(c),{tokens:Math.max(0,((W[c]||{}).tokens||0)+ +v)},true);
 else if(a==='gos')msg=await gossip(c);
 else if(a==='name'){const v=prompt('Who is playing '+C(c).name+'?',nm(c));if(v!==null)await S.set('inputs/'+tk(c),{name:v.trim().slice(0,30)},true)}
 else if(a==='lights')await S.set('game/state',{lights:!st.lights},true);
 else if(a==='kill'){const p=(P[story.murderer]||{}).slip,id=form.v||(p!==story.murderer?p:'');if(!id)msg='Choose a victim first.';else if(id===story.murderer)msg='That person can\'t be the victim. Choose someone else.';else{await kill(id);form.v='';msg=C(id).name+' is now a ghost. Ask them to read their phone aloud.'}}
 else if(a==='unkill')await unkill();
 else if(a==='swap'){if(!form.a||!form.b||form.a===form.b)msg='Choose two different people.';else{await swap(form.a,form.b);msg='Swap started. It ends by itself after 3 minutes.'}}
 else if(a==='endswap'){await Promise.all(story.characters.map(x=>S.del('swaps/'+tk(x.id))));msg='Swap ended.'}
 else if(a==='update')pickFile();
 else if(a==='links')open.links=!open.links;
 else if(a==='copy'){await navigator.clipboard.writeText(text(C(c)));msg='Message copied for '+C(c).name+'.'}
 else if(a==='check'){msg='';await check()}
 else if(a==='reset'){if(Date.now()-armed<6000){armed=0;await seed(story,keys);form={a:'',b:'',v:''};view=0;msg='The game has been reset. Ask anyone with it open to refresh.'}else{armed=Date.now();msg='Tap "Reset the game" again to clear everything.'}}
 else if(a==='out')await S.signOut();}catch(x){msg='That didn\'t work: '+x.message}
 b.disabled=false;draw()});
};
