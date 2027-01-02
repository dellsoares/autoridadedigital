/* WS Hub v1.5.7 · progresso detalhado sincronizado com D1. */
(()=>{'use strict';
 const API='https://ws-hub-api.dell-soares.workers.dev';
 const slug=window.WSHUB_COURSE_SLUG||location.pathname.split('/').filter(Boolean).pop()||'';
 const login='/wshub/aluno/?curso='+encodeURIComponent(slug);
 const ref=new URLSearchParams(location.search).get('ref');
 let token='',student=null,course=null;
 try{token=sessionStorage.getItem('wshub:curso:'+slug+':token')||localStorage.getItem('wshub:aluno:'+slug+':token')||''}catch(_){}
 const endpoint=action=>'/api/publico/inscricoes/'+encodeURIComponent(slug)+'/'+action;
 async function request(path,method='GET',body,keepalive=false){
  let response;
  try{response=await fetch(API+path,{method,cache:'no-store',headers:{Accept:'application/json',Authorization:'Bearer '+token,...(body===undefined?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)}),...(keepalive?{keepalive:true}:{})})}
  catch(_){throw Error('Sem conexão com o WS Hub. Verifique sua internet e tente novamente.')}
  const data=await response.json().catch(()=>({}));
  if(response.status===401||response.status===403){try{sessionStorage.removeItem('wshub:curso:'+slug+':token');localStorage.removeItem('wshub:aluno:'+slug+':token')}catch(_){}location.replace(login);throw Error('Sua sessão expirou. Entre novamente pelo portal do aluno.')}
  if(!response.ok)throw Error(data.erro||'O WS Hub não aceitou a solicitação ('+response.status+').');
  return data;
 }
 async function refresh(){if(student?.master===true)return student;const d=await request(endpoint('aluno'));if(!d.aluno)throw Error('Não foi possível localizar sua matrícula.');student=d.aluno;window.WSHUB_REMOTE_PROGRESS=student.progressoDetalhado||null;window.WSHUB_REMOTE_PROGRESS_UPDATED_AT=student.progressoAtualizadoEm||null;return student}
 const ready=(async()=>{
  if(!slug||!/^7-passos-sem-cara-de-ia$/.test(slug)||(ref&&ref!==slug)||!token){location.replace(login);return {ok:false}}
  const [c,s]=await Promise.all([request('/api/publico/formacoes/'+encodeURIComponent(slug)),request(endpoint('aluno'))]);
  course=c.formacao;student=s.aluno;window.WSHUB_REMOTE_PROGRESS=student?.progressoDetalhado||null;window.WSHUB_REMOTE_PROGRESS_UPDATED_AT=student?.progressoAtualizadoEm||null;
  if(!course||!student)throw Error('Formação ou matrícula não localizada.');
  const masterPreview=student.master===true;
  const masterPreviewMode=masterPreview?(student.masterPreviewMode==='student'?'student':'review'):null;
  window.WSHUB_MASTER_PREVIEW=masterPreview;window.WSHUB_MASTER_PREVIEW_MODE=masterPreviewMode;
  if(masterPreview)window.dispatchEvent(new CustomEvent('wshub:master-preview',{detail:{slug,mode:masterPreviewMode}}));
  if(course.inscricaoIndividual?.tipo!=='online')throw Error('A formação ainda não está configurada como curso online no WS Hub.');
  if(!Array.isArray(course.aulas)||course.aulas.length!==7)throw Error('A estrutura de aulas do WS Hub está incompleta.');
  const lessons=course.aulas.map((a,i)=>{try{const item=JSON.parse(a.conteudo);if(!item.id)item.id=String(i+1).padStart(2,'0');return item}catch(_){throw Error('O conteúdo privado do passo '+(i+1)+' não pôde ser carregado.')}});
  window.CURSO_DADOS={course:{slug,title:course.titulo,subtitle:course.subtitulo||'',tagline:course.objetivo||'',welcome:course.boasVindas||'',audience:course.publico||'',level:course.nivel||'Iniciante',tags:course.tags||[],seoTitle:course.seoTitle||'',seoDescription:course.seoDescription||'',masterPrompt:course.promptFinal||''},lessons};
  const indexes=Array.isArray(student.aulasConcluidas)?student.aulasConcluidas.map(Number).filter(n=>Number.isInteger(n)&&n>=0&&n<lessons.length):[];
  window.WSHUB_REMOTE_COMPLETIONS=[...new Set(indexes)].map(i=>lessons[i]?.id).filter(Boolean);
  let suffix='student';try{const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));suffix=[...new Uint8Array(hash)].slice(0,10).map(x=>x.toString(16).padStart(2,'0')).join('')}catch(_){suffix=token.slice(-16)}
  window.WSHUB_STORAGE_KEY='wshub:'+slug+':'+(masterPreview?'master:'+masterPreviewMode:'student')+':'+suffix+':progress:v1';
  return {ok:true,student,course,masterPreview,masterPreviewMode};
 })().catch(error=>{
  console.error('WS Hub course bridge:',error);
  const host=document.getElementById('conteudo');
  if(host){host.innerHTML='<section class="resource-head"><h1>Não foi possível abrir sua formação</h1><p>'+String(error.message||'Verifique sua matrícula no Portal do aluno.')+'</p><a class="btn btn-gold" href="'+login+'">Voltar ao Portal do aluno</a></section>'}
  return {ok:false,error};
 });
 window.WSHUB_COURSE_READY=ready;
 window.WSHUB7={slug,ready,
  get status(){return {student,course,masterPreview:student?.master===true,masterPreviewMode:student?.masterPreviewMode||null,feedbackConcluido:!!student?.feedbackConcluido,certificadoEmitido:!!student?.certificadoEmitido,podeEmitir:!!student?.podeEmitir,completed:Array.isArray(student?.aulasConcluidas)?student.aulasConcluidas.map(Number):[]}},
  async refresh(){return refresh()},
  async saveModule(index){
   if(!Number.isInteger(index)||index<0||index>=7)throw Error('Passo inválido.');
   if((student?.aulasConcluidas||[]).some(x=>Number(x)===index))return {ok:true,jaConcluida:true};
   if(student?.master===true){student.aulasConcluidas=[...(student.aulasConcluidas||[]),index].map(Number).sort((a,b)=>a-b);window.WSHUB_REMOTE_COMPLETIONS=student.aulasConcluidas.map(i=>window.CURSO_DADOS.lessons[i]?.id).filter(Boolean);return {ok:true,preview:true};}
   const d=await request(endpoint('progresso'),'POST',{indice:index});if(d.ok!==true)throw Error('A conclusão não foi confirmada pelo WS Hub.');await refresh();
   if(!(student.aulasConcluidas||[]).some(x=>Number(x)===index))throw Error('A conclusão ainda não apareceu no registro da matrícula. Atualize e tente novamente.');
   window.WSHUB_REMOTE_COMPLETIONS=(student.aulasConcluidas||[]).map(Number).filter(n=>Number.isInteger(n)&&n>=0&&n<7).map(i=>window.CURSO_DADOS.lessons[i]?.id).filter(Boolean);return d;
  },
  async saveProgress(state,keepalive=false){
   if(student?.master===true)return {ok:true,preview:true};
   if(!state||typeof state!=='object'||Array.isArray(state))throw Error('O progresso enviado é inválido.');
   const d=await request(endpoint('progresso'),'POST',{estado:state},keepalive);
   if(d.ok!==true)throw Error('O WS Hub não confirmou o salvamento do progresso.');
   student.progressoDetalhado=state;student.progressoAtualizadoEm=d.atualizadoEm||new Date().toISOString();
   window.WSHUB_REMOTE_PROGRESS=state;window.WSHUB_REMOTE_PROGRESS_UPDATED_AT=student.progressoAtualizadoEm;
   return d;
  },
  async flushProgress(state){return window.WSHUB7.saveProgress(state,true);},
  async feedback(answers,score){
   if(student?.master===true)throw Error('A prévia Master não registra avaliação oficial.');
   if(!Array.isArray(answers)||answers.length!==4||answers.some(x=>typeof x!=='string'||!x.trim())||!Number.isInteger(score)||score<1||score>10)throw Error('Preencha as quatro respostas e escolha uma nota de 1 a 10.');
   await request(endpoint('feedback-final'),'POST',{respostas:answers,nota:score});await refresh();if(!student.feedbackConcluido)throw Error('O WS Hub ainda não confirmou a avaliação.');
  },
  async emitirCertificado(){
   if(student?.master===true)throw Error('A prévia Master não emite certificado oficial.');
   await refresh();if((student.aulasConcluidas||[]).length<7)throw Error('Conclua os sete passos antes de solicitar o certificado.');if(!student.feedbackConcluido)throw Error('Envie a avaliação final antes de emitir o certificado.');
   const d=await request(endpoint('certificado'),'POST',{});if(!d.certificado)throw Error('O WS Hub não devolveu os dados do certificado.');let tpl=window.WSHubCertTemplate;
   if(!tpl){await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='/wshub/assets/certificado-template.js?v=3';s.onload=resolve;s.onerror=()=>reject(Error('Modelo oficial de certificado indisponível.'));document.head.append(s)});tpl=window.WSHubCertTemplate}
   if(!tpl?.print)throw Error('Modelo oficial de certificado indisponível.');await tpl.print(d.certificado,d.certificado.participante);await refresh();return d;
  }
 };
})();
