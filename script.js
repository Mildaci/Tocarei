// Tocarei — agenda pessoal e armazenamento local.
const $ = id => document.getElementById(id);
const money = n => Number(n).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const pad = n => String(n).padStart(2,'0');
const dateKey = d => d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse = s => new Date(s+'T12:00:00');
const today = dateKey(new Date());
const escapeHTML = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const statusClass = s => ({Confirmado:'green',Pendente:'yellow',Cancelado:'red','Concluído':'done'}[s]||'');
// Começa sem eventos; remove exclusivamente os exemplos das versões anteriores.
let events=[];
try {
 const stored=JSON.parse(localStorage.getItem('palcoagenda.events.v1')||'[]');
 if(Array.isArray(stored)) events=stored.filter(e=>!/^demo[0-3]$/.test(e.id));
 localStorage.setItem('palcoagenda.events.v1',JSON.stringify(events));
} catch {}
let selected=today, viewed=parse(selected), mode='calendar';
function save(){localStorage.setItem('palcoagenda.events.v1',JSON.stringify(events));}
function sorted(list){return [...list].sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));}
function monthEvents(){return sorted(events.filter(e=>e.date.slice(0,7)===dateKey(viewed).slice(0,7)));}
function badge(e){return '<span class="badge '+statusClass(e.status)+'">'+escapeHTML(e.status)+'</span>';}
function row(e){const d=parse(e.date);return '<button class="event-row" data-event="'+escapeHTML(e.id)+'"><span class="date-badge"><strong>'+d.getDate()+'</strong><small>'+d.toLocaleDateString('pt-BR',{month:'short'}).replace('.','')+'</small></span><span class="event-info"><b>'+escapeHTML(e.name)+'</b><small>'+escapeHTML(e.venue)+' · '+e.start+' às '+e.end+'</small></span>'+badge(e)+'</button>';}
function render(){
 const monthly=monthEvents(), active=monthly.filter(e=>e.status!=='Cancelado');
 $('total').textContent=active.length;
 $('confirmed').textContent=active.filter(e=>e.status==='Confirmado').length;
 $('pending').textContent=active.filter(e=>e.status==='Pendente').length;
 $('revenue').textContent=money(active.reduce((sum,e)=>sum+Number(e.value),0));
 const month=viewed.toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
 $('month').textContent=$('listMonth').textContent=month;
 const first=new Date(viewed.getFullYear(),viewed.getMonth(),1);
 const last=new Date(viewed.getFullYear(),viewed.getMonth()+1,0).getDate();
 $('calendar').innerHTML='<span></span>'.repeat(first.getDay())+Array.from({length:last},(_,i)=>{
 const key=dateKey(new Date(viewed.getFullYear(),viewed.getMonth(),i+1));
 const colors=[...new Set(monthly.filter(e=>e.date===key).map(e=>statusClass(e.status)))];
 return '<button class="day '+(key===selected?'selected ':'')+(key===today?'today':'')+'" data-date="'+key+'" aria-pressed="'+(key===selected)+'" aria-label="'+key+'">'+(i+1)+'<span class="dots">'+colors.map(c=>'<span class="dot '+c+'"></span>').join('')+'</span></button>';
 }).join('');
 $('calendarPanel').hidden=mode!=='calendar';$('listPanel').hidden=mode!=='list';
 $('calendarTab').classList.toggle('active',mode==='calendar');$('listTab').classList.toggle('active',mode==='list');
 $('selectionTitle').textContent=mode==='calendar'?'Apresentações de '+parse(selected).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}):'Apresentações do mês';
 const filter=$('filter').value;
 const list=monthly.filter(e=>(mode==='list'||e.date===selected)&&(!filter||e.status===filter));
 $('selectedEvents').innerHTML=list.map(row).join('')||'<div class="empty">Nenhuma apresentação encontrada.</div>';
 const future=sorted(events.filter(e=>e.date+'T'+e.start>=dateKey(new Date())+'T'+pad(new Date().getHours())+':'+pad(new Date().getMinutes())&&['Confirmado','Pendente'].includes(e.status)));
 const next=future[0];
 $('nextEvent').innerHTML=next?'<div class="event-feature">'+row(next)+'<div class="feature-footer"><b>'+money(next.value)+'</b><button data-event="'+next.id+'">Ver detalhes ›</button></div></div>':'<div class="empty empty-next">'+icon('calendar')+'<strong>Sua agenda está livre</strong><span>Cadastre sua próxima apresentação para começar.</span><button class="primary" id="firstEvent">+ Nova apresentação</button></div>';
 if($('firstEvent'))$('firstEvent').onclick=()=>form();
 $('upcoming').innerHTML=future.slice(1,5).map(row).join('')||'<div class="empty">Sem outros compromissos.</div>';
}
function move(n){viewed=new Date(viewed.getFullYear(),viewed.getMonth()+n,1,12);selected=dateKey(viewed);render();}
function modal(title,html){$('modal').classList.remove('detail-modal');$('detailMore')?.remove();$('detailMenu')?.remove();$('close').textContent='×';$('close').setAttribute('aria-label','Fechar');$('modalTitle').textContent=title;$('modalBody').innerHTML=html;if(!$('modal').open)$('modal').showModal();}
function notify(msg){$('toast').textContent=msg;$('toast').hidden=false;setTimeout(()=>$('toast').hidden=true,3000);}
const icons = {
 pin:'<path d="M20 10c0 5-8 10-8 10S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 repeat:'<path d="M4 12a8 8 0 0 1 14-5l2 2m0-5v5h-5M20 12a8 8 0 0 1-14 5l-2-2m0 5v-5h5"/>',
 navigation:'<path d="m3 11 18-8-8 18-2-8-8-2Z"/>',
 message:'<path d="M20 11a8 8 0 0 1-12 7l-5 2 2-5a8 8 0 1 1 15-4Z"/>',
 wallet:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M15 11h6v5h-6z"/>',
 check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
 users:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
 user:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="9" r="3"/><path d="M6 19a6 6 0 0 1 12 0"/>'
};
function icon(name){return '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>';}
function timeText(t){const [h,m]=t.split(':');return Number(h)+'h'+(m==='00'?'':m);}
function details(e){
 const recurrence=e.recurringWeekly?'Toda '+parse(e.date).toLocaleDateString('pt-BR',{weekday:'long'}):'Apresentação única';
 const payment=e.payment||'Pendente';
 modal('Detalhes da apresentação','<div class="detail-content">'+badge(e)+'<h1>'+escapeHTML(e.name)+'</h1><div class="detail-place">'+icon('pin')+'<div><strong>'+escapeHTML(e.venue)+'</strong><small>'+escapeHTML(e.address)+'</small></div></div>'+ (e.contractor?'<div class="detail-place">'+icon('user')+'<div><small>Contratante</small><strong>'+escapeHTML(e.contractor)+'</strong></div></div>':'')+'<div class="detail-line">'+icon('calendar')+'<span>'+parse(e.date).toLocaleDateString('pt-BR',{day:'numeric',month:'long',year:'numeric'})+'</span></div><div class="detail-line">'+icon('clock')+'<span>'+timeText(e.start)+' às '+timeText(e.end)+'</span></div><div class="detail-line">'+icon('repeat')+'<span>'+recurrence+'</span></div><div class="detail-pay"><small>Valor do cachê</small><strong>'+money(e.value)+'</strong><button class="badge '+(payment==='Pago'?'green':'yellow')+'" id="payment">Pagamento '+payment.toLowerCase()+'</button></div><div class="detail-notes"><b>Observações</b><p>'+escapeHTML(e.notes||'Nenhuma observação registrada.')+'</p></div><a class="detail-link" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(e.address)+'">'+icon('navigation')+'Abrir localização</a><button class="detail-link" id="contact">'+icon('message')+'Contatar contratante</button><div class="detail-actions"><button class="primary" id="edit">Editar evento</button><button class="finish" id="finish" '+(['Concluído','Cancelado'].includes(e.status)?'disabled':'')+'>Concluir evento</button></div><button class="cancel-event" id="cancelEvent" '+(e.status==='Cancelado'?'disabled':'')+'>Cancelar apresentação</button></div>');
 $('modal').classList.add('detail-modal');
 $('close').textContent='←';
 $('close').setAttribute('aria-label','Voltar');
 const more=document.createElement('button');more.id='detailMore';more.textContent='⋮';more.setAttribute('aria-label','Mais opções');more.onclick=()=>{const menu=$('detailMenu');menu.hidden=!menu.hidden;more.setAttribute('aria-expanded',String(!menu.hidden));};more.setAttribute('aria-expanded','false');
 $('modalTitle').after(more);
 const menu=document.createElement('div');menu.id='detailMenu';menu.hidden=true;menu.innerHTML='<button class="danger-button" id="delete">Excluir apresentação</button>'; $('modalTitle').parentElement.after(menu);
 $('delete').onclick=()=>confirmDelete(e);
 $('edit').onclick=()=>form(e);
 $('contact').onclick=()=>{const number=String(e.phone||'').replace(/\D/g,'');if(!number){notify('Cadastre o WhatsApp do contratante ao editar o evento.');return;}window.open('https://wa.me/'+(number.length<=11?'55':'')+number,'_blank','noopener,noreferrer');};
 $('payment').onclick=()=>{modal('Situação do pagamento','<form id="payForm"><label>Pagamento<select name="payment"><option>Pendente</option><option>Parcial</option><option>Pago</option></select></label><button class="primary">Salvar</button></form>');$('payForm').elements.payment.value=payment;$('payForm').onsubmit=ev=>{ev.preventDefault();e.payment=$('payForm').elements.payment.value;save();render();details(e);};};
 $('finish').onclick=()=>changeStatus(e,'Concluído','Concluir apresentação');
 $('cancelEvent').onclick=()=>changeStatus(e,'Cancelado','Cancelar apresentação');
}
function changeStatus(e,status,title){
 modal(title,'<p>Confirma esta alteração em <strong>'+escapeHTML(e.name)+'</strong>?</p><div class="delete-actions"><button id="backStatus">Voltar</button><button class="primary" id="confirmStatus">Confirmar</button></div>');
 $('backStatus').onclick=()=>details(e);
 $('confirmStatus').onclick=()=>{e.status=status;save();render();details(e);notify('Situação atualizada!');};
}
// A exclusão remove somente a ocorrência selecionada, inclusive em eventos recorrentes.
function confirmDelete(e){
 modal('Excluir apresentação','<p>Deseja realmente excluir <strong>'+escapeHTML(e.name)+'</strong> do dia '+parse(e.date).toLocaleDateString('pt-BR')+'?</p><p>Esta ação não poderá ser desfeita. Apenas esta apresentação será removida.</p><div class="delete-actions"><button id="keepEvent">Voltar</button><button class="danger-button" id="confirmDelete">Confirmar exclusão</button></div>');
 $('keepEvent').onclick=()=>details(e);
 $('confirmDelete').onclick=()=>{
  events=events.filter(item=>item.id!==e.id);
  save();
  $('modal').close();
  render();
  notify('Apresentação excluída!');
 };
}
function form(e){
 modal(e?'Editar apresentação':'Nova apresentação','<form id="eventForm"><label>Nome do evento *<input name="name" required></label><label>Local *<input name="venue" required></label><label>Endereço *<input name="address" required></label><label>Data *<input name="date" type="date" required></label><div class="split"><label>Início *<input name="start" type="time" required></label><label>Término *<input name="end" type="time" required></label></div><label>Cachê (R$) *<input name="value" type="number" min="0" step="0.01" required></label><label>Situação *<select name="status"><option>Confirmado</option><option>Pendente</option><option>Cancelado</option><option>Concluído</option></select></label>'+(!e?'<label class="check"><input type="checkbox" name="recurring"> Repetir semanalmente</label><label id="repeatField" hidden>Quantidade de apresentações (incluindo a primeira)<input name="count" type="number" min="2" max="52" value="4"></label>':'')+'<label>Nome do contratante (opcional)<input name="contractor" placeholder="Nome do responsável ou empresa"></label><label>WhatsApp do contratante (opcional)<input name="phone" type="tel" placeholder="(85) 99999-9999"></label><label>Observações (opcional)<textarea name="notes"></textarea></label><button class="primary" type="submit">Salvar apresentação</button></form>');
 const f=$('eventForm'); f.elements.date.value=selected;
 if(e)Object.keys(e).forEach(k=>{if(f.elements.namedItem(k))f.elements.namedItem(k).value=e[k];});
 if(!e)f.elements.recurring.onchange=()=>{$('repeatField').hidden=!f.elements.recurring.checked;};
 f.onsubmit=ev=>{ev.preventDefault();const a=Object.fromEntries(new FormData(f));if(a.start>=a.end){notify('O horário de término deve ser posterior ao início.');return;}const count=a.recurring?Number(a.count):1;delete a.recurring;delete a.count;const items=Array.from({length:count},(_,i)=>{const d=parse(a.date);d.setDate(d.getDate()+7*i);return {...a,recurringWeekly:e?!!e.recurringWeekly:count>1,payment:e?.payment||"Pendente",date:dateKey(d),value:Number(a.value),id:e?e.id:crypto.randomUUID?.()||Date.now()+'-'+i};});const others=events.filter(x=>!e||x.id!==e.id);if(items.some(x=>x.status!=='Cancelado'&&others.some(y=>y.status!=='Cancelado'&&x.date===y.date&&x.start<y.end&&x.end>y.start))){notify('Existe um conflito de horários na agenda.');return;}events=[...others,...items];save();selected=a.date;viewed=parse(selected);$('modal').close();render();notify('Apresentação salva!');};
}
$('calendar').onclick=e=>{const b=e.target.closest('[data-date]');if(b){selected=b.dataset.date;render();}};
$('prev').onclick=$('listPrev').onclick=()=>move(-1);$('next').onclick=$('listNext').onclick=()=>move(1);
$('today').onclick=$('home').onclick=()=>{selected=today;viewed=parse(today);render();window.scrollTo({top:0,behavior:'smooth'});};
$('calendarTab').onclick=()=>{mode='calendar';render();};$('listTab').onclick=()=>{mode='list';render();};$('filter').onchange=render;
$('add').onclick=()=>form();$('close').onclick=()=>$('modal').close();
document.addEventListener('click',e=>{const b=e.target.closest('[data-event]');if(b){const item=events.find(x=>x.id===b.dataset.event);if(item)details(item);}const p=e.target.closest('[data-page]');if(p)modal(p.dataset.page,'<p>Esta página será desenvolvida na próxima etapa.</p>');});
$('profile').onclick=()=>modal('Meu perfil','<p>Página de perfil prevista para a próxima etapa.</p>');
$('more').onclick=()=>{modal('Mais','<button data-page="Histórico">Histórico de apresentações</button><br><button data-page="Configurações">Configurações</button><br><button id="helpTutorial">Como usar o Tocarei</button>');$('helpTutorial').onclick=()=>showTutorial(0);};
render();
const statIcons=['calendar','check','clock','wallet'];
document.querySelectorAll('.stats article > span').forEach((el,i)=>el.innerHTML=icon(statIcons[i]));
document.querySelectorAll('nav button > span').forEach((el,i)=>el.innerHTML=icon(['calendar','users','wallet','menu'][i]));
$('profile').innerHTML=icon('user');

// Tutorial de primeiro acesso, disponível novamente no menu Mais.
const tutorialSteps=[
 {icon:'calendar',title:'Bem-vindo ao Tocarei!',text:'Organize seus shows, horários e cachês em um só lugar. Sua agenda começa vazia, pronta para receber suas apresentações.'},
 {icon:'check',title:'Cadastre sua apresentação',text:'Toque em + Nova apresentação. Informe o evento, local, endereço, data, horários, valor e situação. Você também pode adicionar o nome e o WhatsApp do contratante.'},
 {icon:'repeat',title:'Organize sua agenda',text:'Use o calendário ou a lista para consultar compromissos. Ative a repetição semanal no cadastro para não precisar repetir o trabalho.'},
 {icon:'wallet',title:'Gerencie cada evento',text:'Toque em uma apresentação para editar, concluir, cancelar ou atualizar o pagamento. No menu de três pontos você pode excluir o evento.'}
];
function finishTutorial(startEvent=false){
 try{localStorage.setItem('palcoagenda.tutorial.v1','done');}catch{}
 $('close').onclick=()=>$('modal').close();
 $('modal').close();
 if(startEvent)form();
}
function showTutorial(i){
 const step=tutorialSteps[i],last=i===tutorialSteps.length-1;
 modal('Primeiros passos','<div class="tutorial"><div class="tutorial-symbol">'+icon(step.icon)+'</div><div class="tutorial-progress">'+tutorialSteps.map((_,j)=>'<span class="'+(i===j?'current':'')+'"></span>').join('')+'</div><small>Etapa '+(i+1)+' de '+tutorialSteps.length+'</small><h1>'+step.title+'</h1><p>'+step.text+'</p><button class="primary" id="tutorialNext">'+(last?'Cadastrar minha primeira apresentação':'Continuar')+'</button><div class="tutorial-actions">'+(i>0?'<button id="tutorialBack">Voltar</button>':'<span></span>')+'<button id="tutorialSkip">'+(last?'Ir para agenda':'Pular tutorial')+'</button></div></div>');
 $('tutorialNext').onclick=()=>last?finishTutorial(true):showTutorial(i+1);
 $('tutorialSkip').onclick=()=>finishTutorial();
 if(i>0)$('tutorialBack').onclick=()=>showTutorial(i-1);
 $('close').onclick=()=>{finishTutorial();$('close').onclick=()=>$('modal').close();};
 // Restaurar o botão de fechar ao terminar o tutorial.
}
$('modal').addEventListener('cancel',ev=>{if($('tutorialNext')){ev.preventDefault();finishTutorial();}});
$('modal').addEventListener('close',()=>{$('close').onclick=()=>$('modal').close();});
try{if(!localStorage.getItem('palcoagenda.tutorial.v1'))showTutorial(0);}catch{showTutorial(0);}
