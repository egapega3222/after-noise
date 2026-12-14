import {brief,address} from './portfolio-data.js';
import {editionHref,getAd,getArticle,getCase} from './case-catalog.js';

const make=(tag,attrs,...children)=>{
 const el=document.createElement(tag);
 for(const [k,v] of Object.entries(attrs||{}))if(v!==null&&v!==undefined)el.setAttribute(k,String(v));
 for(const x of children.flat())if(x!==null&&x!==undefined)el.append(x);
 return el;
};
const kind={site:'Сайт',microservice:'Микросервис',bot:'Бот',miniapp:'Приложение'};
const dates=new Intl.DateTimeFormat('ru-RU',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'});
function toCaseLink(c,page,label){
  return make('a',{href:editionHref({page,caseId:c.id}),'data-case-id':c.id,'aria-haspopup':'dialog',class:'press-case-related'},label);
}
function sourceLink(article) {
 if(!article.sourceUrl||!article.sourceLabel)return null;
 try{
  const u=new URL(article.sourceUrl);
  const known=['www.postgresql.org','developer.chrome.com','www.shopify.com','developers.cloudflare.com','wordpress.org'];
  if(u.protocol!=='https:'||u.port||u.username||u.password||!known.includes(u.hostname))return null;
  return make('p',{class:'press-case-source'},'Источник: ',
    make('a',{href:article.sourceUrl,target:'_blank',rel:'noopener noreferrer'},article.sourceLabel));
 }catch{return null;}
}
function timeOf(item) {
  if(typeof item.date!=='string'||!/^\d{4}-\d\d-\d\d$/.test(item.date))return null;
  const tick=Date.parse(item.date);
  if(!Number.isFinite(tick))return null;
  return make('time',{datetime:item.date},item.dateLabel||dates.format(tick));
}
function title(id,text) {
  return make('h2',{id,class:'press-case-title',tabindex:'-1'},text);
}
export function renderContent(body,target,{titleId='press-case-title'}={}) {
 let h;
 const dialog=body.closest('dialog');
 dialog.classList.toggle('showroom',target.kind!=='article');
 dialog.querySelector('.press-dialogbar span').textContent=target.kind==='article'?'После шума  /  Статья':'Егор Харитонов  /  Портфолио';
 if(target.kind==='article'){
   const a=getArticle(target.id);
   if(!a)return null;
   h=title(titleId,a.headline);
   body.replaceChildren(make('p',{class:'press-case-kicker'},a.rubric),h,
     timeOf(a)||make('span',{hidden:''}),
     ...(a.deck?[make('p',{class:'press-case-lead'},a.deck)]:[]),
     ...a.paragraphs.map(p=>make('p',{},p)));
   const source=sourceLink(a);
   if(source)body.append(source);
   const related=getCase(a.relatedCaseId);
   if(related)body.append(toCaseLink(related,related.page,'Читать кейс «'+related.title+'»'));
 }else{
   const c=getCase(target.kind==='ad'?getAd(target.id)?.caseId:target.id);
   if(!c)return null;
   const [line,task,how,result]=brief(c),url=address(c);
   h=title(titleId,c.title);
   const pic=make('img',{src:(location.hostname.endsWith('.chatgpt.site')?'https://egor-kharitonov-cv.vercel.app/':'')+'press/home/'+c.id+'.webp',alt:'Главный экран проекта «'+c.title+'»',fetchpriority:'high'});
   const label=make('span',{},'Главная страница');
   pic.addEventListener('error',()=>{pic.src='press/media/cases/'+c.id+'.webp';label.textContent='Экран проекта';pic.alt='Интерфейс проекта «'+c.title+'»'},{once:true});
   const external={target:'_blank',rel:'noopener noreferrer'};
   const preview=make('a',{class:'show-preview',href:url,...external,'aria-label':'Открыть полный сайт «'+c.title+'»'},
     make('div',{class:'show-browser'},label,make('span',{},new URL(url).hostname)),pic);
   const content=make('div',{class:'show-intro'},make('p',{class:'show-category'},task),h,make('p',{class:'show-how'},how));
   const more=make('div',{class:'show-more'},make('h3',{},'Что в итоге'),make('p',{},result),
     make('small',{},(c.kind==='bot'?'Веб-демо бота':c.kind==='miniapp'?'Веб-версия':'Демопроект')+' · Тестовые данные. Изменения могут сброситься.'),
     make('button',{type:'button','data-case-close':'',class:'to-paper'},'Вернуться к газете'));
   const cta=make('button',{class:'enquire',type:'button','data-brief':c.id},'Обсудить проект');
   const launch=make('a',{class:'launch',href:url,...external},'Открыть полный сайт');
   body.replaceChildren(content,preview,make('div',{class:'show-buttons'},launch,cta),more);
 }
 return {heading:h,dispose:()=>{}};
}
