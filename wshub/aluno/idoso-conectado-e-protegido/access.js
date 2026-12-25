/* WS Hub · acesso individual da formação Autoridade Digital.
   A janela de acesso e a aprovação são validadas no Worker; MASTER é somente prévia isolada. */
(()=>{'use strict';
 if(location.protocol==='file:'){document.getElementById('ws-course-access').hidden=true;return;}
 const slug='idoso-conectado-e-protegido';
 const API='https://ws-hub-api.dell-soares.workers.dev';
 const gate=document.getElementById('ws-course-access');
 const msg=document.getElementById('wsg-message');
 const title=document.getElementById('wsg-title');
 const link=gate?.querySelector('.wsg-login-link');
 let masterGranted=false,accessStarted=false;
 const baseOrigin=(()=>{try{return new URL(document.baseURI).origin}catch(_){return location.origin}})();
 link?.addEventListener('click',()=>{try{sessionStorage.setItem('wshub:retorno:idoso-conectado-e-protegido','1')}catch(_){}});
 function fail(message){if(masterGranted)return;if(title)title.textContent='Acesso necessário';if(msg)msg.textContent=message||'Entre pelo Portal do aluno do WS Hub para continuar.';}
 function unlockMaster(){
  if(masterGranted)return;masterGranted=true;window.WSHUB_MASTER_PREVIEW=true;
  document.documentElement.classList.remove('ws-course-locked');
  if(gate){gate.hidden=true;gate.setAttribute('aria-hidden','true')}
  window.dispatchEvent(new CustomEvent('wshub:master-preview',{detail:{slug,mode:window.WSHUB_MASTER_PREVIEW_MODE}}));
 }
 window.addEventListener('message',ev=>{
  const fromSandboxedMaster=window.parent!==window&&ev.source===window.parent&&ev.origin===baseOrigin;
  const fromTrustedOpener=!!window.opener&&ev.source===window.opener&&ev.origin===location.origin;
  if((fromSandboxedMaster||fromTrustedOpener)&&ev.data&&ev.data.type==='WSHUB_MASTER_PREVIEW'&&ev.data.enabled===true&&(!ev.data.slug||ev.data.slug===slug))unlockMaster();
 });
 function startStudentAccess(){if(accessStarted||masterGranted)return;accessStarted=true;openStudentCourse();}
 async function openStudentCourse(){
  let token='';
  try{token=sessionStorage.getItem('wshub:curso:'+slug+':token')||localStorage.getItem('wshub:aluno:'+slug+':token')||''}catch(_){ }
  if(!token){fail('Entre no Portal do aluno com sua conta Google/Gmail ou utilize a opção alternativa disponível. Depois, abra esta formação no próprio portal.');return}
  try{
   const resp=await fetch(API+'/api/publico/formacoes/'+encodeURIComponent(slug),{headers:{Authorization:'Bearer '+token},cache:'no-store'});
   if(!resp.ok){let data={};try{data=await resp.json()}catch(_){};throw Error(data.erro||'Acesso não confirmado. Entre novamente pelo portal do aluno.');}
   const obj=await resp.json();
   if(!obj||!obj.formacao||obj.formacao.slug!==slug)throw Error('Formação ainda não disponível para este acesso.');
   if(obj.formacao.masterPreview===true){unlockMaster(obj.formacao.masterPreviewMode);return}
   document.documentElement.classList.remove('ws-course-locked');
   if(gate){gate.hidden=true;gate.setAttribute('aria-hidden','true')}
  }catch(err){fail(err.message||'Não foi possível confirmar o acesso. Tente entrar novamente pelo portal do aluno.');}
 }
 // O MASTER responde ao sinal enviado pelo app.js. Se não houver resposta, valida o aluno normalmente.
 if(window.parent!==window||window.opener){setTimeout(startStudentAccess,900)}else{startStudentAccess()}
})();
