'use strict';
const pages=[...document.querySelectorAll('.page')], links=[...document.querySelectorAll('.rail a')];
function route(){const requested=location.hash.slice(1);const id=pages.some(p=>p.id===requested)?requested:'home';pages.forEach(p=>p.hidden=p.id!==id);links.forEach(a=>{if(a.hash==='#'+id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});document.title=(id==='home'?'ArtEgre':id[0].toUpperCase()+id.slice(1)+' | ArtEgre')+' | ⩩/acc';}
window.addEventListener('hashchange',()=>{route();document.getElementById('main').focus({preventScroll:true});window.scrollTo(0,0)});route();
function tick(){document.getElementById('clock').textContent=new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}tick();setInterval(tick,1000);
const terminal=document.getElementById('terminal'),output=document.getElementById('output'),input=document.getElementById('command');document.getElementById('terminal-open').onclick=()=>{terminal.showModal();input.focus()};document.getElementById('terminal-close').onclick=()=>terminal.close();document.addEventListener('keydown',e=>{if(e.altKey&&e.key==='t'){e.preventDefault();if(!terminal.open)terminal.showModal();else terminal.close()}});
document.getElementById('command-form').addEventListener('submit',e=>{e.preventDefault();const raw=input.value.trim(),cmd=raw.toLowerCase();input.value='';if(!cmd)return;if(cmd==='clear'){output.textContent='';return}let result;const target=cmd.replace(/^(cd |open |cat )/,'');if(pages.some(p=>p.id===target)){location.hash=target;terminal.close();result='Opening '+target;}else if(cmd==='help')result='help · whoami · ls · clear · exit\nopen <section> · cd <section> · cat <section>';else if(cmd==='whoami')result='ArtEgre | ⩩/acc';else if(cmd==='ls')result=pages.map(p=>p.id).join('  ');else if(cmd==='exit'){terminal.close();return}else result='Unknown command. Type help.';output.textContent+='\n\nArtEgre:~$ '+raw+'\n'+result;output.scrollTop=output.scrollHeight});

// Calculate completed years using Romania's calendar date, not elapsed milliseconds.
const birthDate = { year: 2005, month: 11, day: 1 };
const ageFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Bucharest', year: 'numeric', month: 'numeric', day: 'numeric'
});
function calculateAge(now = new Date()) {
    const parts = Object.fromEntries(ageFormatter.formatToParts(now).map(({type,value}) => [type, Number(value)]));
    const beforeBirthday = parts.month < birthDate.month || (parts.month === birthDate.month && parts.day < birthDate.day);
    return parts.year - birthDate.year - Number(beforeBirthday);
}
function updateAge() {
    document.getElementById('personal-age').textContent = calculateAge();
}
updateAge();
setInterval(updateAge, 1000);
document.addEventListener('visibilitychange', updateAge);
