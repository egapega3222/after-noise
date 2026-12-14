import {brief,cover} from './portfolio-data.js';
import { ISSUE, PAGES, ARTICLES, ADS, getCase, getArticle, getAd, editionHref, readEditionLocation } from './case-catalog.js';
import { attachPressSound } from './press-player.mjs';

const by=id=>document.getElementById(id);
const book=by('paper-book'), binding=by('press-binding'), leaves=by('press-leaves'), turnSpace=by('press-flip-space');
const back=by('press-back'), next=by('press-next'), more=by('press-more'), pager=by('press-pager'), say=by('press-announcement');
const toc=by('press-toc'), tocOpen=by('press-toc-open'), tocList=by('press-index-list'), curl=by('press-curl');
const single=matchMedia('(max-width:759px)'), lowMotion=matchMedia('(prefers-reduced-motion: reduce)');
const inkData={
  server:{src:'press/media/server-room.webp',alt:'Серверные стойки NOIRLab с цветными индикаторами',width:1280,height:853,
    title:'Серверная NOIRLab, Тусон. Иллюстрация к материалу.',
    credit:'NOIRLab/NSF/AURA/T. Slovinský',
    source:'https://commons.wikimedia.org/wiki/File:NOIRLab_HQ_Server_Racks_(6V6A0404-CC).jpg',
    license:'CC BY 4.0', licenseHref:'https://creativecommons.org/licenses/by/4.0/'},
  cabin:{src:'press/media/winter-cabin.webp',alt:'В окнах заснеженного домика ночью горит свет',width:1280,height:854,
    title:'Домик для туристов на Аляске. Иллюстрация, а не отель из демопроекта.',
    credit:'Lisa Hupp/USFWS',
    source:'https://commons.wikimedia.org/wiki/File:Cozy_cabin_at_night_(51080375076).jpg',
    license:'Public domain',licenseHref:'https://creativecommons.org/publicdomain/mark/1.0/'}
};
const folios=[
  {key:'front',title:'Первая полоса',summary:'Главная новость'},
  {key:'news',title:'Коротко о вебе',summary:'Браузеры и колонка'},
  {key:'bookings',title:'Запись и бронь',summary:'Два запроса на одно место'},
  {key:'orders',title:'Торговля и заказы',summary:'От корзины до выдачи'},
  {key:'operations',title:'Работа команды',summary:'Смены и статусы'},
  {key:'studio',title:'Инструменты',summary:'Файлы, контроль, результат'},
  {key:'experiences',title:'Интерактивы',summary:'Приложения и прототипы'},
  {key:'credits',title:'Выходные сведения',summary:'Авторы и источники'}
];
const registry=new Map(PAGES.map(p=>[p.key,p]));
const atKey=new Map(folios.map((f,i)=>[f.key,i]));
const onceWidth=i=>String(i).padStart(2,'0');
let active=0, step=single.matches?1:2, flap=null, gesture=null, tocReturn=null, tocTo=null, scheduledDepth=0;
function scheduleDepth() {
  if(scheduledDepth)return;
  scheduledDepth=requestAnimationFrame(()=>{
    scheduledDepth=0;
    const img=leaves.querySelector('.press-photo-window img');
    if(!img)return;
    if(lowMotion.matches){img.style.removeProperty('--press-photo-offset');return;}
    const b=img.parentElement.getBoundingClientRect();
    if(b.bottom<0||b.top>innerHeight)return;
    const d=Math.max(-12,Math.min(12,((b.top+b.height*.5)/innerHeight-.5)*24));
    img.style.setProperty('--press-photo-offset',d.toFixed(2)+'px');
  });
}
function h(tag,attrs={},...parts) {
  const x=document.createElement(tag);
  for(const [k,v] of Object.entries(attrs)) if(v!==undefined&&v!==null) x.setAttribute(k,String(v));
  for(const p of parts.flat()) if(p!==undefined&&p!==null) x.append(p);
  return x;
}
function icon(name) {
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),use=document.createElementNS(ns,'use');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
  use.setAttribute('href','press/icons.svg#'+name);svg.append(use);return svg;
}
function ext(href,...parts) {
  return h('a',{href,target:'_blank',rel:'noopener noreferrer'},...parts);
}
function articleLink(a,page) {
  return h('a',{class:'press-story-link',href:editionHref({page,articleId:a.id}),'data-article-id':a.id,'aria-haspopup':'dialog'},
    a.kind==='brief'?'Читать заметку':a.kind==='news'?'Читать материал':'Читать колонку',icon('external'));
}
function caseLink(c,key,label) {
  return h('a',{class:'press-ad-link',href:editionHref({page:key,caseId:c.id}),'data-case-id':c.id,'aria-haspopup':'dialog'},label,icon('external'));
}
function newspaperHeader(key,i) {
  const day=h('time',{datetime:ISSUE.date},'14 декабря 2026');
  return h('div',{class:'press-page-top'},
    h('span',{},key==='front'?'Санкт-Петербург':'После шума'),
    h('span',{},key==='front'?day:folios[i].title),
    h('span',{},key==='front'?'Выпуск № '+ISSUE.number:'№ '+ISSUE.number+' / '+onceWidth(i+1)));
}
function newspaperFooter(i) {
  return h('div',{class:'press-folio'},h('span',{},'Егор Харитонов · '+ISSUE.number),h('span',{},onceWidth(i+1)));
}
function masthead() {
  return h('div',{class:'press-masthead'},h('p',{},ISSUE.name),
    h('div',{},h('span',{},ISSUE.subtitle),h('span',{},'Самостоятельное издание')));
}
function photo(key,{lead=false}={}) {
  const data=inkData[key];
  const image=h('img',{src:data.src,alt:data.alt,width:data.width,height:data.height,
    loading:lead?'eager':'lazy',fetchpriority:lead?'high':'auto',decoding:'async'});
  return h('figure',{class:'press-photo '+(lead?'press-photo-lead':'press-photo-cabin')},
    lead?h('div',{class:'press-photo-window'},image):image,
    h('figcaption',{},data.title+' ',ext(data.source,data.credit),', ',ext(data.licenseHref,data.license),'. Кадрировано.'));
}
function byline(a) {
  const published=a.date?h('time',{datetime:a.date},a.dateLabel||new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(a.date+'T00:00:00Z'))):null;
  const source=a.sourceUrl?h('span',{class:'press-source'},published,published?' · ':null,ext(a.sourceUrl,a.sourceLabel||'Первичный источник')):published;
  return h('div',{class:'press-story-actions'},articleLink(a,a.page||({'postgres-calendar':'front','shopify-pickup':'orders','booking-notebook':'bookings','cloudflare-preview-first':'operations','wordpress-gallery':'studio'})[a.id]||'news'),source);
}
function story(id,{level=2,heading=false,kind='press-article',image=null,excerpt=2,extra=null,showDeck=true}={}) {
  const a=getArticle(id);if(!a)return null;
  const content=h('article',{class:kind},
    h('p',{class:'press-kicker'},a.rubric),
    h('h'+level,heading?{tabindex:'-1','data-page-heading':''}:{},a.headline),
    showDeck&&a.deck?h('p',{class:'press-deck'},a.deck):null,
    image ? photo(image,{lead:image==='server'}) : null,
    extra,
    excerpt>0?h('div',{class:excerpt>1?'press-columns':'press-singletext'}, a.paragraphs.slice(0,excerpt).map(p=>h('p',{class:'press-prose'},p))):null,
    byline(a)
  );
  return content;
}
function paidAd(id,page,accent) {
  return classified(getAd(id).caseId,page,{withPhoto:true,kind:accent});
}
function classified(id,key,{withPhoto=false,kind=''}={}) {
 const c=getCase(id), [line,task]=brief(c);
 const image=h('img',{src:cover(c),alt:'',loading:id==='01'||id==='02'?'eager':'lazy',decoding:'async'});
 const link=h('a',{class:'folio-ad '+(withPhoto?'feature':'compact')+' ad'+id,
    href:editionHref({page:key,caseId:id}),'data-case-id':id,'aria-haspopup':'dialog'},
    h('div',{class:'art'},image),
    h('div',{class:'ad-text'},h('div',{class:'ad-label'},h('b',{},c.title),h('span',{},'Реклама')),
     h('h3',{},withPhoto?line:task),
     withPhoto?h('p',{},task):null,
     h('span',{class:'ad-action'},'Смотреть проект',icon('external'))));
 return link;
}
function blockTitle(key,{headline=null,lede=null,rubric=null}={}) {
  const f=folios[atKey.get(key)];
  return h('div',{class:'press-sectionhead'},h('div',{class:'press-baton'},h('strong',{},rubric||f.title),h('span',{},'Полоса '+onceWidth(atKey.get(key)+1))),
    headline?h('h2',{tabindex:'-1','data-page-heading':''},headline):
    h('span',{class:'press-sr',tabindex:'-1','data-page-heading':''},f.title),
    lede?h('p',{class:'press-deck'},lede):null);
}
function buildPage(i) {
  const {key,title}=folios[i];
  const base=h('section',{class:'press-page press-'+key,id:'press-page-'+key,'aria-label':title,'data-press-page-key':key},newspaperHeader(key,i));
  switch(key) {
    case 'front':
      base.append(masthead(),story('postgres-calendar',{level:2,heading:true,kind:'press-mainstory',image:'server',excerpt:1}),
        paidAd('ad-02','front','press-ad-night'));
      break;
    case 'news':
      base.append(blockTitle('news',{rubric:'Технологии'}),
        story('chrome-devtools',{level:2,heading:false,excerpt:1}),
        paidAd('ad-01','news','press-ad-light'),
        story('ot-avtora',{level:3,heading:false,kind:'press-article press-column',excerpt:1}),
        h('div',{class:'press-supplement'},h('span',{},'Дальше: запись и бронь'),h('span',{},'Торговля и заказы')));
      break;
    case 'bookings':
      base.append(blockTitle('bookings',{rubric:'Запись и бронь'}),story('booking-notebook',{heading:false,level:2,image:'cabin',excerpt:2}),
        h('div',{class:'press-classifieds'},classified('02','bookings'),classified('07','bookings')));
      break;
    case 'orders':
      base.append(blockTitle('orders',{rubric:'Торговля и заказы'}),
        story('shopify-pickup',{level:2,heading:false,excerpt:2,extra:h('div',{class:'press-bigfact','aria-label':'Одна корзина и два способа получения'},h('span',{},h('strong',{},'1'),h('small',{},'корзина')),h('span',{},h('strong',{},'2'),h('small',{},'способа получить')))}),
        paidAd('ad-04','orders','press-ad-bloom'),
        h('div',{class:'press-classifieds'},['01','03','04','05'].filter(x=>x!=='04').map(id=>classified(id,'orders'))));
      break;
    case 'operations':
      base.append(blockTitle(key,{headline:'Работа не заканчивается в чате',lede:'Пока человек ждёт ответа, у команды должен меняться понятный статус.',rubric:'Практика / Команда'}),
        story('cloudflare-preview-first',{level:3,kind:'press-article press-column',excerpt:1,showDeck:false}),
        classified('11',key,{withPhoto:true}),h('div',{class:'press-classifieds'},['12','14','15'].map(id=>classified(id,key))));
      break;
    case 'studio':
      base.append(blockTitle(key,{headline:'Инструмент на одну задачу',lede:'Фотографии, детали, субтитры, контраст и макет стены.',rubric:'Мастерская / Инструменты'}),
        story('wordpress-gallery',{level:3,kind:'press-article press-column',excerpt:1,showDeck:false}),
        classified('08',key,{withPhoto:true}),h('div',{class:'press-classifieds'},['06','09','10','19'].map(id=>classified(id,key))));
      break;
    case 'experiences':
      base.append(blockTitle(key,{headline:'Не только деловые задачи',lede:'Дополнительные проекты автора: приватные списки, звук, визуализация и головоломка.',rubric:'Приложения и интерактив'}),
        h('article',{class:'press-article press-column'},h('p',{class:'press-kicker'},'Редакционная заметка'),h('h3',{},'Маленькие интерфейсы'),h('p',{class:'press-prose'},'Те же принципы работают и здесь: у сюрприза есть правила доступа, у звука — порядок, а у головоломки — проверяемый исход.')),
        classified('18',key,{withPhoto:true,kind:'press-ad-night'}),h('div',{class:'press-classifieds'},['13','16','17','20'].map(id=>classified(id,key))));
      break;
    case 'credits':
      base.append(blockTitle(key,{headline:'Кто сделал этот выпуск',lede:'Независимая газета Егора Харитонова. Санкт-Петербург, 14 декабря 2026.',rubric:'Выходные сведения'}),
        h('article',{class:'press-article press-column'},h('h3',{},'Редакция и разработка'),h('p',{class:'press-prose'},'Автор — Егор Харитонов. Двадцать демонстрационных проектов используют тестовые данные. Они не являются заказами описанных компаний или городских учреждений.'),h('a',{class:'press-story-link',href:'#about'},'Об авторе и резюме',icon('external'))),
        h('div',{class:'press-credits'},h('p',{class:'press-kicker'},'Первичные источники'),h('ul',{class:'press-access-list'},ARTICLES.filter(a=>a.sourceUrl).map(a=>h('li',{},ext(a.sourceUrl,a.sourceLabel)))),
          h('p',{class:'press-kicker'},'Фотографии'),h('ul',{class:'press-access-list'},Object.values(inkData).map(p=>h('li',{},p.title+' ',ext(p.source,p.credit),', ',ext(p.licenseHref,p.license),'.')))));
      break;
  }
  base.append(newspaperFooter(i));
  return base;
}
function bookStart(index) { return step===1?index:Math.floor(index/2)*2; }
function updateControls() {
  const start=bookStart(active), cur=step===1?start+1:Math.floor(start/2)+1, end=Math.ceil(folios.length/step);
  pager.replaceChildren(h('span',{},step===1?'Полоса':'Разворот'),h('strong',{},onceWidth(cur)),h('span',{},' / '+onceWidth(end)));
  pager.setAttribute('aria-label',(step===1?'Полоса ':'Разворот ')+cur+' из '+end);
  back.setAttribute('aria-disabled',String(start===0));next.setAttribute('aria-disabled',String(start+step>=folios.length));
  more.replaceChildren(start+step>=folios.length?'К первой полосе':'Листайте за угол',icon(start+step>=folios.length?'prev':'next'));
  curl.setAttribute('aria-label',start+step>=folios.length?'К первой полосе':'Листайте за угол: следующая полоса');
  toc.querySelectorAll('[data-press-pick]').forEach((el)=>{
    if(el.dataset.pressPick===folios[active].key)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
  });
}
function clearTurn() {
  if(flap)flap.cancel();
  flap=null;turnSpace.replaceChildren();
}
function createFlap(direction) {
  clearTurn();
  if(lowMotion.matches||typeof Element.prototype.animate!=='function')return null;
  const old=leaves.querySelector(direction==='forward'?'.press-page:last-child':'.press-page:first-child');
  if(!old)return null;
  const wrap=binding.getBoundingClientRect(), r=old.getBoundingClientRect();
  if(!r.width||r.bottom<0||r.top>innerHeight)return null;
  const copy=old.cloneNode(true);
  copy.removeAttribute('id');copy.removeAttribute('data-press-page-key');copy.removeAttribute('aria-label');
  copy.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));
  copy.querySelectorAll('img[loading]').forEach(x=>{x.loading='eager'});
  copy.classList.add('press-turn-leaf');
  for(const [a,v] of Object.entries({
    '--turn-left':(r.left-wrap.left)+'px','--turn-width':r.width+'px','--turn-height':r.height+'px',
    '--turn-origin':direction==='forward'?'left':'right','--turn-shadow':direction==='forward'?'90deg':'270deg'
  }))copy.style.setProperty(a,v);
  turnSpace.replaceChildren(copy);
  return copy;
}
function animateFlap(copy,dir) {
  if(!copy)return;
  const forward=dir==='forward',z=forward?'-':'', drift=forward?'-':'';
  flap=copy.animate([
    {transform:'perspective(1550px) rotateY(0deg) translateX(0)',opacity:1,offset:0},
    {transform:'perspective(1550px) rotateY('+z+(step===1?32:47)+'deg) translateX('+drift+'2%)',opacity:1,offset:.46},
    {transform:'perspective(1550px) rotateY('+z+(step===1?76:94)+'deg) translateX('+drift+'4%)',opacity:.1,offset:1}
  ],{duration:step===1?420:500,easing:'cubic-bezier(.27,.59,.22,1)',fill:'forwards'});
  const during=flap;
  during.finished.then(()=>{if(flap===during){flap=null;copy.remove()}},()=>{});
}
function onlyScrollBook(force=false) {
  const r=book.getBoundingClientRect();
  if(force||r.top<6||r.top>innerHeight*.72)book.scrollIntoView({block:'start',behavior:'instant'});
}
function moveIndex(index,{animate=false,focus=false,scroll=false,forceRender=false}={}) {
  if(!Number.isInteger(index)||index<0||index>=folios.length)return;
  const before=bookStart(active),after=bookStart(index);
  const showing=leaves.querySelectorAll('[data-press-page-key]');
  const build=forceRender||after!==before||showing.length!==step||
    showing[0]?.dataset.pressPageKey!==folios[after].key||!leaves.dataset.ready;
  const direction=after>=before?'forward':'backward';
  const face=animate&&build&&after!==before?createFlap(direction):null;
  active=index;
  if(build){
    leaves.classList.toggle('press-is-single',step===1);
    leaves.replaceChildren(...folios.slice(after,after+step).map((_,k)=>buildPage(after+k)));
    leaves.dataset.ready='true';animateFlap(face,direction);
  }
  updateControls();
  scheduleDepth();
  if(scroll)onlyScrollBook(scroll==='force');
  if(focus)leaves.querySelector('[data-press-page-key="'+folios[active].key+'"] [data-page-heading]')?.focus({preventScroll:true});
  if(build)say.textContent=(step===1?'Полоса ':'Разворот ')+pager.querySelector('strong').textContent+': '+folios[after].title;
}
function userTurn(index,{focus=false,animate=true}={}) {
  if(index<0||index>=folios.length)return;
  const previous=bookStart(active), destination=bookStart(index);
  moveIndex(index,{animate,focus,scroll:true});
  if(previous!==destination) document.dispatchEvent(new CustomEvent('press:turn',{detail:{
    direction:destination>previous?'forward':'backward',duration:step===1?420:500,index,
    mode:step===1?'page':'spread',reducedMotion:lowMotion.matches
  }}));
  if(registry.has(folios[index].key)) {
    document.dispatchEvent(new CustomEvent('press:navigate-page',{detail:{page:folios[index].key,scroll:false}}));
  }
}
function nextIndex(delta) { return bookStart(active)+delta*step; }
tocList.replaceChildren(...folios.map((f,i)=>
  h('li',{},h('button',{type:'button','data-press-pick':f.key},
    h('span',{},onceWidth(i+1)),h('strong',{},f.title),h('small',{},f.summary)))));
tocOpen.addEventListener('click',()=>{tocReturn=document.activeElement;tocTo=null;toc.showModal();by('press-index-title').focus({preventScroll:true});
  if(toc.open)document.dispatchEvent(new CustomEvent('press:click',{detail:{action:'menu-open'}}))});
toc.querySelector('[data-press-close]').addEventListener('click',()=>toc.close());
toc.addEventListener('cancel',e=>{e.preventDefault();toc.close()});
toc.addEventListener('click',e=>{
  if(e.target===toc){const r=toc.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)toc.close();}
  const b=e.target.closest('[data-press-pick]');
  if(b){tocTo=atKey.get(b.dataset.pressPick);toc.close();}
});
toc.addEventListener('close',()=>{
  if(Number.isInteger(tocTo)){userTurn(tocTo,{focus:true});tocTo=null}
  else if(tocReturn?.isConnected)tocReturn.focus({preventScroll:true});
});
toc.addEventListener('keydown',e=>{
  if(e.key!=='Tab')return;
  const all=[...toc.querySelectorAll('button')], current=document.activeElement;
  if(current===by('press-index-title')||(e.shiftKey&&current===all[0])||(!e.shiftKey&&current===all.at(-1))){
    e.preventDefault();(e.shiftKey?all.at(-1):all[0]).focus();
  }
});
back.addEventListener('click',()=>userTurn(nextIndex(-1)));
next.addEventListener('click',()=>userTurn(nextIndex(1)));
more.addEventListener('click',()=>userTurn(nextIndex(1)>=folios.length?0:nextIndex(1),{focus:true}));
let cornerGrip=null, mutedCornerClickUntil=0;
function cornerTurn(){userTurn(nextIndex(1)>=folios.length?0:nextIndex(1),{focus:true});}
curl.addEventListener('click',e=>{
  if(e.detail&&performance.now()<mutedCornerClickUntil)return;
  cornerTurn();
});
curl.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return;
  cornerGrip={id:e.pointerId,x:e.clientX,y:e.clientY};
  curl.setPointerCapture?.(e.pointerId);
  curl.dataset.held='true';
});
function clearCorner(){cornerGrip=null;delete curl.dataset.held;}
curl.addEventListener('pointercancel',clearCorner);
curl.addEventListener('lostpointercapture',clearCorner);
curl.addEventListener('pointerup',e=>{
  const grip=cornerGrip;clearCorner();
  if(!grip||e.pointerId!==grip.id)return;
  if((grip.x-e.clientX)>=26 && Math.abs(e.clientY-grip.y)<110){
    mutedCornerClickUntil=performance.now()+550;cornerTurn();
  }
});

for(const jump of document.querySelectorAll('[data-press-projects]'))jump.addEventListener('click',e=>{
  if(e.button!==0||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
  e.preventDefault();userTurn(atKey.get('bookings'),{focus:true});
});
book.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.defaultPrevented)return;
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();
  userTurn(nextIndex(e.key==='ArrowRight'?1:-1),{focus:leaves.contains(e.target)});
});
binding.addEventListener('touchstart',e=>{
  const t=e.touches[0];gesture=e.touches.length===1&&!e.target.closest('button,a,video,input,select')
    ?{x:t.clientX,y:t.clientY,at:performance.now()}:null;
},{passive:true});
binding.addEventListener('touchcancel',()=>{gesture=null},{passive:true});
binding.addEventListener('touchend',e=>{
  const old=gesture;gesture=null;
  if(!old||e.touches.length||e.changedTouches.length!==1||performance.now()-old.at>840)return;
  const t=e.changedTouches[0],dx=t.clientX-old.x,dy=t.clientY-old.y;
  if(Math.abs(dx)>=65&&Math.abs(dx)>Math.abs(dy)*1.8)userTurn(nextIndex(dx<0?1:-1));
},{passive:true});
document.addEventListener('press:request-page',e=>{
  const v=e.detail||{}, i=atKey.get(v.page);
  if(i!==undefined)moveIndex(i,{focus:Boolean(v.focus),scroll:v.scroll?'force':false});
});
single.addEventListener('change',()=>{clearTurn();step=single.matches?1:2;moveIndex(active,{forceRender:true})});
lowMotion.addEventListener('change',()=>{if(lowMotion.matches)clearTurn();scheduleDepth()});
window.addEventListener('scroll',scheduleDepth,{passive:true});
window.addEventListener('resize',scheduleDepth,{passive:true});
document.querySelector('.press-toolbar').hidden=false;
by('press-bottom').hidden=false;
curl.hidden=false;
const soundButton=document.querySelector('[data-press-sound]');
if(soundButton){attachPressSound(soundButton);soundButton.hidden=false;}
// A click cue reflects a real accepted drill-in, not an arbitrary DOM click.
// This bridge leaves the router untouched and never accompanies Back/history.
let caseClickSerial=0;
document.addEventListener('press:click',e=>{if(e.detail?.action==='case-open')caseClickSerial++});
document.addEventListener('click',e=>{
  if(!e.isTrusted||e.button!==0||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
  const trigger=e.target.closest?.('[data-case-id],[data-ad-id]');
  if(!trigger||!trigger.closest('#paper-book,#press-case'))return;
  const dialog=by('press-case'), previous=dialog.open?by('press-case-title'):null;
  const serial=caseClickSerial;
  requestAnimationFrame(()=>{
    const opened=by('press-case-title');
    if(e.defaultPrevented&&dialog.open&&opened&&opened!==previous&&serial===caseClickSerial)
      document.dispatchEvent(new CustomEvent('press:click',{detail:{action:'case-open'}}));
  });
},true);
const initial=readEditionLocation(location.href);
moveIndex(atKey.get(initial.page)??0,{forceRender:true});
/* Preserve old deep-linked archive without changing its code or targets. */
const showArchive=()=>{if(location.hash.startsWith('#project/'))by('early-archive').open=true};
window.addEventListener('hashchange',showArchive);showArchive();
