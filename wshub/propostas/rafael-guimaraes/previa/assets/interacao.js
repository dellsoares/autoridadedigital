(()=>{
 const quiz=[
  {q:'Todas as pessoas adultas com TDAH enfrentam exatamente as mesmas dificuldades.',a:'myth',t:'Mito. As experiências variam de pessoa para pessoa e também mudam conforme o contexto, a história e as demandas do cotidiano.'},
  {q:'É possível reconhecer características de TEA ou TDAH somente na vida adulta.',a:'truth',t:'Realidade. Algumas pessoas chegam à investigação na vida adulta, depois de muitos anos tentando compreender suas experiências.'},
  {q:'Altas habilidades significam que a pessoa não enfrenta dificuldades.',a:'myth',t:'Mito. Potencial elevado não elimina desafios emocionais, relacionais, sensoriais ou cotidianos.'},
  {q:'Uma mesma pessoa pode apresentar mais de uma característica neurodivergente.',a:'truth',t:'Realidade. Experiências e características podem coexistir. A compreensão depende de uma avaliação individual.'}
 ];
 let index=0,answered=false;
 const q=$('#quiz-question'), count=$('#quiz-count'), bar=$('#quiz-bar'), feedback=$('#quiz-feedback'), next=$('#quiz-next');
 function $(s){return document.querySelector(s)}
 function render(){q.textContent=quiz[index].q;count.textContent=`Pergunta ${index+1} de ${quiz.length}`;bar.style.width=`${((index+1)/quiz.length)*100}%`;feedback.textContent='Escolha uma resposta para ver a explicação.';next.disabled=true;next.textContent=index===quiz.length-1?'Recomeçar →':'Próxima pergunta →';answered=false;document.querySelectorAll('[data-answer]').forEach(b=>b.setAttribute('aria-pressed','false'))}
 document.querySelectorAll('[data-answer]').forEach(btn=>btn.addEventListener('click',()=>{if(answered)return;answered=true;const correct=btn.dataset.answer===quiz[index].a;document.querySelectorAll('[data-answer]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));feedback.textContent=(correct?'Isso mesmo. ':'Não é bem assim. ')+quiz[index].t;next.disabled=false;}));
 next.addEventListener('click',()=>{index=(index+1)%quiz.length;render()});
 const scenarios={work:['Depois de uma reunião longa, você precisa de silêncio e algum tempo para reorganizar as ideias.','Uma necessidade de pausa pode ter diferentes significados. Em vez de presumir uma explicação, vale compreender o contexto, as demandas e a experiência individual.'],social:['Em um encontro, você acompanha a conversa, mas precisa de mais tempo para processar o que foi dito.','Ritmos de comunicação variam. O diálogo pode ajudar a construir relações que respeitem diferentes formas de processar informações.'],rest:['Depois de cumprir as tarefas do dia, atividades simples parecem exigir um esforço muito maior.','Cansaço e sobrecarga podem ter diversas causas. Observar padrões e contexto pode ajudar a compreender o que está acontecendo.']};
 let current='work';
 document.querySelectorAll('[data-scenario]').forEach(btn=>btn.addEventListener('click',()=>{current=btn.dataset.scenario;document.querySelectorAll('[data-scenario]').forEach(b=>b.classList.toggle('active',b===btn));$('#scenario-text').textContent=scenarios[current][0];$('#scenario-feedback').textContent='A situação pode ter diferentes significados. O contexto importa.';}));
 $('#scenario-reveal').addEventListener('click',()=>{$('#scenario-feedback').textContent=scenarios[current][1]});
 render();
})();