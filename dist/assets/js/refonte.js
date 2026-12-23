/* Refonte (décembre 2026). Améliorations facultatives : sans JavaScript, tout le contenu reste affiché. Aucune ressource externe ; les saisies ne passent jamais par innerHTML. */
(()=>{
'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],mk=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
const doux=matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',etroit=matchMedia('(max-width:1000px)');
const TX=(()=>{try{return JSON.parse($('#rf-t').textContent)}catch{return null}})();
// Menu mobile
const bm=$('.rf-menu'),nav=$('#rf-nav');
if(bm&&nav){bm.hidden=false;const poser=o=>{nav.classList.toggle('ouvert',o);bm.setAttribute('aria-expanded',String(o))};bm.addEventListener('click',()=>poser(!nav.classList.contains('ouvert')));document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('ouvert')){poser(false);bm.focus()}})}
// Sommaires repliables (repliés d'office sur téléphone)
$$('.rf-plier').forEach(b=>{const n=b.closest('.rf-sommaire'),p=o=>{n.classList.toggle('rf-replie-s',!o);b.setAttribute('aria-expanded',String(o))};b.disabled=false;p(!matchMedia('(max-width:760px)').matches);b.addEventListener('click',()=>p(b.getAttribute('aria-expanded')!=='true'))});
// Copier une référence
$$('[data-copier]').forEach(b=>{if(!navigator.clipboard)return;b.hidden=false;const lib=b.textContent;b.addEventListener('click',async()=>{const j=new Intl.DateTimeFormat(document.documentElement.lang,{dateStyle:'long'}).format(new Date());try{await navigator.clipboard.writeText(b.dataset.copier+' ('+b.dataset.consulte+' '+j+')');b.textContent=b.dataset.ok;setTimeout(()=>b.textContent=lib,2500)}catch{}})});
// Accueil : premiers dossiers visibles, le reste à la demande
{const b=$('[data-suite]');if(b){const f=$$('#dossiers>.feature').slice(6);if(f.length){f.forEach(x=>x.hidden=true);b.hidden=false;b.textContent=b.dataset.suite.replace('{n}',f.length);b.addEventListener('click',()=>{f.forEach(x=>x.hidden=false);b.hidden=true;f[0].querySelector('a').focus()})}}}
// Fiches : affichage Découverte / Recherche, fiches repliées sur petit écran, filtre du sommaire
const vue=$('.rf-vue');
if(vue){
 vue.hidden=false;const chercher='onbeforematch' in HTMLElement.prototype;
 const S=$$('.document-section').map(s=>{
  const k=[...s.children],i=k.findIndex(x=>x.classList.contains('status-note')),j=k.findIndex(x=>x.classList.contains('tg-fiche')),d=i>=0?i:Math.max(j,2),corps=k.slice(d+1).filter(x=>!x.classList.contains('status-note'));if(i<0&&$('.status-note',s))corps.length=0;
  corps.forEach(x=>x.classList.add('rf-corps'));const pas=$$('.source-passage',s).filter(x=>x.parentElement===s),garde=pas.filter(x=>$('.status-note',x)||/-(traduction|resume|contenu|tr)$/.test(x.id)),b=mk('button','rf-bouton rf-ouvrir',vue.dataset.ouvrir);
  b.type='button';b.hidden=true;b.setAttribute('aria-expanded','false');if(corps.length)corps[0].before(b);
  const o={s,corps,pas,garde,b,ouvert:false};b.addEventListener('click',()=>{o.ouvert=!o.ouvert;appliquer(o);if(!o.ouvert)s.scrollIntoView({block:'start',behavior:doux})});
  corps.forEach(x=>x.addEventListener('beforematch',()=>{o.ouvert=true;setTimeout(()=>appliquer(o))}));return o});
 let mode='recherche';
 const appliquer=o=>{const replier=etroit.matches&&!o.ouvert;o.b.hidden=!etroit.matches;o.b.textContent=o.ouvert?vue.dataset.fermer:vue.dataset.ouvrir;o.b.setAttribute('aria-expanded',String(o.ouvert));
  for(const x of o.corps){const m=mode==='decouverte'&&o.garde.length&&o.pas.includes(x)&&!o.garde.includes(x);if(m)x.hidden=true;else if(replier){if(chercher)x.setAttribute('hidden','until-found');else x.hidden=true}else x.removeAttribute('hidden')}};
 const tout=()=>S.forEach(appliquer);
 const poser=(m,ecrire)=>{mode=m;$$('[data-vue]',vue).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.vue===m)));tout();if(ecrire){const u=new URL(location.href);m==='recherche'?u.searchParams.delete('vue'):u.searchParams.set('vue',m);history.replaceState(null,'',u)}};
 $$('[data-vue]',vue).forEach(b=>b.addEventListener('click',()=>poser(b.dataset.vue,true)));
 const viser=()=>{let id;try{id=decodeURIComponent(location.hash.slice(1))}catch{return}const c=id&&document.getElementById(id);if(!c)return;const o=S.find(o=>o.s.contains(c));if(!o)return;o.ouvert=true;const cache=o.pas.some(x=>x.contains(c)&&!o.garde.includes(x));if(mode==='decouverte'&&o.garde.length&&cache)poser('recherche',true);else appliquer(o);requestAnimationFrame(()=>{c.scrollIntoView();requestAnimationFrame(()=>c.scrollIntoView())})};
 poser(new URLSearchParams(location.search).get('vue')==='decouverte'?'decouverte':'recherche');viser();addEventListener('hashchange',viser);etroit.addEventListener('change',tout);
 $('main').addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a&&a.hash===location.hash)viser()});
 addEventListener('beforeprint',()=>S.forEach(o=>o.corps.forEach(x=>x.removeAttribute('hidden'))));addEventListener('afterprint',tout);
 const toc=$('.doc-toc'),bt=$('.rf-plier-toc'),bf=$('.rf-filtre'),inp=$('#rf-f');bt.hidden=bf.hidden=false;
 const ouvrir=o=>{toc.classList.toggle('ouvert',o);bt.setAttribute('aria-expanded',String(o))};bt.addEventListener('click',()=>ouvrir(!toc.classList.contains('ouvert')));toc.addEventListener('click',e=>{if(e.target.closest('a'))ouvrir(false)});
 const n=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();const li=$$(':scope>ol>li',toc).map(x=>[x,n(x.textContent)]);
 inp.addEventListener('input',()=>{const q=n(inp.value.trim());li.forEach(([x,t])=>x.hidden=!!q&&!t.includes(q))});
}
// Visionneuse : image, texte lu (sans fausse correspondance signe à signe), légende et crédits toujours affichés
if(TX&&window.HTMLDialogElement){
 let D,large=1,base=0;const im=()=>$('.rf-visio-i img',D),taille=()=>{im().style.width=Math.round(base*large)+'px'};
 const zoom=f=>{const c=$('.rf-visio-i',D),x=(c.scrollLeft+c.clientWidth/2)/c.scrollWidth,y=(c.scrollTop+c.clientHeight/2)/c.scrollHeight;large=f?Math.min(6,Math.max(.5,large*f)):1;taille();c.scrollLeft=x*c.scrollWidth-c.clientWidth/2;c.scrollTop=y*c.scrollHeight-c.clientHeight/2};
 const creer=()=>{D=mk('dialog','rf-visio');const b=mk('div','rf-visio-b');for(const [v,t,l] of [['plus','+',TX.v_plus],['moins','−',TX.v_moins],['raz','1:1',TX.v_raz],['fermer',TX.v_fermer,TX.v_fermer]]){const x=mk('button','',t);x.type='button';x.dataset.v=v;x.setAttribute('aria-label',l);b.append(x)}
  const c=mk('div','rf-visio-c'),i=mk('div','rf-visio-i'),t=mk('div','rf-visio-t');i.tabIndex=0;i.append(new Image());c.append(i,t);D.append(b,c,mk('div','rf-visio-l'));document.body.append(D);
  b.addEventListener('click',e=>{const v=e.target.closest('button')?.dataset.v;if(v==='plus')zoom(1.4);if(v==='moins')zoom(1/1.4);if(v==='raz')zoom();if(v==='fermer')D.close()});D.addEventListener('keydown',e=>{if(e.key==='+'||e.key==='=')zoom(1.4);else if(e.key==='-')zoom(1/1.4);else if(e.key==='0')zoom()})};
 const propre=n=>{const c=n.cloneNode(true);[c,...$$('*',c)].forEach(x=>{x.removeAttribute('id');x.removeAttribute('hidden');x.classList?.remove('rf-corps')});return c};
 const ouvrir=(img,ret)=>{if(!D)creer();const lien=img.closest('a[href$=".webp"],a[href$=".jpg"],a[href$=".png"]'),src=lien?lien.href:img.currentSrc||img.src,fig=img.closest('figure'),leg=$('.rf-visio-l',D),tx=$('.rf-visio-t',D),g=im();
  g.src=src;g.alt=img.alt;D.setAttribute('aria-label',img.alt||TX.h_doc);leg.replaceChildren();const cap=fig&&$('figcaption',fig);if(cap)leg.append(...propre(cap).childNodes);else{const h=img.closest('section')?.querySelector('h3,h2');leg.append(mk('p','',[img.alt,h?.textContent].filter(Boolean).join(' · ')))}
  const pg=img.closest('.sega-page'),ps=img.closest('.source-passage'),sec=img.closest('.document-section'),txt=(pg&&$$('.reading',pg))||(ps&&$$('.reading',ps))||(sec&&$$('.source-passage[id$="-texte"]',sec))||[];
  tx.replaceChildren();if(txt.length)tx.append(mk('h2','',TX.v_texte),mk('p','rf-aide',TX.v_note),...txt.slice(0,4).map(propre));D.classList.toggle('seule',!txt.length);
  D.showModal();large=1;const c=$('.rf-visio-i',D),caler=()=>{base=Math.min(c.clientWidth,Math.max(g.naturalWidth,c.clientWidth));taille();c.scrollTo(0,0)};g.complete&&g.naturalWidth?caler():g.onload=caler;D.onclose=()=>ret.focus()};
 $$('main figure img,main img.line-scan').forEach(img=>{if(img.closest('.ai-illustration,.hero,.bd,.atlas-page,.rf-vedettes')||img.classList.contains('tg-map'))return;const b=mk('button','rf-loupe',TX.agrandir),cadre=mk('span','rf-cadre'),h=img.closest('a')||img;b.type='button';h.before(cadre);cadre.append(h,b);b.addEventListener('click',()=>ouvrir(img,b));if(h!==img)h.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||!/\.(webp|jpe?g|png)$/.test(h.pathname))return;e.preventDefault();ouvrir(img,b)})});
}
// Exercices : la réponse est comparée par empreinte
$$('.rf-exo').forEach(x=>{if(!crypto.subtle)return;const f=$('form',x),i=$('input',f),r=$('[role=status]',f);f.hidden=false;f.addEventListener('submit',async e=>{e.preventDefault();const v=i.value.normalize('NFD').toUpperCase().replace(/[^A-Z]/g,'');if(!v)return;const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)))].map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,16);r.textContent=h===x.dataset.solution?r.dataset.bon:r.dataset.faux});$('[data-indice]',f).addEventListener('click',e=>r.textContent=e.target.dataset.indice);f.addEventListener('reset',()=>{r.textContent='';i.focus()})});
// Catalogue
const F=$('.rf-filtres');
if(F){
 const lang=document.documentElement.lang,N=s=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/ß/g,'ss').replace(/ø/g,'o').replace(/ł/g,'l').replace(/đ/g,'d'),R=$('.rf-barre-r'),A=$('.rf-actifs'),V=$('.rf-vide'),tri=$('[name=tri]',R),q=$('#rf-q'),de=$('[name=de]',F),a=$('[name=a]',F),P=$('[data-plein]');
 const I=$$('.rf-e').map(n=>({n,k:n.dataset.k,a:+n.dataset.a,b:+n.dataset.b,p:n.dataset.p?[n.dataset.p]:['-'],t:n.dataset.t?n.dataset.t.split(' '):['-'],l:n.dataset.l?n.dataset.l.split(' '):['-'],x:N(n.textContent+' '+n.dataset.s)})),G=$$('.rf-siecle'),parent=G[0]?.parentElement;
 const choix={p:new Set,l:new Set},sel={p:$('#rf-p'),l:$('#rf-l')};
 for(const c of ['p','l']){let dn;try{dn=new Intl.DisplayNames([lang],{type:sel[c].dataset.noms})}catch{}const o=[...sel[c].options].filter(x=>/^[A-Za-z]{2}$/.test(x.value));o.forEach(x=>{try{x.textContent=dn.of(x.value)}catch{}});o.sort((x,y)=>x.textContent.localeCompare(y.textContent,lang)).forEach(x=>sel[c].insertBefore(x,sel[c].querySelector('option[value="-"]')))}
 F.hidden=R.hidden=false;const pli=$('.rf-plier-f');pli.addEventListener('click',()=>pli.setAttribute('aria-expanded',String(pli.getAttribute('aria-expanded')!=='true')));
 const coches=n=>$$('[name='+n+']:checked',F).map(x=>x.value);
 const rendre=ecrire=>{const mots=N(q.value).split(/\s+/).filter(Boolean),K=coches('k'),S=coches('s').map(Number),T=coches('t'),d=+de.value||0,f=+a.value||9999;let n=0;
  for(const e of I){const ok=mots.every(m=>e.x.includes(m))&&(!K.length||K.includes(e.k))&&(!S.length||S.some(s=>e.a<=s*100&&e.b>(s-1)*100))&&e.b>=d&&e.a<=f&&(!T.length||T.some(t=>e.t.includes(t)))&&['p','l'].every(c=>!choix[c].size||e[c].some(v=>choix[c].has(v)));e.n.hidden=!ok;n+=ok}
  G.forEach(g=>{const v=$$('.rf-e:not([hidden])',g).length;g.hidden=!v;$('.rf-n',g).textContent=v});
  const inv=tri.value==='desc';if(parent.dataset.tri!==tri.value){parent.dataset.tri=tri.value;(inv?[...G].reverse():G).forEach(g=>{parent.append(g);const o=$('ol',g),l=I.filter(e=>o.contains(e.n));(inv?l.reverse():l).forEach(e=>o.append(e.n))})}
  $('[role=status]',R).textContent=$('[role=status]',R).dataset.compte.replace('{n}',n);V.hidden=!!n;
  A.replaceChildren();const puce=(t,fn)=>{const l=mk('li'),b=mk('button','',t);b.type='button';b.addEventListener('click',()=>{fn();rendre(true);q.focus({preventScroll:true})});l.append(b);A.append(l)};
  if(q.value.trim())puce('« '+q.value.trim()+' »',()=>q.value='');$$('input:checked',F).forEach(c=>puce([...c.parentElement.childNodes].filter(x=>x.nodeType===3).map(x=>x.data).join('').trim(),()=>c.checked=false));if(de.value)puce('≥ '+de.value,()=>de.value='');if(a.value)puce('≤ '+a.value,()=>a.value='');for(const c of ['p','l'])for(const v of choix[c])puce([...sel[c].options].find(o=>o.value===v).textContent,()=>choix[c].delete(v));
  const u=new URLSearchParams;if(q.value.trim())u.set('q',q.value.trim());if(K.length)u.set('k',K);if(S.length)u.set('s',S);if(de.value)u.set('de',de.value);if(a.value)u.set('a',a.value);if(T.length)u.set('t',T);for(const c of ['p','l'])if(choix[c].size)u.set(c,[...choix[c]]);if(inv)u.set('tri','desc');
  if(ecrire){const s=decodeURIComponent(u.toString()).includes('&')||u.size?'?'+u.toString().replace(/%2C/g,','):'';history.replaceState(null,'',location.pathname+s+(ecrire==='garder'?location.hash:''))}
  if(P)P.href='search.html'+(q.value.trim()?'?q='+encodeURIComponent(q.value.trim()):'');const vl=$('a',V);vl.href=P?P.href:vl.href};
 const lire=()=>{const u=new URLSearchParams(location.search),L=c=>(u.get(c)||'').split(',').filter(Boolean);q.value=u.get('q')||'';for(const n of ['k','s','t'])$$('[name='+n+']',F).forEach(x=>x.checked=L(n).includes(x.value));de.value=/^\d{1,4}$/.test(u.get('de')||'')?u.get('de'):'';a.value=/^\d{1,4}$/.test(u.get('a')||'')?u.get('a'):'';for(const c of ['p','l'])choix[c]=new Set(L(c).filter(v=>[...sel[c].options].some(o=>o.value===v)));tri.value=u.get('tri')==='desc'?'desc':'asc';rendre()};
 F.addEventListener('submit',e=>{e.preventDefault();rendre(true)});F.addEventListener('input',e=>{if(e.target.tagName!=='SELECT')rendre(true)});for(const c of ['p','l'])sel[c].addEventListener('change',()=>{if(sel[c].value)choix[c].add(sel[c].value);sel[c].value='';rendre(true)});tri.addEventListener('change',()=>rendre(true));$('[data-raz]',F).addEventListener('click',()=>{q.value=de.value=a.value='';$$('input:checked',F).forEach(x=>x.checked=false);choix.p.clear();choix.l.clear();tri.value='asc';rendre(true)});
 addEventListener('popstate',lire);addEventListener('pageshow',e=>{if(e.persisted)lire()});lire();if(location.hash)$(CSS.escape?'#'+CSS.escape(location.hash.slice(1)):'x')?.scrollIntoView();
}
})();
