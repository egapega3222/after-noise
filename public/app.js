const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s);
const clock=new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',hour:'2-digit',minute:'2-digit'});
function tick(){$('time').textContent=clock.format(new Date())}
tick();setInterval(tick,15000);
const menu=$('#menu'),nav=$('nav'),modal=$('dialog');
function toggle(open){nav.classList.toggle('open',open);menu.setAttribute('aria-label',open?'Закрыть меню':'Меню');menu.setAttribute('aria-expanded',String(open))}
matchMedia('(max-width: 980px)').addEventListener('change',()=>toggle(false));
menu.onclick=()=>toggle(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus()}});
$$('[data-cv]').forEach(el=>el.onclick=()=>modal.showModal());
$('.close').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}};
const badge=$('.badge');
badge.onclick=()=>{
 const rev=badge.getAttribute('aria-pressed')!=='true';
 badge.setAttribute('aria-pressed',String(rev));
 badge.setAttribute('aria-label',rev?'Показать лицевую сторону визитки':'Перевернуть визитку и показать QR-код Telegram');
};
const cord=$('.cord');
if(matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches){
 cord.onpointermove=e=>{const r=cord.getBoundingClientRect(); cord.style.setProperty('--tilt',((e.clientX-r.left)/r.width-.5)*5+'deg');cord.style.setProperty('--nod',((e.clientY-r.top)/r.height-.5)*-4+'deg')};
 cord.onpointerleave=()=>{cord.style.removeProperty('--tilt');cord.style.removeProperty('--nod')};
}
