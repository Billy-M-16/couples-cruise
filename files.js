/* Look-only character files for the host. Nothing in this file writes to the game. */
window.hostFiles=function(get){
const box=document.createElement('div');box.id='files';box.hidden=true;document.body.append(box);
const rx=c=>new RegExp('\\b'+first(c.name)+'\\b');
const lab=(l,t)=>t?H`<p class="lab">${l}</p><p>${t}</p>`:'';
function others(st,c){const out=[];for(const o of st.characters)if(o.id!==c.id)for(const t of [...o.secret.heard,o.alibi.saw,o.alibi.really])if(rx(c).test(t))out.push([o.name+"'s card",t]);
  for(const g of st.gossip)if(g.about===c.id||rx(c).test(g.text))out.push(['Gossip',g.text]);
  return out}
function person(d,c){const n=d.name(c.id),o=others(d.story,c);const p=d.play(c.id),w=d.wallet(c.id),op=p.opened||{},who=id=>{const x=d.story.characters.find(y=>y.id===id);return x?x.name:''};return H`<details data-id="${c.id}" data-find="${(c.name+' '+n).toLowerCase()}"><summary>${c.name}${n?` (${n})`:''}<span>${c.tag}</span></summary>
<h3>What everyone knows</h3>${lab('About them',c.bio)}${lab('Travelling with',c.partner)}
<h3>Secret card</h3>${lab('Secret',c.secret.secret)}${lab(c.secret.label.replace('Your','Their'),c.secret.motive)}<p class="lab">What they've picked up</p><ul>${c.secret.heard.map(x=>H`<li>${x}</li>`)}</ul>
<h3>Alibi card</h3>${lab('What they tell people',c.alibi.claim)}${lab('Where they really were',c.alibi.really)}${lab('What else they know',c.alibi.saw)}${lab('Mission',c.alibi.mission)}
<h3>What others have on them</h3>${o.length?H`<ul>${o.map(([a,t])=>H`<li><b>${a}:</b> ${t}</li>`)}</ul>`:H`<p>Nothing.</p>`}
<h3>Tonight so far</h3><ul><li>Secret card: ${op.secret?'read':'not read yet'}</li><li>Alibi card: ${op.alibi?'read':'not read yet'}</li><li>Tokens: ${w.tokens||0}</li>${p.slip?H`<li>Asked for a private session with: ${who(p.slip)}</li>`:''}${d.ghost===c.id?H`<li>Murdered, and now a ghost</li>`:''}</ul>${(w.gossip||[]).length?H`<p class="lab">Gossip they've bought</p><ul>${w.gossip.map(g=>H`<li>${g}</li>`)}</ul>`:''}${lab('Love letter',p.letter)}${p.who?lab('Final theory',who(p.who)+'. '+(p.why||'')):''}
<h3>Costume and cocktail</h3><p>${c.wear}</p><p>${c.cocktail}</p></details>`}
function draw(){const d=get(),s=d.story,ev=s.exhibits.filter(e=>e.id!=='truth'),tr=s.exhibits.find(e=>e.id==='truth');
  box.innerHTML=h`<div class="fwrap" role="dialog" aria-modal="true" aria-labelledby="fh"><div class="ftop"><div class="row fbar" style="justify-content:space-between"><h2 id="fh" style="color:#fff;margin:0">Character files</h2><button class="sm" data-f="close">Back to the game</button></div>
<p>For looking things up. Nothing here changes the game. Full of spoilers, so keep it hidden.</p><label for="fs" style="color:#fff">Find a character or player</label><input id="fs" autocomplete="off"></div>
<div id="fl">${s.characters.map(c=>person(d,c))}<p id="fn" hidden style="color:#fff">No one matches that.</p></div>
<h2 style="color:#fff;margin:22px 0 10px">Everything else</h2>
<details><summary>All alibis<span>What everyone claims, and the truth</span></summary>${s.characters.map(c=>H`<h3>${c.name}</h3><p><b>Claims:</b> ${c.alibi.claim}</p><p><b>Truth:</b> ${c.alibi.really}</p>`)}</details>
<details><summary>All evidence<span>Including what players can't see yet</span></summary>${ev.map(e=>H`<h3>${e.n}. ${e.title} <span class="chip ${d.released[e.id]?'ok':''}">${d.released[e.id]?'Players can see this':'Still locked'}</span></h3>${e.lines.map(l=>H`<p>${l}</p>`)}`)}</details>
<details><summary>All gossip<span>What tokens can buy</span></summary><ul>${s.gossip.map(g=>H`<li>${g.text}</li>`)}</ul></details>
<details><summary>What really happened<span>The full solution</span></summary>${tr?tr.lines.map(l=>H`<p>${l}</p>`):''}</details></div>`}
function open(id){draw();box.hidden=false;document.body.style.overflow='hidden';box.scrollTop=0;box.querySelector('[data-f=close]').focus();const x=id&&box.querySelector(`[data-id="${id}"]`);if(x){x.open=true;x.scrollIntoView({block:'start'});x.querySelector('summary').focus({preventScroll:true})}}
function close(){if(box.hidden)return;box.hidden=true;box.innerHTML='';document.body.style.overflow='';const b=document.querySelector('[data-a=files]');if(b)b.focus()}
box.addEventListener('click',e=>{if(e.target.closest('[data-f=close]'))close()});
box.addEventListener('input',e=>{if(e.target.id!=='fs')return;const q=e.target.value.trim().toLowerCase();let n=0;box.querySelectorAll('[data-find]').forEach(x=>{x.hidden=!x.dataset.find.includes(q);if(!x.hidden)n++});box.querySelector('#fn').hidden=n>0});
addEventListener('keydown',e=>{if(e.key==='Escape')close()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)close()});
return {open,close}};
