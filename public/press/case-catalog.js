import { EDITION } from './edition-data.js';

export const {issue:ISSUE,pages:PAGES,cases:CASES,articles:ARTICLES,ads:ADS}=EDITION;
const findFor=(entries,field='id')=>new Map(entries.map(x=>[x[field],x]));
const pageByKey=findFor(PAGES,'key'), caseById=findFor(CASES), caseBySlug=findFor(CASES,'slug');
const articleById=findFor(ARTICLES), adById=findFor(ADS);
export const getPage=key=>pageByKey.get(key)||null;
export const getCase=id=>caseById.get(id)||caseBySlug.get(id)||null;
export const getArticle=id=>articleById.get(id)||null;
export const getAd=id=>adById.get(id)||null;
export const DEFAULT_PAGE='front';
const OWN=['edition','case','article','ad','edition-case'];
const viewFor=(page,kind=null,id=null)=>Object.freeze({page,kind,id});
const articlePage=a=>a.page;
const casePage=(c,preferred)=>preferred===c.page||ADS.some(a=>a.page===preferred&&a.caseId===c.id)?preferred:c.page;

const has=(search,key)=>search.has(key)&&search.getAll(key).length===1;
export function readEditionLocation(input=globalThis.location?.href) {
  let link;
  try { link=new URL(input,'https://local.invalid/'); } catch { return viewFor(null); }
  if(link.hash.startsWith('#project/'))return viewFor(null); // Reserved for the earlier portfolio archive.
  const sp=link.searchParams;
  const page=has(sp,'edition')?getPage(sp.get('edition'))?.key:null;
  const fields=['case','article','ad','edition-case'].filter(k=>sp.has(k));
  if(fields.length!==1||!has(sp,fields[0]))return viewFor(page||null);
  const k=fields[0],value=sp.get(k);
  if(k==='case'||k==='edition-case') {
    const c=getCase(value);
    if(c)return viewFor(casePage(c,page),'case',c.id);
  } else if(k==='article'&&getArticle(value))return viewFor(articlePage(getArticle(value)),'article',value);
  else if(k==='ad'&&getAd(value))return viewFor(getAd(value).page,'ad',value);
  return viewFor(page||null);
}
export function normalizeEditionTarget(input) {
  const page=getPage(input?.page)?.key;
  const c=getCase(input?.caseId ?? (input?.kind==='case'?input.id:null));
  if(c)return viewFor(casePage(c,page),'case',c.id);
  const article=getArticle(input?.articleId ?? (input?.kind==='article'?input.id:null));
  if(article)return viewFor(articlePage(article),'article',article.id);
  const ad=getAd(input?.adId ?? (input?.kind==='ad'?input.id:null));
  if(ad)return viewFor(ad.page,'ad',ad.id);
  return viewFor(page||DEFAULT_PAGE);
}
export function editionHref(input,{base=globalThis.location?.href}={}) {
  const u=new URL(base||'https://local.invalid/');
  OWN.forEach(k=>u.searchParams.delete(k));
  const target=normalizeEditionTarget(input);
  u.searchParams.set('edition',target.page);
  if(target.kind)u.searchParams.set(target.kind,target.kind==='case'?getCase(target.id).slug:target.id);
  u.hash='work';
  return u.pathname+u.search+u.hash;
}

// Fixed reviewed destinations. The asset manifest, editors and query URL cannot change these targets.
// Verified Vercel protected previews: #18 (/, /demo/, /output/ 200 in authorized inspection) and #20.
const LAUNCHES=Object.freeze({
  '18':Object.freeze({href:'https://eh-lab-18-9es5z9ts1-egapega.vercel.app/',access:'protected-preview'}),
  '20':Object.freeze({href:'https://eh-lab-20-b1i2n6wmw-egapega.vercel.app/',access:'protected-preview'})
});
const mediaPath=(id,src,legacy)=>{
  if(typeof src!=='string')return null;
  if(src===legacy)return src;
  const start='press/media/'+id+'/';
  return src.startsWith(start)&&/^[a-z0-9][a-z0-9_-]{0,80}\.(?:webp|avif|png|jpg|jpeg)$/.test(src.slice(start.length))?src:null;
};
const dim=x=>Number.isSafeInteger(x)&&x>=32&&x<=6000?x:null;
function image(id,raw,which) {
  if(!raw||typeof raw!=='object')return null;
  const legacy='media/'+id+'/'+(which==='cover'?'poster':'preview')+'.webp';
  const src=mediaPath(id,raw.src,legacy);
  const width=dim(raw.width),height=dim(raw.height);
  if(!src||!width||!height||typeof raw.alt!=='string'||!raw.alt.trim())return null;
  let candidates=Array.isArray(raw.variants)?raw.variants:[];
  if(!candidates.length&&typeof raw.srcset==='string')candidates=raw.srcset.split(',').map(part=>{
    const m=part.trim().match(/^(\S+) ([1-9]\d{1,3})w$/);
    return m?{src:m[1],width:Number(m[2])}:{};
  });
  const checked=[...new Map(candidates.slice(0,8).map(v=>({src:mediaPath(id,v?.src,legacy),width:dim(v?.width)}))
    .filter(x=>x.src&&x.width).map(x=>[x.width,x])).values()].sort((a,b)=>a.width-b.width);
  return Object.freeze({src,alt:raw.alt.trim().slice(0,320),width,height,srcset:checked.map(x=>x.src+' '+x.width+'w').join(', '),
    credit:typeof raw.credit==='string'?raw.credit.slice(0,300):null});
}
export function resolveCaseMaterials(inputId,raw) {
  const c=getCase(inputId);
  if(!c)return null;
  const launch=Object.hasOwn(LAUNCHES,c.id)?LAUNCHES[c.id]:null;
  const sources=raw?.version===4&&raw.cases&&Object.hasOwn(raw.cases,c.id)?raw.cases[c.id]:null;
  return Object.freeze({
    caseId:c.id,availability:launch?'protected-preview':c.localVerified?'verified-local':'not-confirmed',
    launch,review:null,
    cover:image(c.id,sources?.cover,'cover'),proof:image(c.id,sources?.proof,'proof')
  });
}
