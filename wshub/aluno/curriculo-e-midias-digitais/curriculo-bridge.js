/* WS Hub · Integração com inscrições online, progresso, feedback e certificado oficiais.
   A API do WS Hub é a fonte de verdade para conclusões; somente o servidor emite certificados. */
(()=>{'use strict';
const API='https://ws-hub-api.dell-soares.workers.dev';
const slug=new URLSearchParams(location.search).get('ref')||'curriculo-e-midias-digitais';
const loginUrl='/wshub/aluno/?ref=curriculo-e-midias-digitais';
const pattern=/^[a-z0-9][a-z0-9_-]{0,79}$/;
let token='',student=null,course=null;
try{token=sessionStorage.getItem('wshub:curso:'+slug+':token')||localStorage.getItem('wshub:aluno:'+slug+':token')||''}catch(_){}
const endpoint=(action)=>'/api/publico/inscricoes/'+encodeURIComponent(slug)+'/'+action;
if(!pattern.test(slug)||slug!=='curriculo-e-midias-digitais'||!token){location.replace(loginUrl);return}
async function request(path,method='GET',body){
 let r;
 try{r=await fetch(API+path,{method,cache:'no-store',headers:{Authorization:'Bearer '+token,...(body===undefined?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)})})}
 catch(_){throw Error('Falha de conexão. Verifique sua internet e tente novamente.')}
 let d={};try{d=await r.json()}catch(_){}
 if(r.status===401||r.status===403){location.replace(loginUrl);throw Error('Sua sessão expirou. Entre novamente pelo portal do aluno.')}
 if(!r.ok)throw Error(d.erro||'O WS Hub não conseguiu concluir a solicitação ('+r.status+').');
 return d;
}
async function refresh(){if(student?.master===true)return student;const d=await request(endpoint('aluno'));student=d.aluno;if(!student)throw Error('Não foi possível localizar sua inscrição.');return student}
const ready=(async()=>{
 const [c,s]=await Promise.all([request('/api/publico/formacoes/'+encodeURIComponent(slug)),request(endpoint('aluno'))]);
 course=c.formacao;student=s.aluno;
 const masterPreview=student?.master===true,masterPreviewMode=masterPreview?(student.masterPreviewMode==='student'?'student':'review'):null;
 if(masterPreview){student.podeEmitir=false;window.__WSHUB_MASTER_PREVIEW__={slug,mode:masterPreviewMode};window.dispatchEvent(new CustomEvent('wshub:master-preview',{detail:window.__WSHUB_MASTER_PREVIEW__}));window.WSHUB_STORAGE_KEY='wshub:'+slug+':master:'+masterPreviewMode+':progress:v1';}
 if(!course||course.experiencia!=='jovens'||course.inscricaoIndividual?.tipo!=='online')throw Error('A formação Currículo e mídias digitais para jovens ainda não está vinculada como curso online no WS Hub.');
 if(Number.isFinite(Number(student?.totalAulas))&&student?.totalAulas!=null&&Number(student.totalAulas)!==7)throw Error('A formação precisa ter sete aulas cadastradas no WS Hub.');
 if(!student)throw Error('Inscrição individual não localizada.');
 return {student,course,masterPreview:student?.master===true,masterPreviewMode:student?.masterPreviewMode||null};
})();
window.WSCurriculo={slug,ready,
 get status(){return {student,course,masterPreview:student?.master===true,masterPreviewMode:student?.masterPreviewMode||null,completeCount:Array.isArray(student?.aulasConcluidas)?student.aulasConcluidas.length:0,feedbackConcluido:!!student?.feedbackConcluido,certificadoEmitido:!!student?.certificadoEmitido,podeEmitir:!!student?.podeEmitir}},
 async refresh(){return refresh()},
 async saveModule(index){
  if(!Number.isInteger(index)||index<0||index>6)throw Error('Índice da missão inválido.');
  if(student?.master===true){const done=new Set((student.aulasConcluidas||[]).map(Number));done.add(index);student.aulasConcluidas=[...done].sort((a,b)=>a-b);return {ok:true,preview:true};}
  const d=await request(endpoint('progresso'),'POST',{indice:index});
  if(!d.ok)throw Error('A conclusão não foi confirmada pelo WS Hub.');
  await refresh();return d;
 },
 async feedback(answers,score){
  if(student?.master===true)throw Error('A prévia Master não registra avaliação oficial.');
  if(!Array.isArray(answers)||answers.length!==4||answers.some(a=>typeof a!=='string'||!a.trim())||!Number.isInteger(score)||score<1||score>10)throw Error('Preencha a avaliação final.');
  await request(endpoint('feedback-final'),'POST',{respostas:answers,nota:score});
  await refresh();
 },
 async emitirCertificado(){
  if(student?.master===true)throw Error('A prévia Master não emite certificado oficial.');
  await refresh();
  if((student.aulasConcluidas||[]).length<7)throw Error('Conclua todas as sete missões para solicitar o certificado.');
  if(!student.feedbackConcluido)throw Error('Responda à avaliação do curso antes de emitir o certificado.');
  const d=await request(endpoint('certificado'),'POST',{});
  if(!d.certificado)throw Error('O servidor não devolveu os dados do certificado.');
  let tpl=window.WSHubCertTemplate;
  if(!tpl){await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='/wshub/assets/certificado-template.js?v=3';s.onload=resolve;s.onerror=()=>reject(Error('Modelo oficial de certificado indisponível.'));document.head.append(s)});tpl=window.WSHubCertTemplate}
  if(!tpl?.print)throw Error('Modelo oficial de certificado indisponível.');
  await tpl.print(d.certificado,d.certificado.participante);
  await refresh();return d;
 }
};
})();
