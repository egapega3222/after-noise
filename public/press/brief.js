import {getCase} from './case-catalog.js';
import {cover} from './portfolio-data.js';
const $=id=>document.getElementById(id);
const dialog=$('brief'),form=$('request-form'),goal=$('goal'),link=$('to-tg'),ref=$('reference');
const services={site:'Сайт',microservice:'Сервис',bot:'Бот',miniapp:'Приложение'};
const drafts=new Map();
let project=null,stage=1,key='';
function choices(id,items){
 for(const [n,value] of items.entries()){
   const label=document.createElement('label'),input=document.createElement('input'),span=document.createElement('span');
   input.type='radio';input.name=id;input.value=value;input.required=true;
   span.textContent=value;label.append(input,span);$(id).append(label);
 }
}
choices('kinds',[...Object.values(services),'Автоматизация','Нужен совет']);
choices('budgets',['До 50 000 ₽','50–100 тыс. ₽','100–250 тыс. ₽','От 250 тыс. ₽','Нужна оценка']);
choices('timing',['За 2 недели','За месяц','За 2–3 месяца','Срок гибкий']);
function refresh(){
 const values=new FormData(form);
 const lines=['Егор, привет! Хочу обсудить проект.', '', 'Что нужно: '+values.get('kinds')+'.'];
 if(project)lines.push('Пример из портфолио: «'+project.title+'».');
 lines.push('Задача: '+goal.value.trim(),'Бюджет: '+values.get('budgets')+'.','Запуск: '+values.get('timing')+'.');
 const message=lines.join('\n');
 $('message-text').textContent=message;
 $('length').textContent=goal.value.length+' / 320';
 $('copy-brief').textContent='Скопировать текст';
 link.href='https://t.me/egapega3?text='+encodeURIComponent(message);
}
function show(step){
 stage=step;
 $('brief-first').hidden=step!==1;$('brief-second').hidden=step!==2;
 $('brief-title').textContent=step===1?'Что будем делать?':'Бюджет и сроки';
 $('brief-count').textContent='0'+step+' / 02';
 $('message-preview').open=false;
 refresh();dialog.scrollTop=0;
 if(dialog.open)$('brief-title').focus({preventScroll:true});
}
function open(source){
 if(dialog.open)return;
 key=source||'general';
 project=getCase(source);
 const draft=drafts.get(key);
 if(draft?.removed)project=null;
 form.reset();goal.setCustomValidity('');
 goal.value=draft?.goal||'';
 form.elements.kinds.value=draft?.kinds||services[project?.kind]||'';
 form.elements.budgets.value=draft?.budgets||'Нужна оценка';
 form.elements.timing.value=draft?.timing||'Срок гибкий';
 ref.hidden=!project;
 if(project){
   ref.querySelector('img').src=cover(project);
   ref.querySelector('strong').textContent=project.title;
 }
 show(1);dialog.showModal();$('brief-title').focus({preventScroll:true});
}
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-brief]');
 if(button){e.preventDefault();open(button.dataset.brief);}
});
dialog.addEventListener('close',()=>{
 drafts.set(key,{...Object.fromEntries(new FormData(form)),removed:!project});
});
dialog.querySelector('.brief-close').onclick=()=>dialog.close();
dialog.onclick=e=>{
 if(e.target!==dialog)return;
 const b=dialog.getBoundingClientRect();
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();
};
ref.querySelector('button').onclick=()=>{project=null;ref.hidden=true;refresh()};
form.addEventListener('input',()=>{goal.setCustomValidity('');refresh()});
form.onsubmit=e=>{
 e.preventDefault();
 if(stage!==1)return;
 if(!goal.value.trim()){goal.setCustomValidity('Расскажите немного о задаче.');goal.reportValidity();return;}
 show(2);
};
$('go-back').onclick=()=>show(1);
$('copy-brief').onclick=async e=>{
 const el=$('message-text'),btn=e.currentTarget;
 try{await navigator.clipboard.writeText(el.textContent);btn.textContent='Текст скопирован'}
 catch{const range=document.createRange();range.selectNodeContents(el);const sel=getSelection();sel.removeAllRanges();sel.addRange(range);btn.textContent='Выделено для копирования'}
};
