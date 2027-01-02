(() => {
 'use strict';
 const $=selector=>document.querySelector(selector);
 const all=selector=>Array.from(document.querySelectorAll(selector));
 const lang=document.documentElement.lang;
 const t=(de,en)=>lang==='en'?en:de;
 const menu=$('.menu'),nav=$('#navigation'),links=all('#navigation a');
 function openMenu(on){
   menu.setAttribute('aria-expanded',on);
   nav.classList.toggle('open',on);
 }
 menu.onclick=()=>openMenu(!nav.classList.contains('open'));
 document.addEventListener('click',e=>{if(!menu.contains(e.target))openMenu(false)});
 document.addEventListener('focusin',e=>{if(!e.target.closest('.mast'))openMenu(false)});
 let active='',queued=false;
 function highlight(){
   queued=false;
   let current=links[0];
   for(const a of links)if($(a.hash).getBoundingClientRect().top<=Math.min(innerHeight*.38,290))current=a;
   if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)current=links.at(-1);
   if(active===current.hash)return;
   active=current.hash;
   for(const a of links)if(a===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
 }
 function refresh(){if(!queued){queued=true;requestAnimationFrame(highlight)}}
 addEventListener('scroll',refresh,{passive:true});addEventListener('resize',refresh);highlight();
 for(const a of all('.languages a'))a.addEventListener('click',e=>{
   if(a.lang===lang){e.preventDefault();return}
   const expanded=all('.timeline details[open]').find(d=>d.getBoundingClientRect().bottom>=75&&d.getBoundingClientRect().top<=innerHeight);
   let hash=expanded?'#'+expanded.id:active;
   for(const id of ['#aufbau','#messwerte']){const r=$(id).getBoundingClientRect();if(r.top<innerHeight*.44&&r.bottom>innerHeight*.44)hash=id}
   a.hash=hash==='#projekt'?'':hash;
 });
 // Model integration works for both separate files and the all-in-one edition.
 const viewer=$('iframe'),box=$('.frame'),expand=$('#expand'),leave=$('.leave');
 let requested='';
 function postView(){
   if(requested)viewer.contentWindow.postMessage({type:'anima-view',tab:requested},'*');
 }
 viewer.addEventListener('load',postView);
 function showModel(tab){
   requested=tab;postView();$('#modell').scrollIntoView();
 }
 let previousScroll=0;
 function zoom(on){
   if(on===box.classList.contains('big'))return;
   if(on)previousScroll=window.scrollY;
   box.classList.toggle('big',on);
   document.body.classList.toggle('lock',on);
   document.querySelectorAll('body>.mast,main>section:not(.model),.stats,.model>.topline,.model>.intro,body>footer').forEach(el=>el.inert=on);
   if(!on)window.scrollTo({top:previousScroll,behavior:'instant'});
   (on?leave:expand).focus({preventScroll:true});
   viewer.contentWindow.postMessage({type:'anima-full',full:on},'*');
 }
 expand.onclick=()=>zoom(true);leave.onclick=()=>zoom(false);
 window.addEventListener('message',e=>{
   if(e.source!==viewer.contentWindow)return;
   if(e.data?.type==='anima-dismiss')zoom(false);
   if(e.data?.type==='anima-ready'){postView();viewer.contentWindow.postMessage({type:'anima-full',full:box.classList.contains('big')},'*')}
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){
   if(nav.classList.contains('open')){openMenu(false);menu.focus()}
   zoom(false)
 }});
 // Timeline
 const older=$('#older'),entries=all('.timeline li');
 function setOlder(show){
   entries.slice(4).forEach(li=>li.hidden=!show);
   older.setAttribute('aria-expanded',show);
   $('#older span').textContent=show?t('Weniger anzeigen','Show fewer entries'):t('Ältere Einträge anzeigen','Show earlier entries');
 }
 setOlder(false);
 older.onclick=()=>{
   const show=older.getAttribute('aria-expanded')!=='true';
   setOlder(show);
   if(!show)older.scrollIntoView({block:'center'});
   else entries[4].querySelector('summary').focus({preventScroll:true});
 };
 // Frame-by-frame reading test
 const play=$('#play'),items=all('.stages button'),stills=all('.still');
 let timer=0,frame=0;
 function step(i){
   frame=i;items.forEach((b,j)=>{b.setAttribute('aria-pressed',j===i);stills[j].hidden=j!==i});
   $('#counter').textContent=(i+1)+' / '+items.length;
   $('.meter').style.setProperty('--percent',100*(i+1)/items.length+'%');
 }
 function playback(on){
   clearInterval(timer);timer=0;
   play.classList.toggle('playing',on);
   play.setAttribute('aria-label',on?'Pause':t('Lesetest abspielen','Play reading test'));
   if(!on)return;
   if(frame===items.length-1)step(0);
   timer=setInterval(()=>{step(frame+1);if(frame===items.length-1)playback(false)},3300);
 }
 play.onclick=()=>playback(!timer);
 items.forEach((b,i)=>b.onclick=()=>{playback(false);step(i)});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)playback(false)});
 // Local bibliography, deduplicated by author and publication year.
 const dialog=$('#references'),search=$('.filters input'),area=$('.filters select'),data=window.ANIMA_SOURCES;
 data.forEach((zone,i)=>area.add(new Option(zone[lang],i)));
 function results(){
   const byName=new Map(),wanted=search.value.trim().toLowerCase().split(/\s+/);
   data.forEach((zone,i)=>{
     if(+area.value!==-1&&+area.value!==i)return;
     for(const [name,year] of zone.q){
       const label=(lang==='en'?name.replaceAll(' und ',' and '):name)+' '+year;
       if(!wanted.every(part=>label.toLowerCase().includes(part)))continue;
       if(!byName.has(label))byName.set(label,[]);
       byName.get(label).push(zone[lang]);
     }
   });
   const list=$('#results'),frag=document.createDocumentFragment();
   for(const [name,zones] of [...byName.entries()].sort((a,b)=>a[0].localeCompare(b[0],lang))){
     const li=document.createElement('li'),a=document.createElement('a'),scope=document.createElement('small');
     a.textContent=name;a.href='https://scholar.google.com/scholar?q='+encodeURIComponent(name.replace(/ und | and | et al\.?/g,' '));
     a.target='_blank';a.rel='noopener noreferrer';
     scope.textContent=zones.join(' · ');a.append(scope);li.append(a);frag.append(li);
   }
   list.replaceChildren(frag);list.scrollTop=0;
   $('#hits').textContent=byName.size?byName.size+t(' Treffer',' results'):t('Keine Treffer. Versuche ein anderes Jahr oder einen anderen Namen.','No results. Try a different year or name.');
 }
 search.oninput=area.onchange=results;
 function sources(){results();dialog.showModal();search.focus({preventScroll:true})}
 $('#sources').onclick=sources;$('.ref-head button').onclick=()=>dialog.close();
 dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}});
 $('.stats a[href="#quellen"]').onclick=e=>{e.preventDefault();sources()};
 $('.stats a[href="#erinnerung"]').onclick=e=>{e.preventDefault();showModel('erinnerung')};
 $('.stats a[href="#modell"]').onclick=()=>{requested='gehirn';postView()};
 all('a[href="#messwerte"]').forEach(a=>a.onclick=()=>$('#messwerte details').open=true);
 function fromHash(){
   const id=location.hash.slice(1),alt={dreid:'modell',was:'aufbau',lesen:'forschung',heute:'messwerte',fahrplan:'ausblick'}[id];
   if(alt){location.replace('#'+alt);return}
   if(/^schritt-\d+$/.test(id)&&document.getElementById(id)){
     const d=document.getElementById(id);if(d.parentElement.hidden)setOlder(true);
     d.open=true;d.scrollIntoView();
   }else if(id==='quellen')sources();
   else if(id==='messwerte')$('#messwerte details').open=true;
   else if(['gehirn','erinnerung','bedeutung'].includes(id))showModel(id);
 }
 window.addEventListener('scroll',()=>{window.__seiteRollt=Date.now()},{passive:true});
 window.addEventListener('hashchange',fromHash);fromHash();
 // Faint points of light around the cover illustration.
 const canvas=$('.art canvas'),ctx=canvas.getContext('2d'),motion=matchMedia('(prefers-reduced-motion: reduce)');
 const motes=Array.from({length:260},()=>[Math.random(),Math.random(),Math.random(),Math.random()*6.28]);
 let alive=false,raf=0,last=0;
 function glow(now){
   if(now-last>52||!last){
     last=now;ctx.clearRect(0,0,canvas.width,canvas.height);
     for(const [x,y,size,phi] of motes){
       const phase=now*.00066+phi;
       ctx.fillStyle=x<.5?'#5fe3ff':'#ac96ff';
       ctx.globalAlpha=(.28+.22*Math.sin(phase))*size;
       ctx.beginPath();ctx.arc((x+.005*Math.cos(phase))*canvas.width,(y+.008*Math.sin(phase))*canvas.height,.4+size*1.35,0,Math.PI*2);ctx.fill();
     }
   }
   if(alive&&!motion.matches&&!document.hidden)raf=requestAnimationFrame(glow);
 }
 function resume(){cancelAnimationFrame(raf);last=0;glow(performance.now())}
 canvas.width=1280;canvas.height=850;
 new IntersectionObserver(([entry])=>{alive=entry.isIntersecting;resume()}).observe(canvas);
 motion.addEventListener('change',resume);document.addEventListener('visibilitychange',resume);
})();
