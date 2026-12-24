/* Do prompt ao sistema · autenticação e progresso oficial WS Hub (12 aulas).
   Fonte de verdade: servidor. Não existe conclusão/certificado apenas local. */
(()=>{'use strict';
 const API='https://ws-hub-api.dell-soares.workers.dev';
 const slug='do-prompt-ao-sistema';
 const TOTAL_AULAS=12;
 const login='/wshub/aluno/?ref='+slug;
 const p=new URLSearchParams(location.search).get('ref');
 let token='',student=null,course=null;
 try{token=sessionStorage.getItem('wshub:curso:'+slug+':token')||localStorage.getItem('wshub:aluno:'+slug+':token')||''}catch(_){}
 const endpoint=(action)=>'/api/publico/inscricoes/'+slug+'/'+action;
 if((p&&p!==slug)||!token){location.replace(login)}
 async function request(path,method='GET',body){
  let response;
  try{response=await fetch(API+path,{method,cache:'no-store',headers:{Authorization:'Bearer '+token,...(body===undefined?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)})})}
  catch(_){throw Error('Sem conexão com o WS Hub. Verifique sua internet.')}
  const data=await response.json().catch(()=>({}));
  if([401,403].includes(response.status)){location.replace(login);throw Error('Sua sessão expirou. Entre novamente pelo portal do aluno.')}
  if(!response.ok)throw Error(data.erro||'A solicitação não foi aceita pelo WS Hub ('+response.status+').');
  return data;
 }
 async function refresh(){if(student?.master===true)return student;const d=await request(endpoint('aluno'));if(!d.aluno)throw Error('Não foi possível confirmar sua inscrição.');student=d.aluno;return student}
 const ready=(async()=>{
  if(!token)throw Error('Entre com seu código individual pelo portal do aluno.');
  const [c,s]=await Promise.all([request('/api/publico/formacoes/'+slug),request(endpoint('aluno'))]);
  course=c.formacao;student=s.aluno;
 const masterPreview=student?.master===true,masterPreviewMode=masterPreview?(student.masterPreviewMode==='student'?'student':'review'):null;
 if(masterPreview){student.podeEmitir=false;window.__WSHUB_MASTER_PREVIEW__={slug,mode:masterPreviewMode};window.dispatchEvent(new CustomEvent('wshub:master-preview',{detail:window.__WSHUB_MASTER_PREVIEW__}));window.WSHUB_STORAGE_KEY='wshub:'+slug+':master:'+masterPreviewMode+':progress:v1';}
  if(!course||!student)throw Error('Inscrição ou formação não localizada.');
  if(course.inscricaoIndividual?.tipo!=='online')throw Error('No painel de inscrições individuais, configure esta formação como online assíncrona.');
  if(!Array.isArray(course.aulas)||course.aulas.length!==TOTAL_AULAS)throw Error('No painel de ativação, registre as '+TOTAL_AULAS+' aulas da formação antes de liberar os alunos.');
  return {student,course,masterPreview:student?.master===true,masterPreviewMode:student?.masterPreviewMode||null};
 })();
 window.WSDPS={slug,totalAulas:TOTAL_AULAS,ready,
  get status(){return {student,course,masterPreview:student?.master===true,masterPreviewMode:student?.masterPreviewMode||null,feedbackConcluido:!!student?.feedbackConcluido,certificadoEmitido:!!student?.certificadoEmitido,podeEmitir:!!student?.podeEmitir}},
  refresh,
  async saveModule(index){
   if(!Number.isInteger(index)||index<0||index>=TOTAL_AULAS)throw Error('Aula inválida.');
   if(student?.master===true){const done=new Set((student.aulasConcluidas||[]).map(Number));done.add(index);student.aulasConcluidas=[...done].sort((a,b)=>a-b);return {ok:true,preview:true};}
   const d=await request(endpoint('progresso'),'POST',{indice:index});
   if(!d.ok)throw Error('A conclusão não foi confirmada pelo servidor.');
   await refresh();
   if(!student.aulasConcluidas?.some(x=>Number(x)===index))throw Error('A conclusão não apareceu no registro do aluno.');
   return d;
  },
  async feedback(answers,score){
  if(student?.master===true)throw Error('A prévia Master não registra avaliação oficial.');
   if(!Array.isArray(answers)||answers.length!==4||answers.some(x=>typeof x!=='string'||!x.trim())||!Number.isInteger(score)||score<1||score>10)throw Error('Responda às quatro perguntas e escolha uma nota de 1 a 10.');
   await request(endpoint('feedback-final'),'POST',{respostas:answers,nota:score});
   await refresh();if(!student.feedbackConcluido)throw Error('O WS Hub ainda não confirmou o envio do feedback.');
  },
  async emitirCertificado(){
  if(student?.master===true)throw Error('A prévia Master não emite certificado oficial.');
   await refresh();
   if((student.aulasConcluidas||[]).length<TOTAL_AULAS)throw Error('Conclua todas as '+TOTAL_AULAS+' aulas para gerar o certificado.');
   if(!student.feedbackConcluido)throw Error('Responda à avaliação da formação.');
   const d=await request(endpoint('certificado'),'POST',{});
   if(!d.certificado)throw Error('O servidor não devolveu os dados do certificado.');
   let tpl=window.WSHubCertTemplate;
   if(!tpl){await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='/wshub/assets/certificado-template.js?v=3';s.onload=resolve;s.onerror=()=>reject(Error('Modelo oficial de certificado indisponível.'));document.head.append(s)});tpl=window.WSHubCertTemplate}
   if(!tpl?.print)throw Error('Modelo de certificado indisponível.');
   await tpl.print(d.certificado,d.certificado.participante);
   await refresh();return d;
  }
 };
})();