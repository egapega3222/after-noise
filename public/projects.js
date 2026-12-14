const projects=[
['wishlist','ios','WishlistEA','iOS и веб · Личный проект','Общий список желаний для двоих. Сохраните товар и отметьте подарок так, чтобы получатель не увидел сюрприз.','#ffacbd'],
['pipeline','data','Поток','CRM','Управление сделками от первой заявки до оплаты.','#beadff'],
['stock','data','Резерв','Складской учёт','Контроль свободных остатков и дефицита на складе.','#bdff53'],
['pulse','data','Пульс','Аналитика','Продажи за неделю с разбивкой по дням и каналам.','#6ff6de'],
['booking','apps','Фаза','Детейлинг','Онлайн-запись с расчётом цены и времени работ.','#ffa564'],
['bot','apps','Рядом','Чат-бот','Заявка на вызов мастера глазами клиента и диспетчера.','#8bbdff'],
['apartments','apps','Квартал','Недвижимость','Сравнение квартир по площади, этажу и цене метра.','#f1c49f'],
['menu','apps','Пара дня','Меню кафе','Конструктор заказа с разделением счёта между гостями.','#ff9285'],
['event','apps','Зал','Афиша','Выбор мест и оформление билета на музыкальную лекцию.','#ffbb6e'],
['quote','apps','Бюро','Калькулятор','Смета на разработку сайта с учётом сроков и опций.','#6be5de']
];
const gallery=$('#gallery'), sheet=$('#case'), play=$('#play');
gallery.innerHTML=projects.map(([id,g,name,label,desc,color])=>`<article class="tile" data-group="${g}" style="--tone:${color}"><img width="220" height="220" src="${id}.webp" loading="lazy" alt=""><div class="summary"><span class="label">${label}</span><h3>${name}</h3><p>${desc}</p><a aria-label="Открыть проект ${name}" href="#project/${id}">${id==='wishlist'?'Открыть кейс iOS':'Попробовать демо'}</a></div></article>`).join('');
$$('[data-filter]').forEach(btn=>btn.onclick=()=>{
 const group=btn.dataset.filter;gallery.dataset.selection=group;
 $$('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
 $$('.tile').forEach(el=>el.hidden=group!=='all'&&el.dataset.group!==group);
});
let audio,fx=false;
function feedback(positive=false){
 if(!fx)return;
 try{
  navigator.vibrate?.(positive?18:8);
  const CTX=window.AudioContext||window.webkitAudioContext;
  audio=audio||new CTX();if(audio.state==='suspended')audio.resume();
  const t=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();
  osc.connect(gain);gain.connect(audio.destination);osc.frequency.value=positive?580:425;
  osc.frequency.exponentialRampToValueAtTime(positive?800:520,t+.06);
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.035,t+.008);gain.gain.exponentialRampToValueAtTime(.0001,t+.105);osc.start(t);osc.stop(t+.12)
 }catch{}
}
$('#fx').onclick=()=>{fx=!fx;$('#fx').textContent=fx?'Звук включён':'Звук выключен';$('#fx').setAttribute('aria-pressed',String(fx));feedback(true)};
const rub=n=>Math.round(n).toLocaleString('ru-RU')+' ₽';
const sum=a=>a.reduce((x,y)=>x+y,0);
const btn=(a,t,sel=false,disabled=false,extra='')=>`<button data-act="${a}" class="${sel?'sel':''}" ${disabled?'disabled':''} ${extra}>${t}</button>`;
const tabs=(a,ar,i)=>'<div class="switch">'+ar.map((v,k)=>btn(a+':'+k,v,k===i,false,'aria-pressed="'+(k===i)+'"')).join('')+'</div>';
const info=(a,b)=>'<div class="result" aria-live="polite"><span>'+a+'</span><strong>'+b+'</strong></div>';
const row=(a,b)=>'<div class="item"><div>'+a+'</div><div>'+b+'</div></div>';
const note=t=>'<p class="note">'+t+'</p>';
const step=(i,n,lo,hi,name)=>'<div class="step">'+btn('minus:'+i,'−',false,n<=lo,'aria-label="Уменьшить — '+name+'"')+'<b>'+n+'</b>'+btn('plus:'+i,'+',false,n>=hi,'aria-label="Увеличить — '+name+'"')+'</div>';
const title=t=>'<h4>'+t+'</h4>';
let active='',state={},currentCopy='';
const cases={
 wishlist(a,i,s){
  s.profile??=0;
  if(a==='profile')s.profile=i;
  if(a==='give')s.mark=!s.mark;
  if(a==='save')s.added=!s.added;
  const mine=s.profile===0;
  return title('Один подарок, два профиля')+tabs('profile',['Саша · даритель','Маша · получатель'],s.profile)+
  '<div class="wish">'+(mine?'<small>Список Маши</small>':'<small>Мой список</small>')+
  '<div class="giftobj"><span>01</span><div><strong>Альбом по дизайну</strong><small>2 490 ₽</small></div></div>'+
  (mine?btn('give',s.mark?'Снять секретную отметку':'Подарю я',true)+note(s.mark?'Отметку видит только Саша. Переключитесь на Машу.':'Отметьте подарок и проверьте, что увидит Маша.'):
  btn('save',s.added?'Убрать из списка':'Добавить ещё одно желание',true))+
  (s.added?'<div class="giftobj"><span>02</span><div><strong>Наушники</strong><small>5 490 ₽</small></div></div>':'')+'</div>'+
  (mine?'':note('Так выглядит список у получателя. Вернитесь в профиль Саши, чтобы сравнить.'))+
  info('Сумма желаний',rub(2490+(s.added?5490:0)));
 },
 pipeline(a,i,s){
  const deals=[['Проект кафе',126000],['Упаковка',78000],['Сайт студии',90000]], stages=['Заявка','В работе','Оплачено'];
  s.stages??=[0,1,0];s.undo??=[];
  if(a==='stage'){s.undo.push([...s.stages]);s.stages[i]=+arguments[3]}
  if(a==='back'&&s.undo.length)s.stages=s.undo.pop();
  let paid=sum(deals.map((r,j)=>s.stages[j]===2?r[1]:0));
  return title('Измените этап сделки')+deals.map(([n,v],j)=>row('<b>'+n+'</b><small>'+rub(v)+'</small>','<select aria-label="'+n+'" data-select="'+j+'">'+stages.map((t,k)=>'<option value="'+k+'" '+(k===s.stages[j]?'selected':'')+'>'+t+'</option>').join('')+'</select>')).join('')+
  info('Открыто на '+rub(sum(deals.map(r=>r[1]))-paid),'Оплачено '+rub(paid))+btn('back','Отменить действие',false,!s.undo.length)
 },
 stock(a,i,s){
  const inv=[['Лампа «Луч»',14,4],['Кружка «Волна»',8,3],['Ваза «Берег»',6,2]];
  s.r??=[5,6,6];if(a==='plus'||a==='minus')s.r[i]=Math.max(0,Math.min(inv[i][1],s.r[i]+(a==='plus'?1:-1)));
  if(a==='view')s.view=i;
  const items=inv.map(([name,total,limit],j)=>{
   const available=total-s.r[j],low=available<=limit;
   if(s.view&&!low)return '';
   return row('<b>'+name+'</b><small class="'+(low?'alert':'')+'">Свободно '+available+' из '+total+' · минимум '+limit+'</small>',step(j,s.r[j],0,total,name))
  }).join('');
  return title('Сколько единиц оставить в резерве?')+tabs('view',['Все товары','Дефицит'],s.view||0)+(items||note('Все позиции выше минимального остатка.'))+info('В резерве '+sum(s.r),'Свободно '+(sum(inv.map(v=>v[1]))-sum(s.r)))+note('Фильтр показывает товары, у которых свободный остаток не превышает минимум.')
 },
 pulse(a,i,s){
  const sales=[[14,19,8,22,25,30,19],[7,4,9,10,8,12,16]],orders=[[5,6,3,7,9,9,5],[2,1,4,3,2,4,5]];
  if(a==='channel')s.channel=i;if(a==='day')s.day=i;
  const series=d=>s.channel?d[s.channel-1]:d[0].map((n,j)=>n+d[1][j]);
  const v=series(sales),count=series(orders),day=s.day??5;
  return title('Выручка за неделю')+tabs('channel',['Все','Сайт','Чат'],s.channel||0)+info('За 7 дней',rub(sum(v)*1000))+
  '<div class="chart">'+v.map((n,j)=>btn('day:'+j,'<small>'+n+'</small><i style="height:'+Math.round(n/Math.max(...v)*112)+'px"></i>'+['Пн','Вт','Ср','Чт','Пт','Сб','Вс'][j],j===day)).join('')+'</div>'+
  note('Суммы в тысячах рублей. Нажмите на столбец для детализации.')+info(['Пн','Вт','Ср','Чт','Пт','Сб','Вс'][day]+' · заказов '+count[day]+' на '+rub(v[day]*1000),'Средний чек '+rub(v[day]*1000/count[day]))
 },
 booking(a,i,s){
  const opt=[['Уход за кузовом',3200,90],['Чистка салона',5400,150],['Комплекс',7800,240]],slots=[9,11,13,15,17];
  s.pack??=0;s.start??=0;
  if(a==='pack')s.pack=i;
  if(a==='slot')s.start=i;
  s.done=a==='book';
  const [n,price,len]=opt[s.pack];
  const free=t=>(t*60+len<=13*60||t>=16)&&t*60+len<=21*60;
  if(!free(slots[s.start]))s.start=slots.findIndex(free);
  const end=slots[s.start]*60+len;
  const when=slots[s.start]+':00 – '+Math.floor(end/60)+':'+String(end%60).padStart(2,'0');
  if(s.done)return title('Тестовая запись готова')+info('Завтра · '+when,rub(price))+note(n+'. Данные остались в демо. В студию ничего не отправлено.')+btn('edit','Изменить')
  return title('Выберите услугу')+tabs('pack',opt.map(x=>x[0]),s.pack)+title('Завтра · свободное время')+'<div class="switch">'+slots.map((t,j)=>btn('slot:'+j,t+':00',j===s.start,!free(t))).join('')+'</div>'+info(when+' · '+len+' мин',rub(price))+btn('book','Подтвердить в демо',true)+note('С 13:00 до 16:00 студия занята. Учтена длительность услуги.')
 },
 bot(a,i,s){
  const jobs=['Замена смесителя','Монтаж светильника','Установка полки'],times=['Утро','День','Вечер'];
  if(a==='job')s.job=i;if(a==='time')s.time=i;if(a==='send')s.sent=true;if(a==='role')s.role=i;if(a==='take')s.taken=true;
  const msg='<div class="bubble">Здравствуйте! Чем помочь?</div>';
  if(!s.sent)return title('Заявка мастеру')+msg+tabs('job',jobs,s.job)+(s.job==null?'':'<div class="bubble">Когда удобно?</div>'+tabs('time',times,s.time)+btn('send','Создать тестовую заявку',true,s.time==null));
  return title('Заявка № 104')+tabs('role',['Клиент','Диспетчер'],s.role||0)+info(jobs[s.job],times[s.time])+
  (s.role?btn('take',s.taken?'Мастер назначен':'Назначить мастера',true,s.taken)+note('Перейдите на экран клиента и проверьте статус.'):'<div class="bubble">'+(s.taken?'Мастер назначен. Время подтверждено.':'Заявка отправлена. Откройте вкладку диспетчера, чтобы назначить мастера.')+'</div>')
 },
 apartments(a,i,s){
  const flats=[['Студия',29,7,7900000],['Однокомнатная',41,5,10600000],['Двухкомнатная',62,9,14800000]];
  s.ids??=[0,1];if(a==='flat')s.ids=s.ids.includes(i)?s.ids.filter(v=>v!==i):[...s.ids,i].slice(-2);
  return title('Сравнить две квартиры')+note('Выбор третьей квартиры заменит первую.')+'<div class="switch">'+flats.map((x,j)=>btn('flat:'+j,x[1]+' м²',s.ids.includes(j),false,'aria-pressed="'+s.ids.includes(j)+'"')).join('')+'</div>'+
  s.ids.map(j=>{let [n,area,f,p]=flats[j];return row('<b>'+n+'</b><small>'+area+' м² · '+f+' этаж</small>',rub(p)+'<small>'+rub(p/area)+' за м²</small>')}).join('')+
  (s.ids.length===2?info('Разница в цене',rub(Math.abs(flats[s.ids[1]][3]-flats[s.ids[0]][3]))):note('Для расчёта выберите две квартиры.'))
 },
 menu(a,i,s){
  const food=[['Буррата с томатами',590],['Бриошь с лососем',640],['Ягодный лимонад',270]];
  s.qty??=[1,0,1,2];if(a==='plus'||a==='minus')s.qty[i]=Math.min(i===3?8:20,Math.max(i===3?1:0,s.qty[i]+(a==='plus'?1:-1)));
  const total=sum(food.map((r,j)=>r[1]*s.qty[j])),people=s.qty[3],base=Math.floor(total/people),extra=total%people;
  return title('Соберите заказ')+food.map(([n,p],j)=>row('<b>'+n+'</b><small>'+rub(p)+'</small>',step(j,s.qty[j],0,20,n))).join('')+row('Гостей',step(3,people,1,8,'Гости'))+info('Сумма заказа',rub(total))+
  note(!total?'Корзина пуста. Добавьте блюдо.':extra?'По гостям — '+extra+' × '+rub(base+1)+' и '+(people-extra)+' × '+rub(base):'С каждого гостя по '+rub(base))
 },
 event(a,i,s){
  s.ids??=[];const used=[1,2,11,16,19,23],seat=n=>['А','Б','В','Г'][Math.floor(n/6)]+(n%6+1);
  if(a==='seat'&&!used.includes(i))s.ids=s.ids.includes(i)?s.ids.filter(n=>n!==i):[...s.ids,i];
  const total=sum(s.ids.map(n=>n<12?1800:1200));
  if(a==='get')return title('Тестовый билет · Зал')+'<div class="ticket"><small>18 сентября 2027 · Музыкальная лекция</small><h3>Как звучит город?</h3>Места '+s.ids.map(seat).join(', ')+'<hr>'+rub(total)+' · Для демонстрации</div>'+btn('edit','Изменить выбор');
  return title('Выберите места')+'<div class="stage">Сцена</div><div class="seats">'+Array.from({length:24},(_,j)=>btn('seat:'+j,seat(j),s.ids.includes(j),used.includes(j))).join('')+'</div>'+note('Ряды А и Б — 1 800 ₽, В и Г — 1 200 ₽. Затемнённые места заняты.')+info('Выбрано мест — '+s.ids.length,rub(total))+btn('get','Получить демобилет',true,!s.ids.length)
 },
 quote(a,i,s){
  const formats=[['Лендинг',32000,8],['Каталог',68000,16],['Магазин',118000,26]],opts=[['Аналитика',7000,2],['Интеграция CRM',16000,4],['Второй язык',12000,3]];
  s.chosen??=[];if(a==='base')s.base=i;if(a==='extra')s.chosen=s.chosen.includes(i)?s.chosen.filter(v=>v!==i):[...s.chosen,i];
  const list=[formats[s.base||0],...s.chosen.map(n=>opts[n])],output=rub(sum(list.map(r=>r[1])))+' · '+sum(list.map(r=>r[2]))+' раб. дн.';
  currentCopy=list.map(r=>r[0]+' — '+rub(r[1])).join('\n')+'\nИтого — '+output;
  return title('Смета на сайт')+tabs('base',formats.map(x=>x[0]),s.base||0)+row('Базовая стоимость',rub(list[0][1]))+opts.map(([name,p,d],j)=>row(name+'<small>+'+d+' раб. дн.</small>',btn('extra:'+j,(s.chosen.includes(j)?'Выбрано · ':'+ ')+rub(p),s.chosen.includes(j)))).join('')+info('Итого',output)+btn('copy','Скопировать смету',true)+'<div id="copyMessage" role="status"></div>'
 }
};
const doc=`<section class="docs"><h4>Как устроен WishlistEA</h4>
<p>Приложение для iPhone и веба помогает двоим выбирать подарки. У каждого есть список желаний. Один человек добавляет нужную вещь, другой видит её и может втайне отметить, что подарит.</p>
<details open><summary>Как добавить товар</summary><p>В Safari откройте страницу товара и выберите «Поделиться», затем WishList EA. Расширение считывает название, цену, размеры и фотографии из открытой карточки. В веб-версии можно вставить ссылку или снимок экрана. Перед сохранением проверьте цену и вариант товара.</p></details>
<details><summary>Размеры, события и подарки</summary><p>Можно подобрать размер по бренду, следить за ценой и напоминать о желании. Календарь помогает подготовиться к праздникам, а дневник хранит уже вручённые подарки.</p></details>
<details><summary>Что внутри iOS и веб-версии</summary><p>Интерфейс iOS использует SwiftUI. Встроенный браузер работает через WKWebView, виджет — через WidgetKit. Уведомления о действиях поддерживают Core Haptics. Для браузеров на компьютере есть расширение и импорт снимков экрана из буфера обмена.</p></details>
<small>Описание по README проекта на GitHub. Репозиторий закрыт. Веб-версия на Vercel требует PIN владельца. Тестовый сценарий выше работает без входа.</small>
<a class="full" href="https://wishlist-egor-alina.vercel.app/" target="_blank" rel="noopener noreferrer">Открыть веб-версию на Vercel</a></section>`;
function draw(a,i,v){
 const focused=document.activeElement, key=focused?.dataset?.act,select=focused?.dataset?.select;
 play.innerHTML=cases[active](a,i,state,v);
 if(key||select!=null){const next=Array.from(play.querySelectorAll('button,select')).find(e=>key?e.dataset.act===key:e.dataset.select===select);if(next&&!next.disabled)next.focus({preventScroll:true})}
}
play.addEventListener('change',e=>{if(e.target.matches('select')){draw('stage',+e.target.dataset.select,e.target.value);feedback()}});
play.addEventListener('click',async e=>{
 const b=e.target.closest('button[data-act]');if(!b)return;
 const [a,k]=b.dataset.act.split(':');feedback(['get','book','send','give','copy','take'].includes(a));
 if(a==='copy'){const box=$('#copyMessage');try{await navigator.clipboard.writeText(currentCopy);box.textContent='Смета скопирована'}catch{const area=document.createElement('textarea');area.value=currentCopy;area.readOnly=true;box.replaceChildren(area);area.select()}return}
 draw(a,+k)
});
function loadCase(){
 const id=location.hash.split('#project/')[1], item=projects.find(p=>p[0]===id);
 if(!item){if(sheet.open)sheet.close();return}
 if(modal.open)modal.close();
 active=id;state={};
 const [,,name,label,desc,color]=item;
 sheet.style.setProperty('--tone',color);
 $('#caseHero').innerHTML=`<img alt="" src="${id}.webp"><div><small>${label}</small><h3 id="caseTitle">${name}</h3><p>${desc}</p></div>`;
 $('#detail').innerHTML=note('Демо на вымышленных данных. Изменения действуют до закрытия проекта.')+(id==='wishlist'?doc:'<a class="full" target="_blank" rel="noopener" href="https://egor-kharitonov-portfolio.vercel.app/demos/'+id+'/">Открыть полную версию</a>');
 draw();if(!sheet.open)sheet.showModal();sheet.scrollTop=0;feedback();
}
function dismiss(){sheet.close();history.replaceState(null,'',location.pathname+location.search+'#work');if($('#work').getBoundingClientRect().top>innerHeight)$('#work').scrollIntoView()}
$('#restart').onclick=()=>{state={};draw();feedback()};
$('#dismiss').onclick=dismiss;sheet.oncancel=e=>{e.preventDefault();dismiss()};
sheet.onclick=e=>{const r=sheet.getBoundingClientRect();if(e.target===sheet&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dismiss()};
window.addEventListener('hashchange',loadCase);loadCase();
