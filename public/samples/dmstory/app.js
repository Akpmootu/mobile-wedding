'use strict';
// DMstory invitation: cover, love counter, gallery + lightbox, dress-code copy, RSVP and dock.
const WEDDING=Date.UTC(2024,7,11,1,40);// 11 Aug 2024, 08:40 Asia/Bangkok
function elapsedParts(target,now){
 const past=now>=target;let s=Math.floor(Math.abs(now-target)/1000);
 const days=Math.floor(s/86400);s-=days*86400;const hours=Math.floor(s/3600);s-=hours*3600;const minutes=Math.floor(s/60);
 return {past,days,hours,minutes,seconds:s-minutes*60};
}
function wrapIndex(i,delta,n){return ((i+delta)%n+n)%n;}
function anniversaryLink(){
 const u=new URL('https://calendar.google.com/calendar/render');
 u.searchParams.set('action','TEMPLATE');u.searchParams.set('text','วันครบรอบแต่งงาน ดาว & หมู #DMstory');
 u.searchParams.set('dates','20240811/20240812');u.searchParams.set('recur','RRULE:FREQ=YEARLY');
 u.searchParams.set('details','ครบรอบวันมงคลสมรส 11 สิงหาคม 2567');return u.href;
}
if(typeof module!=='undefined')module.exports={elapsedParts,wrapIndex,anniversaryLink,WEDDING};

if(typeof document!=='undefined'){
 const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const root=document.documentElement;root.classList.add('js');
 const motion=()=>!reduce.matches;

 /* Cover: shown only when JS runs; the page underneath is complete without it. */
 const cover=$('#cover'),openBtn=$('#open-card');
 if(cover&&openBtn){
  cover.hidden=false;root.classList.add('cover-open');
  const inert=$$('body > :not(#cover)');inert.forEach(el=>el.inert=true);
  requestAnimationFrame(()=>openBtn.focus({preventScroll:true}));
  openBtn.addEventListener('click',()=>{
   inert.forEach(el=>el.inert=false);root.classList.remove('cover-open');
   const done=()=>{cover.hidden=true;$('#home-title')?.focus({preventScroll:true});};
   if(motion()){let finished=false;const finish=()=>{if(!finished){finished=true;done();}};cover.classList.add('is-leaving');
    cover.addEventListener('animationend',e=>{if(e.target===cover)finish();});setTimeout(finish,900);}else done();
  });
 }

 /* Love counter: counts down before the day, counts up afterwards. */
 const counter=$('#counter');
 if(counter){
  const cells={days:$('[data-unit=days]',counter),hours:$('[data-unit=hours]',counter),minutes:$('[data-unit=minutes]',counter),seconds:$('[data-unit=seconds]',counter)};
  const label=$('#counter-label');
  const tick=()=>{const p=elapsedParts(WEDDING,Date.now());label.textContent=p.past?'ครองรักกันมาแล้ว':'นับถอยหลังสู่วันสำคัญ';
   cells.days.textContent=p.days.toLocaleString('th-TH');for(const k of ['hours','minutes','seconds'])cells[k].textContent=String(p[k]).padStart(2,'0');};
  tick();setInterval(tick,1000);
  const cal=$('#anniversary');if(cal)cal.href=anniversaryLink();
 }

 /* Gallery tabs (roving tabindex, arrow keys) */
 const tabs=$$('[role=tab]');
 const select=(tab,focus)=>{for(const t of tabs){const on=t===tab;t.setAttribute('aria-selected',String(on));t.tabIndex=on?0:-1;$('#'+t.getAttribute('aria-controls')).hidden=!on;}if(focus)tab.focus();};
 tabs.forEach((t,i)=>{t.addEventListener('click',()=>select(t));t.addEventListener('keydown',e=>{
  const k={ArrowRight:1,ArrowLeft:-1,Home:'first',End:'last'}[e.key];if(k===undefined)return;e.preventDefault();
  select(tabs[k==='first'?0:k==='last'?tabs.length-1:wrapIndex(i,k,tabs.length)],true);});});

 /* Lightbox */
 const box=$('#lightbox'),boxImg=$('#lightbox-img'),boxCount=$('#lightbox-count');let list=[],at=0,opener=null;
 const show=i=>{at=i;const b=list[at];boxImg.src=b.dataset.full;boxImg.alt=b.querySelector('img').alt;boxImg.width=+b.dataset.w;boxImg.height=+b.dataset.h;
  boxCount.textContent=`${b.closest('[role=tabpanel]').dataset.name} · ${at+1}/${list.length}`;};
 $$('.shot').forEach(b=>b.addEventListener('click',()=>{list=$$('.shot',b.closest('[role=tabpanel]'));opener=b;show(list.indexOf(b));box.showModal();}));
 if(box){
  $('#lightbox-prev').addEventListener('click',()=>show(wrapIndex(at,-1,list.length)));
  $('#lightbox-next').addEventListener('click',()=>show(wrapIndex(at,1,list.length)));
  $('#lightbox-close').addEventListener('click',()=>box.close());
  box.addEventListener('keydown',e=>{if(e.key==='ArrowRight')show(wrapIndex(at,1,list.length));if(e.key==='ArrowLeft')show(wrapIndex(at,-1,list.length));});
  box.addEventListener('click',e=>{if(e.target===box)box.close();});
  box.addEventListener('close',()=>opener?.focus());
  let x0=null;box.addEventListener('pointerdown',e=>{x0=e.clientX;});
  box.addEventListener('pointerup',e=>{if(x0===null)return;const dx=e.clientX-x0;x0=null;if(Math.abs(dx)>50)show(wrapIndex(at,dx<0?1:-1,list.length));});
 }

 /* Dress code: tap a swatch to copy its colour code */
 const toast=$('#toast');let toastTimer;
 const say=text=>{toast.textContent=text;toast.classList.add('is-on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('is-on'),2200);};
 $$('.swatch').forEach(s=>s.addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText(s.dataset.hex);say(`คัดลอกรหัสสี ${s.dataset.hex} แล้ว`);}catch{say(`รหัสสี ${s.dataset.hex}`);}
 }));

 /* RSVP: this sample page keeps answers on the device only and says so */
 const form=$('#rsvp-form');
 if(form)form.addEventListener('submit',e=>{
  e.preventDefault();const name=form.elements.name;
  if(!name.value.trim()){name.setAttribute('aria-invalid','true');$('#rsvp-error').hidden=false;name.focus();return;}
  name.removeAttribute('aria-invalid');$('#rsvp-error').hidden=true;
  const going=form.elements.attend.value!=='no';
  $('#rsvp-thanks-title').textContent=going?`ขอบคุณค่ะ คุณ${name.value.trim()} แล้วพบกันในวันงาน`:`ขอบคุณค่ะ คุณ${name.value.trim()} สำหรับคำอวยพร`;
  form.hidden=true;const thanks=$('#rsvp-thanks');thanks.hidden=false;thanks.focus();
 });
 $('#rsvp-again')?.addEventListener('click',()=>{form.reset();form.hidden=false;$('#rsvp-thanks').hidden=true;form.elements.name.focus();});

 /* Dock: mark the section in view */
 const links=$$('.dock a');
 if('IntersectionObserver' in window&&links.length){
  const io=new IntersectionObserver(entries=>{for(const en of entries)if(en.isIntersecting){links.forEach(a=>a.toggleAttribute('aria-current',a.hash==='#'+en.target.id));}},{rootMargin:'-45% 0px -50% 0px'});
  links.forEach(a=>{const t=$(a.hash);if(t)io.observe(t);});
 }

 /* Reveal on scroll (motion only; content is visible without it) */
 if(motion()&&'IntersectionObserver' in window){
  const items=$$('[data-reveal]');root.classList.add('reveal-ready');
  const io=new IntersectionObserver(entries=>{for(const en of entries)if(en.isIntersecting){en.target.classList.add('is-in');io.unobserve(en.target);}},{rootMargin:'0px 0px -8% 0px'});
  items.forEach(el=>io.observe(el));
 }
}
