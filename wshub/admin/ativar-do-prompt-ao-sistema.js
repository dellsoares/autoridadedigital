/* Executa apenas mediante autenticação do administrador e clique explícito. */
(()=>{'use strict';
const slug='do-prompt-ao-sistema',TOTAL_AULAS=12,API='https://ws-hub-api.dell-soares.workers.dev',AUTH='wshub-admin-token-session-v1', $=id=>document.getElementById(id);
let token='';try{token=sessionStorage.getItem(AUTH)||''}catch(_){}
let current=null;
function status(s,bad=false){const e=$('status');e.textContent=s;e.classList.toggle('bad',bad)}
async function call(path,method='GET',body){
 let r;try{r=await fetch(API+path,{method,cache:'no-store',headers:{Authorization:'Bearer '+token,Accept:'application/json',...(body!==undefined?{'Content-Type':'application/json'}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})})}catch(e){throw Error('Sem conexão com WS Hub.');}
 const x=await r.json().catch(()=>({}));if(!r.ok)throw Error(x.erro||'Erro '+r.status);return x;
}
async function load(){
 try{
  if(!token){$('login').hidden=false;status('Entre com a senha do painel para continuar.');return}
  const d=await call('/api/admin/dados');const c=d.state?.formacoes?.find(f=>f.slug===slug);
  if(!c)throw Error('Formação ainda não encontrada. Cadastre “Do prompt ao sistema” primeiro.');
  if(!window.DPS_DADOS?.lessons||window.DPS_DADOS.lessons.length!==TOTAL_AULAS)throw Error('O pacote de '+TOTAL_AULAS+' aulas não foi encontrado na pasta do curso.');
  current=d;$('course-name').textContent=c.titulo;$('course-detail').textContent='Aulas cadastradas: '+(c.aulas?.length||0)+' · Modalidade: '+(c.inscricaoIndividual?.tipo||'não configurada');
  $('login').hidden=true;$('ready').hidden=false;status('Cadastro encontrado no painel. Pronto para ativação.');
 }catch(err){$('login').hidden=!token;$('ready').hidden=true;status(err.message,true)}
}
$('login').addEventListener('submit',async e=>{
 e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;
 try{const r=await call('/api/admin/login','POST',{senha:$('password').value});
  if(!r.token)throw Error('O servidor não retornou a sessão administrativa.');
  token=r.token;try{sessionStorage.setItem(AUTH,token)}catch(_){}$('password').value='';await load();
 }catch(err){status(err.message,true)}finally{b.disabled=false}
});
$('activate').addEventListener('click',async()=>{
 const btn=$('activate');if(btn.disabled||!current)return;
 const c=current.state.formacoes.find(f=>f.slug===slug);
 if(!c){status('Cadastro não encontrado.',true);return}
 if((c.aulas||[]).length && (c.aulas||[]).length!==TOTAL_AULAS && !confirm('Há aulas anteriores cadastradas. Substituir o índice de aulas por '+TOTAL_AULAS+' aulas do roteiro aprovado?'))return;
 if(!confirm('Confirmar a vinculação das '+TOTAL_AULAS+' aulas e a modalidade online para “Do prompt ao sistema”?'))return;
 btn.disabled=true;status('Salvando índice de aulas no WS Hub…');
 try{
  const lessons=window.DPS_DADOS.lessons;
  const moduleNames=['Aquecimento','Base e contexto','Assistentes e fluxos','Automação e controle'];
  const updated=structuredClone(current.state);
  const target=updated.formacoes.find(f=>f.slug===slug);
  target.aulas=lessons.map(l=>({titulo:l.title,conteudo:l.full_title||l.title,atividade:l.checkpoint_title||'Concluir o checkpoint na experiência interativa'}));
  if(!Array.isArray(target.modulos)||!target.modulos.length)target.modulos=moduleNames.map((name,i)=>({titulo:name,descricao:['Do pedido solto à rotina segura, LGPD e escolha do processo.','Mapeamento de tarefa, base de conhecimento limpa e regras de saída.','Assistentes especialistas, cadernos de fontes, fluxos encadeados e testes.','Gatilho, filtro e ação sem código, conexões práticas e governança.'][i],horas:[0.5,1,1.5,1][i]+' hora(s)'}));
  const r=await call('/api/admin/dados','PUT',{revision:current.revision,state:updated});
  if(!Number.isInteger(r.revision))throw Error('O servidor não confirmou a atualização das aulas.');
  status('Configurando inscrição individual online…');
  const existing=c.inscricaoIndividual||{};
  await call('/api/admin/inscricoes/configurar','POST',{slug,tipo:'online',inicio:null,termino:null,consultaAte:null,liberacao:existing.liberacao||'automatica',limiteInscritos:Number(existing.limiteInscritos)||50,inscricoesAbertas:existing.inscricoesAbertas!==false});
  const verified=await call('/api/admin/dados');const final=verified.state.formacoes.find(f=>f.slug===slug);
  if(final?.aulas?.length!==TOTAL_AULAS||final?.inscricaoIndividual?.tipo!=='online')throw Error('A verificação não confirmou '+TOTAL_AULAS+' aulas + modo online. Confira no painel de inscrições.');
  $('ready').hidden=true;$('complete').hidden=false;status('✓ '+TOTAL_AULAS+' aulas cadastradas · Inscrição online configurada · Painel sincronizado');
 }catch(err){status('Não foi possível concluir automaticamente: '+(err.message||'erro')+'\nRecarregue esta página antes de tentar novamente.',true)}
 finally{btn.disabled=false}
});
load();
})();