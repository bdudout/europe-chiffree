// Recherche plein texte de L’Europe chiffrée (07/12/2026). Généré par tools/recherche.py -> assets/js/search.js.
// Aucune ressource externe. Index : <lang>/search-index.json (titre, personnes et lieux, description, date) et
// <lang>/search-body.json (mots distincts du texte), chargés à la demande.
(()=>{
'use strict';
const LANG=document.documentElement.lang||'fr',JA=LANG==='ja';
const LIG={'œ':'oe','æ':'ae','ß':'ss','ø':'o','ł':'l','đ':'d','ı':'i','ð':'d','þ':'th'};
// Doit rester identique à norm() de tools/recherche.py.
const norm=s=>s.normalize('NFKD').replace(/[̀-ͯ]/g,'').normalize('NFC').toLowerCase().replace(/[œæßøłđıðþ]/g,m=>LIG[m]);
const SPLIT=/[^\p{L}\p{N}]+/u;
const toks=s=>' '+norm(s).split(SPLIT).filter(Boolean).join(' ')+' ';
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let head=null,body=null,headP=null,bodyP=null,prepared=null;
const url=f=>new URL(f,location.href).href;
const loadHead=()=>headP||(headP=fetch(url('search-index.json')).then(r=>r.json()).then(j=>{head=j;prepared=j.e.map(e=>({e,f:[e.t||'',e.p||'',e.d||''].map(x=>JA?norm(x):toks(x))}));return j}));
const loadBody=()=>bodyP||(bodyP=fetch(url('search-body.json')).then(r=>r.json()).then(j=>{body=j.b.map(b=>' '+b+' ');return body}));
const terms=q=>{const t=norm(q).split(SPLIT).filter(Boolean);const long=t.filter(x=>JA||x.length>1);return long.length?long:t};
const count=(s,n)=>{let c=0,i=-1;while((i=s.indexOf(n,i+1))>=0)c++;return c};
// Qualité d'une correspondance : 3 mot entier, 2 préfixe, 1 infixe (≥ 4 lettres) ; japonais : sous-chaîne = 3.
function match(s,t,ja){
 if(!s)return[0,0];
 if(ja){const c=count(s,t);return[c?3:0,c]}
 if(s.includes(' '+t+' '))return[3,count(s,' '+t)];
 if(s.includes(' '+t))return[2,count(s,' '+t)];
 if(t.length>=4&&s.includes(t))return[1,count(s,t)];
 return[0,0];
}
function search(q){
 const ts=terms(q);if(!ts.length||!prepared)return[];
 const out=[];
 prepared.forEach((p,i)=>{
  const fields=p.f.concat(body?[body[i]]:[]);
  const res=ts.map(t=>fields.map(s=>match(s,t,JA)));
  if(res.some(r=>r.every(m=>!m[0])))return;
  let tier=-1;
  for(let f=0;f<fields.length;f++)if(res.every(r=>r[f][0])){tier=f;break}
  if(tier<0)tier=Math.max(...res.map(r=>r.findIndex(m=>m[0])));
  const qual=res.reduce((a,r)=>a+(r[tier][0]||Math.max(...r.map(m=>m[0]))),0);
  const occ=res.reduce((a,r)=>a+r[0][1]*8+r[1][1]*4+r[2][1]*2+(r[3]&&r[3][0]?1:0),0);
  out.push({e:p.e,tier,qual,occ});
 });
 out.sort((a,b)=>a.tier-b.tier||b.qual-a.qual||a.e.k-b.e.k||b.occ-a.occ||(a.e.t||'').length-(b.e.t||'').length);
 return out;
}
// Normalise en gardant, pour chaque caractère normalisé, sa position dans le texte d'origine (surlignage).
function mapped(s){let n='',map=[];for(let i=0;i<s.length;){const cp=s.codePointAt(i),ch=String.fromCodePoint(cp),x=norm(ch);for(let k=0;k<x.length;k++)map.push(i);n+=x;i+=ch.length}map.push(s.length);return{n,map}}
const isW=c=>!!c&&!SPLIT.test(c);
function ranges(s,ts){
 const{n,map}=mapped(s),r=[];
 for(const t of ts){let i=-1;while((i=n.indexOf(t,i+1))>=0){if(JA||!isW(n[i-1])||t.length>=4)r.push([map[i],map[i+t.length]])}}
 r.sort((a,b)=>a[0]-b[0]);const m=[];for(const x of r){const l=m[m.length-1];if(l&&x[0]<=l[1])l[1]=Math.max(l[1],x[1]);else m.push(x.slice())}
 return m;
}
function hl(s,ts,from=0,to=s.length){
 let h='',p=from;for(const[a,b]of ranges(s,ts)){if(b<=from||a>=to)continue;const A=Math.max(a,from),B=Math.min(b,to);h+=esc(s.slice(p,A))+'<mark>'+esc(s.slice(A,B))+'</mark>';p=B}
 return h+esc(s.slice(p,to));
}
function snippet(r,ts,len){
 const e=r.e,src=r.tier===1?e.p:r.tier===2?e.d:(e.d||e.p||'');
 if(!src)return'';
 let from=0;
 if(r.tier===1||r.tier===2){const g=ranges(src,ts)[0];if(g)from=Math.max(0,g[0]-Math.floor(len/3))}
 if(from>0){const sp=src.indexOf(' ',from);from=sp>=0&&sp<from+20?sp+1:from}
 let to=Math.min(src.length,from+len);if(to<src.length){const sp=src.lastIndexOf(' ',to);if(sp>from+len/2)to=sp}
 return(from>0?'… ':'')+hl(src,ts,from,to)+(to<src.length?' …':'');
}
const L=()=>head.labels;
const fmt=(s,o)=>s.replace(/\{(\w+)\}/g,(_,k)=>o[k]);
const meta=e=>[L().kinds[e.k],e.y].filter(Boolean).map(esc).join(' · ');
if(globalThis.__EC_TEST__)globalThis.__ecSearch={search,terms,loadHead,loadBody,snippet};
const resultsUrl=q=>'search.html?q='+encodeURIComponent(q);

// Champ de l'en-tête : liste déroulante (combobox + listbox, flèches, Entrée, Échap).
const form=document.querySelector('[data-site-search]');
if(form){
 const input=form.querySelector('input'),panel=form.querySelector('.site-search-panel');
 let active=-1,timer=0,seq=0;
 const opts=()=>[...panel.querySelectorAll('[role=option]')];
 const place=()=>{panel.style.left=panel.style.right='';if(matchMedia('(max-width:650px)').matches)return;const r=panel.getBoundingClientRect();if(r.left<8){panel.style.left='0';panel.style.right='auto'}};
 const open=v=>{panel.hidden=!v;input.setAttribute('aria-expanded',String(v));form.classList.toggle('open',v);if(v)place();else{active=-1;input.removeAttribute('aria-activedescendant')}};
 const setActive=i=>{const o=opts();if(!o.length)return;active=(i+o.length)%o.length;o.forEach((x,k)=>{x.classList.toggle('active',k===active);x.setAttribute('aria-selected',String(k===active))});input.setAttribute('aria-activedescendant',o[active].id);o[active].scrollIntoView({block:'nearest'})};
 async function run(){
  const q=input.value.trim(),my=++seq;
  if(!q){open(false);panel.innerHTML='';return}
  if(!head){panel.innerHTML='<p class="site-search-note">…</p>';open(true)}
  await loadHead();if(my!==seq)return;
  if(!JA&&q.length<2){panel.innerHTML='<p class="site-search-note">'+esc(L().hint)+'</p>';open(true);return}
  if(!body)loadBody().then(()=>{if(my===seq)run()}).catch(()=>{});
  const ts=terms(q),res=search(q),top=res.slice(0,8);
  let h='';
  top.forEach((r,i)=>{h+='<a role="option" aria-selected="false" id="site-search-o'+i+'" class="site-search-item" href="'+esc(r.e.u)+'"><span class="ss-title">'+hl(r.e.t||r.e.u,ts)+'</span> <span class="ss-tag">'+esc(L().tiers[r.tier])+'</span><span class="ss-snippet">'+snippet(r,ts,120)+'</span><span class="ss-meta">'+meta(r.e)+'</span></a>'});
  if(res.length)h+='<a role="option" aria-selected="false" id="site-search-o'+top.length+'" class="site-search-all" href="'+esc(resultsUrl(q))+'">'+esc(fmt(L().all,{n:res.length}))+'</a>';
  else h='<p class="site-search-note">'+esc(fmt(L().none,{q}))+(body?'':' '+esc(L().loading))+'</p>';
  panel.innerHTML=h;active=-1;input.removeAttribute('aria-activedescendant');open(true);
 }
 input.addEventListener('focus',()=>{loadHead().catch(()=>{});if(input.value.trim())run()},{once:false});
 input.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(run,90)});
 input.addEventListener('keydown',e=>{
  if(e.key==='ArrowDown'){e.preventDefault();if(panel.hidden)run();else setActive(active+1)}
  else if(e.key==='ArrowUp'){e.preventDefault();if(!panel.hidden)setActive(active-1)}
  else if(e.key==='Enter'){const o=opts()[active];if(o&&!panel.hidden){e.preventDefault();location.href=o.href}}
  else if(e.key==='Escape'){if(!panel.hidden){e.preventDefault();open(false)}else if(input.value){e.preventDefault();input.value=''}}
 });
 form.addEventListener('submit',e=>{if(!input.value.trim())e.preventDefault()});
 document.addEventListener('click',e=>{if(!form.contains(e.target))open(false)});
 form.addEventListener('focusout',e=>{if(!form.contains(e.relatedTarget))setTimeout(()=>{if(!form.contains(document.activeElement))open(false)},0)});
}

// Page search.html?q=… : tous les résultats.
const page=document.querySelector('[data-search-page]');
if(page){
 const input=page.querySelector('#search-page-q'),list=page.querySelector('#search-results'),status=page.querySelector('#search-status');
 const q0=new URLSearchParams(location.search).get('q')||'';input.value=q0;
 if(form&&q0)form.querySelector('input').value='';
 let timer=0;
 async function render(push){
  const q=input.value.trim();
  const u=new URL(location.href);if(q)u.searchParams.set('q',q);else u.searchParams.delete('q');if(push)history.replaceState(null,'',u);
  if(!q){status.textContent='';list.innerHTML='';return}
  if(!head||!body)status.textContent='…';
  try{await loadHead();await loadBody()}catch{status.textContent='—';return}
  if(!JA&&q.length<2){status.textContent=L().hint;list.innerHTML='';return}
  const ts=terms(q),res=search(q);
  status.textContent=res.length?fmt(L().count,{n:res.length,q}):fmt(L().none,{q});
  list.innerHTML=res.map(r=>'<li class="search-result"><a href="'+esc(r.e.u)+'">'+hl(r.e.t||r.e.u,ts)+'</a> <span class="ss-tag">'+esc(L().tiers[r.tier])+'</span><p class="ss-snippet">'+snippet(r,ts,220)+'</p><p class="ss-meta">'+meta(r.e)+'</p></li>').join('');
 }
 input.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(()=>render(true),120)});
 page.querySelector('form').addEventListener('submit',e=>{e.preventDefault();render(true)});
 render(false);
}
})();
