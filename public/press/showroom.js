import {CASES,editionHref} from './case-catalog.js';
import {brief,cover} from './portfolio-data.js';
const filters=document.querySelector('.project-filters'), grid=document.querySelector('.project-grid');
for (const [k,name] of Object.entries({site:'Сайты',microservice:'Сервисы',bot:'Боты',miniapp:'Приложения'})){
  const btn=document.createElement('button');
  btn.textContent=name;btn.type='button';
  btn.onclick=()=>{
    for(const item of filters.children)item.setAttribute('aria-pressed',String(item===btn));
    grid.replaceChildren(...CASES.filter(c=>c.kind===k).map(c=>{
      const a=document.createElement('a');
      a.href=editionHref({caseId:c.id,page:c.page});a.dataset.caseId=c.id;
      a.setAttribute('aria-haspopup','dialog');
      const img=document.createElement('img');img.src=cover(c);img.alt='';img.loading='lazy';
      const h=document.createElement('h3');h.textContent=c.title;
      const p=document.createElement('p');p.textContent=brief(c)[1];
      a.append(img,h,p);return a;
    }));
  };
  filters.append(btn);
}
filters.firstElementChild.click();
