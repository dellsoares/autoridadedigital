/* Autenticação original WS Hub preservada para o slug autoridade-digital. */
(()=>{'use strict';
 const slug='autoridade-digital';
 const API='https://ws-hub-api.dell-soares.workers.dev';
 const gate=document.getElementById('ws-course-access');
 const msg=document.getElementById('wsg-message');
 const title=document.getElementById('wsg-title');
 const link=gate.querySelector('.wsg-login-link');
 link.addEventListener('click',()=>{try{sessionStorage.setItem('wshub:retorno:autoridade-digital','1')}catch(_){}});
 function fail(message){title.textContent='Acesso necessário';msg.textContent=message||'Informe o código da sua formação para continuar.';}
 async function openStudentCourse(){
  let token='';
  try{token=sessionStorage.getItem('wshub:curso:'+slug+':token')||localStorage.getItem('wshub:aluno:'+slug+':token')||''}catch(_){ }
  if(!token){fail('Entre no portal do aluno usando o código de acesso recebido.');return}
  try{
   const resp=await fetch(API+'/api/publico/formacoes/'+encodeURIComponent(slug),{headers:{Authorization:'Bearer '+token},cache:'no-store'});
   if(!resp.ok)throw Error('Acesso não confirmado. Entre novamente pelo portal do aluno.');
   const obj=await resp.json();
   if(!obj||!obj.formacao||obj.formacao.slug!==slug)throw Error('Formação ainda não disponível para este acesso.');
   document.documentElement.classList.remove('ws-course-locked');
   gate.hidden=true;gate.setAttribute('aria-hidden','true');
  }catch(err){fail(err.message||'Não foi possível confirmar o acesso. Tente entrar novamente pelo portal do aluno.');}
 }
 openStudentCourse();
})();
