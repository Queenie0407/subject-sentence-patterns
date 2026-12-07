(() => {
  'use strict';
  const SUBJECTS = [
    {id:'art', word:'art', name:'art', char:'Cappy', person:'he', aria:'Cappy the capybara painting'},
    {id:'chinese', word:'Chinese', name:'Chinese', char:'Panda', person:'he', aria:'Panda practicing Chinese calligraphy'},
    {id:'music', word:'music', name:'music', char:'Kitty', person:'she', aria:'Kitty playing piano'},
    {id:'math', word:'math', name:'math', char:'Bunny', person:'she', aria:'Bunny solving equations'},
    {id:'english', word:'English', name:'English', char:'Foxy', person:'he', aria:'Foxy reading an English book'},
    {id:'science', word:'science', name:'science', char:'Robo', person:'he', aria:'Robo doing a science experiment'},
    {id:'social', word:'social studies', name:'social studies', char:'Ollie', person:'she', aria:'Ollie studying a globe'},
    {id:'pe', word:'PE', name:'PE', char:'Dino', person:'he', aria:'Dino playing sports'}
  ];
  const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  const DAY_NUM = {Monday:1,Tuesday:2,Wednesday:3,Thursday:4,Friday:5,Saturday:6,Sunday:7};
  const PEOPLE = [
    {id:'you',label:'YOU',question:'you',answer:'I',possessiveQuestion:'your',possessiveAnswer:'My'},
    {id:'he',label:'HE',question:'he',answer:'He',possessiveQuestion:'his',possessiveAnswer:'His'},
    {id:'she',label:'SHE',question:'she',answer:'She',possessiveQuestion:'her',possessiveAnswer:'Her'}
  ];
  const THIRD_PATTERNS = ['like','favorite','schedule'];
  const DEFAULT = {mode:'favorite',level:1,subjects:SUBJECTS.map(s=>s.id),days:DAYS.slice(0,5),thirdPeople:['he','she'],thirdPattern:'mixed',ynMode:'mixed',fullNegative:true,showWords:true,showPattern:true,sound:true,animation:true,timer:false,timerSeconds:10};
  let settings = load();
  let state = {subject:SUBJECTS[0],person:PEOPLE[1],thirdPattern:'like',day:'Monday',yes:true,altDay:'Friday',answer:false,rolling:false,round:1,lastKey:'',timerId:null,timeLeft:settings.timerSeconds};
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const el = {
    stage:$('#gameStage'),heading:$('#stageHeading'),single:$('#singleLayout'),schedule:$('#scheduleLayout'),schedulePrompt:$('#schedulePrompt'),
    mainMascot:$('#mainMascot'),subjectName:$('#subjectName'),question:$('#questionText'),answerPrompt:$('#answerPrompt'),answerCard:$('#answerCard'),answerText:$('#answerText'),
    scheduleMascot:$('#scheduleMascot'),scheduleSubject:$('#scheduleSubject'),scheduleDay:$('#scheduleDay'),calendarTop:$('#calendarTop'),calendarNum:$('#calendarNum'),resultIcon:$('#resultIcon'),resultWord:$('#resultWord'),resultCard:$('.result-draw'),altHint:$('#altHint'),altDay:$('#altDay'),scheduleQuestion:$('#scheduleQuestion'),scheduleAnswerPrompt:$('#scheduleAnswerPrompt'),scheduleAnswerCard:$('#scheduleAnswerCard'),scheduleAnswerText:$('#scheduleAnswerText'),
    personCue:$('#personCue'),personLabel:$('#personLabel'),grammarClue:$('#grammarClue'),random:$('#randomizeBtn'),answer:$('#answerBtn'),modal:$('#settingsModal'),toast:$('#toast'),timer:$('#timer'),timerText:$('#timerText'),timerArc:$('#timerArc'),round:$('#roundLabel')
  };

  function load(){
    try {
      const saved=JSON.parse(localStorage.getItem('funSchoolSettings')||'{}'),merged={...DEFAULT,...saved};
      if(!Array.isArray(saved.thirdPeople)){const migrated=Array.isArray(saved.persons)?saved.persons.filter(id=>id==='he'||id==='she'):[];merged.thirdPeople=migrated.length?migrated:[...DEFAULT.thirdPeople];}
      if(!THIRD_PATTERNS.includes(merged.thirdPattern)&&merged.thirdPattern!=='mixed')merged.thirdPattern='mixed';
      return merged;
    }
    catch { return {...DEFAULT}; }
  }
  function save(){
    localStorage.setItem('funSchoolSettings',JSON.stringify(settings));
  }

  function mascot(node,subject){ node.className=`mascot mascot-${subject.id}`; node.setAttribute('role','img');node.setAttribute('aria-label',subject.aria); }
  function eligibleSubjects(){
    const selected=SUBJECTS.filter(s=>settings.subjects.includes(s.id));
    if(settings.mode!=='third')return selected;
    const matched=selected.filter(s=>settings.thirdPeople.includes(s.person));
    return matched.length?matched:SUBJECTS.filter(s=>settings.thirdPeople.includes(s.person));
  }
  function eligibleDays(){return DAYS.filter(d=>settings.days.includes(d));}
  function personForSubject(subject){return PEOPLE.find(p=>p.id===subject.person)||PEOPLE[1];}
  function choose(list,exclude){const pool=list.filter(x=>(x.id||x)!==(exclude?.id||exclude));return (pool.length?pool:list)[Math.floor(Math.random()*(pool.length?pool.length:list.length))];}
  function activePattern(){return settings.mode==='third'?state.thirdPattern:settings.mode;}
  function resultKey(s,d,y,a,p,pattern){return pattern==='schedule'?`${settings.mode}|${pattern}|${p.id}|${s.id}|${d}|${y}|${a}`:`${settings.mode}|${pattern}|${p.id}|${s.id}`;}
  function renderPerson(person){el.personLabel.textContent=person.label;el.personCue.dataset.person=person.id;}

  function updateMode(){
    $$('.mode-tab').forEach(b=>b.classList.toggle('active',b.dataset.mode===settings.mode));
    if(settings.mode==='third'){
      const subjects=eligibleSubjects();
      if(!subjects.some(s=>s.id===state.subject.id))state.subject=subjects[0];
      state.person=personForSubject(state.subject);
      if(settings.thirdPattern!=='mixed')state.thirdPattern=settings.thirdPattern;
    }else state.person=PEOPLE[0];
    applyDifficulty(); renderQuestion();
  }
  function applyDifficulty(){
    $$('.level').forEach(b=>b.classList.toggle('active',+b.dataset.level===settings.level));
    el.stage.classList.toggle('challenge',settings.level===3);
    el.stage.classList.toggle('no-words',settings.level>=2||!settings.showWords);
    el.stage.classList.toggle('no-pattern',!settings.showPattern);
    document.body.classList.toggle('reduced-motion',!settings.animation);
    el.personCue.classList.toggle('hidden',settings.mode!=='third');
    el.grammarClue.classList.toggle('hidden',settings.mode!=='third'||settings.level!==1||!settings.showPattern);
  }
  function renderQuestion(){
    const s=state.subject,d=state.day,pattern=activePattern(),schedule=pattern==='schedule',p=settings.mode==='third'?personForSubject(s):PEOPLE[0],thirdPerson=p.id!=='you';
    state.person=p;
    const questionAux=thirdPerson?'does':'do',responseSubject=thirdPerson?p.question:'I',responseAux=thirdPerson?'does':'do',negativeAux=thirdPerson?'doesn’t':'don’t',likeVerb=thirdPerson?'likes':'like',haveVerb=thirdPerson?'has':'have';
    el.single.classList.toggle('hidden',schedule);el.schedule.classList.toggle('hidden',!schedule);el.schedulePrompt.classList.toggle('hidden',!schedule);
    renderPerson(p);
    mascot(el.mainMascot,s);mascot(el.scheduleMascot,s);
    el.subjectName.innerHTML=`<small>${s.char.toUpperCase()} · SUBJECT</small><strong>${s.name}</strong>`;
    el.scheduleSubject.textContent=s.name;el.scheduleDay.textContent=d;el.calendarTop.textContent=d.slice(0,3);el.calendarNum.textContent=DAY_NUM[d];
    if(pattern==='favorite'){
      el.question.innerHTML=`<b>A:</b> What’s ${p.possessiveQuestion} favorite subject?`;el.answerPrompt.innerHTML=`<b>B:</b> ${p.possessiveAnswer} favorite subject is <span class="blank">__________</span>.`;el.answerText.textContent=`${p.possessiveAnswer} favorite subject is ${s.word}.`;el.heading.textContent=`WHAT’S ${p.possessiveQuestion.toUpperCase()} FAVORITE SUBJECT?`;
    }else{
      el.question.innerHTML=`<b>A:</b> What subject ${questionAux} ${p.question} like?`;el.answerPrompt.innerHTML=`<b>B:</b> ${p.answer} ${likeVerb} <span class="blank">__________</span>.`;el.answerText.textContent=`${p.answer} ${likeVerb} ${s.word}.`;el.heading.textContent=`WHAT SUBJECT ${questionAux.toUpperCase()} ${p.question.toUpperCase()} LIKE?`;
    }
    el.resultCard.classList.toggle('no',!state.yes);el.resultCard.classList.toggle('yes',state.yes);el.resultIcon.textContent=state.yes?'✓':'×';el.resultWord.textContent=state.yes?'YES!':'NO!';
    el.altHint.classList.toggle('hidden',state.yes||!settings.fullNegative);el.altDay.textContent=state.altDay;
    el.scheduleQuestion.innerHTML=`<b>A:</b> ${questionAux[0].toUpperCase()+questionAux.slice(1)} ${p.question} have <span>${settings.level===1?s.word:'_____'}</span> class on <span>${settings.level<=2?d:'_____'}</span>?`;
    el.scheduleAnswerPrompt.innerHTML='<b>B:</b> ____________________.';
    el.scheduleAnswerText.textContent=state.yes?`Yes, ${responseSubject} ${responseAux}.`:settings.fullNegative?`No, ${responseSubject} ${negativeAux}. ${p.answer} ${haveVerb} ${s.word} class on ${state.altDay}.`:`No, ${responseSubject} ${negativeAux}.`;
    if(schedule)el.heading.textContent=settings.mode==='third'?`${questionAux.toUpperCase()} ${p.question.toUpperCase()} HAVE CLASS?`:'CLASS SCHEDULE CHALLENGE';
    if(settings.mode==='third')el.grammarClue.textContent=pattern==='like'?'DO → DOES · LIKE → LIKES':pattern==='favorite'?`YOUR → ${p.possessiveQuestion.toUpperCase()}`:'DO → DOES · HAVE → HAS';
    showAnswer(state.answer,false);
  }
  function showAnswer(show,animate=true){state.answer=show;el.answerCard.classList.toggle('hidden',!show);el.scheduleAnswerCard.classList.toggle('hidden',!show);el.answer.querySelector('b').textContent=show?'HIDE ANSWER':'SHOW ANSWER';el.answer.querySelector('span').textContent=show?'🙈':'👁';if(show&&animate)tone('reveal');}

  async function randomize(){
    if(state.rolling)return;state.rolling=true;showAnswer(false,false);clearTimer();el.stage.classList.add('rolling');tone('roll');
    const subjects=eligibleSubjects(),days=eligibleDays(),patterns=settings.mode==='third'?(settings.thirdPattern==='mixed'?THIRD_PATTERNS:[settings.thirdPattern]):[settings.mode]; let tick=0;
    const spin=setInterval(()=>{state.subject=subjects[tick%subjects.length];state.day=days[(tick*2+1)%days.length];state.person=settings.mode==='third'?personForSubject(state.subject):PEOPLE[0];mascot(el.mainMascot,state.subject);mascot(el.scheduleMascot,state.subject);el.scheduleDay.textContent=state.day;if(settings.mode==='third')renderPerson(state.person);tick++;},85);
    await wait(settings.animation?1450:160);clearInterval(spin);
    let s,d,p,pattern,yes,alt,key,tries=0;
    do {s=choose(subjects);d=choose(days);p=settings.mode==='third'?personForSubject(s):PEOPLE[0];pattern=choose(patterns);yes=settings.ynMode==='yes'?true:settings.ynMode==='no'?false:Math.random()<.5;const altPool=days.filter(x=>x!==d);alt=choose(altPool.length?altPool:DAYS.filter(x=>x!==d));key=resultKey(s,d,yes,alt,p,pattern);tries++;} while(key===state.lastKey&&tries<20);
    state={...state,subject:s,person:p,thirdPattern:pattern,day:d,yes,altDay:alt,lastKey:key,rolling:false,round:state.round+1};
    el.stage.classList.remove('rolling');renderQuestion();el.round.textContent=`ROUND ${state.round}`;tone('stop');
    const card=pattern==='schedule'?el.schedule:$('#subjectCard');card.classList.remove('bouncy');void card.offsetWidth;card.classList.add('bouncy');startTimer();
  }
  function wait(ms){return new Promise(r=>setTimeout(r,ms));}

  let audioCtx;
  function tone(type){
    if(!settings.sound)return;
    try{audioCtx ||= new (window.AudioContext||window.webkitAudioContext)();const now=audioCtx.currentTime;const notes=type==='correct'?[523,659,784]:type==='score'?[660,880]:type==='stop'?[440,660]:type==='reveal'?[520]:[230,260,290];notes.forEach((f,i)=>{const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type==='roll'?'square':'sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,now+i*.07);g.gain.exponentialRampToValueAtTime(type==='roll'?.025:.08,now+i*.07+.01);g.gain.exponentialRampToValueAtTime(.0001,now+i*.07+.12);o.connect(g).connect(audioCtx.destination);o.start(now+i*.07);o.stop(now+i*.07+.14);});}catch{}
  }
  function speak(kind){
    if(!('speechSynthesis'in window)){toast('Speech unavailable');return;}
    let text;if(kind==='answer')text=el.answerText.textContent;else if(kind==='schedule')text=el.scheduleAnswerText.textContent;else text=activePattern()==='schedule'?`${el.scheduleQuestion.textContent.replace('A:','')} ${state.answer?el.scheduleAnswerText.textContent:''}`:`${el.question.textContent.replace('A:','')} ${state.answer?el.answerText.textContent:''}`;
    speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=$('#speedBtn').textContent==='0.7×'?.7:.92;const voices=speechSynthesis.getVoices();u.voice=voices.find(v=>v.lang==='en-US'&&/Google|Microsoft|Samantha|Jenny/i.test(v.name))||voices.find(v=>v.lang==='en-US')||null;speechSynthesis.speak(u);
  }
  function toast(text){el.toast.textContent=text;el.toast.classList.remove('show');void el.toast.offsetWidth;el.toast.classList.add('show');}
  function confetti(){
    if(!settings.animation)return;const c=$('#confetti'),x=c.getContext('2d');c.width=innerWidth;c.height=innerHeight;const colors=['#ff7da0','#ffd34f','#65cba3','#6dc9ef','#9b7bd1'];let pieces=Array.from({length:85},()=>({x:innerWidth/2+(Math.random()-.5)*250,y:innerHeight*.42,vx:(Math.random()-.5)*12,vy:-Math.random()*11-4,r:Math.random()*6+3,c:choose(colors),a:Math.random()*6}));let frame=0;(function draw(){x.clearRect(0,0,c.width,c.height);pieces.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.35;p.a+=.15;x.save();x.translate(p.x,p.y);x.rotate(p.a);x.fillStyle=p.c;x.fillRect(-p.r,-p.r/2,p.r*2,p.r);x.restore()});if(frame++<90)requestAnimationFrame(draw);else x.clearRect(0,0,c.width,c.height)})();
  }
  function startTimer(){clearTimer();if(!settings.timer)return;state.timeLeft=settings.timerSeconds;el.timer.classList.remove('hidden');updateTimer();state.timerId=setInterval(()=>{state.timeLeft--;updateTimer();if(state.timeLeft<=0){clearTimer();tone('stop');toast('Time’s Up!');}},1000);}
  function updateTimer(){el.timerText.textContent=state.timeLeft;el.timerArc.style.strokeDashoffset=100-(state.timeLeft/settings.timerSeconds*100);}
  function clearTimer(){clearInterval(state.timerId);state.timerId=null;if(!settings.timer)el.timer.classList.add('hidden');}
  function fullscreen(){if(!document.fullscreenElement)document.documentElement.requestFullscreen?.();else document.exitFullscreen?.();}
  function toggleSound(){settings.sound=!settings.sound;$('#soundBtn').textContent=settings.sound?'🔊':'🔇';$('#soundToggle').checked=settings.sound;save();}

  function populateSettings(){
    $('#subjectChecks').innerHTML=SUBJECTS.map(s=>`<label><input type="checkbox" value="${s.id}" ${settings.subjects.includes(s.id)?'checked':''}> ${s.char} · ${s.word}</label>`).join('');
    $('#dayChecks').innerHTML=DAYS.map((d,i)=>`<label class="${i>4&&!settings.days.includes(d)?'weekend-option':''}"><input type="checkbox" value="${d}" ${settings.days.includes(d)?'checked':''}> ${d}</label>`).join('');
    $('#personChecks').innerHTML=PEOPLE.filter(p=>p.id!=='you').map(p=>`<label><input type="checkbox" value="${p.id}" ${settings.thirdPeople.includes(p.id)?'checked':''}> ${p.label}</label>`).join('');
    $('#weekendToggle').checked=settings.days.some(d=>['Saturday','Sunday'].includes(d));$('#thirdPattern').value=settings.thirdPattern;$('#ynMode').value=settings.ynMode;$('#fullNegative').checked=settings.fullNegative;$('#showWords').checked=settings.showWords;$('#showPattern').checked=settings.showPattern;$('#soundToggle').checked=settings.sound;$('#animationToggle').checked=settings.animation;$('#timerToggle').checked=settings.timer;$('#timerSeconds').value=settings.timerSeconds;
  }
  function saveSettings(){
    const subjects=$$('#subjectChecks input:checked').map(i=>i.value),days=$$('#dayChecks input:checked').map(i=>i.value),thirdPeople=$$('#personChecks input:checked').map(i=>i.value);
    const matchingSubjects=SUBJECTS.filter(s=>subjects.includes(s.id)&&thirdPeople.includes(s.person));
    if(!subjects.length||!days.length||!thirdPeople.length||!matchingSubjects.length){toast(!subjects.length?'Choose a subject!':!days.length?'Choose a day!':!thirdPeople.length?'Choose He or She!':'Choose a matching character!');return;}
    settings={...settings,subjects,days,thirdPeople,thirdPattern:$('#thirdPattern').value,ynMode:$('#ynMode').value,fullNegative:$('#fullNegative').checked,showWords:$('#showWords').checked,showPattern:$('#showPattern').checked,sound:$('#soundToggle').checked,animation:$('#animationToggle').checked,timer:$('#timerToggle').checked,timerSeconds:+$('#timerSeconds').value};
    if(settings.mode==='third'){
      if(!matchingSubjects.some(s=>s.id===state.subject.id))state.subject=matchingSubjects[0];
      state.person=personForSubject(state.subject);
    }
    if(settings.mode==='third'&&settings.thirdPattern!=='mixed')state.thirdPattern=settings.thirdPattern;
    $('#soundBtn').textContent=settings.sound?'🔊':'🔇';save();applyDifficulty();renderQuestion();el.modal.classList.add('hidden');startTimer();
  }

  $$('.mode-tab').forEach(b=>b.addEventListener('click',()=>{settings.mode=b.dataset.mode;save();showAnswer(false,false);updateMode();}));
  $$('.level').forEach(b=>b.addEventListener('click',()=>{settings.level=+b.dataset.level;save();applyDifficulty();renderQuestion();}));
  el.random.addEventListener('click',randomize);el.answer.addEventListener('click',()=>showAnswer(!state.answer));
  $('#soundBtn').addEventListener('click',toggleSound);$('#fullscreenBtn').addEventListener('click',fullscreen);$('#settingsFullscreen').addEventListener('click',fullscreen);
  $('#speakBtn').addEventListener('click',()=>speak('all'));$$('[data-speak]').forEach(b=>b.addEventListener('click',()=>speak(b.dataset.speak)));$('#speedBtn').addEventListener('click',e=>e.currentTarget.textContent=e.currentTarget.textContent==='1×'?'0.7×':'1×');
  $('#settingsBtn').addEventListener('click',()=>{populateSettings();el.modal.classList.remove('hidden');});$('#closeSettings').addEventListener('click',()=>el.modal.classList.add('hidden'));$('#saveSettings').addEventListener('click',saveSettings);el.modal.addEventListener('click',e=>{if(e.target===el.modal)el.modal.classList.add('hidden');});
  $('#allSubjects').addEventListener('click',()=>$$('#subjectChecks input').forEach(i=>i.checked=true));$('#weekendToggle').addEventListener('change',e=>$$('#dayChecks input').filter(i=>['Saturday','Sunday'].includes(i.value)).forEach(i=>i.checked=e.target.checked));
  $('#homeBtn').addEventListener('click',()=>{settings.mode='favorite';settings.level=1;save();updateMode();});
  document.addEventListener('keydown',e=>{if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;if(el.modal&&!el.modal.classList.contains('hidden')&&e.key!=='Escape')return;const k=e.key.toLowerCase();if(e.code==='Space'){e.preventDefault();randomize();}else if(e.key==='Enter'){e.preventDefault();showAnswer(!state.answer);}else if(k==='f')fullscreen();else if(k==='m')toggleSound();else if(e.key==='Escape')el.modal.classList.add('hidden');});
  window.addEventListener('beforeunload',save);

  updateMode();$('#soundBtn').textContent=settings.sound?'🔊':'🔇';el.timer.classList.toggle('hidden',!settings.timer);renderQuestion();
})();

