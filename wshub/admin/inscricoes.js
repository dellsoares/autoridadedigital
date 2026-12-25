(()=>{'use strict';const API='https://ws-hub-api.dell-soares.workers.dev',AUTH='wshub-admin-token-session-v1',BASE='https://wendellsoares.jor.br/wshub/';const $=id=>document.getElementById(id);let token='',state=null,enrollUrl='',qrUrl='';
try{token=sessionStorage.getItem(AUTH)||''}catch(_){}const status=(s,bad=false)=>{$('status').textContent=s;$('status').className='status'+(bad?' bad':'')};
async function call(path,method='GET',body){const r=await fetch(API+path,{method,cache:'no-store',headers:{'content-type':'application/json',Authorization:'Bearer '+token},...(body!==undefined?{body:JSON.stringify(body)}:{})});let d={};try{d=await r.json()}catch(_){}if(!r.ok)throw Error(d.erro||'Erro de comunicação ('+r.status+')');return d}
const local=v=>{if(!v)return '';const d=new Date(v);if(!Number.isFinite(d.getTime()))return '';return new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(d).replace(' ','T')};
const iso=v=>v?new Date(v+':00-03:00').toISOString():'';
const fmt=v=>v?new Date(v).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Sao_Paulo'}):'—';
const course=()=>state?.formacoes?.find(c=>c.slug===$('course').value);
// Stage 2: local expiry metadata; no change to server schema.
const KEY='wshub-admin-validade-v1';let validity={people:{},courses:{}};
try{const x=JSON.parse(localStorage.getItem(KEY)||'null');if(x&&x.people&&x.courses)validity=x}catch(_){}
function persistValidity(){try{localStorage.setItem(KEY,JSON.stringify(validity));return true}catch(e){status('Não foi possível armazenar os prazos neste navegador.',true);return false}}
const selections={course:new Set(),overview:new Set()},visible={course:[],overview:[]};let busy=false,expiryRunning=false;
const records=()=>state?.inscricoesIndividuais||[];
const recordId=r=>String(r.id??'');const findRecord=id=>records().find(r=>recordId(r)===id);
const expiry=r=>validity.people[recordId(r)];const expired=r=>!!expiry(r)?.until&&Date.parse(expiry(r).until)<=Date.now();
const active=r=>r.aprovada&&!r.bloqueada;
function progress(r,f){if(f?.inscricaoIndividual?.tipo!=='online')return null;const count=Array.isArray(r.aulasConcluidas)?new Set(r.aulasConcluidas.map(String)).size:0,total=Array.isArray(f.aulas)?f.aulas.length:0;return {count,total,pct:total?Math.min(100,Math.round(count/total*100)):null,done:!!r.concluidoEm||(total>0&&count>=total)}}
function matches(r,f,kind){const p=progress(r,f);switch(kind){case 'pending':return !r.aprovada&&!r.bloqueada;case 'blocked':return !!r.bloqueada;case 'zero':return active(r)&&p&&!p.done&&p.count===0;case 'progress':return active(r)&&p&&!p.done&&p.count>0;case 'near':return active(r)&&p&&!p.done&&p.pct!==null&&p.pct>=80;case 'done':return !!p?.done;case 'cert':return !r.certificadoId&&(p?.done||!!r.presencaEm);case 'issued':return !!r.certificadoId;case 'expired':return expired(r);default:return true}}
function validityLabel(r){const x=expiry(r);if(!x)return 'Sem prazo local';if(x.permanent)return 'Permanente';if(!x.until)return 'Prazo após liberação';return (expired(r)?'Expirado'+(x.applied?' · bloqueio aplicado':' · bloqueio pendente'):'Até '+fmt(x.until))+(expired(r)?' ('+fmt(x.until)+')':'')}
function button(label,fn,cls=''){const b=document.createElement('button');b.type='button';b.className='smallbtn'+(cls?' '+cls:'');b.textContent=label;b.addEventListener('click',fn);return b}
function selectionSync(scope){const ids=visible[scope].map(recordId).filter(Boolean),sel=selections[scope];for(const id of [...sel])if(!ids.includes(id))sel.delete(id);const all=$(scope+'-all');all.checked=ids.length>0&&ids.every(id=>sel.has(id));all.indeterminate=sel.size>0&&!all.checked;$(scope+'-selected').textContent=sel.size+' selecionado(s)';$(scope+'-batch').querySelectorAll('button').forEach(b=>b.disabled=busy||expiryRunning||!sel.size);all.disabled=busy||expiryRunning||!ids.length}
function pickRow(row,r,scope){const cell=row.insertCell(),box=document.createElement('input');box.type='checkbox';box.className='pick';box.setAttribute('aria-label','Selecionar '+(r.nome||'inscrição'));const id=recordId(r);box.disabled=!id||busy||expiryRunning;box.checked=selections[scope].has(id);box.addEventListener('change',()=>{if(box.checked)selections[scope].add(id);else selections[scope].delete(id);selectionSync(scope)});cell.append(box)}
function resetSelection(){for(const k of Object.keys(selections))selections[k].clear()}
function redraw(){if(!state)return;for(const id of ['add-person','refresh','overview-reload','save','reset-qr','course','apply-expiry'])$(id).disabled=busy||expiryRunning;showRows();filterOverview()}
function downloadJSON(name,data){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}
function getDuration(current){const answer=prompt('Informe a validade: 24h (horas), 7d (dias) ou 0 para permanente. O prazo local depende deste painel aberto para bloquear via API.',String(current??24)+'h');if(answer===null)return null;const match=answer.trim().toLowerCase().match(/^(\d+(?:[.,]\d+)?)\s*([hd])?$/);const n=match?Number(match[1].replace(',','.'))*(match[2]==='d'?24:1):NaN;if(!Number.isFinite(n)||n<0||n>87600){alert('Informe um prazo válido de até 10 anos (ex.: 24h ou 7d).');return null}return n}
function startValidity(r,hours){const id=recordId(r);if(!id)return;const old=expiry(r);validity.people[id]=hours===0?{permanent:true,applied:!!old?.applied}:{hours,until:active(r)?new Date(Date.now()+hours*3600000).toISOString():null,applied:!!old?.applied};return persistValidity()}
function applyAfterApproval(r){const id=recordId(r);const x=expiry(r);const h=x?.permanent?0:x?.hours??validity.courses[r.slug];if(h===undefined||h===0){if(x){validity.people[id]={permanent:true};persistValidity()}return}if(x?.until&&!expired(r))return;validity.people[id]={hours:h,until:new Date(Date.now()+h*3600000).toISOString(),applied:false};persistValidity()}
async function setValidity(list){if(busy||expiryRunning)return;const eligible=list.filter(r=>recordId(r)&&state.formacoes.find(f=>f.slug===r.slug)?.inscricaoIndividual?.tipo==='online');if(!eligible.length){alert('Validade temporária está disponível para inscrições online integradas.');return}const h=getDuration(eligible.length===1?expiry(eligible[0])?.hours??24:24);if(h===null)return;if(!confirm(`Definir ${h===0?'acesso permanente':h+' hora(s)'} para ${eligible.length} inscrição(ões) online? ${list.length-eligible.length} fora da modalidade serão ignoradas. Prazos locais não alteram as regras de certificado.`))return;busy=true;redraw();try{for(const r of eligible){const was=expiry(r)?.applied;if(!startValidity(r,h))throw Error('Falha ao gravar validade local.');if(was&&r.bloqueada&&confirm('O acesso de '+r.nome+' foi bloqueado pelo vencimento. Liberar novamente?')){await call('/api/admin/inscricoes/'+encodeURIComponent(r.id)+'/aprovar','POST',{});applyAfterApproval({...r,aprovada:true,bloqueada:false})}}await load();status('Validade local atualizada.')}catch(e){status(e.message,true)}finally{busy=false;redraw()}}
function courseDefault(){const c=course();if(!c||c.inscricaoIndividual?.tipo!=='online'){alert('Disponível somente em formação online integrada.');return}const h=getDuration(validity.courses[c.slug]??0);if(h===null)return;if(!confirm('Aplicar este prazo padrão somente às novas liberações manuais desta formação? Inscritos existentes não serão alterados.'))return;validity.courses[c.slug]=h;persistValidity();redraw()}
function renderDefault(){const c=course();const h=validity.courses[c?.slug];$('course-default').disabled=busy||expiryRunning||c?.inscricaoIndividual?.tipo!=='online';$('course-default-label').textContent=h?'Novas liberações manuais: '+h+' h':'Novas liberações manuais: sem prazo'}
async function checkExpiry(){if(!state||busy||expiryRunning)return;const candidates=records().some(r=>recordId(r)&&active(r)&&expired(r)&&!expiry(r)?.applied);if(!candidates)return;expiryRunning=true;try{const fresh=await call('/api/admin/dados');if(!Array.isArray(fresh.state?.formacoes)||!Array.isArray(fresh.state?.inscricoesIndividuais))throw Error('Dados inválidos');state=fresh.state;}catch(e){status('Não foi possível verificar vencimentos: '+e.message,true);expiryRunning=false;return}const due=records().filter(r=>recordId(r)&&active(r)&&expired(r)&&!expiry(r)?.applied&&state.formacoes.find(f=>f.slug===r.slug)?.inscricaoIndividual?.tipo==='online');if(!due.length){expiryRunning=false;redraw();return}redraw();let n=0,errors=[];try{for(const r of due){try{await call('/api/admin/inscricoes/'+encodeURIComponent(r.id)+'/bloquear','POST',{});validity.people[recordId(r)].applied=true;persistValidity();n++}catch(e){errors.push(r.nome+': '+e.message)}}await load();$('batch-result').textContent=`Vencimentos: ${n} bloqueio(s) aplicado(s). ${errors.length} falha(s).\n`+errors.join('\n')}finally{expiryRunning=false;redraw()}}
async function confirmDelete(list){const d=$('batch-dialog');$('batch-warning').textContent=`Excluir definitivamente ${list.length} inscrição(ões) selecionada(s)?`;$('batch-password').value='';$('batch-error').textContent='';return new Promise(resolve=>{const form=$('batch-confirm'),cancel=$('batch-cancel'),backup=$('batch-backup');let verifying=false;const finish=value=>{form.onsubmit=null;cancel.onclick=null;backup.onclick=null;d.oncancel=null;$('batch-password').value='';d.close();resolve(value)};cancel.onclick=()=>{if(!verifying)finish(false)};d.oncancel=e=>{e.preventDefault();if(!verifying)finish(false)};backup.onclick=async()=>{try{const fresh=await call('/api/admin/dados');downloadJSON('WS_Hub_BACKUP_'+new Date().toISOString().slice(0,10)+'.json',fresh.state);downloadJSON('WS_Hub_PRAZOS_LOCAIS.json',validity)}catch(e){$('batch-error').textContent=e.message}};form.onsubmit=async e=>{e.preventDefault();if(verifying)return;verifying=true;const submit=form.querySelector('[type=submit]');submit.disabled=true;try{const x=await fetch(API+'/api/admin/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({senha:$('batch-password').value})});const d=await x.json();if(!x.ok||!d.token)throw Error(d.erro||'Senha inválida.');token=d.token;try{sessionStorage.setItem(AUTH,token)}catch(_){}finish(true)}catch(e){$('batch-error').textContent=e.message;$('batch-password').value=''}finally{verifying=false;submit.disabled=false}};d.showModal()})}
async function batch(scope,action){if(busy||expiryRunning)return;const list=[...selections[scope]].map(findRecord).filter(Boolean);if(!list.length)return;if(action==='expire'){await setValidity(list);return}busy=true;redraw();try{if(action==='delete'){if(!await confirmDelete(list))return}else if(!confirm('Liberar '+list.length+' inscrição(ões) selecionada(s)?'))return;let done=0,skipped=0,errors=[];for(const r of list){if(action==='approve'&&active(r)){skipped++;continue}try{const url='/api/admin/inscricoes/'+encodeURIComponent(r.id);if(action==='delete'){await call(url,'DELETE');delete validity.people[recordId(r)];persistValidity()}else{await call(url+'/aprovar','POST',{});if(state.formacoes.find(f=>f.slug===r.slug)?.inscricaoIndividual?.tipo==='online')applyAfterApproval(r)}done++}catch(e){errors.push((r.nome||recordId(r))+': '+e.message)}}resetSelection();await load();$('batch-result').textContent=`${done} concluída(s) · ${skipped} já liberada(s) · ${errors.length} falha(s).\n`+errors.join('\n');status($('batch-result').textContent,errors.length>0)}finally{busy=false;redraw()}}
function message(r,f){const p=progress(r,f);const model=r.bloqueada?(expired(r)?'renovacao':'livre'):!r.aprovada?'livre':!p?(r.presencaEm&&!r.certificadoId?'livre':'convite'):p?.done?(r.certificadoId?'conclusao':'certificado'):p?.count?(p.total&&p.count/p.total>=.8?'finalizar':'retomar'):'inicio';const v=expiry(r);WSHubMessages.open({model,nome:String(r.nome||'').trim().split(/\s+/)[0],whatsapp:r.whatsapp||'',formacao:f?.titulo||r.slug,progresso:p?.total?Math.round(p.count/p.total*100)+'%':p?String(p.count)+' aula(s)':'',prazo:v?.until?fmt(v.until):'',link:BASE+'aluno/?curso='+encodeURIComponent(r.slug)});}
function metrics(list,courses){const box=$('tracking-metrics');box.replaceChildren();for(const [label,kind] of [['Total',''],['Aguardando','pending'],['Sem aulas concluídas','zero'],['Em andamento','progress'],['Concluídos','done'],['Certificado pendente','cert'],['Certificados emitidos','issued']]){const b=button('',()=>{$('overview-status').value=kind;filterOverview()});const n=document.createElement('strong');n.textContent=list.filter(r=>matches(r,courses.find(f=>f.slug===r.slug),kind)).length;b.append(n,document.createTextNode(label));box.append(b)}}
function configView(){const c=course();if(!c)return;const z=c.inscricaoIndividual||{};
 $('format').value=z.tipo==='online'?'online':'presencial';
 $('begin').value=local(z.inicio);$('end').value=local(z.termino);$('review').value=local(z.consultaAte);refreshMode();
 $('approval').value=z.liberacao||'automatica';$('limit').value=z.limiteInscritos||50;$('open').checked=z.inscricoesAbertas!==false;
 enrollUrl=BASE+'inscricao/?ref='+encodeURIComponent(c.slug);$('enroll-link').textContent=enrollUrl;$('open-enroll').href=enrollUrl;
 qrUrl=z.tipo!=='online'&&z.presencaChave?BASE+'presenca/?ref='+encodeURIComponent(c.slug)+'&chave='+encodeURIComponent(z.presencaChave):'';
 $('qr-box').hidden=!qrUrl;$('qr-empty').hidden=!!qrUrl;
 $('proof-head').textContent=z.tipo==='online'?'Progresso das aulas':'Presença';
 if(qrUrl){$('presence-link').textContent=qrUrl;try{WSHubQR.draw(qrUrl,$('qr-canvas'),340)}catch(e){status('Não foi possível desenhar o QR: '+e.message,true)}}
 showRows();}
function refreshMode(){const online=$('format').value==='online';$('date-fields').hidden=online;$('presenca-area').hidden=online;$('online-qr-info').hidden=!online;for(const id of ['begin','end','review'])$(id).required=!online;
 $('mode-help').textContent=online?'Inscrição aberta continuamente. Não há data obrigatória nem QR de presença. O certificado será liberado após a conclusão de todas as aulas.':'No presencial, o conteúdo é liberado automaticamente no horário de início configurado e permanece acessível até a data e hora de encerramento do material. A opção de aprovação controla somente se cada cadastro precisa da sua autorização. O QR Code confirma presença; não libera o conteúdo.';}
function showRows(){const c=course();if(!c)return;const list=(state.inscricoesIndividuais||[]).filter(x=>x.slug===c.slug).sort((a,b)=>String(b.inscritoEm).localeCompare(String(a.inscritoEm)));
 $('counts').textContent=`${list.length} inscritos · ${list.filter(x=>x.aprovada&&!x.bloqueada).length} aprovados · ${list.filter(x=>x.presencaEm).length} presenças · ${list.filter(x=>x.certificadoId).length} certificados`;
 visible.course=list;renderDefault();selectionSync('course');const body=$('rows');body.replaceChildren();if(!list.length){const row=body.insertRow(),td=row.insertCell();td.colSpan=8;td.textContent='Ainda não há inscrições nesta formação.';return}
 for(const r of list){const row=body.insertRow();pickRow(row,r,'course');
  const items=[r.nome,(r.email||'')+(r.whatsapp?' · '+r.whatsapp:''),r.bloqueada?'Bloqueada':r.aprovada?'Aprovada':'Aguardando',c.inscricaoIndividual?.tipo==='online'?(progress(r,c).count+' de '+(progress(r,c).total||'total desconhecido')+' aulas'):r.presencaEm?fmt(r.presencaEm):'Não confirmada',r.certificadoId?'Emitido':'Pendente'];
  for(const value of items){const td=row.insertCell();td.textContent=value}
  const vcell=row.insertCell();vcell.textContent=validityLabel(r);vcell.className='validity'+(expired(r)?' expired':'');const cell=row.insertCell(),tools=document.createElement('div');tools.className='actions';
  const actions=[
   ['Editar',()=>personDialog(r),''],
   [r.aprovada&&!r.bloqueada?'Bloquear':'Aprovar',()=>update(r,r.aprovada&&!r.bloqueada?'bloquear':'aprovar'),''],
   ['Novo código',()=>update(r,'novo-codigo'),'']];
  if(c.inscricaoIndividual?.tipo==='online'){
   const lessons=Array.isArray(c.aulas)?c.aulas.length:0;
   const complete=lessons>0&&(r.aulasConcluidas||[]).length>=lessons;
   actions.push([complete?'Desfazer conclusão':'Concluir aulas',()=>setProof(r,'conclusao',!complete),complete?'danger':'positive']);
  }else{
   actions.push([r.presencaEm?'Desconfirmar presença':'Confirmar presença',()=>setProof(r,'presenca',!r.presencaEm),r.presencaEm?'danger':'positive']);
  }
  if(c.inscricaoIndividual?.tipo==='online')actions.push([expiry(r)?'Renovar prazo / permanente':'Definir validade',()=>setValidity([r]),'']);actions.push(['WhatsApp',()=>message(r,c),''],['Excluir',()=>deletePerson(r),'danger']);
  for(const [label,handler,cls] of actions){
   const b=document.createElement('button');b.type='button';b.className='smallbtn'+(cls?' '+cls:'');b.textContent=label;b.disabled=busy||expiryRunning;b.addEventListener('click',handler);tools.append(b);
  }cell.append(tools);
 }}

function renderOverview(){
 const select=$('overview-filter-course'),old=select.value;
 const courses=state?.formacoes||[],records=state?.inscricoesIndividuais||[];
 select.replaceChildren(new Option('Todas as formações',''));
 const slugs=[...new Set(records.map(r=>r.slug))].sort((a,b)=>(courses.find(c=>c.slug===a)?.titulo||a).localeCompare(courses.find(c=>c.slug===b)?.titulo||b,'pt-BR'));
 for(const slug of slugs){const f=courses.find(c=>c.slug===slug);select.append(new Option(f?.titulo||slug,slug));}
 if([...select.options].some(o=>o.value===old))select.value=old;
 filterOverview();
}
function filterOverview(){
 if(!state)return;
 const courses=state.formacoes||[],filter=$('overview-filter-course').value,term=$('overview-search').value.toLocaleLowerCase('pt-BR').trim();
 const scoped=(state.inscricoesIndividuais||[]).filter(r=>{
  const f=courses.find(c=>c.slug===r.slug);
  return (!filter||r.slug===filter)&&(!term||[r.nome,r.whatsapp,r.email,f?.titulo,r.slug].some(v=>String(v||'').toLocaleLowerCase('pt-BR').includes(term)));
 }).sort((a,b)=>String(b.inscritoEm||'').localeCompare(String(a.inscritoEm||'')));
 const age=Number($('overview-age').value||0),kind=$('overview-status').value;const base=scoped.filter(r=>!age||(Number.isFinite(Date.parse(r.inscritoEm))&&Date.now()-Date.parse(r.inscritoEm)>=age*86400000));metrics(base,courses);const records=base.filter(r=>matches(r,courses.find(f=>f.slug===r.slug),kind));visible.overview=records;selectionSync('overview');$('overview-count').textContent=records.length+' inscrição(ões) encontrada(s).';
 const tbody=$('overview-rows');tbody.replaceChildren();
 if(!records.length){const row=tbody.insertRow(),cell=row.insertCell();cell.colSpan=9;cell.textContent='Nenhuma inscrição encontrada.';return;}
 for(const r of records){
  const f=courses.find(c=>c.slug===r.slug);const row=tbody.insertRow();pickRow(row,r,'overview');
  const p=progress(r,f);const proof=p?(p.count+' de '+(p.total||'total desconhecido')+' aulas'+(p.pct!==null?' · '+p.pct+'%':'')+(p.done?' · Concluído':'')):r.presencaEm?'Presença confirmada':'Presença pendente';
  const vals=[f?.titulo||r.slug,r.nome||'—',[r.whatsapp,r.email].filter(Boolean).join(' · ')||'—',r.bloqueada?'Bloqueada':r.aprovada?'Aprovada':'Aguardando',proof,r.certificadoId?'Emitido':'Pendente'];
  vals.forEach(v=>{const td=row.insertCell();td.textContent=v});
  const vcell=row.insertCell();vcell.textContent=fmt(r.inscritoEm)+' · '+validityLabel(r);vcell.className='validity'+(expired(r)?' expired':'');const td=row.insertCell();const button=document.createElement('button');button.type='button';button.className='smallbtn';button.textContent='Gerir';button.disabled=busy||expiryRunning;
  button.addEventListener('click',()=>{
   const c=$('course');if(![...c.options].some(o=>o.value===r.slug)){status('Essa formação não está disponível para gestão nesta tela.',true);return}
   c.value=r.slug;configView();document.getElementById('rows').closest('section').scrollIntoView({behavior:'smooth',block:'start'});
   status('Formação selecionada: '+(f?.titulo||r.slug)+'. Localize o aluno para utilizar Editar, Aprovar, Bloquear ou Excluir.');
  });td.append(button);const msg=document.createElement('button');msg.type='button';msg.className='smallbtn';msg.textContent='WhatsApp';msg.onclick=()=>message(r,f);td.append(msg);
 }
}

async function load(){status('Sincronizando inscrições…');try{const res=await call('/api/admin/dados');state=res.state;if(!Array.isArray(state.formacoes))throw Error('Dados inválidos');
 const previous=$('course').value;$('course').replaceChildren();for(const c of state.formacoes.filter(x=>!['naboa','voz-ativa'].includes(x.slug))){const o=new Option(c.titulo+' ('+c.slug+')',c.slug);$('course').append(o)}
 if(!state.formacoes.some(x=>x.slug===$('course').value)&&!$('course').options.length)throw Error('Cadastre uma formação nova no painel principal antes de configurar inscrições.');
 if([...$('course').options].some(x=>x.value===previous))$('course').value=previous;
 $('app').hidden=false;$('auth').hidden=true;configView();renderOverview();status('Dados atualizados pela API.');if(!busy&&!expiryRunning)void checkExpiry();}catch(e){$('app').hidden=true;$('auth').hidden=false;status(e.message,true)}}
async function update(r,action){if(busy||expiryRunning)return;const desc=action==='novo-codigo'?'Gerar um novo código? O anterior deixará de funcionar.':action==='bloquear'?'Bloquear o acesso deste participante?':'Aprovar a inscrição deste participante?';if(!confirm(desc))return;
 try{const x=await call('/api/admin/inscricoes/'+encodeURIComponent(r.id)+'/'+action,'POST',{});if(action==='aprovar'&&state.formacoes.find(f=>f.slug===r.slug)?.inscricaoIndividual?.tipo==='online')applyAfterApproval(r);if(x.codigo){await navigator.clipboard.writeText(x.codigo).catch(()=>{});alert('Novo código (exibido uma vez; copie e envie ao participante):\n\n'+x.codigo+'\n\nTambém foi tentada a cópia para a área de transferência.')}await load();status('Registro atualizado.')}catch(e){status(e.message,true)}}
// Toda ação de gestão usa o token administrativo; os alunos não recebem essa permissão.
function personDialog(r=null){
 if(busy||expiryRunning)return;
 const d=$('person-dialog');$('person-id').value=r?.id||'';
 $('person-title').textContent=r?'Editar participante':'Inserir participante';
 $('person-name').value=r?.nome||'';$('person-email').value=r?.email||'';$('person-phone').value=r?.whatsapp||'';
 $('person-approved-row').hidden=!!r;$('person-approved').checked=true;
 if(typeof d.showModal==='function')d.showModal();else d.setAttribute('open','');
 $('person-name').focus();
}
$('person-cancel').addEventListener('click',()=>$('person-dialog').close());
$('add-person').addEventListener('click',()=>{
 if(!course()?.inscricaoIndividual?.tipo){status('Salve a modalidade da formação antes de incluir participantes.',true);return}
 personDialog();
});
$('person-form').addEventListener('submit',async e=>{
 e.preventDefault();const id=$('person-id').value,button=e.currentTarget.querySelector('[type=submit]');
 const body={nome:$('person-name').value.trim(),email:$('person-email').value.trim(),whatsapp:$('person-phone').value.trim()};
 button.disabled=true;
 try{
  let result;const previousIds=new Set(records().map(recordId));let deadlineWarning=false;
  if(id){result=await call('/api/admin/inscricoes/'+encodeURIComponent(id),'PATCH',body)}
  else{body.slug=course()?.slug;body.aprovada=$('person-approved').checked;
   result=await call('/api/admin/inscricoes/adicionar','POST',body)}
  $('person-dialog').close();await load();if(!id&&body.aprovada&&course()?.inscricaoIndividual?.tipo==='online'&&validity.courses[body.slug]){const newMatches=records().filter(r=>!previousIds.has(recordId(r))&&r.slug===body.slug&&r.nome===body.nome&&String(r.email||'')===body.email&&String(r.whatsapp||'').replace(/\D/g,'')===body.whatsapp.replace(/\D/g,''));const created=records().find(r=>recordId(r)===String(result.id??result.inscricao?.id??'')&&r.slug===body.slug)||(newMatches.length===1?newMatches[0]:null);if(created)applyAfterApproval(created);else deadlineWarning=true;redraw();}
  if(result.codigo){
   try{await navigator.clipboard.writeText(result.codigo)}catch(_){}
   alert('Participante inserido. Guarde e envie este código individual (exibido uma vez):\n\n'+result.codigo);
  }
  if(deadlineWarning)status('Participante inserido. Defina o prazo na linha do participante (API não identificou o novo registro).',true);else status(id?'Dados do participante corrigidos. Se já havia certificado, a verificação foi atualizada.':'Participante inserido.');
 }catch(err){status(err.message||'Erro ao salvar participante.',true)}finally{button.disabled=false}
});
async function setProof(r,action,confirmada){
 if(busy||expiryRunning)return;
 const label=action==='presenca'?'presença':'conclusão das aulas';
 const promptText=confirmada?'Confirmar administrativamente '+label+' de '+r.nome+'?':
  'Desfazer '+label+' de '+r.nome+'? Se houver certificado individual emitido, ele será invalidado.';
 if(!confirm(promptText))return;
 try{await call('/api/admin/inscricoes/'+encodeURIComponent(r.id)+'/'+action,'POST',{confirmada});
  await load();status((confirmada?'Confirmada':'Desfeita')+' a '+label+' de '+r.nome+'.');
 }catch(e){status(e.message,true)}
}
async function deletePerson(r){
 if(busy||expiryRunning)return;
 if(!confirm('Excluir a inscrição de '+r.nome+'? O acesso será cancelado e seus certificados individuais serão invalidados. Esta operação não pode ser desfeita.'))return;
 try{await call('/api/admin/inscricoes/'+encodeURIComponent(r.id),'DELETE');delete validity.people[recordId(r)];persistValidity();await load();status('Inscrição excluída. Acesso e certificado anterior invalidados.')}catch(e){status(e.message,true)}
}
$('login').addEventListener('submit',async e=>{e.preventDefault();const b=e.currentTarget.querySelector('button');b.disabled=true;try{const r=await fetch(API+'/api/admin/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({senha:$('password').value})});const d=await r.json();if(!r.ok)throw Error(d.erro||'Senha inválida');token=d.token;try{sessionStorage.setItem(AUTH,token)}catch(_){}$('password').value='';await load()}catch(x){status(x.message,true)}finally{b.disabled=false}});
$('overview-search').addEventListener('input',filterOverview);$('overview-filter-course').addEventListener('change',filterOverview);$('overview-reload').addEventListener('click',load);
$('course').addEventListener('change',()=>{selections.course.clear();configView()});$('format').addEventListener('change',refreshMode);
$('config').addEventListener('submit',async e=>{e.preventDefault();const c=course();if(!c)return;const button=$('save');button.disabled=true;try{const data={slug:c.slug,tipo:$('format').value,inicio:$('format').value==='online'?null:iso($('begin').value),termino:$('format').value==='online'?null:iso($('end').value),consultaAte:$('format').value==='online'?null:iso($('review').value),liberacao:$('approval').value,limiteInscritos:Number($('limit').value),inscricoesAbertas:$('open').checked};await call('/api/admin/inscricoes/configurar','POST',data);await load();status('Formação configurada! Link de inscrição disponível'+(data.tipo==='online'?' sem prazo e sem QR de presença.':'; QR de presença disponível.') )}catch(e){status(e.message,true)}finally{button.disabled=false}});
async function copy(s){try{await navigator.clipboard.writeText(s);status('Link copiado.')}catch(_){prompt('Copie o link:',s)}}
$('copy-enroll').addEventListener('click',()=>copy(enrollUrl));$('copy-presence').addEventListener('click',()=>copy(qrUrl));$('refresh').addEventListener('click',load);
$('reset-qr').addEventListener('click',async()=>{if(!confirm('Renovar QR Code? O link antigo deixará de funcionar.'))return;try{await call('/api/admin/inscricoes/'+encodeURIComponent(course().slug)+'/renovar-qr','POST',{});await load();status('Novo QR Code gerado.')}catch(e){status(e.message,true)}});
$('print-qr').addEventListener('click',()=>{const item=$('qr-canvas');const win=window.open('','_blank');if(!win){status('Autorize pop-ups para imprimir.',true);return}const title=course()?.titulo||'Formação';win.document.write('<!doctype html><html><head><title>QR Code de presença</title><style>body{font:22px system-ui;text-align:center;padding:35px;color:#06162b}img{width:380px;max-width:95%}p{font-size:15px}small{font-size:11px}</style></head><body><h1></h1><img><p>Escaneie para confirmar sua presença no treinamento.</p><small></small></body></html>');win.document.querySelector('h1').textContent=title;win.document.querySelector('img').src=item.toDataURL('image/png');win.document.querySelector('small').textContent=qrUrl;win.document.close();win.onload=()=>win.print()});
for(const scope of ['course','overview']){$(scope+'-all').addEventListener('change',e=>{selections[scope]=new Set(e.target.checked?visible[scope].map(recordId).filter(Boolean):[]);redraw()});$(scope+'-batch').querySelectorAll('[data-batch]').forEach(b=>b.onclick=()=>batch(scope,b.dataset.batch))}for(const id of ['overview-status','overview-age'])$(id).addEventListener('change',()=>{selections.overview.clear();filterOverview()});$('course-default').onclick=courseDefault;$('export-validity').onclick=()=>downloadJSON('WS_Hub_PRAZOS_LOCAIS.json',validity);$('apply-expiry').onclick=async()=>{if(!busy&&!expiryRunning){await load();await checkExpiry()}};setInterval(()=>{if(state&&!busy&&!expiryRunning){void checkExpiry()}},60000);if(token)load();else{$('auth').hidden=false;status('Entre com a senha administrativa.')}})();
