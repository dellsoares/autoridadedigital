// WS Hub API — Cloudflare Workers + D1; sem bibliotecas externas.
// A interface existente será conectada a esta API após a implantação.
const encoder = new TextEncoder();
const ACCEPTED_ORIGINS = new Set(['https://wendellsoares.jor.br', 'https://www.wendellsoares.jor.br']);
const MAX_STATE_BYTES = 1_500_000;
const WINDOW_SECONDS = 15 * 60;
const MAX_ERRORS = 8;

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control':'no-store', 'x-content-type-options':'nosniff', ...headers }});
}
function base64url(bytes) {
  let s = ''; for (const byte of bytes) s += String.fromCharCode(byte);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/,'');
}
function from64(s) {
  const raw=atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4));
  return Uint8Array.from(raw, c=>c.charCodeAt(0));
}
async function key(secret) {return crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);}
async function createToken(secret,payload) {
  const msg=base64url(encoder.encode(JSON.stringify(payload)));
  const mac=await crypto.subtle.sign('HMAC',await key(secret),encoder.encode(msg));
  return `${msg}.${base64url(new Uint8Array(mac))}`;
}
async function checkToken(secret,value,scope) {
  try {
    const [message,mac,extra]=String(value||'').split('.');
    if(!message||!mac||extra)return null;
    const valid=await crypto.subtle.verify('HMAC',await key(secret),from64(mac),encoder.encode(message));
    if(!valid)return null;
    const data=JSON.parse(new TextDecoder().decode(from64(message)));
    if(data.scope!==scope || !Number.isSafeInteger(data.exp)||data.exp<=Math.floor(Date.now()/1000))return null;
    return data;
  } catch {return null;}
}
async function digest(value) {
  const hash=await crypto.subtle.digest('SHA-256',encoder.encode(value));return base64url(new Uint8Array(hash));
}
async function same(a,b) {
  const [aa,bb]=await Promise.all([digest(String(a)),digest(String(b))]);
  // Hashes têm tamanho fixo; não faz comparação de strings com diferença de posição detectável.
  let diff=aa.length^bb.length; for(let i=0;i<Math.max(aa.length,bb.length);i++)diff |= (aa.charCodeAt(i)||0)^(bb.charCodeAt(i)||0);
  return diff===0;
}
function bearer(req){return /^Bearer (.+)$/i.exec(req.headers.get('authorization')||'')?.[1]||'';}
function decodeSegment(s) {try {return decodeURIComponent(s)}catch {return ''}}
function validId(v){return typeof v==='string' && /^[a-z0-9][a-z0-9_-]{0,79}$/.test(v)}
function text(v,max=250){return typeof v==='string'?v.slice(0,max):'';}
async function input(req){try {return await req.json();}catch{return null}}
async function load(db) {
  const row=await db.prepare('SELECT revision,payload,updated_at FROM hub_state WHERE id=1').first();
  if(!row) return {revision:0,state:{clientes:[],formacoes:[],propostas:[],settings:{}},updated_at:null};
  return {revision:row.revision,state:JSON.parse(row.payload),updated_at:row.updated_at};
}
function validState(s){
  if(!s||typeof s!=='object'||Array.isArray(s))return false;
  for(const k of ['clientes','formacoes','propostas']) {
    if(!Array.isArray(s[k])||s[k].length>5000||s[k].some(v=>!v||typeof v!=='object'||!validId(v.id)))return false;
    const ids=s[k].map(v=>v.id);if(new Set(ids).size!==ids.length)return false;
  }
  if(!s.settings||typeof s.settings!=='object'||Array.isArray(s.settings))return false;
  if(s.formacoes.some(v=>!validId(v.slug||v.id)))return false;
  return true;
}
function whitelist(item,fields){return Object.fromEntries(fields.filter(k=>item?.[k]!==undefined).map(k=>[k,item[k]]));}
async function attempts(db,identity,good=false){
  const now=Math.floor(Date.now()/1000);
  if(good){await db.prepare('DELETE FROM auth_attempts WHERE fingerprint=?').bind(identity).run();return false;}
  const row=await db.prepare('SELECT count,window_start FROM auth_attempts WHERE fingerprint=?').bind(identity).first();
  if(row && now-row.window_start<WINDOW_SECONDS && row.count>=MAX_ERRORS) return true;
  const count=row && now-row.window_start<WINDOW_SECONDS?row.count+1:1;
  const start=row && now-row.window_start<WINDOW_SECONDS?row.window_start:now;
  await db.prepare('INSERT INTO auth_attempts (fingerprint,count,window_start) VALUES(?,?,?) ON CONFLICT(fingerprint) DO UPDATE SET count=excluded.count,window_start=excluded.window_start').bind(identity,count,start).run();
  return false;
}

// Benefícios e feedbacks: reutilizam o hub_state; nenhuma tabela D1 adicional.
const FEEDBACK_QUESTIONS = [
  ['Muito','Em parte','Pouco'],
  ['Sim','Em parte','Não'],
  ['Excelente','Adequada','Pode melhorar'],
  ['Imediatamente','Em breve','Ainda não sei']
];
const DAY=86400;
function safePercentage(value){
  if(value===undefined || value===null || String(value).trim()==='') return null;
  const n=Number(value);return Number.isInteger(n)&&n>=1&&n<=90?n:null;
}
function safeInputText(value,limit=350){return typeof value==='string'?value.trim().slice(0,limit):'';}
async function appendRecord(db,category,item){
  if(!['feedbacks','recusas'].includes(category))throw Error('Coleção inválida');
  for(let n=0;n<6;n++){
    const {revision,state}=await load(db);
    const existing=Array.isArray(state[category])?state[category]:[];
    if(existing.length>=900)return {ok:false,code:507};
    if(existing.some(x=>x.id===item.id))return {ok:true};
    const next={...state,[category]:[...existing,item]};
    const payload=JSON.stringify(next);
    if(encoder.encode(payload).byteLength>MAX_STATE_BYTES)return {ok:false,code:507};
    let res;
    if(revision===0){res=await db.prepare("INSERT OR IGNORE INTO hub_state(id,revision,payload,updated_at) VALUES(1,1,?,datetime('now'))").bind(payload).run();}
    else{res=await db.prepare("UPDATE hub_state SET revision=revision+1,payload=?,updated_at=datetime('now') WHERE id=1 AND revision=?").bind(payload,revision).run();}
    if(res.meta.changes===1)return {ok:true};
  }
  return {ok:false,code:409};
}
function isVisibleProposal(p){
  const status=String(p?.status||'').trim().toLocaleLowerCase('pt-BR');
  return ['enviada','em negociação','aprovada','concluída'].includes(status) ||
    (status==='rascunho'&&['silvia-naboa','voz-ativa'].includes(p?.id));
}


// Certificados corporativos: modelo e janela decididos pelo servidor, nunca pelo relógio do navegador.
const CERT_WINDOW=48*3600;
const CERT_EMAIL='dell.soares@gmail.com';
function certPlan(c){
  const z=c?.certificacao;
  if(!z||z.modalidade!=='corporativa')return null;
  const start=Date.parse(z.inicio||''),end=Date.parse(z.termino||''),review=Date.parse(z.consultaAte||'');
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||!Number.isFinite(review)||review<end||
    !/^[0-9a-f-]{36}$/.test(String(z.chave||'')))return null;
  return {start,end,review,expire:end+CERT_WINDOW*1000,key:z.chave};
}
function normalizeParticipant(s){
  const raw=safeInputText(s,100).normalize('NFC').replace(/\s+/g,' ').trim();
  if(raw.length<5||raw.length>100||raw.split(' ').length<2||/[0-9<>\x00-\x1f]/.test(raw))return '';
  const particles=new Set(['de','da','do','das','dos','e']);
  return raw.toLocaleLowerCase('pt-BR').split(' ').map((part,i)=>{
    if(i>0&&particles.has(part))return part;
    return part.replace(/(^|[-'’])([\p{L}])/gu,(_m,b,c)=>b+c.toLocaleUpperCase('pt-BR'));
  }).join(' ');
}
function certWindow(c,ms){
  const schedule=certPlan(c);
  if(!schedule)return {ok:false,status:'indisponivel',erro:'Esta formação não possui certificação corporativa configurada.'};
  if(ms<schedule.end)return {ok:false,status:'ainda_nao',erro:'A emissão será liberada após o encerramento do treinamento.'};
  if(ms>=schedule.expire)return {ok:false,status:'expirado',erro:'O prazo de 48 horas terminou. Solicite seu certificado pelo e-mail '+CERT_EMAIL+'.'};
  return {ok:true,status:'disponivel'};
}
function dateIso(v){return Number.isFinite(Date.parse(v||''))?new Date(Date.parse(v)).toISOString():'';}
function certPublicData(course,record=null){
  const plan=certPlan(course);
  return {slug:course.slug,titulo:course.titulo,cliente:course.clienteNome||'',cargaHoraria:Number(course.cargaHoraria)||0,
    inicio:plan?new Date(plan.start).toISOString():null,termino:plan?new Date(plan.end).toISOString():null,
    expiracao:plan?new Date(plan.expire).toISOString():null,
    consultaAte:plan?new Date(plan.review).toISOString():null,
    ...(record?{registro:record.id,participante:record.nome,emitidoEm:record.criadoEm,tipo:record.tipo}:{}),
  };
}
async function appendCertificate(db,rec){
  for(let n=0;n<8;n++){
    const {revision,state}=await load(db);
    const list=Array.isArray(state.certificadosEmissoes)?state.certificadosEmissoes:[];
    if(list.length>=2500)return {ok:false,code:507};
    const payload=JSON.stringify({...state,certificadosEmissoes:[...list,rec]});
    if(encoder.encode(payload).byteLength>MAX_STATE_BYTES)return {ok:false,code:507};
    const write=revision===0?
      await db.prepare("INSERT OR IGNORE INTO hub_state(id,revision,payload,updated_at) VALUES (1,1,?,datetime('now'))").bind(payload).run():
      await db.prepare("UPDATE hub_state SET revision=revision+1,payload=?,updated_at=datetime('now') WHERE id=1 AND revision=?").bind(payload,revision).run();
    if(write.meta.changes===1)return {ok:true};
  }
  return {ok:false,code:409};
}
// Correção e cancelamento administrativos com controle de revisão do D1.
// A exclusão mantém apenas o registro de auditoria e invalida sua verificação pública.
async function changeManualCertificate(db,id,update,action){
  for(let attempt=0;attempt<8;attempt++){
    const {revision,state}=await load(db);
    const records=Array.isArray(state.certificadosEmissoes)?state.certificadosEmissoes:[];
    const pos=records.findIndex(x=>x.id===id);
    if(pos<0)return {ok:false,code:404,erro:'Certificado não localizado.'};
    const current=records[pos];
    if(current.tipo!=='manual')return {ok:false,code:403,erro:'Somente certificados manuais podem ser editados ou excluídos.'};
    if(current.revogadoEm)return {ok:false,code:409,erro:'Este certificado já foi excluído e não pode ser alterado.'};
    const timestamp=new Date().toISOString();
    let next;
    if(action==='delete'){
      next={...current,revogadoEm:timestamp,atualizadoEm:timestamp,
        historico:[...(Array.isArray(current.historico)?current.historico:[]).slice(-9),
          {acao:'exclusao',em:timestamp}]};
    }else{
      const course=state.formacoes.find(x=>x.slug===update?.slug);
      if(!course)return {ok:false,code:422,erro:'A formação selecionada não existe no painel.'};
      const name=normalizeParticipant(update?.nome);
      if(!name)return {ok:false,code:422,erro:'Informe nome e sobrenome válidos.'};
      const data=update?.dataRealizacao;
      if(typeof data!=='string'||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(data)||
         !Number.isFinite(Date.parse(data))||new Date(data).toISOString().slice(0,10)!==data){
        return {ok:false,code:422,erro:'Informe uma data válida no formato dia, mês e ano.'};
      }
      next={...current,nome:name,slug:course.slug,titulo:text(course.titulo,180),
        horas:Number(course.cargaHoraria)||0,termino:data+'T12:00:00-03:00',
        inicio:null,atualizadoEm:timestamp,
        historico:[...(Array.isArray(current.historico)?current.historico:[]).slice(-9),
          {acao:'edicao',em:timestamp,anterior:{nome:current.nome,slug:current.slug,
            titulo:current.titulo,horas:current.horas,termino:current.termino}}]};
    }
    const updated=records.slice();updated[pos]=next;
    const payload=JSON.stringify({...state,certificadosEmissoes:updated});
    if(encoder.encode(payload).byteLength>MAX_STATE_BYTES)return {ok:false,code:507,erro:'Limite de dados atingido. Faça um backup.'};
    const result=await db.prepare("UPDATE hub_state SET revision=revision+1,payload=?,updated_at=datetime('now') WHERE id=1 AND revision=?")
      .bind(payload,revision).run();
    if(result.meta.changes===1)return {ok:true,record:next};
  }
  return {ok:false,code:409,erro:'Outro acesso alterou os dados. Tente novamente.'};
}
function accessWindow(c,ms){
  if(c?.certificacao?.modalidade!=='corporativa')return {ok:true};
  const z=certPlan(c);
  if(!z)return {ok:false,erro:'Configure as datas do treinamento no painel.'};
  if(ms<z.start-30*60000)return {ok:false,erro:'O acesso será liberado 30 minutos antes do início do treinamento.'};
  if(ms>=z.review)return {ok:false,erro:'O período de consulta ao conteúdo terminou.'};
  return {ok:true,exp:Math.floor(z.review/1000)};
}


// --------------------------------------------------------------------------
// WS Hub · inscrição individual presencial, confirmação de presença por QR
// Reaproveita hub_state/D1, tokens HMAC e o certificado premium existente.
// --------------------------------------------------------------------------
function individualSettings(c){
 const cfg=c?.inscricaoIndividual;
 if(!cfg||!['presencial','online'].includes(cfg.tipo))return null;
 const shared={tipo:cfg.tipo,online:cfg.tipo==='online',
   open:cfg.inscricoesAbertas===true,approval:cfg.liberacao==='aprovacao',
   limit:Math.min(Math.max(Number(cfg.limiteInscritos)||300,1),500)};
 // A formação online assíncrona é permanente: nenhuma data é exigida ou
 // calculada no navegador e não existe QR Code de confirmação de presença.
 if(shared.online)return {...shared,begin:null,end:null,review:null,key:null};
 const begin=Date.parse(cfg.inicio||''),end=Date.parse(cfg.termino||''),review=Date.parse(cfg.consultaAte||'');
 if(!Number.isFinite(begin)||!Number.isFinite(end)||end<=begin||!Number.isFinite(review)||review<end||
    !/^[0-9a-f-]{36}$/.test(cfg.presencaChave||''))return null;
 return {...shared,begin,end,review,key:cfg.presencaChave,before:30*60000,after:60*60000};
}
function enrollmentPublic(c,conf){const price=wsCoursePricing(c);return {
 slug:c.slug,titulo:text(c.titulo,180),subtitulo:text(c.subtitulo,240),cargaHoraria:Number(c.cargaHoraria)||0,
 tipo:conf.tipo,experiencia:c.experiencia||null,usaCodigoPadrao:!!sharedStudentCode(c),inicio:conf.online?null:new Date(conf.begin).toISOString(),
 termino:conf.online?null:new Date(conf.end).toISOString(),
 consultaAte:conf.online?null:new Date(conf.review).toISOString(),
 inscricoesAbertas:conf.open,liberacao:conf.approval?'aprovacao':'automatica',
 cobranca:c?.cobranca==='pago'?'pago':'gratuito',precoCentavos:price?.regular||0,
 precoPromocionalCentavos:price?.promo||0,precoAtualCentavos:price?.amount||0
}}
function normMail(value){const s=safeInputText(value,160).toLowerCase();return /^[^\s@]{1,64}@[^\s@]{1,120}\.[a-z]{2,30}$/i.test(s)?s:''}
function normPhone(value){const raw=String(value||'').replace(/\D/g,'');return raw.length>=10&&raw.length<=13?raw:''}
function newStudentCode(){
 const b=crypto.getRandomValues(new Uint8Array(16));
 return 'AL-'+[...b].map(x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();
}
function readableStudentCode(name,phone){
 const first=String(name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/\s+/)[0]
   .replace(/[^A-Za-z]/g,'').toLocaleLowerCase('pt-BR');
 const digits=normPhone(phone);
 return first&&digits?first+digits.slice(-4):'';
}
function sharedStudentCode(course){return String(course?.senha||'').trim().toLocaleUpperCase('pt-BR');}
function configuredStudentCode(course,name,phone){return sharedStudentCode(course)||readableStudentCode(name,phone);}

async function studentHash(secret,code){return digest(secret+'|individual|'+String(code||'').trim().toUpperCase())}
async function mutateIndividual(db,transform){
 for(let tries=0;tries<9;tries++){
  const {revision,state}=await load(db),out=await transform(state);
  if(!out?.ok)return out||{ok:false,code:422,erro:'Dados inválidos.'};
  const payload=JSON.stringify(state);
  if(encoder.encode(payload).byteLength>MAX_STATE_BYTES)return {ok:false,code:507,erro:'Limite do armazenamento atingido. Faça um backup.'};
  const r=revision===0?
    await db.prepare("INSERT OR IGNORE INTO hub_state(id,revision,payload,updated_at) VALUES (1,1,?,datetime('now'))").bind(payload).run():
    await db.prepare("UPDATE hub_state SET revision=revision+1,payload=?,updated_at=datetime('now') WHERE id=1 AND revision=?")
      .bind(payload,revision).run();
  if(r.meta.changes===1)return out;
 }
 return {ok:false,code:409,erro:'Os dados foram alterados simultaneamente. Tente novamente.'};
}
function getEnrollment(state,auth,slug){
 if(!auth||auth.scope!=='aluno-individual'||auth.slug!==slug)return null;
 const r=(state.inscricoesIndividuais||[]).find(r=>r.id===auth.inscricaoId&&r.slug===slug&&r.aprovada===true&&!r.bloqueada);
 return r&&String(auth.cv||'')===String(r.codigoVersao||'')?r:null;
}
const reviewDefault='https://g.page/r/CT0vb5s-JIV1EAE/review';
function allowedReview(v){return typeof v==='string'&&v.length<500&&/^https:\/\/(g\.page\/r\/[\w-]+\/review|search\.google\.com\/local\/writereview\?placeid=[\w-]+|maps\.app\.goo\.gl\/[\w-]+)$/.test(v)}
function reviewURL(state,slug){
 const url=state.reviewLinks?.[slug]??state.reviewDefault??reviewDefault;
 return allowedReview(url)?url:'';
}
const WS_OPTIONS151=[["Textos e tom de voz", "Imagens", "Identidade da marca", "Organização da página", "Botões e chamadas", "Depoimentos e provas", "Revisão final", "Ainda não fiz alterações"], ["Muito fácil", "Fácil", "Nem fácil nem difícil", "Difícil", "Muito difícil"], ["Tudo", "A maior parte", "Uma pequena parte", "Nada", "Ainda não tentei"], ["Textos e tom de voz", "Imagens", "Identidade da marca", "Organização da página", "Botões e chamadas", "Depoimentos e provas", "Outro aspecto", "Ainda não decidi", "Nada por enquanto"]];
const WS_PILOT150='7-passos-sem-cara-de-ia';
function wsFinal150(c){return c?.slug===WS_PILOT150||c?.experiencia==='jovens'}
// Confirmed course purchases include the certificate, even on reused registrations.
async function wsPaidIds154(db,slug){
 const found=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='ws_payment_orders'").first();
 if(!found)return new Set();
 const paid=await db.prepare(`SELECT DISTINCT m.id FROM ws_matriculas m JOIN ws_payment_orders p
 ON p.aluno_id=m.aluno_id AND p.curso_slug=m.curso_slug
 WHERE m.curso_slug=? AND p.status='paid'`).bind(slug).all();
 return new Set(paid.results.map(x=>x.id));
}
async function wsOwes154(db,c,r){
 return wsPlan153(c,r).pendente&&!(await wsPaidIds154(db,c.slug)).has(r.id);
}
function wsPlan153(c,r){
 const paid=c.cobranca==='pago',extra=!paid&&c.certOpcional===true&&individualSettings(c)?.online;
 const mode=paid?'pago':extra?'opcional':'gratuito';
 const included=!!(extra&&r&&(r.certificadoId||r.certLiberadoEm||r.criadoPeloPagamento));if(included)return {mode:'incluso',valor:0,url:'',pendente:false};
 return {mode,valor:paid?Number(c.precoCentavos):extra?c.certPreco:0,url:extra?c.certUrl:'',
 pendente:!!(extra&&r&&!r.certificadoId&&!r.certLiberadoEm&&!r.criadoPeloPagamento)};
}
function validSurvey(b){return Array.isArray(b?.respostas)&&b.respostas.length===4&&b.respostas.every(n=>Number.isInteger(n)&&n>=1&&n<=5)&&typeof (b.comentario??'')==='string'&&(b.comentario||'').length<=1000}
function studentPublic(r,conf,course){
 const lessons=Array.isArray(course?.aulas)?course.aulas:[];
 const valid=new Set((Array.isArray(r.aulasConcluidas)?r.aulasConcluidas:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<lessons.length));
 const finished=lessons.length>0&&valid.size===lessons.length;
 const needsFeedback=conf.online&&wsFinal150(course)&&!r.feedbackConcluidoEm&&!r.certificadoId;
 const plano=wsPlan153(course,r);
 return {plano,nome:r.nome,email:r.email,tipo:conf.tipo,aprovada:!!r.aprovada,
 presencaConfirmada:!!r.presencaEm,presencaEm:r.presencaEm||null,
 termino:conf.online?null:new Date(conf.end).toISOString(),
 aulasConcluidas:[...valid].sort((a,b)=>a-b),totalAulas:lessons.length,
 concluidoEm:r.concluidoEm||null,
 certificadoEmitido:!!r.certificadoId,certificadoId:r.certificadoId||null,
 feedbackObrigatorio:conf.online&&wsFinal150(course),feedbackConcluido:!!(r.feedbackConcluidoEm||r.certificadoId),feedbackPendente:finished&&needsFeedback,
 podeEmitir:conf.online?(finished&&!needsFeedback&&!plano.pendente):!!r.presencaEm&&Date.now()>=conf.end,
 prazoConteudo:conf.online?null:new Date(conf.review).toISOString()
 }
}
function presencaWindow(conf,at){
 if(at<conf.end-conf.before)return {ok:false,status:'ainda_nao',erro:'A confirmação de presença será liberada perto do encerramento da aula.'};
 if(at>=conf.end+conf.after)return {ok:false,status:'encerrada',erro:'A confirmação de presença foi encerrada. Procure o responsável pela formação.'};
 return {ok:true,status:'aberta'};
}
function individualCert(course,rec,enroll){return {
 slug:course.slug,titulo:rec.titulo,cliente:course.clienteNome||'',cargaHoraria:rec.horas,
 inicio:rec.inicio,termino:rec.termino,emitidoEm:rec.criadoEm,
 registro:rec.id,participante:rec.nome,tipo:'individual',
 validacao:'/wshub/certificado/verificar/?id='+encodeURIComponent(rec.id)
}}


// ==========================================================================
// WS Hub · Identidade Google e acesso único (adição compatível com a API v1)
// Sem alterar as rotas anteriores. O Client ID é público; segredos não são incluídos.
// ==========================================================================
const WS_GOOGLE_CLIENT_ID='697072957831-sm4l8viflco9duib5eu0fhtvb6drebld.apps.googleusercontent.com';
const WS_GOOGLE_JWKS='https://www.googleapis.com/oauth2/v3/certs';
const WS_SESSION_SECONDS=7*24*60*60;
let wsGoogleKeys={expires:0,keys:[]};

async function wsVerifyGoogle(credential){
 if(typeof credential!=='string'||credential.length<100||credential.length>12000)throw Error('Credencial Google inválida.');
 const parts=credential.split('.');if(parts.length!==3)throw Error('Credencial Google inválida.');
 let header,claims;
 try{header=JSON.parse(new TextDecoder().decode(from64(parts[0])));claims=JSON.parse(new TextDecoder().decode(from64(parts[1])))}
 catch{throw Error('Credencial Google inválida.');}
 if(header.alg!=='RS256'||typeof header.kid!=='string'||header.kid.length>256)throw Error('Assinatura Google inválida.');
 const now=Math.floor(Date.now()/1000);
 if(!['accounts.google.com','https://accounts.google.com'].includes(claims.iss)||
    claims.aud!==WS_GOOGLE_CLIENT_ID|| (claims.azp&&claims.azp!==WS_GOOGLE_CLIENT_ID)||
    !Number.isSafeInteger(claims.exp)||claims.exp<=now||
    !Number.isSafeInteger(claims.iat)||claims.iat>now+120||claims.iat<now-86400||
    (claims.nbf&&claims.nbf>now+120)||
    !claims.sub||typeof claims.sub!=='string'||claims.sub.length>255||
    claims.email_verified!==true||!normMail(claims.email))throw Error('Identidade Google não validada.');
 if(Date.now()>=wsGoogleKeys.expires){
   const response=await fetch(WS_GOOGLE_JWKS,{headers:{'Accept':'application/json'}});
   if(!response.ok)throw Error('Não foi possível validar a chave do Google.');
   const jwks=await response.json();if(!Array.isArray(jwks.keys))throw Error('Chaves de autenticação indisponíveis.');
   wsGoogleKeys={keys:jwks.keys,expires:Date.now()+Math.min(300000,Math.max(60000,Number((response.headers.get('cache-control')||'').match(/max-age=(\d+)/)?.[1]||300)*1000))};
 }
 let jwk=wsGoogleKeys.keys.find(x=>x.kid===header.kid&&x.kty==='RSA'&&x.use==='sig');
 if(!jwk){
   // Rotação de chaves Google: forçar uma nova busca, uma única vez.
   wsGoogleKeys.expires=0;
   const response=await fetch(WS_GOOGLE_JWKS,{headers:{'Accept':'application/json'}});
   if(!response.ok)throw Error('Não foi possível validar a chave do Google.');
   const keys=(await response.json()).keys||[];wsGoogleKeys={keys,expires:Date.now()+60000};
   jwk=keys.find(x=>x.kid===header.kid&&x.kty==='RSA'&&x.use==='sig');
 }
 if(!jwk)throw Error('Assinatura Google não reconhecida.');
 const pub=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
 const verified=await crypto.subtle.verify('RSASSA-PKCS1-v1_5',pub,from64(parts[2]),encoder.encode(parts[0]+'.'+parts[1]));
 if(!verified)throw Error('Assinatura Google não validada.');
 return {sub:claims.sub,authoritative:normMail(claims.email).endsWith('@gmail.com')||!!(typeof claims.hd==='string'&&claims.hd.trim()),email:normMail(claims.email),nome:text(claims.name||claims.given_name||claims.email.split('@')[0],100)};
}
function wsRandomToken(){return base64url(crypto.getRandomValues(new Uint8Array(32)));}
async function wsFindAccount(db,google){
 const identity=await db.prepare("SELECT a.id,a.nome,a.email FROM ws_identidades i INNER JOIN ws_alunos a ON a.id=i.aluno_id WHERE i.provedor='google' AND i.id_provedor=?").bind(google.sub).first();
 if(identity){
  // O sub do Google continua sendo a identidade primária já vinculada.
  await db.prepare("UPDATE ws_alunos SET nome=?,email=?,atualizado_em=datetime('now') WHERE id=?").bind(google.nome,google.email,identity.id).run();
  return {id:identity.id,nome:google.nome,email:google.email};
 }
 // O e-mail verificado pelo Google pode vincular uma conta preexistente com
 // o mesmo endereço. Não cria um segundo aluno nem associa por telefone/nome.
 const existing=await db.prepare('SELECT id,nome,email FROM ws_alunos WHERE email=? COLLATE NOCASE LIMIT 1').bind(google.email).first();
 if(existing){
  try{
   await db.prepare("INSERT INTO ws_identidades(provedor,id_provedor,aluno_id,email_confirmado) VALUES('google',?,?,?)").bind(google.sub,existing.id,google.email).run();
   return {id:existing.id,nome:existing.nome,email:existing.email};
  }catch(err){
   const again=await db.prepare("SELECT a.id,a.nome,a.email FROM ws_identidades i JOIN ws_alunos a ON a.id=i.aluno_id WHERE i.provedor='google' AND i.id_provedor=?").bind(google.sub).first();
   if(again)return again;throw err;
  }
 }
 const id=crypto.randomUUID();
 try{
  await db.batch([
   db.prepare('INSERT INTO ws_alunos(id,nome,email) VALUES(?,?,?)').bind(id,google.nome,google.email),
   db.prepare("INSERT INTO ws_identidades(provedor,id_provedor,aluno_id,email_confirmado) VALUES('google',?,?,?)").bind(google.sub,id,google.email)
  ]);
  return {id,nome:google.nome,email:google.email};
 }catch(err){
  const again=await db.prepare("SELECT a.id,a.nome,a.email FROM ws_identidades i INNER JOIN ws_alunos a ON a.id=i.aluno_id WHERE i.provedor='google' AND i.id_provedor=?").bind(google.sub).first();
  if(again)return again;
  throw err;
 }
}
async function wsSession(db,req){
 const token=bearer(req);
 if(!token||token.length<20||token.length>256)return null;
 const tokenHash=await digest(token);
 const row=await db.prepare("SELECT s.id AS sessao_id,a.id AS aluno_id,a.nome,a.email FROM ws_sessoes s INNER JOIN ws_alunos a ON a.id=s.aluno_id WHERE s.token_hash=? AND s.revogada_em IS NULL AND datetime(s.expira_em)>datetime('now')").bind(tokenHash).first();
 return row||null;
}
async function wsLegacyEnrollment(env,aluno,slug){
 const mat=await env.DB.prepare('SELECT id,situacao FROM ws_matriculas WHERE aluno_id=? AND curso_slug=?').bind(aluno.aluno_id,slug).first();
 if(!mat)return null;
 const {state}=await load(env.DB);
 const course=state.formacoes.find(c=>c.slug===slug&&c.status==='Ativa');
 const r=(state.inscricoesIndividuais||[]).find(r=>r.id===mat.id&&r.slug===slug);
 if(!r||!course||r.bloqueada)return null;
 return {course,r,mat};
}
// Comercialização por formação. Os valores são armazenados em centavos no hub_state.
function wsCoursePricing(course){
 if(course?.cobranca!=='pago')return {paid:false,regular:0,promo:0,amount:0};
 const regular=Number(course.precoCentavos),promo=Number(course.precoPromocionalCentavos||0);
 if(!Number.isSafeInteger(regular)||regular<100)return null;
 if(promo!==0&&(!Number.isSafeInteger(promo)||promo<100||promo>=regular))return null;
 return {paid:true,regular,promo:promo||0,amount:promo||regular};
}

// Apenas dados do pedido pertencente à conta autenticada; não inclui dados pessoais.
const WS_CHECKOUT_MINUTES=15;
function wsPendingCheckout(order){
 if(order?.status!=='pending')return null;
 const expiry=Date.parse(order.expires_at||'');
 if(!Number.isFinite(expiry)||expiry<=Date.now())return null;
 let url='';try{const parsed=new URL(order.checkout_url||'');if(parsed.protocol==='https:')url=parsed.href}catch{}
 return {checkoutUrl:url,expiraEm:new Date(expiry).toISOString(),valorCentavos:Number(order.amount)||0,
  valorOriginalCentavos:Number(order.regular_amount)||Number(order.amount)||0,
  descontoCentavos:Number(order.discount_amount)||0,cupom:order.coupon_code||null,
  campanha:order.campaign_id||null};
}
function wsResumeCheckout(order,extra={}){
 const p=wsPendingCheckout(order);
 if(!p||!p.checkoutUrl)return {erro:'O checkout está sendo preparado. Atualize a situação em instantes.',code:409,...(p?{checkoutPendente:p}:{})};
 return {ok:true,pago:false,reutilizado:true,checkout_url:p.checkoutUrl,order_nsu:order.order_nsu,
  valorCentavos:p.valorCentavos,valorOriginalCentavos:p.valorOriginalCentavos,descontoCentavos:p.descontoCentavos,
  oferta:p.cupom||p.campanha||null,checkoutPendente:p,...extra};
}
async function wsOverview(env,aluno){
 const {state}=await load(env.DB);
 await wsEnsurePaymentTable(env.DB);
 const pendingRows=await env.DB.prepare("SELECT curso_slug,checkout_url,amount,regular_amount,discount_amount,coupon_code,campaign_id,expires_at,status FROM ws_payment_orders WHERE aluno_id=? AND status='pending' AND datetime(expires_at)>datetime('now')").bind(aluno.aluno_id).all();
 const pendingBySlug=new Map((pendingRows.results||[]).map(order=>[order.curso_slug,wsPendingCheckout(order)]).filter(([,p])=>p));
 const courtesyRows=await env.DB.prepare("SELECT course_slug FROM ws_commercial_courtesies WHERE email=? AND status='active'").bind(normMail(aluno.email)).all();
 const courtesySlugs=new Set((courtesyRows.results||[]).map(x=>x.course_slug));
 const enrolled=await env.DB.prepare('SELECT id,curso_slug,situacao FROM ws_matriculas WHERE aluno_id=? ORDER BY criada_em DESC').bind(aluno.aluno_id).all();
 const paidSlugs=new Set((await env.DB.prepare("SELECT DISTINCT curso_slug FROM ws_payment_orders WHERE aluno_id=? AND status='paid'").bind(aluno.aluno_id).all()).results.map(r=>r.curso_slug));
 const formacoes=[];
 // Uma matrícula antiga só oculta um curso da lista de disponíveis se seu
 // registro ainda existir e corresponder à mesma formação. Vínculos órfãos
 // permanecem intactos no banco até uma nova inscrição confirmada pelo aluno.
 const matriculasValidas=new Set();
 for(const m of enrolled.results||[]){
   const course=state.formacoes.find(c=>c.slug===m.curso_slug&&c.status==='Ativa');
   const rec=(state.inscricoesIndividuais||[]).find(r=>r.id===m.id&&r.slug===m.curso_slug);
   if(!course||!rec)continue;
   matriculasValidas.add(m.curso_slug);
   const total=Array.isArray(course.aulas)?course.aulas.length:0;
   const concluido=(rec.aulasConcluidas||[]).filter(i=>Number.isInteger(i)&&i>=0&&i<total).length;
   formacoes.push({slug:course.slug,titulo:text(course.titulo,180),subtitulo:text(course.subtitulo,180),totalAulas:total,concluidas:concluido,
    experiencia:course.experiencia||null, situacao:rec.bloqueada?'bloqueada':rec.aprovada?(total>0&&concluido===total?'concluida':'ativa'):'pendente',
    plano:wsPlan153(course,paidSlugs.has(course.slug)?{...rec,criadoPeloPagamento:true}:rec),online:!!individualSettings(course)?.online,feedbackConcluido:!!rec.feedbackConcluidoEm,certificadoId:rec.certificadoId||null});
 }
 const disponiveis=state.formacoes.filter(c=>c.status==='Ativa'&&individualSettings(c)&&(individualSettings(c).open||pendingBySlug.has(c.slug))&&
  wsCoursePricing(c)!==null&&!matriculasValidas.has(c.slug))
 .map(c=>{const price=wsCoursePricing(c);return {slug:c.slug,titulo:text(c.titulo,180),subtitulo:text(c.subtitulo,180),
  plano:wsPlan153(c),tipo:individualSettings(c).tipo,cobranca:price.paid?'pago':'gratuito',cortesia:courtesySlugs.has(c.slug),
  precoCentavos:price.regular,precoPromocionalCentavos:price.promo,precoAtualCentavos:price.amount,checkoutPendente:pendingBySlug.get(c.slug)||null};});
 const profile=await wsGetProfile(env.DB,aluno.aluno_id).catch(()=>({telefone:''}));
 const fromPassword=await env.DB.prepare('SELECT telefone FROM ws_senhas_contas WHERE aluno_id=? LIMIT 1').bind(aluno.aluno_id).first().catch(()=>null);
 return {ok:true,aluno:{nome:aluno.nome,email:aluno.email,telefone:profile.telefone||fromPassword?.telefone||''},formacoes,disponiveis};
}
async function wsEnroll(env,aluno,body){
 // Esta rotina concilia a inscricao ja gravada no cadastro legado e a matricula Google.
 // Toda falha recebe um codigo de etapa para o suporte, sem expor dados pessoais.
 let etapa='M01';
 try {
  const slug=body?.slug;
  if(!validId(slug))return {erro:'Formação inválida.',code:422};
  etapa='M02';
  const {state}=await load(env.DB);
  const course=state.formacoes.find(c=>c.slug===slug&&c.status==='Ativa');
  const conf=individualSettings(course),pricing=wsCoursePricing(course);
  if(!conf||!conf.open)return {erro:'As inscrições desta formação não estão abertas.',code:403};
  if(!pricing)return {erro:'O preço desta formação está incompleto. Avise o administrador.',code:422};
  if(pricing.paid)return {erro:'Esta formação exige pagamento. Utilize a opção Comprar curso.',code:402};
  etapa='M03';
  const existing=await env.DB.prepare('SELECT id FROM ws_matriculas WHERE aluno_id=? AND curso_slug=?')
    .bind(aluno.aluno_id,slug).first();
  if(existing){
   const rec=(state.inscricoesIndividuais||[]).find(r=>r&&r.id===existing.id&&r.slug===slug);
   if(rec){
    if(rec.bloqueada)return {erro:'Esta matrícula está bloqueada. Procure o administrador.',code:403};
    return {ok:true,existente:true,slug,aprovada:!!rec.aprovada};
   }
   // Uma associação órfã não equivale a uma matrícula válida.
   // A recuperação só ocorre após validar novamente nome, telefone,
   // consentimento e uma inscrição oficial nesta formação.

  }
  etapa='M04';
  const related=await env.DB.prepare('SELECT id FROM ws_matriculas WHERE aluno_id=? LIMIT 1')
    .bind(aluno.aluno_id).first();
  const prev=(state.inscricoesIndividuais||[]).find(r=>r&&r.id===related?.id);
  const profile=await wsGetProfile(env.DB,aluno.aluno_id).catch(()=>({telefone:''}));
  const savedPhone=await env.DB.prepare('SELECT telefone FROM ws_senhas_contas WHERE aluno_id=? LIMIT 1').bind(aluno.aluno_id).first().catch(()=>null);
  const phone=normPhone(profile.telefone||savedPhone?.telefone||body?.whatsapp||prev?.whatsapp||'');
  const nome=normalizeParticipant(aluno.nome);
  if(!nome)return {erro:'Seu cadastro precisa ter nome e sobrenome. Solicite ajuste ao suporte.',code:422};
  if(!phone||body?.consentimento!==true)return {erro:'Informe o celular com DDD e aceite o aviso de privacidade.',code:422};
  const email=normMail(aluno.email);
  if(!email)return {erro:'Seu cadastro não possui um e-mail válido.',code:422};
  etapa='M05';
  const answer=await mutateIndividual(env.DB,async latest=>{
   const c=latest.formacoes.find(x=>x.slug===slug&&x.status==='Ativa');
   const settings=individualSettings(c),pricing=wsCoursePricing(c);
   if(!settings?.open)return {ok:false,code:403,erro:'Inscrições encerradas.'};
   if(!pricing)return {ok:false,code:422,erro:'O preço desta formação está incompleto.'};
   if(pricing.paid)return {ok:false,code:402,erro:'Esta formação exige pagamento. Utilize a opção Comprar curso.'};
   const arr=Array.isArray(latest.inscricoesIndividuais)?latest.inscricoesIndividuais:[];
   const sameMail=arr.find(r=>r&&r.slug===slug&&normMail(r.email)===email);
   if(sameMail){
    if(sameMail.bloqueada)return {ok:false,code:403,erro:'Esta inscrição está bloqueada. Procure o administrador.'};
    return {ok:true,inscricaoId:sameMail.id,aprovada:!!sameMail.aprovada,existente:true};
   }
   if(arr.length>=1800)return {ok:false,code:507,erro:'Limite do cadastro atingido.'};
   if(arr.filter(r=>r&&r.slug===slug&&!r.bloqueada).length>=settings.limit)return {ok:false,code:409,erro:'Vagas preenchidas.'};
   if(arr.some(r=>r&&r.slug===slug&&r.whatsapp===phone))
     return {ok:false,code:409,erro:'Este celular já está inscrito nesta formação.'};
   const codigo=configuredStudentCode(c,nome,phone);
   if(!codigo)return {ok:false,code:422,erro:'Não foi possível registrar a inscrição.'};
   const shared=!!sharedStudentCode(c),codigoHash=shared?null:await studentHash(env.TOKEN_SECRET,codigo);
   if(!shared&&arr.some(r=>r&&r.slug===slug&&r.codigoHash===codigoHash))
     return {ok:false,code:409,erro:'Cadastro com código semelhante. Contate o suporte.'};
   const id='ins-'+crypto.randomUUID();
   latest.inscricoesIndividuais=[...arr,{id,slug,nome,email,whatsapp:phone,codigoHash,
     codigoVersao:crypto.randomUUID(),aprovada:!settings.approval,bloqueada:false,
     presencaEm:null,certificadoId:null,inscritoEm:new Date().toISOString()}];
   return {ok:true,inscricaoId:id,aprovada:!settings.approval,existente:false};
  });
  if(!answer?.ok)return {erro:answer?.erro||'Não foi possível matricular.',code:answer?.code||422};
  if(!answer.inscricaoId)return {erro:'O cadastro não retornou o identificador da matrícula (M05A).',code:409};
  etapa='M06';
  try {
   // Não vincular a uma conta uma inscrição que já pertence a outro aluno.
   // Isso protege registros anteriores, inclusive os criados no login legado.
   const owner=await env.DB.prepare('SELECT aluno_id FROM ws_matriculas WHERE id=? LIMIT 1')
     .bind(answer.inscricaoId).first();
   if(owner&&owner.aluno_id!==aluno.aluno_id)
     return {erro:'Esta inscrição já está vinculada a outra conta. Procure o administrador (M06A).',code:409};
   if(existing){
    // Repara somente o vínculo órfão deste aluno e desta formação.
    // O registro e o progresso de outras inscrições não são alterados.
    const updated=await env.DB.prepare('UPDATE ws_matriculas SET id=?,situacao=? WHERE aluno_id=? AND curso_slug=? AND id=?')
      .bind(answer.inscricaoId,answer.aprovada?'ativa':'pendente',aluno.aluno_id,slug,existing.id).run();
    if(updated.meta?.changes!==1)throw Error('Vínculo modificado em outra sessão.');
   }else{
    await env.DB.prepare('INSERT OR IGNORE INTO ws_matriculas(id,aluno_id,curso_slug,situacao) VALUES(?,?,?,?)')
      .bind(answer.inscricaoId,aluno.aluno_id,slug,answer.aprovada?'ativa':'pendente').run();
   }
  }catch(err){
   console.error('WS Hub matricula M06',err);
   return {erro:'Inscrição registrada, mas não foi possível vincular ao seu acesso (M06). Tente novamente.',code:503};
  }
  etapa='M07';
  const linked=await env.DB.prepare('SELECT id FROM ws_matriculas WHERE aluno_id=? AND curso_slug=?')
    .bind(aluno.aluno_id,slug).first();
  if(!linked||linked.id!==answer.inscricaoId)
   return {erro:'Inscrição registrada, mas a vinculação precisa de revisão (M07).',code:409};
  return {ok:true,slug,aprovada:!!answer.aprovada,existente:!!answer.existente};
 }catch(err){
  console.error('WS Hub matricula '+etapa,err);
  return {erro:'Não foi possível concluir a matrícula (código '+etapa+'). Informe esse código ao suporte.',code:500};
 }
}

// ==========================================================================

// WS Hub · regras comerciais adicionais (campanhas, cupons e cortesias).
function wsOfferWindow(offer,now=Date.now()){
 const start=offer?.startsAt?Date.parse(offer.startsAt):0;
 const end=offer?.endsAt?Date.parse(offer.endsAt):Number.MAX_SAFE_INTEGER;
 return Number.isFinite(start)&&Number.isFinite(end)&&now>=start&&now<end;
}
function wsDiscountAmount(base,offer){
 const type=offer?.discountType==='fixed'?'fixed':'percent';
 const value=Number(offer?.discountValue);
 if(!Number.isSafeInteger(value)||value<=0)return null;
 const discount=type==='percent'?Math.floor(base*Math.min(value,90)/100):Math.min(value,base-100);
 if(!Number.isSafeInteger(discount)||discount<1||base-discount<100)return null;
 return discount;
}
function wsNormalizeCommercialConfig(raw){
 const campaigns=Array.isArray(raw?.campaigns)?raw.campaigns:[];
 const coupons=Array.isArray(raw?.coupons)?raw.coupons:[];
 if(campaigns.length>100||coupons.length>500)throw Error('Limite de campanhas ou cupons excedido.');
 const ids=new Set(),codes=new Set();
 const dateOk=v=>!v||(typeof v==='string'&&Number.isFinite(Date.parse(v)));
 const cleanCampaigns=campaigns.map(c=>{
  const id=String(c?.id||'').trim();if(!validId(id)||ids.has(id))throw Error('Identificador de campanha inválido ou repetido.');ids.add(id);
  const hasDiscount=c.hasDiscount!==false,discountType=c.discountType==='fixed'?'fixed':'percent',discountValue=hasDiscount?Number(c.discountValue):0;
  if(hasDiscount&&(!Number.isSafeInteger(discountValue)||discountValue<1||(discountType==='percent'&&discountValue>90)||(discountType==='fixed'&&discountValue<100)))throw Error('Desconto inválido na campanha '+id+'.');
  if(!dateOk(c.startsAt)||!dateOk(c.endsAt)||!c.startsAt||!c.endsAt||Date.parse(c.endsAt)<=Date.parse(c.startsAt))throw Error('Informe início e término válidos para a campanha '+id+'.');
  const courseSlug=String(c.courseSlug||'').trim();if(courseSlug&&!validId(courseSlug))throw Error('Curso inválido na campanha '+id+'.');
  const popupStartAt=c.popupStartAt||c.startsAt,popupEndAt=c.popupEndAt||c.endsAt;
  if(!dateOk(popupStartAt)||!dateOk(popupEndAt)||Date.parse(popupEndAt)<=Date.parse(popupStartAt))throw Error('Período de exibição do pop-up inválido na campanha '+id+'.');
  const imageUrl=text(c.imageUrl,500).trim();if(imageUrl&&!( /^https:\/\//i.test(imageUrl)||(imageUrl.startsWith('/')&&!imageUrl.startsWith('//')) ))throw Error('A imagem deve usar HTTPS ou um caminho local do WS Hub.');
  const accentColor=/^#[0-9a-f]{6}$/i.test(c.accentColor||'')?c.accentColor:'#f3bd4b';
  return {id,name:text(c.name,120).trim()||id,active:c.active===true,hasDiscount,autoApply:hasDiscount&&c.autoApply!==false,courseSlug,
   discountType,discountValue,startsAt:c.startsAt,endsAt:c.endsAt,maxUses:Math.max(0,Math.min(100000,Number(c.maxUses)||0)),
   popupEnabled:c.popupEnabled===true,popupStartAt,popupEndAt,displayOn:['all','home','catalog'].includes(c.displayOn)?c.displayOn:'all',
   frequency:['once','daily','everyVisit'].includes(c.frequency)?c.frequency:'daily',delaySeconds:Math.max(0,Math.min(30,Number(c.delaySeconds)||0)),
   badgeText:text(c.badgeText,50).trim()||'OFERTA ESPECIAL',headline:text(c.headline,140).trim()||'Uma oportunidade para avançar',
   body:text(c.body,500).trim(),imageUrl,accentColor,ctaText:text(c.ctaText,70).trim()||'Quero aproveitar',
   ctaCourseSlug:validId(c.ctaCourseSlug||'')?c.ctaCourseSlug:'',ctaUrl:text(c.ctaUrl,500).trim(),priority:Math.max(0,Math.min(1000,Number(c.priority)||0))};
 });
 const cleanCoupons=coupons.map(c=>{
  const id=String(c?.id||'').trim();if(!validId(id)||ids.has(id))throw Error('Identificador de cupom inválido ou repetido.');ids.add(id);
  const code=String(c.code||'').trim().toUpperCase();if(!/^[A-Z0-9_-]{3,30}$/.test(code)||codes.has(code))throw Error('Código de cupom inválido ou repetido.');codes.add(code);
  const discountType=c.discountType==='fixed'?'fixed':'percent',discountValue=Number(c.discountValue);
  if(!Number.isSafeInteger(discountValue)||discountValue<1||(discountType==='percent'&&discountValue>90)||(discountType==='fixed'&&discountValue<100))throw Error('Desconto inválido no cupom '+code+'.');
  if(!dateOk(c.startsAt)||!dateOk(c.endsAt)||(c.startsAt&&c.endsAt&&Date.parse(c.endsAt)<=Date.parse(c.startsAt)))throw Error('Validade inválida no cupom '+code+'.');
  const courseSlug=String(c.courseSlug||'').trim();if(courseSlug&&!validId(courseSlug))throw Error('Curso inválido no cupom '+code+'.');
  const assignedEmail=c.assignedEmail?normMail(c.assignedEmail):'';if(c.assignedEmail&&!assignedEmail)throw Error('E-mail de uso exclusivo inválido no cupom '+code+'.');
  return {id,code,active:c.active!==false,courseSlug,assignedEmail,discountType,discountValue,startsAt:c.startsAt||'',endsAt:c.endsAt||'',
   maxUses:Math.max(0,Math.min(100000,Number(c.maxUses)||0)),maxUsesPerEmail:Math.max(0,Math.min(1000,Number(c.maxUsesPerEmail)||0))};
 });
 return {campaigns:cleanCampaigns,coupons:cleanCoupons};
}
async function wsEnsureCommercialTables(db){
 await db.prepare(`CREATE TABLE IF NOT EXISTS ws_commercial_settings (
  id INTEGER PRIMARY KEY CHECK(id=1),revision INTEGER NOT NULL,payload TEXT NOT NULL,updated_at TEXT NOT NULL DEFAULT (datetime('now'))
 )`).run();
 await db.prepare(`CREATE TABLE IF NOT EXISTS ws_commercial_redemptions (
  id TEXT PRIMARY KEY,order_nsu TEXT NOT NULL UNIQUE,campaign_id TEXT,coupon_code TEXT,course_slug TEXT NOT NULL,
  email TEXT NOT NULL,discount_amount INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'pending',expires_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),updated_at TEXT NOT NULL DEFAULT (datetime('now'))
 )`).run();
 await db.prepare('CREATE INDEX IF NOT EXISTS idx_ws_commercial_campaign ON ws_commercial_redemptions(campaign_id,status)').run();
 await db.prepare('CREATE INDEX IF NOT EXISTS idx_ws_commercial_coupon ON ws_commercial_redemptions(coupon_code,email,status)').run();
 await db.prepare(`CREATE TABLE IF NOT EXISTS ws_commercial_courtesies (
  id TEXT PRIMARY KEY,course_slug TEXT NOT NULL,email TEXT NOT NULL,note TEXT,status TEXT NOT NULL DEFAULT 'active',
  aluno_id TEXT,created_at TEXT NOT NULL DEFAULT (datetime('now')),redeemed_at TEXT,updated_at TEXT NOT NULL DEFAULT (datetime('now'))
 )`).run();
 await db.prepare('CREATE INDEX IF NOT EXISTS idx_ws_courtesy_lookup ON ws_commercial_courtesies(course_slug,email,status)').run();
 await db.prepare("CREATE UNIQUE INDEX IF NOT EXISTS idx_ws_courtesy_active_unique ON ws_commercial_courtesies(course_slug,email) WHERE status='active'").run();
}
async function wsLoadCommercialConfig(db){
 await wsEnsureCommercialTables(db);
 const row=await db.prepare('SELECT revision,payload FROM ws_commercial_settings WHERE id=1').first();
 if(!row)return {revision:0,config:{campaigns:[],coupons:[]}};
 try{return {revision:Number(row.revision)||0,config:wsNormalizeCommercialConfig(JSON.parse(row.payload))}}catch{return {revision:Number(row.revision)||0,config:{campaigns:[],coupons:[]}}}
}
async function wsResolveOffer(db,state,course,aluno,body,baseAmount){
 const loaded=await wsLoadCommercialConfig(db),config=loaded.config,now=Date.now(),couponCode=String(body?.couponCode||'').trim().toUpperCase();
 const explicit=!!couponCode||!!String(body?.campaignId||'').trim();
 let offer=null,kind='',key='';
 if(couponCode){
  offer=config.coupons.find(c=>String(c.code||'').toUpperCase()===couponCode);kind='coupon';key=couponCode;
  if(!offer||offer.active!==true||!wsOfferWindow(offer,now))return {erro:'Cupom inválido, inativo ou fora da validade.',code:422};
  if(offer.courseSlug&&offer.courseSlug!==course.slug)return {erro:'Este cupom não é válido para esta formação.',code:422};
  if(offer.assignedEmail&&normMail(offer.assignedEmail)!==normMail(aluno.email))return {erro:'Este cupom é exclusivo para outro e-mail.',code:403};
 }else{
  const requested=String(body?.campaignId||'').trim();
  if(requested){offer=config.campaigns.find(c=>c.id===requested);kind='campaign';key=requested;
   if(!offer||offer.active!==true||offer.hasDiscount===false||!wsOfferWindow(offer,now))return {erro:'Esta promoção não está mais disponível.',code:422};
   if(offer.courseSlug&&offer.courseSlug!==course.slug)return {erro:'Esta promoção não é válida para esta formação.',code:422};
  }else if(body?.skipCampaign!==true){
   offer=config.campaigns.filter(c=>c.active===true&&c.hasDiscount!==false&&c.autoApply!==false&&wsOfferWindow(c,now)&&(!c.courseSlug||c.courseSlug===course.slug))
    .sort((a,b)=>(Number(b.priority)||0)-(Number(a.priority)||0))[0]||null;
   if(offer){kind='campaign';key=offer.id;}
  }
 }
 if(!offer)return {amount:baseAmount,regularAmount:baseAmount,discountAmount:0,campaignId:null,couponCode:null,offer:null,maxUses:0,maxUsesPerEmail:0,kind:'',key:''};
 const discountAmount=wsDiscountAmount(baseAmount,offer);
 if(discountAmount===null){if(!explicit)return {amount:baseAmount,regularAmount:baseAmount,discountAmount:0,campaignId:null,couponCode:null,offer:null,maxUses:0,maxUsesPerEmail:0,kind:'',key:''};return {erro:'O desconto configurado não pode ser aplicado a este valor.',code:422};}
 return {amount:baseAmount-discountAmount,regularAmount:baseAmount,discountAmount,campaignId:kind==='campaign'?key:null,
  couponCode:kind==='coupon'?key:null,offer,maxUses:Number(offer.maxUses)||0,maxUsesPerEmail:Number(offer.maxUsesPerEmail)||0,kind,key};
}
async function wsReserveOffer(db,order,offer,expiresAt){
 if(!offer?.discountAmount)return {ok:true};
 const column=offer.kind==='coupon'?'coupon_code':'campaign_id';
 const key=offer.key;
 const sql=`INSERT INTO ws_commercial_redemptions
  (id,order_nsu,campaign_id,coupon_code,course_slug,email,discount_amount,status,expires_at)
  SELECT ?,?,?,?,?,?,?,'pending',?
  WHERE (?=0 OR (SELECT COUNT(*) FROM ws_commercial_redemptions WHERE ${column}=? AND (status='paid' OR (status='pending' AND datetime(expires_at)>datetime('now')))) < ?)
  AND (?=0 OR (SELECT COUNT(*) FROM ws_commercial_redemptions WHERE ${column}=? AND email=? AND (status='paid' OR (status='pending' AND datetime(expires_at)>datetime('now')))) < ?)`;
 const result=await db.prepare(sql).bind(crypto.randomUUID(),order.order_nsu,offer.campaignId,offer.couponCode,
  order.curso_slug,order.email,offer.discountAmount,expiresAt,offer.maxUses||0,key,offer.maxUses||0,
  offer.maxUsesPerEmail||0,key,order.email,offer.maxUsesPerEmail||0).run();
 return {ok:result.meta.changes===1};
}
async function wsApplyCourtesy(env,aluno,course,whatsapp){
 const db=env.DB;await wsEnsureCommercialTables(db);
 const email=normMail(aluno.email),conf=individualSettings(course);
 const grant=await db.prepare("SELECT * FROM ws_commercial_courtesies WHERE course_slug=? AND email=? AND status='active' ORDER BY created_at LIMIT 1")
  .bind(course.slug,email).first();
 if(!grant)return null;
 const pending=await db.prepare("SELECT * FROM ws_payment_orders WHERE aluno_id=? AND curso_slug=? AND status IN ('pending','paid_pending_access') ORDER BY created_at DESC LIMIT 1")
  .bind(aluno.aluno_id,course.slug).first();
 if(pending?.status==='paid_pending_access'){
  const done=await wsFinalizePaidOrder(env,pending);
  return {ok:true,pago:true,jaMatriculado:true,slug:done.slug||course.slug};
 }
 if(pending?.status==='pending'&&Date.parse(pending.expires_at||'')>Date.now())
  return {erro:'Existe um checkout válido. Para ativar a cortesia, aguarde a expiração do link.',code:409,checkoutPendente:wsPendingCheckout(pending)};
 if(pending?.status==='pending'){
  const expired=await db.prepare("UPDATE ws_payment_orders SET status='expired',updated_at=datetime('now') WHERE order_nsu=? AND status='pending'").bind(pending.order_nsu).run();
  if(expired.meta.changes!==1)return {erro:"O pedido anterior está sendo atualizado. Aguarde alguns segundos e tente novamente.",code:409};
  await db.prepare("UPDATE ws_commercial_redemptions SET status='expired',updated_at=datetime('now') WHERE order_nsu=? AND status='pending'").bind(pending.order_nsu).run();
 }
 const snapshot=await load(db),records=Array.isArray(snapshot.state.inscricoesIndividuais)?snapshot.state.inscricoesIndividuais:[];
 let known=records.find(r=>r.slug===course.slug&&normMail(r.email)===email);
 if(known?.bloqueada)return {erro:'A inscrição está bloqueada. Procure o administrador.',code:403};
 if(!known){
  const occupied=records.filter(r=>r.slug===course.slug&&!r.bloqueada).length;
  if(occupied>=conf.limit)return {erro:'As vagas desta formação estão preenchidas.',code:409};
 }
 const current=await db.prepare('SELECT id FROM ws_matriculas WHERE aluno_id=? AND curso_slug=?').bind(aluno.aluno_id,course.slug).first();
 if(current&&known&&known.id===current.id&&known.aprovada===true){
  await db.prepare("UPDATE ws_commercial_courtesies SET status='redeemed',aluno_id=?,redeemed_at=datetime('now'),updated_at=datetime('now') WHERE id=? AND status='active'")
   .bind(aluno.aluno_id,grant.id).run();
  return {ok:true,pago:true,jaMatriculado:true,cortesia:true,slug:course.slug};
 }
 const mutation=await mutateIndividual(db,async state=>{
  const rows=Array.isArray(state.inscricoesIndividuais)?state.inscricoesIndividuais:[];
  let rec=rows.find(r=>r.slug===course.slug&&normMail(r.email)===email);
  if(rec?.bloqueada)return {ok:false,code:403,erro:'A inscrição está bloqueada. Procure o administrador.'};
  if(rec){rec.nome=normalizeParticipant(aluno.nome)||rec.nome;rec.whatsapp=whatsapp||rec.whatsapp;rec.aprovada=true;rec.atualizadoEm=new Date().toISOString();if(!rec.codigoVersao)rec.codigoVersao=crypto.randomUUID();}
  else{
   if(rows.length>=1800)return {ok:false,code:507,erro:'Limite do cadastro de inscrições atingido.'};
   rec={id:'ins-'+crypto.randomUUID(),slug:course.slug,nome:normalizeParticipant(aluno.nome),email,whatsapp,codigoHash:null,codigoVersao:crypto.randomUUID(),
    aprovada:true,bloqueada:false,presencaEm:null,certificadoId:null,inscritoEm:new Date().toISOString(),criadoPelaCortesia:true};
   state.inscricoesIndividuais=[...rows,rec];
  }
  return {ok:true,inscricaoId:rec.id};
 });
 if(!mutation?.ok)return {erro:mutation?.erro||'Não foi possível liberar a cortesia.',code:mutation?.code||500};
 if(current){
  if(current.id!==mutation.inscricaoId){
   const owner=await db.prepare('SELECT aluno_id FROM ws_matriculas WHERE id=? LIMIT 1').bind(mutation.inscricaoId).first();
   if(owner&&owner.aluno_id!==aluno.aluno_id)return {erro:'Esta inscrição já está vinculada a outra conta.',code:409};
   await db.prepare("UPDATE ws_matriculas SET id=?,situacao='ativa' WHERE aluno_id=? AND curso_slug=? AND id=?")
    .bind(mutation.inscricaoId,aluno.aluno_id,course.slug,current.id).run();
  }else await db.prepare("UPDATE ws_matriculas SET situacao='ativa' WHERE aluno_id=? AND curso_slug=? AND id=?")
   .bind(aluno.aluno_id,course.slug,mutation.inscricaoId).run();
 }else await db.prepare("INSERT OR IGNORE INTO ws_matriculas(id,aluno_id,curso_slug,situacao) VALUES(?,?,?,'ativa')")
  .bind(mutation.inscricaoId,aluno.aluno_id,course.slug).run();
 const linked=await db.prepare('SELECT id FROM ws_matriculas WHERE aluno_id=? AND curso_slug=?').bind(aluno.aluno_id,course.slug).first();
 if(!linked||linked.id!==mutation.inscricaoId)return {erro:'Cortesia registrada, mas o vínculo de acesso precisa de revisão.',code:409};
 await db.prepare("UPDATE ws_commercial_courtesies SET status='redeemed',aluno_id=?,redeemed_at=datetime('now'),updated_at=datetime('now') WHERE id=? AND status='active'")
  .bind(aluno.aluno_id,grant.id).run();
 return {ok:true,pago:true,cortesia:true,slug:course.slug};
}
async function wsEnsurePaymentTable(db){
 await db.prepare(`CREATE TABLE IF NOT EXISTS ws_payment_orders (
  id TEXT PRIMARY KEY,
  order_nsu TEXT NOT NULL UNIQUE,
  aluno_id TEXT NOT NULL,
  curso_slug TEXT NOT NULL,
  inscricao_id TEXT NOT NULL,
  nome TEXT NOT NULL,
  email TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  amount INTEGER NOT NULL,
  course_title TEXT NOT NULL,
  checkout_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  invoice_slug TEXT,
  transaction_nsu TEXT,
  capture_method TEXT,
  receipt_url TEXT,
  paid_amount INTEGER,
  installments INTEGER,
  expires_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`).run();
  const columns=await db.prepare('PRAGMA table_info(ws_payment_orders)').all();
  const present=new Set((columns.results||[]).map(x=>x.name));
  for(const [name,definition] of [['regular_amount','INTEGER NOT NULL DEFAULT 0'],['discount_amount','INTEGER NOT NULL DEFAULT 0'],['campaign_id','TEXT'],['coupon_code','TEXT']])
   if(!present.has(name))await db.prepare(`ALTER TABLE ws_payment_orders ADD COLUMN ${name} ${definition}`).run();
  await wsEnsureCommercialTables(db);
  await db.prepare("CREATE UNIQUE INDEX IF NOT EXISTS idx_ws_payment_active_order ON ws_payment_orders(aluno_id,curso_slug) WHERE status IN ('pending','paid_pending_access')").run();
  await db.prepare("CREATE INDEX IF NOT EXISTS idx_ws_payment_student ON ws_payment_orders(aluno_id,created_at)").run();
 }
async function wsInfinitePayCheck(env,order,invoiceSlug,transactionNsu){
 const apiKey=String(env.INFINITEPAY_API_KEY||'').trim();
 const handle=String(env.INFINITEPAY_HANDLE||'').trim().replace(/^\$/,'');
 if(!apiKey||!handle)throw Error('A integração InfinitePay ainda não está configurada no Worker.');
 const response=await fetch('https://api.checkout.infinitepay.io/payment_check',{
  method:'POST',
  headers:{'Content-Type':'application/json','X-Api-Key':apiKey},
  body:JSON.stringify({handle,order_nsu:order.order_nsu,transaction_nsu:transactionNsu,slug:invoiceSlug})
 });
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw Error('A InfinitePay não conseguiu validar o pagamento ('+response.status+').');
 if(data?.success!==true||data?.paid!==true)return {paid:false};
 if(Number(data.amount)!==Number(order.amount))return {paid:false,amountMismatch:true};
 return {paid:true,invoice_slug:invoiceSlug,transaction_nsu:transactionNsu,
  amount:Number(data.amount),paid_amount:Number(data.paid_amount)||Number(data.amount),
  installments:Number(data.installments)||1,capture_method:text(data.capture_method,40)};
}
async function wsFinalizePaidOrder(env,order,proof={}){
 const db=env.DB;
 await wsEnsurePaymentTable(db);
 if(order.status==='paid')return {ok:true,pago:true,slug:order.curso_slug,jaConcluido:true};
 const invoiceSlug=text(proof.invoice_slug||order.invoice_slug,180);
 const transactionNsu=text(proof.transaction_nsu||order.transaction_nsu,180);
 if(!invoiceSlug||!transactionNsu)throw Error('Dados da transação incompletos para liberar o curso.');
 await db.prepare(`UPDATE ws_payment_orders SET status='paid_pending_access',
  invoice_slug=?,transaction_nsu=?,capture_method=?,receipt_url=?,paid_amount=?,installments=?,updated_at=datetime('now')
  WHERE order_nsu=? AND status<>'paid'`)
  .bind(invoiceSlug,transactionNsu,text(proof.capture_method||order.capture_method,40),
   text(proof.receipt_url||order.receipt_url,500),Number(proof.paid_amount||order.paid_amount)||null,
   Number(proof.installments||order.installments)||null,order.order_nsu).run();

 const {state}=await load(db);
 const course=state.formacoes.find(c=>c.slug===order.curso_slug);
 if(!course||!individualSettings(course))throw Error('O pagamento foi confirmado, mas a formação precisa de revisão administrativa.');
 const linked=await db.prepare('SELECT id FROM ws_matriculas WHERE aluno_id=? AND curso_slug=?')
  .bind(order.aluno_id,order.curso_slug).first();
 let preferredId=order.inscricao_id;
 if(linked){
  const linkedRecord=(state.inscricoesIndividuais||[]).find(r=>r.id===linked.id&&r.slug===order.curso_slug);
  if(linkedRecord){
   if(linkedRecord.bloqueada)throw Error('A matrícula existente está bloqueada e precisa de revisão administrativa.');
   preferredId=linkedRecord.id;
  }
 }
 const mutation=await mutateIndividual(db,async latest=>{
  const records=Array.isArray(latest.inscricoesIndividuais)?latest.inscricoesIndividuais:[];
  let rec=records.find(r=>r.id===preferredId&&r.slug===order.curso_slug);
  if(!rec)rec=records.find(r=>r.slug===order.curso_slug&&normMail(r.email)===order.email);
  if(rec){
   if(rec.bloqueada)return {ok:false,code:403,erro:'A matrícula existente está bloqueada e precisa de revisão administrativa.'};
   const owner=await db.prepare('SELECT aluno_id FROM ws_matriculas WHERE id=?').bind(rec.id).first();
   if(owner&&owner.aluno_id!==order.aluno_id)return {ok:false,code:409,erro:'A matrícula já pertence a outra conta. Confira o pedido.'};
   rec.criadoPeloPagamento=true;
   rec.nome=order.nome;rec.email=order.email;rec.whatsapp=order.whatsapp;
   rec.aprovada=true;rec.bloqueada=false;rec.atualizadoEm=new Date().toISOString();
   if(!rec.codigoVersao)rec.codigoVersao=crypto.randomUUID();
   return {ok:true,inscricaoId:rec.id};
  }
  if(records.length>=1800)return {ok:false,code:507,erro:'Limite do cadastro de inscrições atingido.'};
  const recNew={id:preferredId,slug:order.curso_slug,nome:order.nome,email:order.email,whatsapp:order.whatsapp,
   codigoHash:null,codigoVersao:crypto.randomUUID(),aprovada:true,bloqueada:false,
   presencaEm:null,certificadoId:null,inscritoEm:new Date().toISOString(),criadoPeloPagamento:true};
  latest.inscricoesIndividuais=[...records,recNew];
  return {ok:true,inscricaoId:preferredId};
 });
 if(!mutation?.ok)throw Error(mutation?.erro||'Não foi possível registrar a matrícula após o pagamento.');
 const finalId=mutation.inscricaoId;
 const current=await db.prepare('SELECT id FROM ws_matriculas WHERE aluno_id=? AND curso_slug=?')
  .bind(order.aluno_id,order.curso_slug).first();
 if(current){
  if(current.id!==finalId){
   const latestState=await load(db);
   const validCurrent=(latestState.state.inscricoesIndividuais||[]).find(r=>r.id===current.id&&r.slug===order.curso_slug&&!r.bloqueada);
   if(validCurrent)throw Error('A conta já possui outra matrícula válida. A equipe precisa conferir o pedido.');
   await db.prepare("UPDATE ws_matriculas SET id=?,situacao='ativa' WHERE aluno_id=? AND curso_slug=? AND id=?")
    .bind(finalId,order.aluno_id,order.curso_slug,current.id).run();
  }else{
   await db.prepare("UPDATE ws_matriculas SET situacao='ativa' WHERE aluno_id=? AND curso_slug=? AND id=?")
    .bind(order.aluno_id,order.curso_slug,finalId).run();
  }
 }else{
  await db.prepare("INSERT OR IGNORE INTO ws_matriculas(id,aluno_id,curso_slug,situacao) VALUES(?,?,?,'ativa')")
   .bind(finalId,order.aluno_id,order.curso_slug).run();
 }
 const verified=await db.prepare('SELECT id FROM ws_matriculas WHERE aluno_id=? AND curso_slug=?')
  .bind(order.aluno_id,order.curso_slug).first();
 if(!verified||verified.id!==finalId)throw Error('Pagamento confirmado; vínculo de acesso pendente de conferência.');
 await db.prepare("UPDATE ws_payment_orders SET status='paid',inscricao_id=?,updated_at=datetime('now') WHERE order_nsu=?")
  .bind(finalId,order.order_nsu).run();
 await db.prepare("UPDATE ws_commercial_redemptions SET status='paid',updated_at=datetime('now') WHERE order_nsu=?")
  .bind(order.order_nsu).run();
 return {ok:true,pago:true,slug:order.curso_slug,inscricaoId:finalId};
}
async function wsVerifyAndFinalizePayment(env,order,invoiceSlug,transactionNsu,receiptUrl=''){
 if(order.status==='paid')return {paid:true,already:true};
 if(!invoiceSlug||!transactionNsu)return {paid:false};
 const proof=await wsInfinitePayCheck(env,order,invoiceSlug,transactionNsu);
 if(!proof.paid)return proof;
 proof.receipt_url=text(receiptUrl||order.receipt_url,500);
 const done=await wsFinalizePaidOrder(env,order,proof);
 return {paid:true,...done};
}
async function wsProcessInfinitePayNotification(env,body){
 await wsEnsurePaymentTable(env.DB);
 const orderNsu=text(body?.order_nsu,100);
 if(!orderNsu)return {ignored:true};
 const order=await env.DB.prepare('SELECT * FROM ws_payment_orders WHERE order_nsu=?').bind(orderNsu).first();
 if(!order||order.status==='paid')return {ignored:true};
 const invoiceSlug=text(body?.invoice_slug||body?.slug,180);
 const transactionNsu=text(body?.transaction_nsu,180);
 if(!invoiceSlug||!transactionNsu)return {ignored:true};
 return await wsVerifyAndFinalizePayment(env,order,invoiceSlug,transactionNsu,body?.receipt_url||'');
}
async function wsInfinitePayWebhook(request,env,respond){
 if(request.method!=='POST')return respond({erro:'Método não permitido.'},405);
 const body=await input(request);
 if(!body||typeof body!=='object')return respond({erro:'Notificação inválida.'},400);
 try{
  const result=await wsProcessInfinitePayNotification(env,body);
  if(result?.paid===false&&!result?.amountMismatch&&!result?.ignored)
   return respond({erro:'Pagamento ainda não confirmado pela consulta oficial. A notificação poderá ser reenviada.'},503);
  if(result?.amountMismatch)console.error('WS Hub InfinitePay: valor da transação diferente do pedido',text(body?.order_nsu,100));
  return respond({ok:true,recebido:true});
 }catch(err){
  console.error('WS Hub InfinitePay webhook',String(err?.message||'falha na validação'));
  return respond({erro:'Não foi possível validar a notificação. A InfinitePay poderá reenviar.'},503);
 }
}
// Reconcilia apenas pagamentos já confirmados. Nunca recria uma inscrição excluída
// nem transforma uma aprovação pendente em aprovada por conta própria.
async function wsConfirmedOrderAccess(env,order){
 const db=env.DB,{state}=await load(db),slug=order.curso_slug;
 const course=state.formacoes.find(c=>c.slug===slug&&c.status==='Ativa');
 if(!course)return {erro:'Pagamento já confirmado, mas a formação está indisponível. Procure a administração; não pague novamente.',code:409};
 const current=await db.prepare('SELECT id FROM ws_matriculas WHERE aluno_id=? AND curso_slug=?').bind(order.aluno_id,slug).first();
 const records=state.inscricoesIndividuais||[];
 const linked=records.find(x=>x.id===current?.id&&x.slug===slug);
 // Se o vínculo original sumiu, só podemos recuperar com o registro original
 // existente ou com nova inscrição aprovada, explicitamente cadastrada pelo admin.
 const rec=linked||records.find(x=>x.id===order.inscricao_id&&x.slug===slug)||
  records.find(x=>x.slug===slug&&x.criadoPeloAdmin===true&&normMail(x.email)===normMail(order.email)&&normMail(order.email));
 if(!rec)return {erro:'Já existe um pagamento confirmado para este curso, mas a matrícula foi removida. Solicite a restauração à administração. Não é necessário pagar novamente.',code:409};
 if(rec.bloqueada)return {erro:'O pagamento foi confirmado, mas a matrícula está bloqueada. Procure a administração antes de continuar.',code:403};
 if(rec.aprovada!==true)return {erro:'O pagamento foi confirmado, mas a matrícula aguarda liberação administrativa. Não pague novamente.',code:409};
 if(!linked){
  const owner=await db.prepare('SELECT aluno_id FROM ws_matriculas WHERE id=? LIMIT 1').bind(rec.id).first();
  if(owner&&owner.aluno_id!==order.aluno_id)return {erro:'Pagamento confirmado, mas o vínculo da matrícula precisa de revisão administrativa.',code:409};
  if(current){
   await db.prepare("UPDATE ws_matriculas SET id=?,situacao='ativa' WHERE aluno_id=? AND curso_slug=? AND id=?").bind(rec.id,order.aluno_id,slug,current.id).run();
  }else{
   await db.prepare("INSERT OR IGNORE INTO ws_matriculas(id,aluno_id,curso_slug,situacao) VALUES(?,?,?,'ativa')").bind(rec.id,order.aluno_id,slug).run();
  }
 }
 const verified=await db.prepare('SELECT id FROM ws_matriculas WHERE aluno_id=? AND curso_slug=?').bind(order.aluno_id,slug).first();
 const latest=await load(db);
 if(verified?.id!==rec.id||!latest.state.formacoes.some(c=>c.slug===slug&&c.status==='Ativa')||
    !(latest.state.inscricoesIndividuais||[]).some(x=>x.id===rec.id&&x.slug===slug&&x.aprovada===true&&!x.bloqueada))
  return {erro:'Pagamento confirmado, mas o vínculo da matrícula precisa de revisão administrativa. Não pague novamente.',code:409};
 return {ok:true,pago:true,jaMatriculado:true,slug};
}
async function wsCreatePaymentCheckout(env,aluno,body){
 const slug=validId(body?.slug)?body.slug:'';
 const whatsapp=normPhone(body?.whatsapp||'');
 if(!slug||!whatsapp||body?.consentimento!==true)return {erro:'Informe a formação, celular com DDD e aceite o aviso de privacidade.',code:422};
 const nome=normalizeParticipant(aluno.nome),email=normMail(aluno.email);
 if(!nome||!email)return {erro:'Revise seu nome completo e e-mail antes de comprar.',code:422};
 const {state}=await load(env.DB);
 const course=state.formacoes.find(c=>c.slug===slug&&c.status==='Ativa');
 const conf=individualSettings(course);
 if(!course||!conf||!conf.open)return {erro:'As inscrições desta formação não estão abertas.',code:403};
 const pricing=wsCoursePricing(course);
 if(!pricing)return {erro:'O preço desta formação está incompleto. Avise o administrador.',code:422};
 if(!pricing.paid)return {erro:'Esta formação é gratuita. Use a opção de inscrição gratuita.',code:422};
 await wsEnsurePaymentTable(env.DB);
 await env.DB.prepare("UPDATE ws_commercial_redemptions SET status='expired',updated_at=datetime('now') WHERE status='pending' AND datetime(expires_at)<=datetime('now')").run();
 const paidPending=await env.DB.prepare("SELECT * FROM ws_payment_orders WHERE aluno_id=? AND curso_slug=? AND status='paid_pending_access' ORDER BY created_at DESC LIMIT 1")
  .bind(aluno.aluno_id,slug).first();
 if(paidPending){
  try{await wsFinalizePaidOrder(env,paidPending);return await wsConfirmedOrderAccess(env,paidPending);}
  catch(err){console.error('WS Hub: liberação de pedido confirmado pendente');return {erro:'Pagamento confirmado; falta concluir a matrícula. Tente novamente em instantes ou fale com a administração. Não pague novamente.',code:409};}
 }
 // Só um pedido efetivamente confirmado pela InfinitePay pode comprovar pagamento.
 // Uma inscrição antiga aprovada, isoladamente, nunca libera curso pago.
 const paidOrder=await env.DB.prepare("SELECT * FROM ws_payment_orders WHERE aluno_id=? AND curso_slug=? AND status='paid' ORDER BY created_at DESC LIMIT 1")
  .bind(aluno.aluno_id,slug).first();
 if(paidOrder)return await wsConfirmedOrderAccess(env,paidOrder);
 const courtesy=await wsApplyCourtesy(env,aluno,course,whatsapp);
 if(courtesy){if(courtesy.erro)return courtesy;return courtesy;}
 const current=await env.DB.prepare('SELECT id FROM ws_matriculas WHERE aluno_id=? AND curso_slug=?')
  .bind(aluno.aluno_id,slug).first();
 let sameRegistration=null;
 if(current){
  const existing=(state.inscricoesIndividuais||[]).find(r=>r.id===current.id&&r.slug===slug);
  if(existing?.bloqueada)return {erro:'Sua matrícula está bloqueada. Procure o administrador.',code:403};
  // Reaproveita o registro da inscrição, mas exige checkout se não houver pedido pago.
  if(existing)sameRegistration=existing;
 }
 if(!sameRegistration){
  sameRegistration=(state.inscricoesIndividuais||[]).find(r=>r.slug===slug&&normMail(r.email)===email)||null;
  if(sameRegistration?.bloqueada)return {erro:'Sua inscrição está bloqueada. Procure o administrador.',code:403};
  if(sameRegistration?.aprovada){
   const owner=await env.DB.prepare('SELECT aluno_id FROM ws_matriculas WHERE id=? LIMIT 1').bind(sameRegistration.id).first();
   if(owner&&owner.aluno_id!==aluno.aluno_id)return {erro:'Esta inscrição já está vinculada a outra conta.',code:409};
   // Não cria vínculo nem libera acesso com base apenas em aprovação legada.
   // O fluxo continua abaixo e gera checkout pelo valor atual do curso.
  }
 }
 const pending=await env.DB.prepare("SELECT * FROM ws_payment_orders WHERE aluno_id=? AND curso_slug=? AND status IN ('pending','paid_pending_access') ORDER BY created_at DESC LIMIT 1")
  .bind(aluno.aluno_id,slug).first();
 if(pending?.status==='paid_pending_access'){
  const completed=await wsFinalizePaidOrder(env,pending);
  return {ok:true,pago:true,slug:completed.slug};
 }
 if(pending?.status==='pending'&&Date.parse(pending.expires_at||'')>Date.now()){
  // Mesmo se cupom ou campanha mudou, devolve os dados da condição já em
  // andamento. Não cria outro link, não obriga o aluno a repetir o cupom.
  return wsResumeCheckout(pending);
 }
 if(pending?.status==='pending'){
  const expired=await env.DB.prepare("UPDATE ws_payment_orders SET status='expired',updated_at=datetime('now') WHERE order_nsu=? AND status='pending'").bind(pending.order_nsu).run();
  if(expired.meta.changes!==1)return {erro:"O pedido anterior está sendo atualizado. Aguarde alguns segundos e tente novamente.",code:409};
  await env.DB.prepare("UPDATE ws_commercial_redemptions SET status='expired',updated_at=datetime('now') WHERE order_nsu=? AND status='pending'").bind(pending.order_nsu).run();
 }
 let offer=await wsResolveOffer(env.DB,state,course,aluno,body,pricing.amount);
 if(offer.erro)return offer;
 let promoEsgotada=false;
 if(offer.discountAmount>0&&offer.maxUses>0){
  const col=offer.kind==='coupon'?'coupon_code':'campaign_id';
  const used=await env.DB.prepare(`SELECT COUNT(*) AS total FROM ws_commercial_redemptions WHERE ${col}=? AND (status='paid' OR (status='pending' AND datetime(expires_at)>datetime('now')))` ).bind(offer.key).first();
  if(Number(used?.total||0)>=offer.maxUses){
   if(offer.kind==='campaign'){promoEsgotada=true;offer={amount:pricing.amount,regularAmount:pricing.amount,discountAmount:0,campaignId:null,couponCode:null,offer:null,maxUses:0,maxUsesPerEmail:0,kind:'',key:''};}
   else return {erro:'O limite de utilizações deste cupom foi atingido.',code:409};
  }
 }
 if(offer.kind==='coupon'&&offer.maxUsesPerEmail>0){
  const used=await env.DB.prepare("SELECT COUNT(*) AS total FROM ws_commercial_redemptions WHERE coupon_code=? AND email=? AND (status='paid' OR (status='pending' AND datetime(expires_at)>datetime('now')))").bind(offer.key,email).first();
  if(Number(used?.total||0)>=offer.maxUsesPerEmail)return {erro:'Este cupom já atingiu o limite de utilizações permitido para seu e-mail.',code:409};
 }
 const apiKey=String(env.INFINITEPAY_API_KEY||'').trim();
 const handle=String(env.INFINITEPAY_HANDLE||'').trim().replace(/^\$/,'');
 if(!apiKey||!handle)return {erro:'Checkout ainda não configurado. A equipe precisa concluir a configuração da InfinitePay.',code:503};
 const latest=await load(env.DB);
 const occupied=(latest.state.inscricoesIndividuais||[]).filter(r=>r&&r.slug===slug&&!r.bloqueada).length;
 const reserved=await env.DB.prepare("SELECT COUNT(*) AS total FROM ws_payment_orders WHERE curso_slug=? AND (status='paid_pending_access' OR (status='pending' AND datetime(expires_at)>datetime('now')))").bind(slug).first();
 const alreadyHasSeat=sameRegistration&&!sameRegistration.bloqueada?1:0;
 if(occupied-alreadyHasSeat+Number(reserved?.total||0)>=conf.limit)
  return {erro:'As vagas desta formação estão preenchidas ou reservadas em outro checkout.',code:409};
 const id=crypto.randomUUID(),orderNsu='wshub-'+id,inscricaoId=sameRegistration?.id||'ins-'+crypto.randomUUID();
 const campaignEnd=offer.offer?.endsAt?Date.parse(offer.offer.endsAt):Infinity;
 const expiresAt=new Date(Math.min(Date.now()+WS_CHECKOUT_MINUTES*60*1000,campaignEnd)).toISOString();
 const customerPhone=whatsapp.length>=12?'+'+whatsapp:'+55'+whatsapp;
 try{
  const inserted=await env.DB.prepare(`INSERT INTO ws_payment_orders
   (id,order_nsu,aluno_id,curso_slug,inscricao_id,nome,email,whatsapp,amount,course_title,status,expires_at,
    regular_amount,discount_amount,campaign_id,coupon_code)
   SELECT ?,?,?,?,?,?,?,?,?,?, 'pending',?,?,?,?,?
   WHERE NOT EXISTS(SELECT 1 FROM ws_payment_orders WHERE aluno_id=? AND curso_slug=? AND status='paid')`)
   .bind(id,orderNsu,aluno.aluno_id,slug,inscricaoId,nome,email,whatsapp,offer.amount,text(course.titulo,180),expiresAt,
    offer.regularAmount,offer.discountAmount,offer.campaignId,offer.couponCode,aluno.aluno_id,slug).run();
  if(inserted.meta.changes!==1){
   const confirmed=await env.DB.prepare("SELECT * FROM ws_payment_orders WHERE aluno_id=? AND curso_slug=? AND status='paid' ORDER BY created_at DESC LIMIT 1").bind(aluno.aluno_id,slug).first();
   if(confirmed)return await wsConfirmedOrderAccess(env,confirmed);
   return {erro:'O pedido anterior está sendo atualizado. Tente novamente em instantes.',code:409};
  }
 }catch(err){
  const active=await env.DB.prepare("SELECT * FROM ws_payment_orders WHERE aluno_id=? AND curso_slug=? AND status IN ('pending','paid_pending_access') ORDER BY created_at DESC LIMIT 1")
   .bind(aluno.aluno_id,slug).first();
  if(wsPendingCheckout(active))return wsResumeCheckout(active);
  return {erro:'Não foi possível registrar o pedido. Tente novamente.',code:409};
 }
 const reservedOffer=await wsReserveOffer(env.DB,{order_nsu:orderNsu,curso_slug:slug,email},offer,expiresAt);
 if(!reservedOffer.ok){
  await env.DB.prepare("UPDATE ws_payment_orders SET status='failed',updated_at=datetime('now') WHERE order_nsu=?").bind(orderNsu).run();
  return {erro:'O limite de utilizações desta promoção ou cupom foi atingido.',code:409};
 }
 const payload={
  order_nsu:orderNsu,
  redirect_url:'https://wendellsoares.jor.br/wshub/aluno/',
  webhook:{url:'https://ws-hub-api.dell-soares.workers.dev/api/webhooks/infinitepay',events:['paid']},
  items:[{quantity:1,price:offer.amount,description:'WS Hub · '+text(course.titulo,160)}],
  customer:{name:nome,email,phone_number:customerPhone},
  options:{single_payment:true,valid_until:expiresAt,require_delivery_address:false,payment_methods_enabled:['credit_card','pix']}
 };
 try{
  const response=await fetch('https://api.checkout.infinitepay.io/links',{
   method:'POST',headers:{'Content-Type':'application/json','X-Api-Key':apiKey},body:JSON.stringify(payload)
  });
  const data=await response.json().catch(()=>({}));
  let checkoutUrl='';
  try{const url=new URL(data?.checkout_url||data?.url||data?.link||'');if(url.protocol==='https:')checkoutUrl=url.href}catch{}
  if(!response.ok||!checkoutUrl)throw Error('Não foi possível gerar o checkout ('+response.status+').');
  await env.DB.prepare("UPDATE ws_payment_orders SET checkout_url=?,updated_at=datetime('now') WHERE order_nsu=?")
   .bind(checkoutUrl,orderNsu).run();
  return {ok:true,pago:false,checkout_url:checkoutUrl,order_nsu:orderNsu,valorCentavos:offer.amount,
   valorOriginalCentavos:offer.regularAmount,descontoCentavos:offer.discountAmount,oferta:offer.couponCode||offer.campaignId||null,promoEsgotada,reutilizado:false,
   checkoutPendente:wsPendingCheckout({status:'pending',checkout_url:checkoutUrl,expires_at:expiresAt,amount:offer.amount,regular_amount:offer.regularAmount,discount_amount:offer.discountAmount,coupon_code:offer.couponCode,campaign_id:offer.campaignId})};
 }catch(err){
  await env.DB.prepare("UPDATE ws_payment_orders SET status='failed',updated_at=datetime('now') WHERE order_nsu=?")
   .bind(orderNsu).run().catch(()=>{});
  await env.DB.prepare("UPDATE ws_commercial_redemptions SET status='expired',updated_at=datetime('now') WHERE order_nsu=? AND status='pending'")
   .bind(orderNsu).run().catch(()=>{});
  console.error('WS Hub InfinitePay link',String(err?.message||'falha ao gerar checkout'));
  return {erro:'Não foi possível gerar o checkout agora. Tente novamente.',code:502};
 }
}
async function wsConfirmStudentPayment(env,aluno,body){
 const orderNsu=text(body?.order_nsu,100);
 const invoiceSlug=text(body?.invoice_slug||body?.slug,180);
 const transactionNsu=text(body?.transaction_nsu,180);
 if(!orderNsu||!invoiceSlug||!transactionNsu)return {erro:'Dados de retorno do pagamento incompletos.',code:422};
 await wsEnsurePaymentTable(env.DB);
 const order=await env.DB.prepare('SELECT * FROM ws_payment_orders WHERE order_nsu=? AND aluno_id=?')
  .bind(orderNsu,aluno.aluno_id).first();
 if(!order)return {erro:'Pedido não localizado para esta conta.',code:404};
 if(order.status==='paid')return await wsConfirmedOrderAccess(env,order);
 if(order.invoice_slug&&order.invoice_slug!==invoiceSlug)return {erro:'A fatura não corresponde ao pedido.',code:409};
 const result=await wsVerifyAndFinalizePayment(env,order,invoiceSlug,transactionNsu,body?.receipt_url||'');
 if(!result.paid)return {ok:true,pago:false,status:order.status==='paid_pending_access'?'processando':'pendente'};
 return await wsConfirmedOrderAccess(env,order);
}

// Perfil único e consentimentos separados: privacidade obrigatória; WhatsApp opcional.
async function wsEnsureProfileTable(db){
 await db.prepare(`CREATE TABLE IF NOT EXISTS ws_perfis_alunos (
  aluno_id TEXT PRIMARY KEY REFERENCES ws_alunos(id), telefone TEXT NOT NULL DEFAULT '',
  privacidade_aceita_em TEXT, whatsapp_comunicados INTEGER NOT NULL DEFAULT 0,
  whatsapp_aceito_em TEXT, atualizado_em TEXT NOT NULL DEFAULT (datetime('now'))
 )`).run();
}
async function wsGetProfile(db,alunoId){
 await wsEnsureProfileTable(db);
 const row=await db.prepare('SELECT telefone,privacidade_aceita_em,whatsapp_comunicados,whatsapp_aceito_em FROM ws_perfis_alunos WHERE aluno_id=?').bind(alunoId).first();
 const legacy=await db.prepare('SELECT telefone FROM ws_senhas_contas WHERE aluno_id=? LIMIT 1').bind(alunoId).first().catch(()=>null);
 const telefone=row?.telefone||legacy?.telefone||'';
 return {telefone,privacidadeAceita:!!row?.privacidade_aceita_em,whatsappComunicados:!!row?.whatsapp_comunicados,whatsappAceitoEm:row?.whatsapp_aceito_em||null,completo:!!(telefone&&row?.privacidade_aceita_em)};
}
async function wsSaveProfile(db,alunoId,telefone,whatsapp){
 await wsEnsureProfileTable(db);const now=new Date().toISOString();
 await db.prepare(`INSERT INTO ws_perfis_alunos(aluno_id,telefone,privacidade_aceita_em,whatsapp_comunicados,whatsapp_aceito_em,atualizado_em)
 VALUES(?,?,?,?,?,datetime('now')) ON CONFLICT(aluno_id) DO UPDATE SET telefone=excluded.telefone,
 privacidade_aceita_em=COALESCE(ws_perfis_alunos.privacidade_aceita_em,excluded.privacidade_aceita_em),
 whatsapp_comunicados=excluded.whatsapp_comunicados,whatsapp_aceito_em=CASE WHEN excluded.whatsapp_comunicados=1 THEN excluded.whatsapp_aceito_em ELSE NULL END,
 atualizado_em=datetime('now')`).bind(alunoId,telefone,now,whatsapp?1:0,whatsapp?now:null).run();
 return wsGetProfile(db,alunoId);
}
// Cadastro por nome completo, e-mail e telefone. Senha inicial: primeiro nome + 4 últimos dígitos. Sem provedor externo.
// Senhas nunca são gravadas em texto simples e não são enviadas por e-mail.
const WS_PASS_ITERATIONS=100000; // Limite PBKDF2 da API WebCrypto do Cloudflare Workers
async function wsEnsurePasswordTable(db){
 await db.prepare(`CREATE TABLE IF NOT EXISTS ws_senhas_contas (
   email TEXT PRIMARY KEY COLLATE NOCASE,
   aluno_id TEXT NOT NULL UNIQUE REFERENCES ws_alunos(id),
   telefone TEXT NOT NULL,
   salt TEXT NOT NULL,
   senha_hash TEXT NOT NULL,
   iteracoes INTEGER NOT NULL,
   criado_em TEXT NOT NULL DEFAULT (datetime('now')),
   atualizado_em TEXT NOT NULL DEFAULT (datetime('now'))
 )`).run();
}
async function wsPasswordHash(password,salt,iterations){
 const material=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
 const output=await crypto.subtle.deriveBits({name:'PBKDF2',salt:from64(salt),iterations,hash:'SHA-256'},material,256);
 return base64url(new Uint8Array(output));
}
const WS_MASTER155='dell.soares@gmail.com';
async function wsMaster155(db,aluno){
 if(!aluno||normMail(aluno.email)!==WS_MASTER155||!aluno.sessao_id?.startsWith('master-google-'))return false;
 return !!await db.prepare("SELECT 1 AS ok FROM ws_identidades WHERE aluno_id=? AND provedor='google' AND email_confirmado=? COLLATE NOCASE").bind(aluno.aluno_id,WS_MASTER155).first();
}
async function wsPreview155(env,token,slug){
 const data=await checkToken(env.TOKEN_SECRET,token,'master-preview');
 if(!data||data.slug!==slug)return false;
 const session=await env.DB.prepare("SELECT s.id AS sessao_id,a.id AS aluno_id,a.email FROM ws_sessoes s JOIN ws_alunos a ON s.aluno_id=a.id WHERE s.id=? AND s.revogada_em IS NULL AND datetime(s.expira_em)>datetime('now')").bind(data.sid).first();
 if(!await wsMaster155(env.DB,session))return false;
 return {mode:data.mode==='student'?'student':'review'};
}
async function wsManual155(db,b,respond){
 const slug=b?.slug;
 if(!validId(slug)||!['listar','excluir','restaurar','excluir_definitivo'].includes(b.op))return respond({erro:'Confira a ação e o curso.'},422);
 if(b.op==='excluir_definitivo'&&b.confirmar!==true)return respond({erro:'Confirmação explícita obrigatória para excluir definitivamente.'},422);
 if(b.op==='listar'){
  const {state}=await load(db);
  const select=rows=>(rows||[]).filter(x=>x.slug===slug&&x.criadoPeloAdmin===true).map(x=>({id:x.id,nome:x.nome,email:x.email||'',certificado:!!x.certificadoId,excluidaEm:x.excluidaEm||null}));
  return respond({ativos:select(state.inscricoesIndividuais),lixeira:select(state.wsLixeira155)});
 }
 if(typeof b.id!=='string'||!b.id||b.confirmar!==true)return respond({erro:'Confirme a matrícula.'},422);
 const out=await mutateIndividual(db,async st=>{
  const del=b.op==='excluir',purge=b.op==='excluir_definitivo',live=st.inscricoesIndividuais||[],bin=st.wsLixeira155||[];
  const from=del?live:bin,to=del?bin:live;
  const i=from.findIndex(x=>x.id===b.id&&x.slug===slug&&x.criadoPeloAdmin===true);
  if(i<0)return {ok:false,code:404,erro:'Matrícula manual ausente ou já alterada.'};
  const r=from[i];
  if(!st.formacoes.some(c=>c.slug===slug)||(!purge&&to.some(x=>x.id===r.id)))return {ok:false,code:409,erro:'Confira o curso e a matrícula.'};
  if(purge){
   // Remove somente o registro da matrícula manual que já está na lixeira.
   // Não apaga ws_alunos, outras matrículas nem certificados emitidos (registro independente).
   from.splice(i,1);
   return {ok:true,permanente:true,certificadoPreservado:!!r.certificadoId};
  }
  if(!del&&(live.length>=1800||live.some(x=>x.slug===slug&&((r.email&&normMail(x.email)===normMail(r.email))||(r.whatsapp&&x.whatsapp===r.whatsapp)||(r.codigoHash&&x.codigoHash===r.codigoHash)))))return {ok:false,code:409,erro:'Há outra matrícula com este contato ou código, ou o limite foi atingido. Confira a lista antes de restaurar.'};
  if(!del){
   const owner=await db.prepare("SELECT aluno_id FROM ws_matriculas WHERE id=? AND curso_slug=?").bind(r.id,slug).first();
   if(r.wsOwner155&&owner?.aluno_id!==r.wsOwner155)return {ok:false,code:409,erro:'O vínculo da conta mudou. Revise a matrícula antes de restaurar.'};
   delete r.excluidaEm;delete r.wsOwner155;
  }else{
   const owner=await db.prepare("SELECT aluno_id FROM ws_matriculas WHERE id=? AND curso_slug=?").bind(r.id,slug).first();
   r.wsOwner155=owner?.aluno_id||null;r.excluidaEm=new Date().toISOString();
  }
  r.codigoVersao=crypto.randomUUID();from.splice(i,1);to.push(r);
  return {ok:true};
 });
 return respond(out,out.ok?200:out.code);
}
async function wsStartSession(db,aluno,verifiedGoogle=null){
 const master=verifiedGoogle?.authoritative===true&&verifiedGoogle.email===WS_MASTER155&&normMail(aluno.email)===WS_MASTER155;
 const token=wsRandomToken(),id=(master?'master-google-':'')+crypto.randomUUID();
 const exp=new Date(Date.now()+WS_SESSION_SECONDS*1000).toISOString();
 await db.prepare('INSERT INTO ws_sessoes(id,aluno_id,token_hash,expira_em) VALUES(?,?,?,?)')
  .bind(id,aluno.id,await digest(token),exp).run();
 return {ok:true,token,expira_em:exp,aluno:{nome:aluno.nome,email:aluno.email}};
}
async function wsPasswordRoutes(u,request,env,respond,client){
 const path=u.pathname,method=request.method;
 if(path==='/api/conta/cadastro-email'&&method==='POST'){
  const body=await input(request);
  const nome=normalizeParticipant(body?.nome),email=normMail(body?.email),telefone=normPhone(body?.telefone);
  if(!nome||!email||!telefone||body?.consentimento!==true)return respond({erro:'Informe nome completo, e-mail, celular com DDD e aceite o aviso de privacidade.'},422);
  await wsEnsurePasswordTable(env.DB);
  const other=await env.DB.prepare('SELECT id FROM ws_alunos WHERE email=? COLLATE NOCASE LIMIT 1').bind(email).first();
  const already=await env.DB.prepare('SELECT aluno_id FROM ws_senhas_contas WHERE email=?').bind(email).first();
  if(other||already)return respond({erro:'Já existe uma conta com esse e-mail. Entre pela opção que você usou no cadastro ou contate o administrador.'},409);
  const password=readableStudentCode(nome,telefone); // Mesmo padrão do código individual existente.
  if(!password)return respond({erro:'Não foi possível gerar a senha com o nome e os quatro últimos dígitos.'},422);
  const salt=base64url(crypto.getRandomValues(new Uint8Array(16)));
  const senhaHash=await wsPasswordHash(password,salt,WS_PASS_ITERATIONS);
  const id=crypto.randomUUID();
  try{
   await env.DB.batch([
    env.DB.prepare('INSERT INTO ws_alunos(id,nome,email) VALUES(?,?,?)').bind(id,nome,email),
    env.DB.prepare('INSERT INTO ws_senhas_contas(email,aluno_id,telefone,salt,senha_hash,iteracoes) VALUES(?,?,?,?,?,?)').bind(email,id,telefone,salt,senhaHash,WS_PASS_ITERATIONS)
   ]);
  }catch(err){
   console.error('WS Hub cadastro por e-mail: erro de persistência',String(err?.message||'falha'));
   return respond({erro:'Não foi possível concluir o cadastro. Verifique se o e-mail já está cadastrado.'},409);
  }
  const perfil=await wsSaveProfile(env.DB,id,telefone,body?.whatsapp_comunicados===true);
  const session=await wsStartSession(env.DB,{id,nome,email});
  // A senha é devolvida apenas nesta resposta e só pode ser recuperada por redefinição administrativa.
  return respond({...session,perfil,perfil_pendente:false,senha_gerada:password,senha_exibicao_unica:true},201);
 }
 if(path==='/api/conta/login-email'&&method==='POST'){
  const body=await input(request),email=normMail(body?.email);
  const password=typeof body?.senha==='string'?body.senha:'';
  if(!email||password.length<5||password.length>128)return respond({erro:'E-mail ou senha incorretos.'},401);
  await wsEnsurePasswordTable(env.DB);
  const row=await env.DB.prepare(`SELECT a.id,a.nome,a.email,c.salt,c.senha_hash,c.iteracoes
    FROM ws_senhas_contas c JOIN ws_alunos a ON a.id=c.aluno_id WHERE c.email=?`).bind(email).first();
  if(!row)return respond({erro:'E-mail ou senha incorretos.'},401);
  const calculated=await wsPasswordHash(password,row.salt,row.iteracoes);
  if(!(await same(calculated,row.senha_hash)))return respond({erro:'E-mail ou senha incorretos.'},401);
  const session=await wsStartSession(env.DB,row),perfil=await wsGetProfile(env.DB,row.id);
  return respond({...session,perfil,perfil_pendente:!perfil.completo});
 }
 return null;
}
// WS Hub 1.4.9: conciliação de inscrições administrativas após autenticação Google.
// Não associar por formulário de e-mail, sessão antiga ou código individual.
async function wsLinkApprovedGoogle149(db,account,google){
 const email=normMail(google.email);
 if(!google.authoritative||!email||!account.id||email!==normMail(account.email))return;
 const {state,revision}=await load(db);
 const active=new Set((state.formacoes||[]).filter(c=>c?.status==='Ativa'&&individualSettings(c)?.online).map(c=>c.slug));
 const candidates=new Map();
 for(const r of state.inscricoesIndividuais||[]){
  if(!r||!active.has(r.slug)||normMail(r.email)!==email)continue;
  candidates.set(r.slug,candidates.has(r.slug)?null:r);
 }
 const sql=`INSERT OR IGNORE INTO ws_matriculas(id,aluno_id,curso_slug,situacao)
 SELECT ?,?,?,'ativa'
 WHERE EXISTS (SELECT 1 FROM hub_state WHERE id=1 AND revision=?)
 AND EXISTS (SELECT 1 FROM ws_identidades i JOIN ws_alunos a ON a.id=i.aluno_id
  WHERE i.provedor='google' AND i.id_provedor=? AND a.id=? AND a.email=? COLLATE NOCASE)
 AND NOT EXISTS (SELECT 1 FROM ws_alunos WHERE email=? COLLATE NOCASE AND id<>?)
 AND NOT EXISTS (SELECT 1 FROM ws_matriculas WHERE id=? OR (aluno_id=? AND curso_slug=?))`;
 const batch=[];
 for(const r of candidates.values()){
  if(!r||r.criadoPeloAdmin!==true||r.aprovada!==true||r.bloqueada||!r.id)continue;
  batch.push(db.prepare(sql).bind(r.id,account.id,r.slug,revision,google.sub,account.id,email,email,account.id,r.id,account.id,r.slug));
 }
 for(let i=0;i<batch.length;i+=20)await db.batch(batch.slice(i,i+20));
}
async function wsGoogleRoutes(u,request,env,respond,client){
 if(!u.pathname.startsWith('/api/conta/'))return null;
 const path=u.pathname,method=request.method;
 if(path==='/api/conta/google'&&method==='POST'){
  if(await attempts(env.DB,'google:'+client,false))return respond({erro:'Muitas tentativas. Tente novamente mais tarde.'},429);
  const body=await input(request);
  let google;
  try{google=await wsVerifyGoogle(body?.credential)}catch(err){return respond({erro:err.message||'Não foi possível validar o Google.'},401)}
  const aluno=await wsFindAccount(env.DB,google);
  try{await wsLinkApprovedGoogle149(env.DB,aluno,google)}
  catch{console.error('WS149: falha na conciliação de matrícula manual. Acessos anteriores preservados.')}
  await attempts(env.DB,'google:'+client,true);
  const session=await wsStartSession(env.DB,aluno,google),perfil=await wsGetProfile(env.DB,aluno.id);
  return respond({...session,perfil,perfil_pendente:!perfil.completo});
 }
 const aluno=await wsSession(env.DB,request);
 if(!aluno)return respond({erro:'Entre com Google ou e-mail e senha.'},401);
 if(path==='/api/conta/perfil'&&method==='GET'){
  const perfil=await wsGetProfile(env.DB,aluno.aluno_id);
  return respond({ok:true,perfil,perfil_pendente:!perfil.completo});
 }
 if(path==='/api/conta/perfil'&&method==='POST'){
  const body=await input(request),telefone=normPhone(body?.telefone);
  if(!telefone||body?.consentimento_privacidade!==true||typeof body?.whatsapp_comunicados!=='boolean')
   return respond({erro:'Informe o celular com DDD, aceite o aviso de privacidade e escolha separadamente se deseja receber comunicados pelo WhatsApp.'},422);
  const perfil=await wsSaveProfile(env.DB,aluno.aluno_id,telefone,body.whatsapp_comunicados);
  return respond({ok:true,perfil,perfil_pendente:false});
 }
 if(path==='/api/conta/eu'&&method==='GET'){
  const view=await wsOverview(env,aluno);view.perfil=await wsGetProfile(env.DB,aluno.aluno_id);view.perfil_pendente=!view.perfil.completo;
  if(await wsMaster155(env.DB,aluno)){
   const {state}=await load(env.DB);
   view.master=true;view.cursosMaster=(state.formacoes||[]).filter(c=>validId(c.slug)&&c.status!=='Arquivada').map(c=>({slug:c.slug,titulo:c.titulo,status:c.status,experiencia:c.experiencia||null}));
  }
  return respond(view);
 }
 if(path==='/api/conta/master'&&method==='POST'){
  if(!await wsMaster155(env.DB,aluno))return respond({erro:'Entre com a conta Google master.'},403);
  const b=await input(request);
  if(b?.op!=='abrir')return respond({erro:'A gestão de alunos e matrículas fica exclusivamente na Central WS.'},403);
  const {state}=await load(env.DB),c=state.formacoes.find(x=>x.slug===b.slug&&x.status!=='Arquivada');
  if(!c)return respond({erro:'Curso indisponível.'},404);
  const mode=b.mode==='student'?'student':'review';
  return respond({token:await createToken(env.TOKEN_SECRET,{scope:'master-preview',sid:aluno.sessao_id,slug:c.slug,mode,exp:Math.floor(Date.now()/1000)+3600})});
 }
 if(path==='/api/conta/matricular'&&method==='POST'){
  const body=await input(request),out=await wsEnroll(env,aluno,body);
  return out.erro?respond({erro:out.erro},out.code||422):respond(out);
 }
 if(path==='/api/conta/checkout'&&method==='POST'){
  const body=await input(request),out=await wsCreatePaymentCheckout(env,aluno,body);
  return out.erro?respond({erro:out.erro,...(out.checkoutPendente?{checkoutPendente:out.checkoutPendente}:{})},out.code||422):respond(out);
 }
 if(path==='/api/conta/pagamento/confirmar'&&method==='POST'){
  const body=await input(request),out=await wsConfirmStudentPayment(env,aluno,body);
  return out.erro?respond({erro:out.erro},out.code||422):respond(out);
 }
 const coursePath=/^\/api\/conta\/formacoes\/([a-z0-9][a-z0-9_-]{0,79})\/acesso$/.exec(path);
 if(coursePath&&method==='POST'){
  const slug=coursePath[1],en=await wsLegacyEnrollment(env,aluno,slug);
  if(!en||!en.r.aprovada)return respond({erro:'Sua matrícula ainda não foi liberada.'},403);
  const settings=individualSettings(en.course);
  if(!settings)return respond({erro:'Formação indisponível.'},403);
  if(!settings.online && (Date.now()<settings.begin || Date.now()>=settings.review))return respond({erro:Date.now()<settings.begin?'O material será liberado no horário de início configurado.':'O período de acesso ao material terminou.'},403);
  const exp=Math.floor(Date.now()/1000)+24*60*60;
  const token=await createToken(env.TOKEN_SECRET,{scope:'aluno-individual',slug,inscricaoId:en.r.id,
   cv:en.r.codigoVersao||'',exp});
  return respond({ok:true,slug,token,tipo:'individual',experiencia:en.course.experiencia||null});
 }
 if(path==='/api/conta/sair'&&method==='POST'){
  await env.DB.prepare("UPDATE ws_sessoes SET revogada_em=datetime('now') WHERE id=? AND aluno_id=?")
    .bind(aluno.sessao_id,aluno.aluno_id).run();
  return respond({ok:true});
 }
 return respond({erro:'Rota de conta não encontrada.'},404);
}

const WS_LAB_DEFS = {
"whatsapp":{title:"WhatsApp que facilita o contato",fields:[{"key":"phone","label":"WhatsApp com DDI e DDD","type":"tel","value":"","opts":"","help":"Ex.: 5562999999999. Sem espaços, + ou símbolos."},{"key":"message","label":"Mensagem inicial","type":"textarea","value":"Olá! Vim pelo site e gostaria de mais informações."},{"key":"position","label":"Posição","type":"select","value":"direita","opts":["direita","esquerda"]},{"key":"style","label":"Estilo","type":"select","value":"expandido","opts":["expandido","circular"]},{"key":"label","label":"Texto do botão","type":"text","value":"Fale conosco"},{"key":"color","label":"Cor","type":"color","value":"#128c7e"},{"key":"pulse","label":"Animação pulsante discreta","type":"checkbox","value":false}],checks:["O botão aparece no celular e no desktop sem encobrir conteúdo.","O número e a mensagem inicial estão corretos ao abrir o WhatsApp.","O botão não foi duplicado; links e navegação antigos continuam funcionando."],spec:s=>`Implemente um botão flutuante de WhatsApp com o número ${s.phone||'[PEÇA MEU NÚMERO ANTES DE IMPLEMENTAR]'}, mensagem inicial ${JSON.stringify(s.message)}, posição inferior à ${s.position}, formato ${s.style}, texto ${JSON.stringify(s.label)}, cor ${s.color} e animação pulsante ${s.pulse?'ativada, discreta':'desativada'}. Use o endereço wa.me com número internacional e mensagem codificada. Se já existir um botão, atualize-o em vez de duplicar. Garanta contraste do ícone/texto, foco de teclado, área de toque de pelo menos 44px, respeito a prefers-reduced-motion e não sobreponha navegação, cookies ou outros CTAs.`},
"motion":{title:"Animações que valorizam seu site",fields:[{"key":"effect","label":"Efeito","type":"select","value":"subir","opts":["subir","deslizar da esquerda","aparecer"]},{"key":"duration","label":"Duração","type":"select","value":"600 ms","opts":["300 ms","600 ms","900 ms"]},{"key":"target","label":"Onde aplicar","type":"select","value":"cards de serviços e benefícios","opts":["cards de serviços e benefícios","seções de portfólio","títulos secundários"]},{"key":"once","label":"Animar apenas na primeira aparição","type":"checkbox","value":true}],checks:["Os elementos entram suavemente quando aparecem na tela.","O site permanece legível com JavaScript desativado ou movimento reduzido.","Não há saltos de layout, travamentos nem animação no conteúdo principal."],spec:s=>`Adicione animações de entrada ao rolar apenas em ${s.target}. Efeito: ${s.effect}; duração: ${s.duration}; ${s.once?'executar uma vez por carregamento':'repetir quando o elemento voltar à área visível'}. Use IntersectionObserver e CSS leve, sem biblioteca externa. Conteúdo deve continuar visível se JavaScript falhar ou se prefers-reduced-motion estiver ativo. Não anime hero, navegação, elementos fixos ou conteúdo crítico para LCP. Evite deslocamento de layout e não use animação para ocultar informação essencial.`},
"gallery":{title:"Galeria de imagens com ampliação",fields:[{"key":"heading","label":"Título da galeria","type":"text","value":"Conheça nossos projetos"},{"key":"columns","label":"Colunas no desktop","type":"select","value":"3","opts":["2","3","4"]},{"key":"mobile","label":"Colunas no celular","type":"select","value":"2","opts":["1","2"]},{"key":"corners","label":"Cantos","type":"select","value":"12px","opts":["0px","8px","12px","20px"]},{"key":"captions","label":"Exibir legendas","type":"checkbox","value":true}],checks:["As fotos corretas aparecem com qualidade e proporção adequadas.","A ampliação abre, navega, fecha por Escape e devolve o foco.","A galeria se adapta ao celular e não aumenta desnecessariamente o peso da página."],spec:s=>`Crie ou aprimore uma galeria com o título ${JSON.stringify(s.heading)}, ${s.columns} colunas no desktop, ${s.mobile} no celular e cantos de ${s.corners}. ${s.captions?'Exiba legendas quando disponíveis.':'Não mostre legendas visuais, mas preserve textos alternativos.'} Reutilize as imagens reais do projeto; se não houver imagens adequadas, solicite os arquivos antes de concluir. Use miniaturas otimizadas, dimensões declaradas e lazy loading fora da primeira dobra. Ao clicar, abra imagem ampliada em um diálogo acessível com anterior/próximo, fechar, Escape, foco restaurado e navegação por teclado. Não substitua fotos existentes por imagens fictícias.`},
"quiz":{title:"Quiz que orienta seu visitante",fields:[{"key":"question","label":"Pergunta","type":"text","value":"Qual é seu principal objetivo com o site?"},{"key":"a","label":"Opção A","type":"text","value":"Atrair mais clientes"},{"key":"ra","label":"Orientação A","type":"textarea","value":"Comece por um CTA claro e uma página de serviço."},{"key":"b","label":"Opção B","type":"text","value":"Apresentar meu trabalho"},{"key":"rb","label":"Orientação B","type":"textarea","value":"Priorize uma galeria de projetos e depoimentos reais."},{"key":"c","label":"Opção C","type":"text","value":"Melhorar a visibilidade","opts":""},{"key":"rc","label":"Orientação C","type":"textarea","value":"Revise SEO, conteúdo e indexação."},{"key":"cta","label":"Texto do CTA final","type":"text","value":"Saiba mais"},{"key":"url","label":"Destino do CTA (URL ou âncora)","type":"text","value":"#contato","opts":"","help":"Use um endereço existente no seu projeto."}],checks:["Cada alternativa retorna a orientação correspondente.","É possível refazer o quiz, inclusive pelo teclado.","O CTA final leva ao destino correto e nenhum dado pessoal é enviado."],spec:s=>`Implemente um quiz de uma pergunta: ${JSON.stringify(s.question)}. Respostas e encaminhamentos: A ${JSON.stringify(s.a)} → ${JSON.stringify(s.ra)}; B ${JSON.stringify(s.b)} → ${JSON.stringify(s.rb)}; C ${JSON.stringify(s.c)} → ${JSON.stringify(s.rc)}. CTA após o resultado: ${JSON.stringify(s.cta)} com destino ${JSON.stringify(s.url)}; confirme se o destino existe ou solicite o correto. Exiba resultado imediatamente após confirmação da escolha, permita refazer e não envie nem armazene dados pessoais. Use controles acessíveis, estado de foco e região de resultado aria-live. Não invente diagnósticos ou alegações de resultado.`},
"calc":{title:"Simulador de orçamento",fields:[{"key":"heading","label":"Título","type":"text","value":"Simule seu orçamento"},{"key":"unit","label":"Nome da unidade","type":"text","value":"m²"},{"key":"rate","label":"Valor por unidade (R$)","type":"number","value":45},{"key":"fixed","label":"Taxa fixa (R$)","type":"number","value":80},{"key":"initial","label":"Quantidade inicial","type":"number","value":10},{"key":"disclaimer","label":"Aviso abaixo do resultado","type":"textarea","value":"Estimativa ilustrativa. O valor final depende da avaliação do serviço."}],checks:["Teste quantidade zero, dez e um valor decimal; confira a fórmula.","Valores são exibidos corretamente em reais e entradas inválidas não geram NaN.","O aviso de estimativa está visível e a página funciona em tela pequena."],spec:s=>`Implemente um simulador com título ${JSON.stringify(s.heading)}, unidade ${JSON.stringify(s.unit)}, preço por unidade R$ ${s.rate}, taxa fixa R$ ${s.fixed}, quantidade inicial ${s.initial}. Fórmula: total = quantidade × preço unitário + taxa fixa. Quantidade deve ser finita, não negativa e aceitar decimais quando fizer sentido; rejeite entradas inválidas sem mostrar NaN. Exiba em reais (pt-BR), atualize em tempo real, identifique a regra do cálculo e mostre ${JSON.stringify(s.disclaimer)}. Preço por unidade e taxa fixa são parâmetros do site, não valores editáveis pelo visitante. Não trate o resultado como proposta definitiva nem envie dados.`},
"share":{title:"Prévia profissional no WhatsApp",fields:[{"key":"url","label":"URL pública da página","type":"url","value":"https://exemplo.com.br/"},{"key":"title","label":"Título da prévia","type":"text","value":"Meu site — conheça nossos serviços"},{"key":"description","label":"Descrição","type":"textarea","value":"Soluções personalizadas para transformar suas ideias em resultados."},{"key":"art","label":"Texto ilustrativo da imagem","type":"text","value":"Sua marca em destaque","opts":"","help":"Usado apenas nesta simulação; a imagem real precisa ser fornecida."},{"key":"color","label":"Cor da imagem ilustrativa","type":"color","value":"#16466f"}],checks:["A imagem real está publicada, acessível por HTTPS e com dimensões adequadas.","Não há tags Open Graph duplicadas, e og:url/og:image apontam para destinos válidos.","O link foi testado em uma conversa real; considere cache e diferenças entre aplicativos."],spec:s=>`Configure os metadados de compartilhamento da página ${JSON.stringify(s.url)}, com og:title ${JSON.stringify(s.title)}, og:description ${JSON.stringify(s.description)}, og:url igual à URL canônica correta, og:type adequado, og:locale pt_BR e og:image apontando para uma imagem real, pública e absoluta. Use imagem preferencialmente 1200×630 px com texto/marca legível, compressão apropriada e og:image:alt. Inclua metadados Twitter Card quando fizer sentido, sem duplicar tags existentes. Preserve título SEO, canonical e schema existentes salvo justificativa. Se a imagem real não estiver anexada, peça o arquivo e confirme o caminho público antes de finalizar. Texto visual sugerido: ${JSON.stringify(s.art)}. Cor de referência ${s.color}. Não prometa atualização imediata do cache nem exibição idêntica em todos os aplicativos.`},
"identity":{title:"Crie uma identidade visual consistente",fields:[{"key":"primary","label":"Cor principal","type":"color","value":"#0e2b49"},{"key":"accent","label":"Cor de destaque","type":"color","value":"#f4c365"},{"key":"font","label":"Tipografia","type":"select","value":"Sistema","opts":["Sistema","Arial","Georgia"]},{"key":"radius","label":"Estilo dos cantos","type":"select","value":"suave","opts":["reto","suave","arredondado"]},{"key":"brand","label":"Nome da marca","type":"text","value":"Meu projeto"}],checks:["Cabeçalho, cards e botões apresentam a mesma identidade.","Textos, links e estados de foco são legíveis no celular e no desktop.","A logo, o conteúdo e as funcionalidades foram preservados."],spec:s=>`Atualize a identidade visual de forma consistente: marca ${JSON.stringify(s.brand)}, cor principal ${s.primary}, destaque ${s.accent}, tipografia ${s.font} e cantos estilo ${s.radius}. Centralize os tokens visuais no mecanismo existente (CSS ou tema), preserve a logo e a estrutura, calcule contraste WCAG AA de textos e estados de interação e ajuste combinações que não atendam ao mínimo. Mostre uma síntese das escolhas e não altere conteúdo nem funcionalidades.`},
"mobile":{title:"Crie um menu mobile que realmente funciona",fields:[{"key":"brand","label":"Nome no cabeçalho","type":"text","value":"Meu site"},{"key":"items","label":"Itens do menu (um por linha)","type":"textarea","value":"Início\nServiços\nSobre\nContato"},{"key":"align","label":"Alinhamento","type":"select","value":"direita","opts":["direita","esquerda"]},{"key":"color","label":"Cor do menu","type":"color","value":"#0e2b49"},{"key":"close","label":"Fechar ao selecionar link","type":"checkbox","value":true}],checks:["Menu abre e fecha no celular, inclusive com teclado e Escape.","Os links levam aos destinos corretos; o desktop continua funcionando.","Não há rolagem horizontal nem sobreposição de elementos importantes."],spec:s=>`Adapte a navegação existente para mobile-first, nome ${JSON.stringify(s.brand)}, itens desejados ${JSON.stringify(s.items)}, botão à ${s.align}, cor ${s.color}, fechamento ao selecionar ${s.close?'sim':'não'}. Preserve os destinos atuais; se algum destino não existir, peça confirmação. Use botão semântico com aria-expanded e aria-controls, Escape, foco visível e navegação por teclado. Evite rolagem horizontal; mantenha navegação desktop e fallback sem JS.`},
"immersive":{title:"Dê profundidade ao seu site sem poluição",fields:[{"key":"base","label":"Cor de fundo","type":"color","value":"#07182d"},{"key":"light","label":"Cor de iluminação","type":"color","value":"#285b86"},{"key":"accent","label":"Cor do botão","type":"color","value":"#f4c365"},{"key":"direction","label":"Direção do degradê","type":"select","value":"diagonal","opts":["diagonal","vertical","radial"]},{"key":"glow","label":"Intensidade da luz","type":"select","value":"moderada","opts":["sutil","moderada","forte"]},{"key":"title","label":"Título da seção","type":"text","value":"Ideias que ganham forma"}],checks:["A seção tem profundidade sem prejudicar o contraste do texto.","O resultado permanece legível em telas pequenas e grandes.","Não foram adicionadas dependências ou imagens pesadas desnecessárias."],spec:s=>`Aplique profundidade visual somente à seção de destaque: fundo ${s.base}, iluminação ${s.light}, botão ${s.accent}, degradê ${s.direction}, intensidade ${s.glow}, título ${JSON.stringify(s.title)}. Use CSS leve, sem bibliotecas ou imagens desnecessárias. Preserve contraste WCAG AA, legibilidade e layout; mantenha o texto original se o título informado for apenas exemplo. Evite efeitos sobre controles e respeite movimento reduzido.`},
"popup":{title:"Crie um pop-up estratégico, sem incomodar",fields:[{"key":"title","label":"Título","type":"text","value":"Quer receber uma orientação?"},{"key":"message","label":"Mensagem","type":"textarea","value":"Conheça a melhor solução para seu projeto."},{"key":"cta","label":"Texto do botão","type":"text","value":"Saiba mais"},{"key":"trigger","label":"Quando abrir","type":"select","value":"clique","opts":["clique","após 10 segundos"]},{"key":"once","label":"Mostrar apenas uma vez por sessão","type":"checkbox","value":true}],checks:["O pop-up abre somente no momento configurado.","É fácil fechar pelo botão ou Escape, e o foco retorna.","A ação leva ao destino correto; não há reabertura automática excessiva."],spec:s=>`Implemente um pop-up com título ${JSON.stringify(s.title)}, mensagem ${JSON.stringify(s.message)}, CTA ${JSON.stringify(s.cta)}, abertura por ${s.trigger}, limite ${s.once?'uma vez por sessão':'somente quando acionado, sem repetição automática'}. Peça o destino real do CTA se não existir. Use dialog acessível, Escape, botão fechar visível, restauração do foco e comportamento responsivo. Não colete informações pessoais sem base e finalidade claras. Não altere navegação nem bloqueie acesso ao conteúdo.`},
"compare":{title:"Mostre resultados com um antes e depois",fields:[{"key":"before","label":"Rótulo inicial","type":"text","value":"Antes"},{"key":"after","label":"Rótulo final","type":"text","value":"Depois"},{"key":"start","label":"Posição inicial (%)","type":"number","value":50},{"key":"orientation","label":"Direção","type":"select","value":"horizontal","opts":["horizontal","vertical"]},{"key":"title","label":"Título","type":"text","value":"Veja a transformação"}],checks:["O controle funciona por toque, mouse e teclado.","As duas imagens reais estão alinhadas, identificadas e autorizadas.","O comparador é responsivo e há alternativa textual."],spec:s=>`Crie um comparador com duas imagens reais que vou anexar, título ${JSON.stringify(s.title)}, rótulos ${JSON.stringify(s.before)} e ${JSON.stringify(s.after)}, posição inicial ${Math.min(100,Math.max(0,Number(s.start)||0))}%, direção ${s.orientation}. Não invente as imagens nem resultados: solicite os arquivos faltantes. Use controle range acessível por teclado/toque, dimensões equivalentes, textos alternativos, fallback com as duas imagens e compressão adequada.`},
"theme":{title:"Adicione um tema claro e escuro",fields:[{"key":"default","label":"Tema inicial","type":"select","value":"sistema","opts":["sistema","claro","escuro"]},{"key":"accent","label":"Cor de destaque","type":"color","value":"#bd851d"},{"key":"remember","label":"Salvar preferência no navegador","type":"checkbox","value":true},{"key":"label","label":"Texto do controle","type":"text","value":"Alternar tema"}],checks:["A alternância funciona e mantém a identidade do site.","Textos, botões e formulários têm contraste nos dois temas.","A preferência segue a configuração escolhida após recarregar."],spec:s=>`Implemente tema claro e escuro usando tokens visuais do projeto; tema inicial ${s.default}, destaque ${s.accent}, controle ${JSON.stringify(s.label)}, salvar preferência ${s.remember?'sim, localmente sem dados pessoais':'não'}. Respeite prefers-color-scheme se modo sistema, evite flash na carga, preserve imagens e logo, garanta contraste WCAG AA e controles acessíveis. Se localStorage estiver indisponível, o site deve continuar funcionando.`},
"lead":{title:"Capte contatos com um formulário funcional",fields:[{"key":"heading","label":"Título","type":"text","value":"Solicite seu orçamento"},{"key":"channel","label":"Destino das mensagens","type":"select","value":"Serviço de formulários","opts":["Serviço de formulários","Backend existente","WhatsApp (sem envio automático)"]},{"key":"phone","label":"Pedir telefone","type":"checkbox","value":true},{"key":"message","label":"Pedir mensagem","type":"checkbox","value":true},{"key":"label","label":"Texto do botão","type":"text","value":"Enviar solicitação"},{"key":"color","label":"Cor do botão","type":"color","value":"#126e78"}],checks:["Os campos e a validação funcionam no celular.","Enviei um contato de teste e confirmei a chegada no destino real.","O aviso de privacidade e as mensagens de erro estão corretos."],spec:s=>`Implemente um formulário com título ${JSON.stringify(s.heading)}, nome e e-mail obrigatórios, telefone ${s.phone?'opcional':'ausente'}, mensagem ${s.message?'obrigatória':'ausente'}, botão ${JSON.stringify(s.label)} na cor ${s.color}. Destino escolhido: ${s.channel}. Confirme comigo o serviço ou endpoint real, reutilize integrações existentes, valide no cliente e no servidor quando aplicável, inclua aviso de privacidade adequado, proteção contra spam e estados de envio, erro e sucesso. Nunca simule entrega bem-sucedida; se for WhatsApp, informe que o visitante ainda precisa enviar a mensagem.`},
"schedule":{title:"Conecte seu site a uma agenda online",fields:[{"key":"service","label":"Serviço","type":"text","value":"Consulta inicial"},{"key":"duration","label":"Duração em minutos","type":"select","value":"30","opts":["15","30","45","60"]},{"key":"provider","label":"Modelo de integração","type":"select","value":"Link de agendamento","opts":["Link de agendamento","Incorporação autorizada","Agenda existente"]},{"key":"url","label":"URL pública da agenda","type":"text","value":""},{"key":"label","label":"Texto do botão","type":"text","value":"Agendar atendimento"}],checks:["O link ou a incorporação abre a agenda correta.","Horários reais, fuso e duração foram conferidos no provedor.","O visitante recebe confirmação apenas pelo fluxo real de agendamento."],spec:s=>`Integre a agenda do serviço ${JSON.stringify(s.service)} com duração ${s.duration} minutos, modalidade ${s.provider} e botão ${JSON.stringify(s.label)}. URL pública fornecida: ${JSON.stringify(s.url||'Solicitar ao usuário')}. Verifique o provedor, permissões de incorporação, fuso horário, duração, fluxo móvel, acessibilidade e tratamento de indisponibilidade. Não invente vagas e não confirme reserva localmente; se não houver URL válida, peça-a antes da implementação.`},
"conversion":{title:"Crie chamadas para ação que orientam o visitante",fields:[{"key":"headline","label":"Benefício principal","type":"text","value":"Encontre a solução ideal para seu projeto"},{"key":"label","label":"Ação principal","type":"text","value":"Solicitar orçamento"},{"key":"support","label":"O que acontece depois?","type":"text","value":"Nossa equipe responde com as opções disponíveis."},{"key":"target","label":"Destino","type":"select","value":"Formulário","opts":["Formulário","WhatsApp","Agendamento","Página de serviço"]},{"key":"color","label":"Cor do botão","type":"color","value":"#126e78"}],checks:["O visitante entende o que acontece ao clicar.","Todos os CTAs levam ao destino real correto.","A versão mobile mantém o texto legível e a ação acessível."],spec:s=>`Aprimore o percurso de conversão com título ${JSON.stringify(s.headline)}, CTA ${JSON.stringify(s.label)}, microtexto ${JSON.stringify(s.support)}, destino ${s.target} e cor ${s.color}. Reutilize o destino real existente ou solicite o endereço antes de criar links. Posicione chamadas relevantes em pontos de decisão, garanta contraste e foco por teclado, evite promessas falsas e preserve o restante da página. Se já houver métricas, mantenha os eventos existentes.`},
"seo":{title:"Prepare uma página para ser encontrada no Google",fields:[{"key":"query","label":"Pesquisa que você quer atender","type":"text","value":"design de sites em Goiânia"},{"key":"title","label":"Título da página","type":"text","value":"Criação de sites em Goiânia | Meu Projeto"},{"key":"description","label":"Descrição","type":"textarea","value":"Conheça soluções de criação de sites responsivos para negócios locais. Solicite uma proposta personalizada."},{"key":"url","label":"URL pública da página","type":"text","value":"https://exemplo.com.br/criacao-de-sites/"},{"key":"heading","label":"Título H1 visível","type":"text","value":"Criação de sites para negócios em Goiânia"}],checks:["Título, descrição e H1 refletem o conteúdo real.","A URL canônica e a indexabilidade foram verificadas.","Inspecionei a URL no Search Console quando disponível."],spec:s=>`Analise intenção da busca ${JSON.stringify(s.query)} e conteúdo real antes de otimizar. Proposta de title: ${JSON.stringify(s.title)}; meta description: ${JSON.stringify(s.description)}; URL pública: ${JSON.stringify(s.url)}; H1: ${JSON.stringify(s.heading)}. Ajuste somente se coerente com o conteúdo; confira canonical, indexabilidade, estrutura de cabeçalhos, links internos e duplicidade. Não mude a URL sem avaliar redirecionamento e links existentes. Explique como validar no Search Console, sem prometer indexação ou ranking.`},
"a11y":{title:"Melhore contraste e navegação por teclado",fields:[{"key":"bg","label":"Cor de fundo","type":"color","value":"#f6f9ff"},{"key":"fg","label":"Cor do texto","type":"color","value":"#0e2b49"},{"key":"size","label":"Tipo de texto","type":"select","value":"Normal","opts":["Normal","Grande (24 px ou 18,66 px em negrito)"]},{"key":"copy","label":"Texto de exemplo","type":"text","value":"Conheça nossos serviços"},{"key":"focus","label":"Mostrar indicador de foco","type":"checkbox","value":true}],checks:["O contraste das combinações relevantes atende ao mínimo aplicável.","Naveguei com Tab, Shift+Tab e Enter sem ficar preso.","Conferi rótulos de formulário, imagens e estados de foco."],spec:s=>`Revise acessibilidade do site segundo WCAG 2.2 AA, começando pela combinação fundo ${s.bg}, texto ${s.fg}, tipo ${s.size}. Preserve a identidade e ajuste cores se não atingirem contraste mínimo de 4,5:1 para texto normal ou 3:1 para texto grande. Indicador de foco deve ser visível mesmo se a demonstração o desativar. Revise teclado, ordem de foco, nomes acessíveis, textos alternativos, formulários e redução de movimento. Entregue relatório de verificações reais e arquivos completos, sem afirmar conformidade integral sem auditoria.`},
"charts":{title:"Transforme números em um painel interativo",fields:[{"key":"title","label":"Título do gráfico","type":"text","value":"Contatos recebidos"},{"key":"labels","label":"Rótulos separados por vírgulas","type":"text","value":"Janeiro,Fevereiro,Março,Abril"},{"key":"values","label":"Valores separados por vírgulas","type":"text","value":"12,24,19,32"},{"key":"type","label":"Visualização","type":"select","value":"Barras","opts":["Barras","Linha"]},{"key":"color","label":"Cor dos dados","type":"color","value":"#126e78"},{"key":"unit","label":"Unidade","type":"text","value":"contatos"}],checks:["Os valores do gráfico correspondem aos dados reais.","Rótulos, unidade e escala não induzem a erro.","O gráfico funciona em telas pequenas e tem alternativa textual."],spec:s=>`Crie gráfico ${s.type} com título ${JSON.stringify(s.title)}, rótulos ${JSON.stringify(s.labels)}, valores ${JSON.stringify(s.values)}, unidade ${JSON.stringify(s.unit)} e cor ${s.color}. Valide que os rótulos e valores correspondem e confirme a fonte de dados real antes de publicar. Use escala coerente (zero em barras), valores visíveis, interação por teclado e tabela alternativa. Prefira solução leve e preserve integrações. Se precisar de dados dinâmicos, explique a fonte e os limites sem criar backend não solicitado.`},
"sitemap":{title:"Organize as páginas que os buscadores devem descobrir",fields:[{"key":"base","label":"Endereço público do site","type":"text","value":"https://exemplo.com.br"},{"key":"paths","label":"Caminhos públicos, um por linha","type":"textarea","value":"/\n/servicos/\n/contato/"},{"key":"private","label":"Caminho a evitar no rastreamento (opcional)","type":"text","value":""},{"key":"robots","label":"Preparar robots.txt","type":"checkbox","value":true}],checks:["O sitemap XML abre sem erro e contém somente URLs públicas canônicas.","Conferi se as páginas importantes não estão bloqueadas no robots.txt.","Enviei ou revisei o sitemap no Search Console, se disponível."],spec:s=>`Analise as URLs reais do projeto e sua canonicalização. Endereço público: ${JSON.stringify(s.base)}. Caminhos candidatos: ${JSON.stringify(s.paths)}. Caminho sugerido para restringir rastreamento: ${JSON.stringify(s.private)}. Robots.txt: ${s.robots?"revisar e atualizar":"preservar existente"}. Gere sitemap.xml válido com URLs absolutas, públicas, canônicas e retornando 200. A declaração XML deve começar na primeira linha, sem espaço anterior. Preserve URLs válidas já cadastradas e datas lastmod comprováveis; não invente datas. Revise conflitos no robots.txt, indique como enviar o sitemap no Search Console e não use robots.txt para proteger dados privados.`},
"schema":{title:"Dê contexto aos buscadores com dados estruturados",fields:[{"key":"kind","label":"Tipo de entidade","type":"select","value":"Organization","opts":["Organization","Person","WebSite"]},{"key":"name","label":"Nome público","type":"text","value":"Meu Projeto"},{"key":"url","label":"URL oficial","type":"text","value":"https://exemplo.com.br/"},{"key":"description","label":"Descrição real","type":"textarea","value":"Projeto digital que apresenta serviços e informações."}],checks:["Os dados correspondem ao conteúdo público e real.","Validei a sintaxe e o tipo no validador Schema.org.","Não há entidades duplicadas ou avaliações inventadas."],spec:s=>`Revise os dados estruturados já existentes. Entidade pretendida: ${s.kind}; nome: ${JSON.stringify(s.name)}; URL: ${JSON.stringify(s.url)}; descrição: ${JSON.stringify(s.description)}. Use JSON-LD e identificadores estáveis quando pertinente, evitando entidades duplicadas e conflitos. Confirme os dados visíveis na página, não invente propriedades. Valide a sintaxe e a adequação ao vocabulário Schema.org; se aplicável, indique o teste de resultados avançados do Google. Não prometa exibição especial.`},
"image":{title:"Reduza o peso das imagens sem perder qualidade",fields:[{"key":"width","label":"Largura máxima em pixels","type":"select","value":"1200","opts":["480","768","1200","1600","1920"]},{"key":"quality","label":"Qualidade WebP (1 a 100)","type":"number","value":82},{"key":"lazy","label":"Aplicar carregamento tardio abaixo da dobra","type":"checkbox","value":true}],checks:["Comparei a qualidade visual e o peso dos arquivos.","As referências das imagens e suas dimensões estão corretas.","A imagem principal não foi atrasada indevidamente."],spec:s=>`Inspecione imagens e dimensões reais do site. Largura máxima inicial: ${s.width}px; qualidade WebP: ${Math.min(100,Math.max(1,Number(s.quality)||82))}%; lazy loading abaixo da dobra: ${s.lazy?"sim":"não"}. Preserve arquivos originais, transparência quando necessária e identidade visual. Gere versões adequadas aos tamanhos de exibição, revise srcset, sizes, width e height, e não aplique lazy loading à imagem principal de LCP. Entregue imagens otimizadas e arquivos completos com referências corretas. Se não puder converter binários, informe a limitação.`},
"speed":{title:"Monte um plano para acelerar seu site",fields:[{"key":"images","label":"Imagens (KB)","type":"number","value":1500},{"key":"scripts","label":"JavaScript (KB)","type":"number","value":450},{"key":"styles","label":"CSS e outros (KB)","type":"number","value":250},{"key":"cutImages","label":"Redução estimada das imagens (%)","type":"number","value":50},{"key":"cutScripts","label":"Redução estimada de JS (%)","type":"number","value":30},{"key":"cutStyles","label":"Redução estimada de CSS e outros (%)","type":"number","value":20}],checks:["Medi a página antes e depois em condições comparáveis.","Testei menus, formulários e demais recursos após a otimização.","Não houve regressão relevante na experiência visual ou funcional."],spec:s=>`Faça diagnóstico de performance com as evidências que eu fornecer (PageSpeed, Lighthouse, waterfall ou métricas reais). Orçamento estimado em KB: imagens ${s.images}, JS ${s.scripts}, CSS/outros ${s.styles}. Hipóteses de redução: imagens ${s.cutImages}%, JS ${s.cutScripts}%, CSS/outros ${s.cutStyles}%. Não trate hipóteses como medições. Priorize LCP, INP e CLS conforme diagnóstico, otimize recursos críticos sem quebrar funcionalidades, evite remover dependências necessárias e documente testes antes/depois. Não prometa nota 100.`},
"privacy":{title:"Revise a privacidade do seu site",fields:[{"key":"analytics","label":"Meu site usa analytics opcional","type":"checkbox","value":true},{"key":"marketing","label":"Meu site usa publicidade ou remarketing","type":"checkbox","value":true},{"key":"external","label":"Meu site incorpora conteúdo externo opcional","type":"checkbox","value":false},{"key":"policy","label":"Caminho da política de privacidade","type":"text","value":"/privacidade/"}],checks:["Identifiquei os serviços e os dados realmente utilizados.","Testei aceitar, recusar e alterar preferências quando aplicável.","Revisei os avisos e a política com o responsável pelo site."],spec:s=>`Mapeie cookies, armazenamento, formulários, dados e serviços externos reais. Analytics opcional: ${s.analytics?"sim":"não"}; publicidade/remarketing: ${s.marketing?"sim":"não"}; conteúdo externo opcional: ${s.external?"sim":"não"}. Política: ${JSON.stringify(s.policy)}. Avalie a base legal aplicável a cada tratamento, minimize dados, e implemente escolha granular, revogação e bloqueio prévio dos recursos dependentes de consentimento, quando necessário. Não invente política jurídica ou declare conformidade automática; indique o que requer validação do responsável.`},
"backup":{title:"Proteja seu projeto antes de publicar",fields:[{"key":"hosting","label":"Ambiente de publicação","type":"select","value":"GitHub Pages","opts":["GitHub Pages","Cloudflare Pages","Hospedagem com painel/FTP","Outro"]},{"key":"label","label":"Nome da próxima versão","type":"text","value":"Versão com melhorias"},{"key":"include","label":"Incluir instruções de recuperação","type":"checkbox","value":true}],checks:["Tenho uma cópia íntegra da versão anterior.","Testei a versão modificada antes de publicar.","Sei como recuperar a versão anterior no meu ambiente."],spec:s=>`Planeje uma alteração reversível no meu ambiente: ${s.hosting}. Nome da versão: ${JSON.stringify(s.label)}. Instruções de recuperação: ${s.include?"incluir em detalhes":"incluir o mínimo necessário"}. Oriente backup seguro dos arquivos e, se aplicável, banco de dados e configurações (sem expor segredos), identificação da versão atual e teste da nova versão fora da produção. Explique como retornar à versão anterior no ambiente escolhido, sem pedir edição manual de código. Não execute ações destrutivas sem autorização.`},
"game":{title:"Crie um minijogo para envolver seu visitante",fields:[{"key":"heading","label":"Título do jogo","type":"text","value":"Jogo da memória digital"},{"key":"pairs","label":"Três palavras ou temas (separados por vírgula)","type":"text","value":"Ideia, Site, IA"},{"key":"win","label":"Mensagem de conclusão","type":"text","value":"Parabéns! Você encontrou todos os pares."},{"key":"color","label":"Cor das cartas","type":"color","value":"#16466f"}],checks:["Testei todas as combinações e o reinício.","O jogo funciona por toque e teclado.","O jogo não bloqueia conteúdo nem coleta dados sem necessidade."],spec:s=>`Crie um jogo da memória responsivo com três pares de cartas, tema ${JSON.stringify(s.pairs)}, título ${JSON.stringify(s.heading)}, mensagem final ${JSON.stringify(s.win)} e cor ${s.color}. Implemente embaralhamento, contagem de tentativas, reinício, navegação por teclado e feedback acessível. Não envie dados a serviços externos. Ofereça alternativa textual e não bloqueie conteúdo essencial.`},
"qr":{title:"Conecte materiais físicos ao seu site com QR Code",fields:[{"key":"url","label":"Endereço público (HTTPS)","type":"text","value":"https://wendellsoares.jor.br/wshub/"},{"key":"label","label":"Texto de apoio","type":"text","value":"Aponte a câmera para acessar"},{"key":"size","label":"Tamanho visual","type":"select","value":"240","opts":["180","240","300"]}],checks:["O endereço está correto e abre sem login indevido.","Li o QR Code com a câmera de outro dispositivo.","A versão final mantém contraste, margem e alternativa textual."],spec:s=>`Crie um QR Code estático para ${JSON.stringify(s.url)}, com texto de apoio ${JSON.stringify(s.label)} e tamanho visual ${s.size}px. Valide o destino HTTPS e gere uma imagem SVG ou PNG real com margem de quatro módulos e contraste alto. Inclua um link textual alternativo. Se houver material impresso, entregue a imagem separada em resolução adequada e explique como testar com a câmera antes de distribuir. Não use redirecionadores ou rastreadores sem autorização.`},
"geo":{title:"Organize conteúdo para respostas de mecanismos de IA",fields:[{"key":"question","label":"Pergunta que o público faz","type":"text","value":"O que este serviço oferece?"},{"key":"answer","label":"Resposta direta e factual","type":"textarea","value":"Descreva o serviço, a quem se destina e suas condições."},{"key":"context","label":"Contexto ou limitações","type":"textarea","value":"Informe a área de atendimento e o que não está incluído."},{"key":"source","label":"Fonte verificável (URL, documento ou referência)","type":"text","value":""},{"key":"author","label":"Responsável pela informação","type":"text","value":"Equipe responsável pelo site"}],checks:["As afirmações importantes são verificáveis.","As respostas têm contexto, limites e autoria quando pertinente.","O conteúdo é acessível e não promete visibilidade garantida."],spec:s=>`Reorganize o conteúdo existente para facilitar leitura humana e interpretação por mecanismos de busca e IA. Pergunta: ${JSON.stringify(s.question)}; resposta fornecida: ${JSON.stringify(s.answer)}; contexto: ${JSON.stringify(s.context)}; fonte: ${JSON.stringify(s.source)}; responsável: ${JSON.stringify(s.author)}. Verifique cada afirmação contra os materiais anexados; sinalize lacunas e não invente fontes. Priorize resposta direta, títulos semânticos, autoria real, links internos úteis e conteúdo acessível. Mantenha regras de indexação legítimas e não prometa citações ou rankings.`},
"languages":{title:"Ofereça seu site em mais de um idioma",fields:[{"key":"language","label":"Segundo idioma","type":"select","value":"English","opts":["English","Español"]},{"key":"heading","label":"Título em português","type":"text","value":"Conheça nossos serviços"},{"key":"translated","label":"Título traduzido (revisado)","type":"text","value":"Discover our services"},{"key":"cta","label":"Ação em português","type":"text","value":"Fale conosco"},{"key":"translatedCta","label":"Ação traduzida (revisada)","type":"text","value":"Contact us"}],checks:["Os idiomas e suas traduções foram revisados.","A alternância não quebra navegação ou chamadas para ação.","Os atributos de idioma e URLs, quando aplicáveis, estão corretos."],spec:s=>`Implemente versão em português e ${s.language}, com alternância por nome do idioma e preferência opcional. Título PT: ${JSON.stringify(s.heading)}; título traduzido: ${JSON.stringify(s.translated)}; CTA PT: ${JSON.stringify(s.cta)}; CTA traduzido: ${JSON.stringify(s.translatedCta)}. Revise a consistência, peça validação das traduções faltantes e preserve a navegação. Ajuste atributo lang, títulos, descrições e, se houver URLs por idioma, hreflang recíproco e canonical coerente. Não force redirecionamentos por localização.`},
"memory":{title:"Faça seu site lembrar preferências do visitante",fields:[{"key":"label","label":"Nome da preferência","type":"text","value":"Modo de leitura"},{"key":"first","label":"Opção 1","type":"text","value":"Confortável"},{"key":"second","label":"Opção 2","type":"text","value":"Compacto"},{"key":"default","label":"Opção padrão","type":"select","value":"1","opts":["1","2"]}],checks:["A preferência é restaurada ao reabrir o site no mesmo navegador.","O controle de limpeza restaura o padrão sem apagar outros dados.","O recurso funciona mesmo se o navegador bloquear armazenamento."],spec:s=>`Implemente uma preferência não sensível chamada ${JSON.stringify(s.label)} com opções ${JSON.stringify(s.first)} e ${JSON.stringify(s.second)} e padrão ${s.default}. Use armazenamento local com chave exclusiva do projeto, tratamento de indisponibilidade, botão para limpar apenas essa preferência e comportamento padrão quando ausente. Não armazene dados pessoais, credenciais ou informações sensíveis. Explique que não há sincronização entre dispositivos sem infraestrutura própria.`},
"pwa":{title:"Prepare seu site para funcionar como um aplicativo",fields:[{"key":"name","label":"Nome do aplicativo","type":"text","value":"Meu projeto"},{"key":"short","label":"Nome curto","type":"text","value":"Meu projeto"},{"key":"color","label":"Cor do aplicativo","type":"color","value":"#06162b"},{"key":"offline","label":"Experiência offline","type":"select","value":"Página de aviso","opts":["Página de aviso","Conteúdo público essencial"]},{"key":"update","label":"Atualização","type":"select","value":"Avisar o usuário","opts":["Avisar o usuário","Atualizar ao reabrir"]}],checks:["Validei manifest, ícones, escopo e HTTPS no ambiente publicado.","Testei instalação e comportamento offline nos dispositivos-alvo.","Atualizações e cache não prejudicam login, dados privados ou navegação."],spec:s=>`Avalie se o projeto pode ser uma PWA. Nome ${JSON.stringify(s.name)}, nome curto ${JSON.stringify(s.short)}, cor ${s.color}, estratégia offline ${s.offline}, atualização ${s.update}. Entregue manifest, ícones adequados, registro e estratégia de service worker somente se compatíveis com o projeto existente; preserve os já existentes. Defina start_url, scope, display, HTTPS e cache versionado de recursos públicos. Não armazene respostas autenticadas ou dados sensíveis em cache. Inclua instruções de instalação por navegador e testes de atualização, offline, recuperação e desinstalação. Não alegue que instalabilidade foi verificada sem testar.`}
};
function wsLabPrompt(l,s){return `Você é meu assistente de evolução de sites. Vou enviar os arquivos do projeto nesta conversa. Antes de alterar, analise a estrutura, dependências e recursos existentes. Se faltarem arquivos essenciais, peça somente o necessário. Não suponha que uso GitHub ou um framework específico.\n\nOBJETIVO: ${l.title}\n${l.spec(s)}\n\nREGRAS DE IMPLEMENTAÇÃO\n- Preserve identidade visual, layout responsivo, conteúdo, navegação, integrações, SEO, acessibilidade e funcionamento existentes. Altere somente o necessário.\n- Não exija que eu edite código manualmente. Entregue os arquivos modificados completos, com os mesmos nomes e caminhos; se houver arquivos novos, indique onde colocá-los. Para vários arquivos, organize um ZIP se sua ferramenta permitir. Não invente arquivos ou alegue testes que não executou.\n- Se houver segredos, chaves de API ou credenciais, não os solicite nem os exponha.\n- Explique resumidamente o que mudou e como posso pedir outra alteração de cor, texto ou comportamento à IA, sem editar código.\n- Informe como fazer backup, substituir os arquivos no meu ambiente de hospedagem e testar o resultado. Se não souber onde publico, pergunte. Não publique sem autorização.\n\nVALIDAÇÃO\n${l.checks.map(x=>'- '+x).join('\n')}\n\nSe ainda não anexei os arquivos do projeto, solicite-os antes de iniciar.`;}

// WS HUB LAB E1 — início. Dados isolados; não altera hub_state nem matrículas.
async function wsLabTable(db){await db.prepare(`CREATE TABLE IF NOT EXISTS ws_lab_conquistas_e1 (aluno_id TEXT NOT NULL, lab_id TEXT NOT NULL, conquistada_em TEXT NOT NULL DEFAULT (datetime('now')), PRIMARY KEY (aluno_id,lab_id))`).run();}
function wsLabConfig(l,raw){const s=Object.create(null);for(const f of l.fields){const v=raw?.[f.key];if(f.type==='checkbox')s[f.key]=typeof v==='boolean'?v:f.value;else if(f.type==='number')s[f.key]=typeof v==='number'&&Number.isFinite(v)?Math.min(1e9,Math.max(0,v)):f.value;else if(f.type==='select')s[f.key]=f.opts.includes(v)?v:f.value;else if(f.type==='color')s[f.key]=typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:f.value;else s[f.key]=typeof v==='string'?v.slice(0,4000):f.value;}return s;}
async function wsLabRoutes(u,request,env,respond){
 const path=u.pathname,method=request.method;
 if(path==='/api/lab/health'&&method==='GET')return respond({ok:true,edicao:1,laboratorios:Object.keys(WS_LAB_DEFS).length});
 if(path==='/api/admin/lab/conquistas'&&method==='GET'){
  if(!(await checkToken(env.TOKEN_SECRET,bearer(request),'admin')))return respond({erro:'Acesso administrativo não autorizado'},401);
  await wsLabTable(env.DB);
  const {state}=await load(env.DB);
  const students=await env.DB.prepare("SELECT a.id,a.nome,a.email,m.id AS inscricao_id FROM ws_alunos a INNER JOIN ws_matriculas m ON m.aluno_id=a.id WHERE m.curso_slug=?").bind('do-prompt-ao-site').all();
  const rows=await env.DB.prepare('SELECT aluno_id,lab_id,conquistada_em FROM ws_lab_conquistas_e1 ORDER BY conquistada_em DESC').all();
  const by=new Map();for(const row of rows.results||[]){if(!Object.hasOwn(WS_LAB_DEFS,row.lab_id))continue;if(!by.has(row.aluno_id))by.set(row.aluno_id,[]);by.get(row.aluno_id).push({id:row.lab_id,titulo:WS_LAB_DEFS[row.lab_id].title,em:row.conquistada_em});}
  const course=(state.formacoes||[]).find(c=>c.slug==='do-prompt-ao-site'&&c.status==='Ativa');const total=course?.aulas?.length||0;
  const records=new Map((state.inscricoesIndividuais||[]).filter(r=>r.slug==='do-prompt-ao-site').map(r=>[r.id,r]));
  const alunos=(students.results||[]).flatMap(a=>{const r=records.get(a.inscricao_id),n=new Set((r?.aulasConcluidas||[]).filter(i=>Number.isInteger(i)&&i>=0&&i<total)).size;const liberado=!!(r&&r.aprovada&&!r.bloqueada&&total>0&&n===total);const conquistas=by.get(a.id)||[];return liberado||conquistas.length?[{nome:a.nome,email:a.email,liberado,conquistas}]:[];});
  return respond({ok:true,edicao:1,total:30,alunos});
 }
 if(!path.startsWith('/api/lab/'))return null;
 const aluno=await wsSession(env.DB,request);if(!aluno)return respond({erro:'Entre no Portal do Aluno.'},401);
 const en=await wsLegacyEnrollment(env,aluno,'do-prompt-ao-site');const total=en?.course?.aulas?.length||0;
 const completed=new Set((en?.r?.aulasConcluidas||[]).filter(i=>Number.isInteger(i)&&i>=0&&i<total)).size;
 if(!en||!en.r.aprovada||en.r.bloqueada||total<1||completed!==total)return respond({erro:'Conclua Do prompt ao site para acessar.'},403);
 if(path==='/api/lab/prompt'&&method==='POST'){
  const body=await input(request);if(!body||typeof body.id!=='string'||!Object.hasOwn(WS_LAB_DEFS,body.id))return respond({erro:'Laboratório inválido.'},422);
  const l=WS_LAB_DEFS[body.id];return respond({ok:true,prompt:wsLabPrompt(l,wsLabConfig(l,body.config))});
 }
 if(path==='/api/lab/estado'&&method==='GET'){
  await wsLabTable(env.DB);const rows=await env.DB.prepare('SELECT lab_id,conquistada_em FROM ws_lab_conquistas_e1 WHERE aluno_id=?').bind(aluno.aluno_id).all();
  return respond({ok:true,edicao:1,checklists:Object.fromEntries(Object.entries(WS_LAB_DEFS).map(([id,l])=>[id,l.checks])),conquistas:Object.fromEntries((rows.results||[]).filter(x=>Object.hasOwn(WS_LAB_DEFS,x.lab_id)).map(x=>[x.lab_id,x.conquistada_em]))});
 }
 if(path==='/api/lab/conquistas'&&method==='POST'){
  const body=await input(request);const items=body?.itens;if(!Array.isArray(items)||items.length<1||items.length>30||new Set(items.map(x=>x?.id)).size!==items.length||items.some(x=>!x||typeof x.id!=='string'||!Object.hasOwn(WS_LAB_DEFS,x.id)||!Array.isArray(x.checks)||x.checks.length!==WS_LAB_DEFS[x.id].checks.length||!x.checks.every(v=>v===true)))return respond({erro:'Checklist incompleto ou inválido.'},422);
  await wsLabTable(env.DB);await env.DB.batch(items.map(x=>env.DB.prepare('INSERT OR IGNORE INTO ws_lab_conquistas_e1 (aluno_id,lab_id) VALUES (?,?)').bind(aluno.aluno_id,x.id)));
  const rows=await env.DB.prepare('SELECT lab_id,conquistada_em FROM ws_lab_conquistas_e1 WHERE aluno_id=?').bind(aluno.aluno_id).all();return respond({ok:true,conquistas:Object.fromEntries((rows.results||[]).map(x=>[x.lab_id,x.conquistada_em]))});
 }
 return respond({erro:'Rota do Lab não encontrada.'},404);
}
// WS HUB LAB E1 — fim.

export default {
  async fetch(request,env) {
    const u=new URL(request.url);
    const origin=request.headers.get('origin');
    const headers=origin && ACCEPTED_ORIGINS.has(origin)?{'access-control-allow-origin':origin,'vary':'Origin','access-control-allow-methods':'GET,POST,PUT,PATCH,DELETE,OPTIONS','access-control-allow-headers':'Authorization, Content-Type'}:{};
    const respond=(v,status=200)=>json(v,status,headers);
    if(request.method==='OPTIONS')return origin && ACCEPTED_ORIGINS.has(origin)?new Response(null,{status:204,headers}):respond({erro:'Origem não autorizada'},403);
    if(origin && !ACCEPTED_ORIGINS.has(origin)) return respond({erro:'Origem não autorizada'},403);
    if(u.pathname==='/api/health' && request.method==='GET')return respond({ok:true,servico:'WS Hub API',versao:1,worker:'1.5.22-alunos-admin',correcaoMatriculas:'v2.4-preserva-login-email',comercializacao:'v1',correcaoCheckout:'v2.2-retomada-expiracao'});
    if(!env.DB || !env.ADMIN_PASSWORD || !env.TOKEN_SECRET)return respond({erro:'Configuração pendente no Cloudflare'},503);
    const now=Math.floor(Date.now()/1000);
    const remote=request.headers.get('cf-connecting-ip')||'unknown';
    const client=await digest(`${env.TOKEN_SECRET}:${remote}`);
    try {
      if(u.pathname==='/api/webhooks/infinitepay')return await wsInfinitePayWebhook(request,env,respond);
      const labResponse=await wsLabRoutes(u,request,env,respond);
      if(labResponse)return labResponse;
      const passwordResponse=await wsPasswordRoutes(u,request,env,respond,client);
      if(passwordResponse)return passwordResponse;
      const accountResponse=await wsGoogleRoutes(u,request,env,respond,client);
      if(accountResponse)return accountResponse;
      if(u.pathname==='/api/admin/login' && request.method==='POST') {
        const body=await input(request);if(!body||typeof body.senha!=='string')return respond({erro:'Informe a senha'},400);
        const blocked=await attempts(env.DB,'a:'+client,false);if(blocked)return respond({erro:'Aguarde 15 minutos e tente novamente'},429);
        if(!(await same(body.senha,env.ADMIN_PASSWORD)))return respond({erro:'Senha incorreta'},401);
        await attempts(env.DB,'a:'+client,true);
        return respond({token:await createToken(env.TOKEN_SECRET,{scope:'admin',exp:now+12*3600}),expira_em:now+12*3600});
      }
      if(u.pathname==='/api/admin/matriculas-manuais'&&request.method==='POST'){
        if(!await checkToken(env.TOKEN_SECRET,bearer(request),'admin'))return respond({erro:'Sem acesso'},401);
        return wsManual155(env.DB,await input(request),respond);
      }
      if(u.pathname==='/api/admin/modalidades'&&request.method==='POST'){
        if(!await checkToken(env.TOKEN_SECRET,bearer(request),'admin'))return respond({erro:'Sem acesso'},401);
        const b=await input(request),slug=b?.slug;
        if(b?.op==='salvar'||b?.op==='liberar'){
          const result=await mutateIndividual(env.DB,async state=>{
            const c=state.formacoes.find(x=>x.slug===slug);
            const fail=erro=>({ok:false,code:422,erro});
            if(!c||!individualSettings(c)?.online)return fail('Escolha um curso online com matrícula individual.');
            if((c.certVersao||0)!==b.version)return fail('Modalidade alterada. Reabra o curso.');
            if(b.op==='liberar'){
              const r=state.inscricoesIndividuais?.find(x=>x.id===b.id&&x.slug===slug&&x.aprovada&&!x.bloqueada);
              if(!r||!await wsOwes154(env.DB,c,r)||!c.aulas?.length||!c.aulas.every((_,i)=>r.aulasConcluidas?.includes(i)))return fail('Matrícula sem certificado pendente.');
              r.certLiberadoEm=new Date().toISOString();r.certValorPago=c.certPreco;
              return {ok:true};
            }
            if(!['gratuito','opcional','pago'].includes(b.mode))return fail('Modalidade inválida.');
            if(b.mode!=='gratuito'&&(!Number.isSafeInteger(b.valor)||b.valor<100||b.valor>99999999))return fail('Informe um valor válido a partir de R$ 1.');
            if(b.mode==='opcional'){
              try{const u=new URL(b.url);if(u.protocol!=='https:'||u.username||u.password||b.url.length>700)throw Error()}catch{return fail('Informe o link HTTPS de pagamento do certificado.')}
            }
            if(c.cobranca==='pago'&&b.mode!=='pago'&&Number(c.precoPromocionalCentavos)>0)return fail('Encerre primeiro a promoção ativa deste curso.');
            if(b.mode==='pago'&&Number(c.precoPromocionalCentavos)>=b.valor)return fail('Confira o preço promocional do curso.');
            c.cobranca=b.mode==='pago'?'pago':'gratuito';c.precoCentavos=b.mode==='pago'?b.valor:0;
            c.certOpcional=b.mode==='opcional';c.certPreco=c.certOpcional?b.valor:0;c.certUrl=c.certOpcional?b.url:'';
            c.certVersao=(c.certVersao||0)+1;
            return {ok:true};
          });
          if(!result.ok)return respond({erro:result.erro},result.code);
        }
        const {state}=await load(env.DB),c=state.formacoes.find(x=>x.slug===slug);
        const cursos=state.formacoes.map(x=>({slug:x.slug,titulo:x.titulo}));
        if(!c)return respond({cursos});
        const paidIds=c.certOpcional?await wsPaidIds154(env.DB,slug):new Set();
        const alunos=(state.inscricoesIndividuais||[]).filter(r=>r.slug===slug&&r.aprovada&&!r.bloqueada&&!paidIds.has(r.id)&&wsPlan153(c,r).pendente&&c.aulas?.length&&c.aulas.every((_,i)=>r.aulasConcluidas?.includes(i))).map(r=>({id:r.id,nome:r.nome,email:r.email||''}));
        return respond({cursos,alunos,plano:wsPlan153(c),online:!!individualSettings(c)?.online,version:c.certVersao||0});
      }
      if(u.pathname==='/api/admin/avaliacoes'&&request.method==='POST'){
        if(!await checkToken(env.TOKEN_SECRET,bearer(request),'admin'))return respond({erro:'Sem acesso'},401);
        const b=await input(request),slug=b?.slug;
        if(!/^[a-z0-9][a-z0-9_-]{0,79}$/.test(slug||''))return respond({erro:'Curso inválido'},422);
        if(b.save){
          if(!allowedReview(b.pad)&&b.pad!==''||!allowedReview(b.url)&&!['','default'].includes(b.url))return respond({erro:'Confira os links de avaliação do Google.'},422);
          const out=await mutateIndividual(env.DB,async state=>{
            if(!state.formacoes.some(c=>c.slug===slug))return {ok:false,code:404,erro:'Curso não integrado'};
            if((state.reviewDefault??reviewDefault)!==b.previous||(state.reviewLinks?.[slug]??'default')!==b.previousCourse)return {ok:false,code:409,erro:'Reabra as avaliações antes de salvar.'};
            state.reviewDefault=b.pad;state.reviewLinks??={};
            if(b.url==='default')delete state.reviewLinks[slug];else state.reviewLinks[slug]=b.url;
            return {ok:true};
          });
          if(!out.ok)return respond({erro:out.erro},out.code);
        }
        const {state}=await load(env.DB);
        const course=state.formacoes.find(c=>c.slug===slug);
        if(!course)return respond({erro:'Curso ausente do portal. Confira o endereço ou a integração.'},404);
        const regs=(state.inscricoesIndividuais||[]).filter(r=>r.slug===slug);
        const summary={
          online:!!individualSettings(course)?.online,
          ativas:regs.filter(r=>r.aprovada&&!r.bloqueada).length,
          concluidas:regs.filter(r=>course.aulas?.length&&course.aulas.every((_,i)=>r.aulasConcluidas?.includes(i))).length,
          emitidos:(state.certificadosEmissoes||[]).filter(x=>x.slug===slug&&!x.revogadoEm&&x.tipo==='individual').length,
          liberacoes:regs.filter(r=>r.certLiberadoEm).length,
          anteriores:(state.feedbacks||[]).filter(x=>x.slug===slug&&x.tipo!=='experiencia-v1').length
        };
        return respond({summary,pad:state.reviewDefault??reviewDefault,url:state.reviewLinks?.[slug]??'default',rows:(state.feedbacks||[]).filter(x=>x.tipo==='experiencia-v1'&&validSurvey(x)).map(x=>({slug:x.slug,formacao:x.formacao||x.slug,respostas:x.respostas,comentario:x.slug===slug?x.comentario||'':'',cliques:x.cliques||0,criadoEm:x.criadoEm}))});
      }
      // Lista administrativa de alunos e perfis — somente leitura.
      if(u.pathname==='/api/admin/alunos' && request.method==='GET'){
        if(!(await checkToken(env.TOKEN_SECRET,bearer(request),'admin')))return respond({erro:'Acesso administrativo não autorizado'},401);
        await wsEnsureProfileTable(env.DB);
        const rows=await env.DB.prepare(`
          SELECT a.id,a.nome,a.email,a.atualizado_em,
            p.telefone,p.privacidade_aceita_em,p.whatsapp_comunicados,p.whatsapp_aceito_em,p.atualizado_em AS perfil_atualizado,
            (SELECT COUNT(*) FROM ws_matriculas m WHERE m.aluno_id=a.id) AS total_matriculas
          FROM ws_alunos a
          LEFT JOIN ws_perfis_alunos p ON p.aluno_id=a.id
          ORDER BY a.criado_em DESC
          LIMIT 1000
        `).all();
        return respond({ok:true,alunos:(rows.results||[]).map(a=>({
          id:a.id,nome:a.nome,email:a.email,criadoEm:a.atualizado_em||null,
          telefone:a.telefone||'',privacidadeAceita:!!a.privacidade_aceita_em,
          privacidadeAceitaEm:a.privacidade_aceita_em||null,
          whatsappComunicados:!!a.whatsapp_comunicados,
          whatsappAceitoEm:a.whatsapp_aceito_em||null,
          perfilAtualizado:a.perfil_atualizado||null,
          totalMatriculas:Number(a.total_matriculas)||0
        }))});
      }
      if(u.pathname==='/api/admin/dados' && ['GET','PUT'].includes(request.method)) {
        if(!(await checkToken(env.TOKEN_SECRET,bearer(request),'admin')))return respond({erro:'Acesso administrativo não autorizado'},401);
        if(request.method==='GET')return respond(await load(env.DB));
        const body=await input(request);
        if(!body || !validState(body.state) || !Number.isInteger(body.revision)||body.revision<0)return respond({erro:'Dados inválidos ou incompletos'},422);
        const payload=JSON.stringify(body.state);
        if(encoder.encode(payload).byteLength>MAX_STATE_BYTES)return respond({erro:'Dados excedem o limite de 1,5 MB; use URLs para imagens em vez de incorporá-las'},413);
        if(body.revision===0) {
          const result=await env.DB.prepare("INSERT OR IGNORE INTO hub_state(id,revision,payload,updated_at) VALUES (1,1,?,datetime('now'))").bind(payload).run();
          if(result.meta.changes!==1)return respond({erro:'Os dados foram modificados em outra sessão. Recarregue antes de salvar'},409);
          return respond({ok:true,revision:1});
        }
        const result=await env.DB.prepare("UPDATE hub_state SET revision=revision+1,payload=?,updated_at=datetime('now') WHERE id=1 AND revision=?").bind(payload,body.revision).run();
        if(result.meta.changes!==1)return respond({erro:'Os dados foram modificados em outra sessão. Recarregue antes de salvar'},409);
        return respond({ok:true,revision:body.revision+1});
      }
      if(u.pathname==='/api/admin/comercializacao' && ['GET','PUT'].includes(request.method)){
       if(!(await checkToken(env.TOKEN_SECRET,bearer(request),'admin')))return respond({erro:'Acesso administrativo não autorizado'},401);
       await wsEnsureCommercialTables(env.DB);
       if(request.method==='GET'){
        await env.DB.prepare("UPDATE ws_commercial_redemptions SET status='expired',updated_at=datetime('now') WHERE status='pending' AND datetime(expires_at)<=datetime('now')").run();
        const loaded=await wsLoadCommercialConfig(env.DB);
        const stats=await env.DB.prepare(`SELECT campaign_id,coupon_code,COUNT(*) AS total,
         SUM(CASE WHEN status='paid' THEN 1 ELSE 0 END) AS pagos,
         SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) AS pendentes
         FROM ws_commercial_redemptions GROUP BY campaign_id,coupon_code`).all();
        const courtesies=await env.DB.prepare('SELECT id,course_slug,email,note,status,created_at,redeemed_at FROM ws_commercial_courtesies ORDER BY created_at DESC LIMIT 300').all();
        return respond({ok:true,revision:loaded.revision,config:loaded.config,stats:stats.results||[],courtesies:courtesies.results||[]});
       }
       const body=await input(request);let clean;
       if(!body||!Number.isInteger(body.revision)||body.revision<0)return respond({erro:'Revisão da configuração inválida. Atualize a página.'},422);
       try{clean=wsNormalizeCommercialConfig(body.config)}catch(err){return respond({erro:err.message||'Configuração comercial inválida.'},422)}
       const {state}=await load(env.DB);
       for(const item of [...clean.campaigns,...clean.coupons])if(item.courseSlug&&(item.hasDiscount!==false)){
        const course=state.formacoes.find(c=>c.slug===item.courseSlug&&c.status==='Ativa'),price=course?wsCoursePricing(course):null;
        const conf=course?individualSettings(course):null;
        if(!course||course.cobranca!=='pago'||!conf||!conf.open||!price?.paid)return respond({erro:'Toda campanha ou cupom associado a um curso precisa apontar para uma formação paga, ativa e com inscrições abertas.'},422);
        if(wsDiscountAmount(price.amount,item)===null)return respond({erro:'O desconto configurado é maior que o permitido para o preço atual do curso. Reduza o desconto ou revise o preço.'},422);
       }
       for(const item of clean.campaigns)if(item.ctaCourseSlug){
        const target=state.formacoes.find(c=>c.slug===item.ctaCourseSlug&&c.status==='Ativa');
        const targetConf=target?individualSettings(target):null;
        if(!target||target.cobranca!=='pago'||!targetConf||!targetConf.open)return respond({erro:'O curso escolhido no botão do pop-up precisa estar ativo, pago e com inscrições abertas.'},422);
        if(item.hasDiscount!==false&&item.courseSlug&&item.courseSlug!==item.ctaCourseSlug)return respond({erro:'O botão do pop-up deve direcionar para o mesmo curso da promoção.'},422);
        if(item.hasDiscount!==false&&!item.courseSlug){const price=wsCoursePricing(target);if(!price?.paid||wsDiscountAmount(price.amount,item)===null)return respond({erro:'O desconto não pode ser aplicado ao curso escolhido no botão do pop-up.'},422);}
       }
       const payload=JSON.stringify(clean);let result;
       if(body.revision===0)result=await env.DB.prepare("INSERT OR IGNORE INTO ws_commercial_settings(id,revision,payload,updated_at) VALUES(1,1,?,datetime('now'))").bind(payload).run();
       else result=await env.DB.prepare("UPDATE ws_commercial_settings SET revision=revision+1,payload=?,updated_at=datetime('now') WHERE id=1 AND revision=?").bind(payload,body.revision).run();
       if(result.meta.changes!==1)return respond({erro:'A configuração comercial foi alterada em outra sessão. Atualize a página antes de salvar.'},409);
       return respond({ok:true,revision:body.revision+1,config:clean});
      }
      if(u.pathname==='/api/admin/comercializacao/cortesias' && request.method==='POST'){
       if(!(await checkToken(env.TOKEN_SECRET,bearer(request),'admin')))return respond({erro:'Acesso administrativo não autorizado'},401);
       await wsEnsureCommercialTables(env.DB);
       const b=await input(request),slug=validId(b?.courseSlug)?b.courseSlug:'',email=normMail(b?.email),note=text(b?.note,240).trim();
       if(!slug||!email)return respond({erro:'Informe o curso e um e-mail válido.'},422);
       const {state}=await load(env.DB),course=state.formacoes.find(c=>c.slug===slug&&c.status==='Ativa');
       const conf=course?individualSettings(course):null;
       if(!course||course.cobranca!=='pago'||!conf||!conf.open)return respond({erro:'Selecione uma formação paga, ativa e com inscrições abertas.'},422);
       const duplicate=await env.DB.prepare("SELECT id FROM ws_commercial_courtesies WHERE course_slug=? AND email=? AND status='active' LIMIT 1").bind(slug,email).first();
       if(duplicate)return respond({erro:'Já existe uma cortesia ativa para este e-mail e curso.'},409);
       const id='cor-'+crypto.randomUUID();
       try{await env.DB.prepare("INSERT INTO ws_commercial_courtesies(id,course_slug,email,note,status) VALUES(?,?,?,?,'active')").bind(id,slug,email,note).run();}
       catch{return respond({erro:'Já existe uma cortesia ativa para este e-mail e curso.'},409)}
       return respond({ok:true,id,courseSlug:slug,email},201);
      }
      const courtesyRoute=/^\/api\/admin\/comercializacao\/cortesias\/([a-z0-9-]{10,80})$/.exec(u.pathname);
      if(courtesyRoute&&request.method==='DELETE'){
       if(!(await checkToken(env.TOKEN_SECRET,bearer(request),'admin')))return respond({erro:'Acesso administrativo não autorizado'},401);
       await wsEnsureCommercialTables(env.DB);
       const row=await env.DB.prepare('SELECT status FROM ws_commercial_courtesies WHERE id=?').bind(courtesyRoute[1]).first();
       if(!row)return respond({erro:'Cortesia não encontrada.'},404);
       if(row.status==='redeemed')return respond({erro:'Esta cortesia já foi utilizada e não pode ser revogada por aqui.'},409);
       await env.DB.prepare("UPDATE ws_commercial_courtesies SET status='revoked',updated_at=datetime('now') WHERE id=? AND status='active'").bind(courtesyRoute[1]).run();
       return respond({ok:true,revogada:true});
      }
      if(u.pathname==='/api/publico/comercializacao' && request.method==='GET'){
       const {state}=await load(env.DB),loaded=await wsLoadCommercialConfig(env.DB),now=Date.now();
       const campaigns=(await Promise.all(loaded.config.campaigns.filter(c=>c.active===true&&wsOfferWindow(c,now))
        .sort((a,b)=>(Number(b.priority)||0)-(Number(a.priority)||0)).slice(0,50).map(async c=>{
         const target=state.formacoes.find(x=>x.slug===(c.courseSlug||c.ctaCourseSlug)&&x.status==='Ativa');
         const price=target?wsCoursePricing(target):null,discount=price?.paid?wsDiscountAmount(price.amount,c):null;
         let remainingUses=null;
         if(Number(c.maxUses)>0){const used=await env.DB.prepare("SELECT COUNT(*) AS total FROM ws_commercial_redemptions WHERE campaign_id=? AND (status='paid' OR (status='pending' AND datetime(expires_at)>datetime('now')))").bind(c.id).first();remainingUses=Math.max(0,Number(c.maxUses)-Number(used?.total||0));if(remainingUses===0)return null;}
         return {id:c.id,name:text(c.name,120),courseSlug:text(c.courseSlug,80),badgeText:text(c.badgeText,50),headline:text(c.headline,140),
          body:text(c.body,500),imageUrl:text(c.imageUrl,500),accentColor:/^#[0-9a-f]{6}$/i.test(c.accentColor||'')?c.accentColor:'#f3bd4b',
          ctaText:text(c.ctaText,70),ctaCourseSlug:text(c.ctaCourseSlug,80),ctaUrl:text(c.ctaUrl,500),endsAt:c.endsAt,
          hasDiscount:c.hasDiscount!==false,discountType:c.discountType,discountValue:c.discountValue,priceBefore:price?.amount||0,priceAfter:price&&discount!==null?price.amount-discount:0,
          discountLabel:c.hasDiscount===false?'':c.discountType==='fixed'?'R$ '+(Number(c.discountValue)/100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+' OFF':Number(c.discountValue)+'% OFF',
          maxUses:Number(c.maxUses)||0,remainingUses,displayOn:['all','home','catalog'].includes(c.displayOn)?c.displayOn:'all',frequency:['once','daily','everyVisit'].includes(c.frequency)?c.frequency:'daily',
          popupEnabled:c.popupEnabled===true,popupStartAt:c.popupStartAt||c.startsAt,popupEndAt:c.popupEndAt||c.endsAt,
          delaySeconds:Math.max(0,Math.min(30,Number(c.delaySeconds)||0))};
        }))).filter(Boolean).slice(0,12);
       return respond({ok:true,campaigns});
      }
       // Vitrine de cursos: dados públicos, sem informações de alunos, códigos ou configurações internas.
       // A lista é derivada das formações Ativas, atualizando-se a cada consulta.
       if(u.pathname==='/api/publico/catalogo-cursos' && request.method==='GET') {
         const {state,updated_at}=await load(env.DB);
         const matriculas=Array.isArray(state.inscricoesIndividuais)?state.inscricoesIndividuais:[];
         const formacoes=state.formacoes.filter(c=>c&&c.status==='Ativa'&&validId(c.slug||'')&&c.visivelNoCatalogo!==false).map(c=>{
           const cfg=individualSettings(c);
           const ocupadas=cfg?matriculas.filter(m=>m&&m.slug===c.slug&&!m.bloqueada).length:0;
           const situacao=cfg?(cfg.open&&ocupadas<cfg.limit?'aberta':'encerrada'):'restrita';
           return {
             slug:c.slug,
             titulo:text(c.titulo,180),
             descricao:text(c.subtitulo||c.objetivo||'',260),
             experiencia:text(c.experiencia||'',64),
             categoria:text(c.categoriaCatalogo||'',60),
             imagem:text(c.imagemCatalogo||'',300),
             situacao,
             aprovacao:!!cfg?.approval,
             cobranca:c?.cobranca==='pago'?'pago':'gratuito',
             precoCentavos:wsCoursePricing(c)?.regular||0,
             precoPromocionalCentavos:wsCoursePricing(c)?.promo||0,
             precoAtualCentavos:wsCoursePricing(c)?.amount||0
           };
         });
         return respond({ok:true,formacoes,atualizado_em:updated_at});
       }
      // Lista publica do WS Hub: somente propostas com status de divulgacao.
      // Nao envia valores, senhas, email, telefone nem observacoes internas.
      // Painel -> Propostas -> status "Enviada" publica o cartao automaticamente.
      if(u.pathname==='/api/publico/propostas' && request.method==='GET') {
        const {state,updated_at}=await load(env.DB);
        const publicado=new Set(['enviada','em negociação','aprovada','concluída']);
        // Mantem os dois cards ja publicados, mesmo se ainda marcados Rascunho.
        const legadas=new Set(['silvia-naboa','voz-ativa']);
        const visiveis=state.propostas.filter(p=>{
          const situacao=String(p.status||'').trim().toLocaleLowerCase('pt-BR');
          return publicado.has(situacao)||(situacao==='rascunho'&&legadas.has(p.id));
        });
        const propostas=visiveis.map(p=>{
          const cliente=state.clientes.find(c=>c.id===p.clientId)||{};
          const formacao=state.formacoes.find(c=>c.id===p.courseId)||{};
          return {
            id:p.id,
            titulo:text(p.titulo||formacao.titulo||'Formação personalizada',180),
            subtitulo:text(p.subtitulo||formacao.subtitulo||'',240),
            cliente:text(p.cliente||cliente.nome||'',140),
            organizacao:text(p.organizacao||cliente.organizacao||cliente.nome||'',140),
            encontros:Number(p.encontros||formacao.encontros)||0,
            cargaHoraria:Number(p.cargaHoraria||formacao.cargaHoraria)||0
          };
        });
        return respond({propostas,atualizado_em:updated_at});
      }
      // Feedback único por curso/aparelho na interface; resposta agregada sem IP ou nome.
      if(u.pathname==='/api/publico/feedback/clique'&&request.method==='POST'){
        const t=await checkToken(env.TOKEN_SECRET,bearer(request),'cupom');
        if(!t)return respond({erro:'Sessão inválida'},401);
        const r=await mutateIndividual(env.DB,async state=>{
          const x=state.feedbacks?.find(x=>x.id===t.feedbackId&&x.tipo==='experiencia-v1');
          if(!x||!reviewURL(state,x.slug))return {ok:false,code:422};
          x.cliques=(x.cliques||0)+1;return {ok:true};
        });
        return respond(r,r.ok?200:r.code);
      }
      if(u.pathname==='/api/publico/feedback' && request.method==='POST'){
        const b=await input(request);
        if(!b||!validId(b.slug))return respond({erro:'Formação inválida'},422);
        const auth=await checkToken(env.TOKEN_SECRET,bearer(request),'curso')||
          await checkToken(env.TOKEN_SECRET,bearer(request),'aluno-individual');
        const {state}=await load(env.DB);
        const course=state.formacoes.find(c=>c.slug===b.slug && c.status==='Ativa');
        if(!course)return respond({erro:'Formação indisponível'},404);
        if(!(auth?.slug===b.slug || (b.slug==='naboa' && await same(String(b.codigo||'').toLocaleUpperCase('pt-BR'),String(course.senha||'').toLocaleUpperCase('pt-BR')))))return respond({erro:'Acesso ao curso não confirmado'},401);
        const standard=b.tipo==='experiencia-v1'; if(standard?!validSurvey(b):(!Array.isArray(b.respostas)||b.respostas.length!==4||b.respostas.some((a,i)=>!FEEDBACK_QUESTIONS[i].includes(a))||!Number.isInteger(b.nota)||b.nota<1||b.nota>10))return respond({erro:'Confira suas respostas.'},422);
        if(await attempts(env.DB,'fb:'+client,false))return respond({erro:'Limite de envios temporariamente atingido'},429);
        const record={...(standard?{tipo:'experiencia-v1',cliques:0,comentario:(b.comentario||'').trim()}:{}),id:'fb-'+crypto.randomUUID(),slug:b.slug,formacao:text(course.titulo,180),respostas:b.respostas,nota:b.nota,criadoEm:new Date().toISOString()};
        const result=await appendRecord(env.DB,'feedbacks',record);
        if(!result.ok)return respond({erro:'Não foi possível registrar. Tente mais tarde.'},result.code);
        const exp=now+30*DAY;
        const token=await createToken(env.TOKEN_SECRET,{scope:'cupom',codigo:'SOARES',feedbackId:record.id,exp});
        return respond({ok:true,review:standard?reviewURL(state,b.slug):'',cupom:{codigo:'SOARES',token,expiraEm:new Date(exp*1000).toISOString()}});
      }
      // A recusa é manifestação do visitante; NÃO altera a situação comercial do cadastro.
      if(u.pathname==='/api/publico/propostas/recusa' && request.method==='POST'){
        const b=await input(request);
        if(!b||!validId(b.propostaId))return respond({erro:'Proposta inválida'},422);
        const {state}=await load(env.DB);
        const proposal=state.propostas.find(x=>x.id===b.propostaId);
        if(!proposal||!isVisibleProposal(proposal))return respond({erro:'Proposta não disponível'},404);
        const motivos=['Investimento','Momento ou agenda','Formato','Conteúdo','Outro motivo'];
        if(!motivos.includes(b.motivo))return respond({erro:'Selecione um motivo'},422);
        if(await attempts(env.DB,'recusa:'+client,false))return respond({erro:'Limite temporário de envios'},429);
        const registro={id:'rc-'+crypto.randomUUID(),propostaId:b.propostaId,proposta:text(proposal.titulo,180),motivo:b.motivo,detalhes:safeInputText(b.detalhes,320),criadoEm:new Date().toISOString()};
        const result=await appendRecord(env.DB,'recusas',registro);
        if(!result.ok)return respond({erro:'Não foi possível registrar'},result.code);
        const exp=now+2*DAY;
        const token=await createToken(env.TOKEN_SECRET,{scope:'recusa-bonus',propostaId:b.propostaId,recusaId:registro.id,exp});
        return respond({ok:true,bonus:{percentual:5,token,expiraEm:new Date(exp*1000).toISOString()}});
      }
      // Cupom depende de feedback verdadeiro registrado. Sem percentual comercial configurado,
      // o token permanece válido, mas o valor ficará pendente de configuração no painel.
      if(u.pathname==='/api/publico/beneficios/validar' && request.method==='POST'){
        const b=await input(request);
        if(!b||!validId(b.propostaId))return respond({erro:'Proposta inválida'},422);
        const {state}=await load(env.DB);
        const proposal=state.propostas.find(x=>x.id===b.propostaId);
        if(!proposal||!isVisibleProposal(proposal))return respond({erro:'Proposta indisponível'},404);
        let soares=null,bonus=null;
        if(String(b.codigo||'').trim().toUpperCase()==='SOARES'&&typeof b.cupomToken==='string'){
          const t=await checkToken(env.TOKEN_SECRET,b.cupomToken,'cupom');
          if(t && t.codigo==='SOARES'&&state.feedbacks?.some(x=>x.id===t.feedbackId))
            soares={codigo:'SOARES',percentual:safePercentage(state.settings?.soaresPercentual),expiraEm:new Date(t.exp*1000).toISOString()};
        }
        if(typeof b.bonusToken==='string'){
          const t=await checkToken(env.TOKEN_SECRET,b.bonusToken,'recusa-bonus');
          if(t && t.propostaId===b.propostaId && state.recusas?.some(x=>x.id===t.recusaId && x.propostaId===b.propostaId))
            bonus={percentual:5,expiraEm:new Date(t.exp*1000).toISOString()};
        }
        return respond({ok:true,soares,bonus,percentualTotal:(soares?.percentual||0)+(bonus?.percentual||0)});
      }



      // 1) Página de inscrição: só divulga dados da formação, nunca participantes.
      const previewRoute=/^\/api\/publico\/(?:formacoes|inscricoes)\/([a-z0-9][a-z0-9_-]{0,79})(?:\/(aluno|progresso|certificado|feedback-final))?$/.exec(u.pathname);
      const previewMode=previewRoute?await wsPreview155(env,bearer(request),previewRoute[1]):false;
      if(previewRoute&&previewMode){
        const {state}=await load(env.DB),c=state.formacoes.find(x=>x.slug===previewRoute[1]&&x.status!=='Arquivada');
        if(!c)return respond({erro:'Curso indisponível'},404);
        const action=previewRoute[2],lessons=c.aulas||[],all=lessons.map((_,i)=>i),completed=previewMode.mode==='review'?all:[];
        if(action==='progresso'&&request.method==='POST')return respond({ok:true,preview:true,masterPreviewMode:previewMode.mode,concluidas:completed.length,total:lessons.length});
        if(request.method!=='GET')return respond({erro:'Prévia master. Avaliação e certificado oficial não são registrados.'},409);
        const safe={...c,participantes:[],masterPreview:true,masterPreviewMode:previewMode.mode,inscricaoIndividual:{...c.inscricaoIndividual}};
        for(const k of ['senha','observacoes','original','certificacao','presencaChave'])delete safe[k];
        delete safe.inscricaoIndividual.presencaChave;
        if(action==='aluno'){
          return respond({ok:true,formacao:enrollmentPublic(c,individualSettings(c)||{tipo:'online',online:true}),aluno:{nome:'Master',email:WS_MASTER155,master:true,masterPreviewMode:previewMode.mode,aprovada:true,tipo:'online',aulasConcluidas:completed,totalAulas:lessons.length,feedbackConcluido:false,podeEmitir:false,certificadoEmitido:false}});
        }
        return respond({formacao:safe});
      }
      const enrollRoute=/^\/api\/publico\/inscricoes\/([a-z0-9][a-z0-9_-]{0,79})\/(informacoes|cadastrar|aluno|progresso|feedback-final|review-click|certificado)$/.exec(u.pathname);
      if(enrollRoute){
        const slug=enrollRoute[1],action=enrollRoute[2];
        const modes={informacoes:'GET',cadastrar:'POST',aluno:'GET',progresso:'POST','feedback-final':'POST','review-click':'POST',certificado:'POST'};
        if(request.method!==modes[action])return respond({erro:'Método não permitido.'},405);
        if(action==='informacoes'){
          const {state}=await load(env.DB),course=state.formacoes.find(c=>c.slug===slug&&c.status!=='Arquivada');
          const conf=individualSettings(course);
          return conf?respond({ok:true,formacao:enrollmentPublic(course,conf)}):respond({erro:'Inscrições indisponíveis.'},404);
        }
        if(action==='cadastrar'){
          const {state:pricingState}=await load(env.DB);
          const pricingCourse=pricingState.formacoes.find(c=>c.slug===slug&&c.status!=='Arquivada');
          const pricing=wsCoursePricing(pricingCourse);
          if(!pricing)return respond({erro:'O preço desta formação está incompleto. Avise o administrador.'},422);
          if(pricing.paid)return respond({erro:'Esta formação é paga. Entre no Portal do aluno para comprar com Pix ou cartão.'},402);
          const b=await input(request);
          const nome=normalizeParticipant(b?.nome),email=normMail(b?.email),whatsapp=normPhone(b?.whatsapp||'');
          if(!nome||!email||!whatsapp||b?.consentimento!==true)
            return respond({erro:'Informe nome completo, e-mail válido, celular com DDD e aceite o aviso de privacidade.'},422);
          if(await attempts(env.DB,'enrollment:'+await digest(client+':'+slug+':'+email),false))return respond({erro:'Excesso de tentativas. Tente novamente mais tarde.'},429);
          // O código da formação, se definido, é compartilhado; sem ele: primeiro nome + últimos 4 números do celular.
          // A identificação no código compartilhado exige o telefone completo cadastrado no login.
          let codigo='';
          const result=await mutateIndividual(env.DB,async state=>{
            const c=state.formacoes.find(x=>x.slug===slug&&x.status!=='Arquivada'),conf=individualSettings(c),pricing=wsCoursePricing(c);
            if(!conf||!conf.open)return {ok:false,code:403,erro:'As inscrições para esta formação estão encerradas.'};
            if(!pricing)return {ok:false,code:422,erro:'O preço desta formação está incompleto.'};
            if(pricing.paid)return {ok:false,code:402,erro:'Esta formação é paga. Entre no Portal do aluno para comprar com Pix ou cartão.'};
            const arr=Array.isArray(state.inscricoesIndividuais)?state.inscricoesIndividuais:[];
            if(arr.length>=1800)return {ok:false,code:507,erro:'Limite do cadastro atingido.'};
            if(arr.some(x=>x.slug===slug&&x.email===email))return {ok:false,code:409,erro:'Já existe uma inscrição com este e-mail. Se perdeu o código, contate o responsável.'};
            if(arr.filter(x=>x.slug===slug&&!x.bloqueada).length>=conf.limit)return {ok:false,code:409,erro:'As vagas desta turma estão preenchidas.'};
            codigo=configuredStudentCode(c,nome,whatsapp);
            if(!codigo)return {ok:false,code:422,erro:'Não foi possível gerar o código do participante.'};
            const shared=!!sharedStudentCode(c);
            const codigoHash=shared?null:await studentHash(env.TOKEN_SECRET,codigo);
            if(!shared&&arr.some(x=>x.slug===slug&&x.codigoHash===codigoHash))
              return {ok:false,code:409,erro:'Já existe participante com o mesmo primeiro nome e quatro últimos números. Contate o administrador.'};
            if(arr.some(x=>x.slug===slug&&x.whatsapp===whatsapp))
              return {ok:false,code:409,erro:'Este celular já está cadastrado nesta formação.'};
            state.inscricoesIndividuais=[...arr,{id:'ins-'+crypto.randomUUID(),slug,nome,email,whatsapp,
              codigoHash,codigoVersao:crypto.randomUUID(),aprovada:!conf.approval,bloqueada:false,presencaEm:null,certificadoId:null,
              inscritoEm:new Date().toISOString()}];
            return {ok:true,aprovada:!conf.approval};
          });
          return result.ok?respond({ok:true,codigo,aprovada:result.aprovada,formacao:slug,
            aviso:'Código da formação, ou primeiro nome mais 4 últimos números do celular. Para código compartilhado, informe também o celular cadastrado ao entrar.'})
            :respond({erro:result.erro},result.code);
        }
        const auth=await checkToken(env.TOKEN_SECRET,bearer(request),'aluno-individual');
        const {state}=await load(env.DB),course=state.formacoes.find(c=>c.slug===slug),conf=individualSettings(course);
        const en=getEnrollment(state,auth,slug);
        if(!conf||!en||(slug===WS_PILOT150&&course.status!=='Ativa'))return respond({erro:'Acesso individual não autorizado.'},401);
        if(action==='aluno'){
          const student=studentPublic(en,conf,course);
          if(student.plano.pendente&&!await wsOwes154(env.DB,course,en)){
            student.plano=wsPlan153(course,{...en,criadoPeloPagamento:true});student.podeEmitir=studentPublic({...en,criadoPeloPagamento:true},conf,course).podeEmitir;
          }
          return respond({ok:true,formacao:enrollmentPublic(course,conf),aluno:student});
        }
        if(action==='progresso'){
          if(!conf.online)return respond({erro:'O progresso individual é registrado somente no curso online assíncrono.'},403);
          const b=await input(request),idx=b?.indice;
          if(!Number.isInteger(idx)||idx<0||!Array.isArray(course.aulas)||idx>=course.aulas.length)
            return respond({erro:'Aula não encontrada.'},422);
          const result=await mutateIndividual(env.DB,async latest=>{
            const c=latest.formacoes.find(x=>x.slug===slug&&x.status==='Ativa');
            const f=individualSettings(c),r=(latest.inscricoesIndividuais||[]).find(x=>x.id===en.id&&x.slug===slug&&x.aprovada&&!x.bloqueada);
            if(!f?.online||!r||!Array.isArray(c.aulas)||idx>=c.aulas.length)return {ok:false,code:403,erro:'Não foi possível registrar a conclusão.'};
            const existing=Array.isArray(r.aulasConcluidas)?r.aulasConcluidas:[];
            if(slug===WS_PILOT150&&!existing.includes(idx)&&!c.aulas.slice(0,idx).every((_,i)=>existing.includes(i)))
              return {ok:false,code:409,erro:'Conclua os passos anteriores antes de registrar este passo.'};
            r.aulasConcluidas=[...new Set([...existing,idx])];
            if(c.aulas.length&&c.aulas.every((_a,i)=>r.aulasConcluidas.includes(i)))r.concluidoEm=r.concluidoEm||new Date().toISOString();
            return {ok:true,concluidas:r.aulasConcluidas.length,total:c.aulas.length,concluidoEm:r.concluidoEm||null};
          });
          return result.ok?respond(result):respond({erro:result.erro},result.code);
        }
        if(action==='review-click'){
          const out=await mutateIndividual(env.DB,async st=>{
            const e=getEnrollment(st,auth,slug);
            const row=st.feedbacks?.find(x=>x.slug===slug&&x.id===e?.feedbackId&&x.tipo==='experiencia-v1');
            if(!row||!reviewURL(st,slug))return {ok:false,code:422,erro:'Convite indisponível'};
            row.cliques=(row.cliques||0)+1;return {ok:true};
          });
          return respond(out,out.ok?200:out.code);
        }
        if(action==='feedback-final'){
          const b=await input(request),standard=b?.tipo==='experiencia-v1';
          if(!conf.online||(!standard&&!wsFinal150(course)))return respond({erro:'Avaliação indisponível.'},403);
          const done=Array.isArray(course.aulas)&&course.aulas.length>0&&course.aulas.every((_a,i)=>(en.aulasConcluidas||[]).includes(i));
          if(!done)return respond({erro:'Conclua todas as aulas antes da avaliação.'},403);
          if(en.feedbackConcluidoEm)return respond({ok:true,jaRespondido:true,certificadoLiberado:!await wsOwes154(env.DB,course,en)});
          if(!Array.isArray(b?.respostas)||b.respostas.length!==4||(standard?
            (!b.respostas.every(v=>Number.isInteger(v)&&v>=1&&v<=5)||typeof (b.comentario??'')!=='string'||(b.comentario||'').length>1000):
            (!b.respostas.every((v,i)=>(slug===WS_PILOT150?WS_OPTIONS151:FEEDBACK_QUESTIONS)[i].includes(v))||!Number.isInteger(b.nota)||b.nota<1||b.nota>10)))return respond({erro:'Confira as quatro respostas da avaliação.'},422);
          const result=await mutateIndividual(env.DB,async latest=>{
            const c=latest.formacoes.find(x=>x.slug===slug&&(standard?individualSettings(x)?.online:wsFinal150(x))&&(slug!==WS_PILOT150||(x.status==='Ativa'&&individualSettings(x)?.online)));
            const e=getEnrollment(latest,auth,slug);
            if(!c||!e||!Array.isArray(c.aulas)||!c.aulas.length||
               !c.aulas.every((_a,i)=>(e.aulasConcluidas||[]).includes(i)))
              return {ok:false,code:403,erro:'Os requisitos de conclusão ainda não foram confirmados.'};
            if(e.feedbackConcluidoEm)return {ok:true,jaRespondido:true};
            const list=Array.isArray(latest.feedbacks)?latest.feedbacks:[];
            if(list.length>=900)return {ok:false,code:507,erro:'Limite de avaliações atingido.'};
            const id='fb-'+crypto.randomUUID();
            latest.feedbacks=[...list,standard?{id,slug,formacao:text(c.titulo,180),tipo:'experiencia-v1',respostas:b.respostas,comentario:(b.comentario||'').trim(),cliques:0,criadoEm:new Date().toISOString()}:{id,slug,formacao:text(c.titulo,180),tipo:slug===WS_PILOT150?'conclusao-7-passos-fechada-v1':'conclusao-jovens',
              respostas:slug===WS_PILOT150?b.respostas.map(v=>v.trim()):b.respostas,nota:b.nota,criadoEm:new Date().toISOString()}];
            e.feedbackConcluidoEm=new Date().toISOString();e.feedbackId=id;
            return {ok:true,jaRespondido:false};
          });
          return result.ok?respond({ok:true,jaRespondido:!!result.jaRespondido,review:standard?reviewURL(state,slug):"",certificadoLiberado:!await wsOwes154(env.DB,course,en)}):respond({erro:result.erro},result.code);
        }
        if(!conf.online){
          if(Date.now()<conf.end)return respond({erro:'O certificado será liberado após o horário de término.'},403);
          if(!en.presencaEm)return respond({erro:'É necessário confirmar a presença usando o QR Code apresentado no encontro.'},403);
        }else{
          const aulas=Array.isArray(course.aulas)?course.aulas:[];
          if(!aulas.length||!aulas.every((_a,i)=>(en.aulasConcluidas||[]).includes(i)))return respond({erro:'Conclua todas as aulas antes de emitir o certificado.'},403);
          if(wsFinal150(course)&&!en.feedbackConcluidoEm&&!en.certificadoId)return respond({erro:'Envie a avaliação antes de emitir o certificado.'},403);
        }
        const result=await mutateIndividual(env.DB,async latest=>{
          const enrolled=(latest.inscricoesIndividuais||[]).find(x=>x.id===en.id&&x.slug===slug&&!x.bloqueada&&x.aprovada);
          const c=latest.formacoes.find(x=>x.slug===slug),plan=individualSettings(c);
          const qualified=plan?.online?
            (Array.isArray(c.aulas)&&c.aulas.length>0&&c.aulas.every((_a,i)=>(enrolled?.aulasConcluidas||[]).includes(i))&&
               (!wsFinal150(c)||!!enrolled?.feedbackConcluidoEm||!!enrolled?.certificadoId)):
            (enrolled?.presencaEm&&Date.now()>=plan?.end);
          if(!enrolled||!plan||!qualified||(slug===WS_PILOT150&&(c.status!=='Ativa'||!getEnrollment(latest,auth,slug))))
            return {ok:false,code:403,erro:'Não foi possível confirmar os requisitos do certificado.'};
          const certs=Array.isArray(latest.certificadosEmissoes)?latest.certificadosEmissoes:[];
          const old=enrolled.certificadoId?certs.find(x=>x.id===enrolled.certificadoId&&!x.revogadoEm):null;
          if(old)return {ok:true,certificado:individualCert(c,old,enrolled)};
          if(await wsOwes154(env.DB,c,enrolled))return {ok:false,code:402,erro:'Curso concluído. O certificado opcional aguarda confirmação do pagamento pela equipe.'};
          if(slug===WS_PILOT150&&!enrolled.feedbackConcluidoEm)return {ok:false,code:403,erro:'Envie a avaliação antes da emissão.'};
          if(certs.length>=2500)return {ok:false,code:507,erro:'Limite de registros de certificados atingido.'};
          const record={id:'cert-'+crypto.randomUUID(),slug,titulo:text(c.titulo,180),nome:enrolled.nome,
            horas:Number(c.cargaHoraria)||0,inicio:plan.online?null:dateIso(c.inscricaoIndividual.inicio),
            termino:plan.online?(enrolled.concluidoEm||new Date().toISOString()):dateIso(c.inscricaoIndividual.termino),
            tipo:'individual',inscricaoId:enrolled.id,
            criadoEm:new Date().toISOString()};
          latest.certificadosEmissoes=[...certs,record];enrolled.certificadoId=record.id;
          return {ok:true,certificado:individualCert(c,record,enrolled)};
        });
        return result.ok?respond({ok:true,certificado:result.certificado}):respond({erro:result.erro},result.code);
      }
      // 2) Um QR Code confirma presença da pessoa inscrita; certificado surge na área do aluno.
      const attendanceRoute=/^\/api\/publico\/presenca\/([a-z0-9][a-z0-9_-]{0,79})\/(situacao|confirmar)$/.exec(u.pathname);
      if(attendanceRoute){
        const slug=attendanceRoute[1],action=attendanceRoute[2],b=action==='confirmar'?await input(request):null;
        if(request.method!==(action==='situacao'?'GET':'POST'))return respond({erro:'Método não permitido.'},405);
        const chave=action==='situacao'?u.searchParams.get('chave'):b?.chave;
        const {state}=await load(env.DB),course=state.formacoes.find(c=>c.slug===slug&&c.status==='Ativa'),conf=individualSettings(course);
        if(!conf||conf.online||typeof chave!=='string'||!(await same(chave,conf.key)))return respond({erro:'QR Code de presença inválido.'},404);
        const window=presencaWindow(conf,Date.now());
        if(action==='situacao')return respond({...window,formacao:{slug,titulo:course.titulo,termino:dateIso(course.inscricaoIndividual.termino)}});
        const auth=await checkToken(env.TOKEN_SECRET,bearer(request),'aluno-individual');
        const en=getEnrollment(state,auth,slug);
        if(!en)return respond({erro:'Entre com seu código individual para confirmar a presença.'},401);
        if(en.presencaEm)return respond({ok:true,jaConfirmada:true,termino:new Date(conf.end).toISOString()});
        if(!window.ok)return respond({erro:window.erro,status:window.status},403);
        const result=await mutateIndividual(env.DB,async latest=>{
          const c=latest.formacoes.find(x=>x.slug===slug&&x.status==='Ativa'),plan=individualSettings(c);
          const r=(latest.inscricoesIndividuais||[]).find(x=>x.id===en.id&&x.slug===slug&&x.aprovada&&!x.bloqueada);
          if(!plan||!r)return {ok:false,code:403,erro:'Inscrição não autorizada.'};
          if(r.presencaEm)return {ok:true,jaConfirmada:true};
          const slot=presencaWindow(plan,Date.now());
          if(!slot.ok)return {ok:false,code:403,erro:slot.erro};
          r.presencaEm=new Date().toISOString();return {ok:true,jaConfirmada:false};
        });
        return result.ok?respond({ok:true,jaConfirmada:result.jaConfirmada||false,termino:new Date(conf.end).toISOString()}):respond({erro:result.erro},result.code);
      }
      // 3) Gestão administrativa: horários, aprovações, bloqueios e redefinição de código.
      if(u.pathname==='/api/admin/inscricoes/configurar'&&request.method==='POST'){
        if(!(await checkToken(env.TOKEN_SECRET,bearer(request),'admin')))return respond({erro:'Acesso administrativo não autorizado.'},401);
        const b=await input(request);
        if(!b||!validId(b.slug))return respond({erro:'Formação inválida.'},422);
        if(['naboa','voz-ativa'].includes(b.slug))return respond({erro:'Para a inscrição individual, crie uma nova formação no painel. Os portais personalizados anteriores devem ser preservados.'},422);
        const tipo=b.tipo==='online'?'online':'presencial';
        const begin=tipo==='presencial'?Date.parse(b.inicio||''):null;
        const end=tipo==='presencial'?Date.parse(b.termino||''):null;
        const review=tipo==='presencial'?Date.parse(b.consultaAte||''):null;
        const limit=Number(b.limiteInscritos);
        if((tipo==='presencial'&&(!Number.isFinite(begin)||!Number.isFinite(end)||end<=begin||!Number.isFinite(review)||review<end))||
          !['automatica','aprovacao'].includes(b.liberacao)||!Number.isInteger(limit)||limit<1||limit>500||
          typeof b.inscricoesAbertas!=='boolean')return respond({erro:'Revise a modalidade, as datas e o limite de inscrições.'},422);
        const result=await mutateIndividual(env.DB,async state=>{
          const c=state.formacoes.find(x=>x.slug===b.slug);
          if(!c)return {ok:false,code:404,erro:'Formação não cadastrada.'};
          const old=c.inscricaoIndividual||{};
          if(old.tipo&&old.tipo!==tipo&&(state.inscricoesIndividuais||[]).some(x=>x.slug===b.slug))
            return {ok:false,code:409,erro:'Já há participantes inscritos. Para mudar a modalidade, cadastre uma nova formação.'};
          if(tipo==='online'&&(!Array.isArray(c.aulas)||c.aulas.length===0))return {ok:false,code:422,erro:'Cadastre ao menos uma aula para utilizar o curso online permanente.'};
          c.inscricaoIndividual={tipo,inicio:tipo==='online'?null:new Date(begin).toISOString(),
            termino:tipo==='online'?null:new Date(end).toISOString(),
            consultaAte:tipo==='online'?null:new Date(review).toISOString(),
            liberacao:b.liberacao,inscricoesAbertas:b.inscricoesAbertas,
            limiteInscritos:limit,presencaChave:tipo==='online'?null:(old.presencaChave||crypto.randomUUID())};
          // Impede dois modelos de certificado concorrentes no mesmo curso.
          c.certificacao={...(c.certificacao||{}),modalidade:'regular'};
          return {ok:true,configuracao:c.inscricaoIndividual};
        });
        return result.ok?respond(result):respond({erro:result.erro},result.code);
      }
      const adminEnrollmentRoute=/^\/api\/admin\/inscricoes\/(ins-[a-f0-9-]{36})\/(aprovar|bloquear|novo-codigo)$/.exec(u.pathname);
      if(adminEnrollmentRoute&&request.method==='POST'){
        if(!(await checkToken(env.TOKEN_SECRET,bearer(request),'admin')))return respond({erro:'Acesso administrativo não autorizado.'},401);
        const [,id,action]=adminEnrollmentRoute;
        let codigo=null;
        const result=await mutateIndividual(env.DB,async state=>{
          const r=(state.inscricoesIndividuais||[]).find(x=>x.id===id);
          if(!r)return {ok:false,code:404,erro:'Inscrição não encontrada.'};
          if(action==='aprovar'){r.aprovada=true;r.bloqueada=false;}
          if(action==='bloquear'){r.aprovada=false;r.bloqueada=true;}
          if(action==='novo-codigo'){
            const c=state.formacoes.find(c=>c.slug===r.slug);
            codigo=configuredStudentCode(c,r.nome,r.whatsapp);
            if(!codigo)return {ok:false,code:422,erro:'Cadastre um celular válido antes de recuperar o código.'};
            const hash=sharedStudentCode(c)?null:await studentHash(env.TOKEN_SECRET,codigo);
            if(hash&&(state.inscricoesIndividuais||[]).some(x=>x.id!==r.id&&x.slug===r.slug&&x.codigoHash===hash))
              return {ok:false,code:409,erro:'Código de acesso duplicado. Corrija o número do celular.'};
            r.codigoHash=hash;r.codigoVersao=crypto.randomUUID();
          }
          r.atualizadoEm=new Date().toISOString();
          return {ok:true};
        });
        return result.ok?respond({ok:true,...(codigo?{codigo}:{})}):respond({erro:result.erro},result.code);
      }
      // Gestão exclusiva da administração: não confia nos dados do navegador.
      // Qualquer inclusão/correção/presença usa a mesma sessão administrativa
      // já autenticada no WS Hub. O aluno nunca recebe essas permissões.
      if(u.pathname==='/api/admin/inscricoes/adicionar'&&request.method==='POST'){
        if(!(await checkToken(env.TOKEN_SECRET,bearer(request),'admin')))return respond({erro:'Acesso administrativo não autorizado.'},401);
        const b=await input(request),nome=normalizeParticipant(b?.nome);
        const email=b?.email?normMail(b.email):'',whatsapp=b?.whatsapp?normPhone(b.whatsapp):'';
        if(!validId(b?.slug)||!nome||!whatsapp||(b.email&&!email))return respond({erro:'Confira nome completo, e-mail e celular com DDD.'},422);
        let codigo='';
        const result=await mutateIndividual(env.DB,async state=>{
          const c=state.formacoes.find(x=>x.slug===b.slug),conf=individualSettings(c);
          if(!conf)return {ok:false,code:404,erro:'Configure primeiro a modalidade individual da formação.'};
          const regs=Array.isArray(state.inscricoesIndividuais)?state.inscricoesIndividuais:[];
          if(regs.length>=1800)return {ok:false,code:507,erro:'Limite do banco de inscrições atingido.'};
          if(email&&regs.some(x=>x.slug===b.slug&&x.email===email))return {ok:false,code:409,erro:'Já existe inscrição com este e-mail.'};
          if(regs.some(x=>x.slug===b.slug&&x.whatsapp===whatsapp))return {ok:false,code:409,erro:'Este celular já está cadastrado.'};
          codigo=configuredStudentCode(c,nome,whatsapp);
          const hash=sharedStudentCode(c)?null:await studentHash(env.TOKEN_SECRET,codigo);
          if(hash&&regs.some(x=>x.slug===b.slug&&x.codigoHash===hash))return {ok:false,code:409,erro:'Código duplicado: corrija o telefone.'};
          const rec={id:'ins-'+crypto.randomUUID(),slug:b.slug,nome,email,whatsapp,codigoHash:hash,
            codigoVersao:crypto.randomUUID(),aprovada:b.aprovada!==false,bloqueada:false,
            presencaEm:null,certificadoId:null,inscritoEm:new Date().toISOString(),criadoPeloAdmin:true};
          state.inscricoesIndividuais=[...regs,rec];
          return {ok:true,inscricaoId:rec.id};
        });
        return result.ok?respond({...result,codigo,aviso:'O código é exibido uma única vez. Copie e entregue ao participante.'}):respond({erro:result.erro},result.code);
      }
      const adminManage=/^\/api\/admin\/inscricoes\/(ins-[a-f0-9-]{36})$/.exec(u.pathname);
      if(adminManage&&['PATCH','DELETE'].includes(request.method)){
        if(!(await checkToken(env.TOKEN_SECRET,bearer(request),'admin')))return respond({erro:'Acesso administrativo não autorizado.'},401);
        const id=adminManage[1],b=request.method==='PATCH'?await input(request):null;
        let nome='',email='',whatsapp='';
        if(request.method==='PATCH'){
          nome=normalizeParticipant(b?.nome);email=b?.email?normMail(b.email):'';whatsapp=b?.whatsapp?normPhone(b.whatsapp):'';
          if(!nome||(b?.email&&!email)||(b?.whatsapp&&!whatsapp))return respond({erro:'Informe nome válido e revise os contatos.'},422);
        }
        const result=await mutateIndividual(env.DB,async state=>{
          const records=Array.isArray(state.inscricoesIndividuais)?state.inscricoesIndividuais:[];
          const r=records.find(x=>x.id===id);
          if(!r)return {ok:false,code:404,erro:'Inscrição não localizada.'};
          const certificates=Array.isArray(state.certificadosEmissoes)?state.certificadosEmissoes:[];
          if(request.method==='DELETE'){
            const time=new Date().toISOString();
            // Revogação é preservada para que o identificador do PDF anterior
            // não continue sendo considerado válido depois da exclusão.
            for(const cert of certificates.filter(c=>c.inscricaoId===id&&!c.revogadoEm)){
              cert.revogadoEm=time;cert.atualizadoEm=time;cert.nome='Participante excluído';
            }
            state.inscricoesIndividuais=records.filter(x=>x.id!==id);
            return {ok:true,excluido:true};
          }
          if(!whatsapp)return {ok:false,code:422,erro:'O celular com DDD é obrigatório.'};
          if(email&&records.some(x=>x.id!==id&&x.slug===r.slug&&x.email===email))return {ok:false,code:409,erro:'Este e-mail já pertence a outro participante da formação.'};
          if(records.some(x=>x.id!==id&&x.slug===r.slug&&x.whatsapp===whatsapp))return {ok:false,code:409,erro:'Este celular já está cadastrado.'};
          const currentCourse=state.formacoes.find(x=>x.slug===r.slug);
          const newCode=configuredStudentCode(currentCourse,nome,whatsapp);
          const newHash=sharedStudentCode(currentCourse)?null:await studentHash(env.TOKEN_SECRET,newCode);
          if(newHash&&records.some(x=>x.id!==id&&x.slug===r.slug&&x.codigoHash===newHash))
            return {ok:false,code:409,erro:'Código duplicado: corrija o número do celular.'};
          if(r.nome!==nome||r.whatsapp!==whatsapp){r.codigoHash=newHash;r.codigoVersao=crypto.randomUUID();}
          r.nome=nome;r.email=email;r.whatsapp=whatsapp;r.atualizadoEm=new Date().toISOString();
          // O PDF já baixado não pode ser alterado, mas uma nova emissão/consulta
          // e a verificação pública refletirão o nome corrigido.
          for(const cert of certificates.filter(c=>c.inscricaoId===id&&!c.revogadoEm)){
            cert.nome=nome;cert.atualizadoEm=r.atualizadoEm;
          }
          return {ok:true,editado:true};
        });
        return result.ok?respond(result):respond({erro:result.erro},result.code);
      }
      const adminProof=/^\/api\/admin\/inscricoes\/(ins-[a-f0-9-]{36})\/(presenca|conclusao)$/.exec(u.pathname);
      if(adminProof&&request.method==='POST'){
        if(!(await checkToken(env.TOKEN_SECRET,bearer(request),'admin')))return respond({erro:'Acesso administrativo não autorizado.'},401);
        const id=adminProof[1],action=adminProof[2],b=await input(request);
        if(typeof b?.confirmada!=='boolean')return respond({erro:'Informe se a confirmação deve ser ativada ou desfeita.'},422);
        const result=await mutateIndividual(env.DB,async state=>{
          const r=(state.inscricoesIndividuais||[]).find(x=>x.id===id),c=state.formacoes.find(x=>x.slug===r?.slug);
          const conf=individualSettings(c);
          if(!r||!conf)return {ok:false,code:404,erro:'Inscrição ou formação não localizada.'};
          if(action==='presenca'&&conf.online)return {ok:false,code:422,erro:'Curso online não exige confirmação de presença.'};
          if(action==='conclusao'&&!conf.online)return {ok:false,code:422,erro:'A conclusão de aulas é usada somente em cursos online.'};
          const moment=new Date().toISOString();
          if(action==='presenca')r.presencaEm=b.confirmada?(r.presencaEm||moment):null;
          else{
            const total=Array.isArray(c.aulas)?c.aulas.length:0;
            if(b.confirmada&&total===0)return {ok:false,code:422,erro:'Cadastre as aulas antes de concluir o curso.'};
            r.aulasConcluidas=b.confirmada?Array.from({length:total},(_x,i)=>i):[];
            r.concluidoEm=b.confirmada?(r.concluidoEm||moment):null;
          }
          r.atualizadoEm=moment;
          // Desfazer a presença ou conclusão revoga certificado individual
          // previamente emitido e libera a emissão de um novo, quando cabível.
          if(!b.confirmada){
            const certs=Array.isArray(state.certificadosEmissoes)?state.certificadosEmissoes:[];
            for(const cert of certs.filter(x=>x.inscricaoId===id&&!x.revogadoEm)){
              cert.revogadoEm=moment;cert.atualizadoEm=moment;
            }
            r.certificadoId=null;
          }
          return {ok:true,confirmada:b.confirmada};
        });
        return result.ok?respond(result):respond({erro:result.erro},result.code);
      }
      const resetQr=/^\/api\/admin\/inscricoes\/([a-z0-9][a-z0-9_-]{0,79})\/renovar-qr$/.exec(u.pathname);
      if(resetQr&&request.method==='POST'){
        if(!(await checkToken(env.TOKEN_SECRET,bearer(request),'admin')))return respond({erro:'Acesso administrativo não autorizado.'},401);
        const result=await mutateIndividual(env.DB,async state=>{
          const c=state.formacoes.find(x=>x.slug===resetQr[1]);if(!individualSettings(c))return {ok:false,code:404,erro:'Modalidade não configurada.'};
          if(c.inscricaoIndividual.tipo!=='presencial')return {ok:false,code:403,erro:'Curso online não utiliza QR Code de presença.'};
          c.inscricaoIndividual.presencaChave=crypto.randomUUID();return {ok:true,chave:c.inscricaoIndividual.presencaChave};
        });return result.ok?respond(result):respond({erro:result.erro},result.code);
      }

      // Certificação por QR: o código da turma é um UUID secreto e não é divulgado na API de aulas.
      const certRoute=/^\/api\/publico\/certificados\/([a-z0-9][a-z0-9_-]{0,79})\/(situacao|emitir)$/.exec(u.pathname);
      if(certRoute && ((certRoute[2]==='situacao'&&request.method==='GET')||(certRoute[2]==='emitir'&&request.method==='POST'))){
        const slug=certRoute[1],body=certRoute[2]==='emitir'?await input(request):null;
        const chave=certRoute[2]==='situacao'?u.searchParams.get('chave'):body?.chave;
        if(typeof chave!=='string'||chave.length>100)return respond({erro:'Link de certificação inválido.'},404);
        const {state}=await load(env.DB);
        const c=state.formacoes.find(f=>f.slug===slug&&f.status==='Ativa');
        const linked=state.clientes.find(x=>x.id===c?.clientId)||{};
        const publicCourse=c?{...c,clienteNome:linked.organizacao||linked.nome||''}:null;
        const plan=certPlan(c);
        if(!plan || !(await same(chave,plan.key)))return respond({erro:'Link de certificação inválido.'},404);
        const window=certWindow(c,Date.now());
        if(certRoute[2]==='situacao')return respond({...window,formacao:certPublicData(publicCourse),contato:CERT_EMAIL});
        if(!window.ok)return respond({erro:window.erro,status:window.status,contato:CERT_EMAIL},403);
        const nome=normalizeParticipant(body?.nome);
        if(!nome)return respond({erro:'Informe nome e sobrenome válidos.'},422);
        // Evita envios em massa com nomes repetidos e não bloqueia uma empresa inteira no mesmo Wi-Fi.
        const stamp=await digest(`${env.TOKEN_SECRET}|${slug}|${nome.toLocaleLowerCase('pt-BR')}|${client}`);
        if(await attempts(env.DB,'certificate:'+stamp,false))return respond({erro:'Muitas emissões para este nome. Contate o responsável.'},429);
        const record={id:'cert-'+crypto.randomUUID(),slug,titulo:text(c.titulo,180),nome,horas:Number(c.cargaHoraria)||0,
          inicio:dateIso(c.certificacao.inicio),termino:dateIso(c.certificacao.termino),tipo:'corporativo',criadoEm:new Date().toISOString()};
        const result=await appendCertificate(env.DB,record);
        if(!result.ok)return respond({erro:'Não foi possível registrar o certificado. Tente novamente.'},result.code);
        return respond({ok:true,certificado:{...certPublicData(publicCourse,record),validacao:'/wshub/certificado/verificar/?id='+encodeURIComponent(record.id)}});
      }
      // Emissão extraordinária sem QR e sem limite de 48 horas; exige sessão administrativa.
      if(u.pathname==='/api/admin/certificados/emitir' && request.method==='POST'){
        if(!(await checkToken(env.TOKEN_SECRET,bearer(request),'admin')))return respond({erro:'Acesso administrativo não autorizado'},401);
        const b=await input(request);
        if(!b||!validId(b.slug))return respond({erro:'Formação inválida.'},422);
        const nome=normalizeParticipant(b.nome);
        if(!nome)return respond({erro:'Informe nome e sobrenome válidos.'},422);
        const {state}=await load(env.DB),c=state.formacoes.find(f=>f.slug===b.slug);
        if(!c)return respond({erro:'Formação não cadastrada.'},404);
        const manualDate=typeof b.dataRealizacao==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(b.dataRealizacao)&&
          Number.isFinite(Date.parse(b.dataRealizacao))?b.dataRealizacao:null;
        const record={id:'cert-'+crypto.randomUUID(),slug:c.slug,titulo:text(c.titulo,180),nome,horas:Number(c.cargaHoraria)||0,
          inicio:certPlan(c)?dateIso(c.certificacao.inicio):null,
          termino:manualDate?manualDate+'T12:00:00-03:00':(certPlan(c)?dateIso(c.certificacao.termino):null),
          tipo:'manual',criadoEm:new Date().toISOString()};
        const result=await appendCertificate(env.DB,record);
        if(!result.ok)return respond({erro:'Não foi possível registrar o certificado.'},result.code);
        return respond({ok:true,certificado:{...certPublicData(c,record),termino:record.termino,validacao:'/wshub/certificado/verificar/?id='+encodeURIComponent(record.id)}});
      }
      // Corrigir ou excluir certificado manual. O identificador original permanece
      // estável; exclusão = revogação verificável (não apaga o histórico de auditoria).
      const manualRoute=/^\/api\/admin\/certificados\/(cert-[a-f0-9-]{36})$/.exec(u.pathname);
      if(manualRoute && ['PATCH','DELETE'].includes(request.method)){
        if(!(await checkToken(env.TOKEN_SECRET,bearer(request),'admin')))
          return respond({erro:'Acesso administrativo não autorizado'},401);
        const payload=request.method==='PATCH'?await input(request):null;
        const outcome=await changeManualCertificate(env.DB,manualRoute[1],payload,
          request.method==='DELETE'?'delete':'edit');
        if(!outcome.ok)return respond({erro:outcome.erro},outcome.code);
        const r=outcome.record;
        return respond({ok:true,excluido:Boolean(r.revogadoEm),certificado:{
          registro:r.id,participante:r.nome,slug:r.slug,titulo:r.titulo,cargaHoraria:r.horas,
          termino:r.termino,emitidoEm:r.criadoEm,atualizadoEm:r.atualizadoEm,
          revogadoEm:r.revogadoEm||null,tipo:r.tipo,
          validacao:'/wshub/certificado/verificar/?id='+encodeURIComponent(r.id)
        }});
      }
      // Verificação por identificador público aleatório, sem exposição da lista de participantes.
      if(u.pathname==='/api/publico/certificados/verificar' && request.method==='GET'){
        const id=u.searchParams.get('id')||'';
        if(!/^cert-[a-f0-9-]{36}$/.test(id))return respond({erro:'Certificado não localizado.'},404);
        const {state}=await load(env.DB),rec=(state.certificadosEmissoes||[]).find(x=>x.id===id);
        if(!rec)return respond({erro:'Certificado não localizado.'},404);
        if(rec.revogadoEm)return respond({valido:false,motivo:'Certificado excluído pelo responsável pela formação.',
          certificado:{id:rec.id,revogadoEm:rec.revogadoEm}});
        return respond({valido:true,certificado:{id:rec.id,nome:rec.nome,titulo:rec.titulo,horas:rec.horas,
          termino:rec.termino,emitidoEm:rec.criadoEm,atualizadoEm:rec.atualizadoEm||null,tipo:rec.tipo}});
      }

      const proposalMatch=/^\/api\/publico\/propostas\/([^/]+)$/.exec(u.pathname);
      if(proposalMatch && request.method==='GET') {
        const id=decodeSegment(proposalMatch[1]);if(!validId(id))return respond({erro:'Não encontrado'},404);
        const {state}=await load(env.DB);const p=state.propostas.find(p=>p.id===id);
        if(!p||['Rascunho','Recusada','Cancelada'].includes(p.status))return respond({erro:'Proposta não disponível'},404);
        const c=state.clientes.find(c=>c.id===p.clientId)||{};
        const course=state.formacoes.find(c=>c.id===p.courseId)||{};
        return respond({proposta:whitelist(p,['id','titulo','subtitulo','chamada','investimento','investimentoAnterior','condicoes','status','validade','metodologia','entregas','beneficios','conteudoProgramatico','encontros','cargaHoraria','modalidade']),cliente:whitelist(c,['nome','organizacao','logo']),formacao:whitelist(course,['titulo','subtitulo','objetivo','modulos','encontros','cargaHoraria'])});
      }
      if(u.pathname==='/api/publico/acesso' && request.method==='POST') {
        const data=await input(request);const access=typeof data?.codigo==='string'?data.codigo.trim().toLocaleUpperCase('pt-BR'):'';
        if(!access||access.length>100)return respond({erro:'Código inválido'},400);
        if(await attempts(env.DB,'p:'+client,false))return respond({erro:'Tente novamente em 15 minutos'},429);
        const {state}=await load(env.DB);
        // Inscrição individual: código mnemônico ou compartilhado. No compartilhado,
        // o celular completo identifica o aluno; sem ele não há associação segura ao progresso.
        const h=await studentHash(env.TOKEN_SECRET,access);
        const desiredSlug=validId(data?.slug)?data.slug:null;
        const phone=normPhone(data?.whatsapp||'');
        const individualCourses=state.formacoes.filter(x=>x.status==='Ativa'&&individualSettings(x)&&
          (!desiredSlug||x.slug===desiredSlug));
        const candidates=(state.inscricoesIndividuais||[]).filter(x=>!x.bloqueada&&individualCourses.some(c=>c.slug===x.slug));
        const individualMatches=candidates.filter(x=>x.codigoHash===h||(
          phone&&x.whatsapp===phone&&individualCourses.some(c=>c.slug===x.slug&&sharedStudentCode(c)===access)));
        if(individualMatches.length>1)return respond({erro:'Código utilizado em mais de uma inscrição. Entre pelo link específico do curso.'},409);
        if(individualMatches.length===1){
          const rec=individualMatches[0];
          if(!rec.aprovada)return respond({erro:'Sua inscrição aguarda aprovação do responsável.'},403);
          const course=individualCourses.find(x=>x.slug===rec.slug);
          if(!course)return respond({erro:'Formação indisponível.'},403);
          await attempts(env.DB,'p:'+client,true);
          const exp=now+30*DAY,plan=individualSettings(course);
          return respond({token:await createToken(env.TOKEN_SECRET,{scope:'aluno-individual',slug:rec.slug,
            inscricaoId:rec.id,cv:rec.codigoVersao||'',exp}),slug:rec.slug,tipo:'individual',aluno:rec.nome,expira_em:exp,
            experiencia:course.experiencia||null,
            materialDisponivel:plan.online||(Date.now()>=plan.begin&&Date.now()<plan.review)});
        }
        if(individualCourses.some(c=>sharedStudentCode(c)===access)&&!phone)
          return respond({erro:'Informe o celular completo cadastrado para usar o código compartilhado.'},422);
        const course=state.formacoes.find(c=>c.status==='Ativa'&&!individualSettings(c)&&c.cobranca!=='pago'&&
          String(c.senha||'').trim().toLocaleUpperCase('pt-BR')===access);
        if(!course)return respond({erro:'Código não reconhecido'},401);
        const window=accessWindow(course,Date.now());
        if(!window.ok)return respond({erro:window.erro},403);
        await attempts(env.DB,'p:'+client,true);
        const exp=Math.min(now+30*24*3600,window.exp||now+30*24*3600);
        return respond({token:await createToken(env.TOKEN_SECRET,{scope:'curso',slug:course.slug,exp}),slug:course.slug,expira_em:exp});
      }
      const courseMatch=/^\/api\/publico\/formacoes\/([^/]+)$/.exec(u.pathname);
      if(courseMatch && request.method==='GET') {
        const slug=decodeSegment(courseMatch[1]);if(!validId(slug))return respond({erro:'Não encontrado'},404);
        const token=bearer(request);
        const auth=await checkToken(env.TOKEN_SECRET,token,'curso')||
          await checkToken(env.TOKEN_SECRET,token,'aluno-individual');
        if(!auth||auth.slug!==slug)return respond({erro:'Acesso não autorizado'},401);
        const {state}=await load(env.DB);const course=state.formacoes.find(c=>c.slug===slug&&c.status==='Ativa');
        if(!course)return respond({erro:'Formação não encontrada'},404);
        const enrollment=individualSettings(course);
        if(enrollment){
          if(!getEnrollment(state,auth,slug))return respond({erro:'Acesso individual não autorizado.'},401);
          if(!enrollment.online){
            if(Date.now()<enrollment.begin)return respond({erro:'O material será liberado no horário de início configurado.'},403);
            if(Date.now()>=enrollment.review)return respond({erro:'O período de consulta ao conteúdo terminou.'},403);
          }
        }else{
          if(auth.scope!=='curso')return respond({erro:'Acesso não autorizado'},401);
          if(course.cobranca==='pago')return respond({erro:'Esta formação exige matrícula pelo Portal do aluno.'},403);
          const window=accessWindow(course,Date.now());
          if(!window.ok)return respond({erro:window.erro},403);
        }
        const safe={...course,certificacao:course.certificacao?{...course.certificacao}:null};
        delete safe.senha;delete safe.observacoes;delete safe.original;
        if(safe.certificacao)delete safe.certificacao.chave;
        if(safe.inscricaoIndividual)delete safe.inscricaoIndividual.presencaChave;
        return respond({formacao:safe});
      }
      return respond({erro:'Rota não encontrada'},404);
    } catch(err) {
      console.error('WS Hub API',err);
      return respond({erro:'Erro interno. Tente novamente.'},500);
    }
  }
};
