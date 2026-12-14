import {DEFAULT_PAGE,editionHref,getAd,getArticle,getCase,getPage,normalizeEditionTarget,readEditionLocation} from './case-catalog.js';
import {renderContent} from './case-content.js';

const STATE='after-noise-press-v4';
const sels={case:'data-case-id',article:'data-article-id',ad:'data-ad-id'};
const rootFor=page=>document.querySelector('[data-press-page-key="'+page+'"]');
const validTrigger=(el)=>!!(el?.isConnected&&!el.closest('[hidden],[inert]')&&el.getClientRects().length);
const focus=(el)=>{if(validTrigger(el)){el.focus({preventScroll:true});return document.activeElement===el;}return false;};
const withState=(next)=>{
 const old=history.state&&typeof history.state==='object'?{...history.state}:{};
 delete old[STATE];
 return next?{...old,[STATE]:next}:old;
};
const exact=(a,b)=>a?.page===b?.page&&a?.kind===b?.kind&&a?.id===b?.id;
const queryFor=(kind,id)=>'['+sels[kind]+'="'+id+'"]';
const withinPaper=link=>link.closest('#projects')||link.closest('#paper-book')||link.closest('[data-press-page-key]');

export function createCaseRouter({
  dialog,body,titleId='press-case-title',renderCase=renderContent,
  renderPage=(page,{focus:takeFocus,scroll})=>document.dispatchEvent(new CustomEvent('press:request-page',{detail:{page,focus:takeFocus,scroll}})),
  findTrigger=(view)=>{
    const selector=queryFor(view.kind,view.id);
    return [...(rootFor(view.page)?.querySelectorAll(selector)||[])].find(validTrigger)||
      [...document.querySelectorAll(selector)].find(e=>!e.closest('dialog')&&validTrigger(e))||null;
  },
  focusFallback=page=>rootFor(page)?.querySelector('[data-page-heading]')||document.getElementById('paper-book')
}={}){
 if(!dialog||!body||typeof dialog.showModal!=='function')return null;
 const abort=new AbortController(), options={signal:abort.signal};
 if(!dialog.querySelector('[data-case-close]')){
   const b=document.createElement('button');b.type='button';b.textContent='Закрыть';b.dataset.caseClose='';dialog.prepend(b);
 }
 dialog.setAttribute('aria-labelledby',titleId);
 let current=null,content=null,opener=null,waitingForBack=false,renderedPage=null;
 function dispose(){content?.dispose?.();content=null;}
 function requestPage(page,opts){
   if(!getPage(page))return;
   if(renderedPage!==page||!rootFor(page)||opts.force){
     renderPage(page,opts);renderedPage=page;
   }
 }
 function restore(from,el,page){
   // Native popstate/fragment restoration may run after the event. Give it one paint
   // before restoring the launcher, without scrolling the article into view again.
   requestAnimationFrame(()=>{
     if(dialog.open)return;
     // A page switch can replace the source button. Resolve a fresh element before falling back.
     if(focus(el))return;
     if(from?.kind&&focus(findTrigger(from)))return;
     focus(focusFallback(page||from?.page||DEFAULT_PAGE));
   });
 }
 function apply(view,{trigger=null,scroll=false,fromHistory=false}={}){
   const previous=current, oldOpener=opener;
   const page=view.page||previous?.page||null;
   if(view.kind){
     if(exact(previous,view)&&dialog.open)return;
     requestPage(page,{focus:false,scroll,force:Boolean(scroll)});
     dispose();
     current=view;
     opener=trigger||findTrigger(view);
     content=renderCase(body,view,{titleId});
     if(!content){current=null;opener=null;return;}
     if(!dialog.open)dialog.showModal();
     dialog.scrollTop=0;body.scrollTop=0;
     (content.heading||dialog.querySelector('[data-case-close]'))?.focus({preventScroll:true});
     return;
   }
   current=null;opener=null;
   if(previous){
     dispose();body.replaceChildren();
     if(dialog.open)dialog.close();
   }
   if(page)requestPage(page,{focus:!previous&&fromHistory,scroll,force:!previous&&scroll});
   if(previous)restore(previous,oldOpener,page);
 }
 function open(input,trigger=null){
   const v=normalizeEditionTarget(input);if(!v.kind)return false;
   if(exact(v,current)&&dialog.open)return true;
   const now=readEditionLocation(location.href);
   if(!now.kind){
     const ownerPage=trigger?.closest('[data-press-page-key]')?.getAttribute('data-press-page-key');
     const priorPage=getPage(ownerPage)?.key||now.page||v.page;
     // Remember which physical page held the opener without adding an extra Back step.
     if(!trigger?.closest('#projects')&&now.page!==priorPage)history.replaceState(withState(null),'',editionHref({page:priorPage}));
   }
   history.pushState(withState({modal:true,kind:v.kind,id:v.id,page:v.page}),'',editionHref(v));
   waitingForBack=false;
   apply(v,{trigger,scroll:false});
   return true;
 }
 function close(){
   if(!current||waitingForBack)return;
   const mark=history.state?.[STATE];
   if(mark?.modal===true&&exact(mark,current)){
     waitingForBack=true;history.back();return;
   }
   // A pasted link has no in-newspaper history entry. Escape must not navigate away.
   const page=current.page;
   history.replaceState(withState(null),'',editionHref({page}));
   apply({page,kind:null,id:null});
 }
 function navigatePage(page,{historyEntry=true,scroll=true}={}){
   if(!getPage(page))return false;
   const previous=readEditionLocation(location.href), next={page,kind:null,id:null};
   if(exact(previous,next)&&!current)return true;
   history[historyEntry?'pushState':'replaceState'](withState(null),'',editionHref(next));
   waitingForBack=false;apply(next,{scroll,fromHistory:true});
   return true;
 }
 function onPop(){
   waitingForBack=false;
   const target=readEditionLocation(location.href);
   apply(target,{scroll:!current&&Boolean(target.page),fromHistory:true});
 }
 function onClick(event){
   if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   const el=event.target instanceof Element?event.target:null;
   const trigger=el?.closest('[data-case-id],[data-article-id],[data-ad-id]');
   if(!trigger||(!withinPaper(trigger)&&!dialog.contains(trigger)))return;
   const activePage=trigger.closest('[data-press-page-key]')?.getAttribute('data-press-page-key')||current?.page;
   const id=getCase(trigger.getAttribute(sels.case))?.id;
   const article=getArticle(trigger.getAttribute(sels.article))?.id;
   const ad=getAd(trigger.getAttribute(sels.ad))?.id;
   if(!id&&!article&&!ad)return;
   event.preventDefault();
   open({page:activePage,caseId:id,articleId:article,adId:ad},trigger);
 }
 const tabbable=()=>[...dialog.querySelectorAll('button:not([disabled]),a[href],summary,video[controls],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')]
   .filter(el=>el.tabIndex>=0&&validTrigger(el));
 function keyguard(e){
   if(e.key!=='Tab'||e.defaultPrevented)return;
   const order=tabbable(), active=document.activeElement;
   if(!order.length)return;
   const first=order[0],last=order.at(-1),atHeading=active===content?.heading;
   if(atHeading){
     e.preventDefault();(e.shiftKey?last:first).focus();
   }else if(e.shiftKey&&active===first&&last.tagName!=='VIDEO'){
     e.preventDefault();last.focus();
   }else if(!e.shiftKey&&active===last&&active.tagName!=='VIDEO'){
     e.preventDefault();first.focus();
   }
 }
 dialog.addEventListener('click',e=>{
   const t=e.target instanceof Element?e.target:null;
   if(t?.closest('[data-case-close]')){e.preventDefault();close();return;}
   if(e.target!==dialog)return;
   const r=dialog.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
 },options);
 dialog.addEventListener('cancel',e=>{e.preventDefault();close();},options);
 dialog.addEventListener('close',()=>{if(current&&!dialog.open)close();},options);
 dialog.addEventListener('keydown',keyguard,options);
 document.addEventListener('click',onClick,options);
 document.addEventListener('press:navigate-page',e=>navigatePage(e.detail?.page,{scroll:e.detail?.scroll!==false}),options);
 window.addEventListener('popstate',onPop,options);
 const initial=readEditionLocation(location.href);
 if(initial.page)requestAnimationFrame(()=>{
    if(abort.signal.aborted)return;
    const active=readEditionLocation(location.href);
    if(active.page&&!current)apply(active,{scroll:true,fromHistory:true});
 });
 return Object.freeze({navigatePage,open,close,destroy:()=>{
   abort.abort();dispose();current=null;opener=null;
   if(dialog.open)dialog.close();
 }});
}

export let siteCaseRouter=null;
function attachDefault(){
 const dialog=document.getElementById('press-case'),body=document.getElementById('press-case-body');
 if(dialog&&body)siteCaseRouter=createCaseRouter({dialog,body});
}
if(typeof document!=='undefined'){
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attachDefault,{once:true});
 else attachDefault();
}
