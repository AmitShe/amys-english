(() => {
'use strict';
const $=s=>document.querySelector(s);
const app=$('#app'), popup=$('#popup');
const {topics,names,prizeNames,flights,translateMood}=lessons;
const path=file=>window.bundle?.[file] || file;
const icon=id=>`<svg focusable="false" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const art=(filename,cls='',alt='')=>`<img draggable="false" class="${cls}" src="${path('assets/'+filename+'.webp')}" alt="${alt}">`;
const badge=(id,cls='')=>art('badges/'+id,cls);
const pic=(id,cls='')=>art('pics/'+id,cls,names[id]);
const sticker=(index,cls='')=>art('prizes/'+index,cls,prizeNames[index]);
const eng=(text,cls='')=>`<bdi class="${cls}" lang="en" dir="ltr">${text}</bdi>`;
const circle=(act,glyph,label,cls='')=>`<button data-act="${act}" class="round ${cls}" aria-label="${label}" title="${label}">${icon(glyph)}</button>`;
const loud=()=>circle('sound',state.sound?'sound':'mute',state.sound?'השתקה':'הפעלת צליל','sound');
const storageKey='amy-flight-1';
const defaults={sound:true,slow:false,auto:true,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,done:topics.map(()=>0),resume:{},last:-1,positions:{},tried:0};
let state={...defaults};
try {
  const stored=JSON.parse(localStorage.getItem(storageKey));
  if(stored && Array.isArray(stored.done) && stored.done.length===topics.length) state={...defaults,...stored};
} catch {}
let persistent=true;
function save(){
  try{ localStorage.setItem(storageKey,JSON.stringify(state)) }
  catch{ persistent=false }
}
const stars=()=>state.done.reduce((s,n)=>s+Math.min(n,3),0);
function setMotion(){document.body.classList.toggle('still',!state.motion)}
setMotion();
let current=null;
let review=[];
const rnd=(low,high)=>low+Math.random()*(high-low);
const shuffle=a=>{
  const b=[...a];
  for(let i=b.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [b[j],b[i]]=[b[i],b[j]];
  }
  return b;
};
const audio=new Audio();
audio.preload='auto';
let utterance=0;
function clearFocus(){
  document.querySelectorAll('.talking').forEach(b=>b.classList.remove('talking'));
}
function stopVoice(){
  utterance++;
  audio.onended=null;
  audio.onerror=null;
  audio.pause();
  clearFocus();
}
// Reuse a single player for iOS. Each new tap cancels every remaining cue.
function speak(cues,manual=false){
  stopVoice();
  if(!manual&&(!state.sound||!state.auto))return;
  const playable=cues.filter(c=>c&&window.clips[c.key]);
  if(!playable.length)return;
  if(manual&&!state.sound){state.sound=true;save();refreshSound()}
  const ticket=utterance;
  function playCue(){
    if(ticket!==utterance)return;
    clearFocus();
    const cue=playable.shift();
    if(!cue)return;
    const button=cue.node || $('.listen');
    button?.classList.add('talking');
    audio.src=path(window.clips[cue.key]);
    audio.playbackRate=state.slow ? .92 : 1;
    const skip=()=>{
      if(ticket!==utterance)return;
      audio.onended=audio.onerror=null;
      clearFocus();
      if(playable.length)setTimeout(playCue,100);
    };
    audio.onended=audio.onerror=skip;
    audio.play().catch(()=>{if(audio.onerror===skip)skip()});
  }
  playCue();
}
function say(line,manual=false,node=null){speak([{key:line,node}],manual)}
function refreshSound(){if($('.sound'))$('.sound').outerHTML=loud()}
function toggleSound(){
  state.sound=!state.sound;
  save();refreshSound();
  if(state.sound&&current)repeat(true);
  else stopVoice();
}
function repeat(manual=false){
  const t=current;
  if(!t)return;
  if(t.preview==='quantity'){
    speak([quantityCue(0),quantityCue(1)],manual);
  }else say(t.clip,manual);
}
function sparkles(){
  $('#glints').innerHTML=Array.from({length:23},()=>`<i style="left:${rnd(2,98)}%;top:${rnd(9,87)}%;--s:${rnd(5,19)}px;--delay:${rnd(-6,0)}s"></i>`).join('');
}
function burst(big=false){
  if(!state.motion)return;
  const fx=$('#effects');
  const colors=['#ff5da1','#ffe548','#52e5ad','#14cef5','#bb7cff','#fff'];
  for(let i=0;i<(big?70:18);i++){
    const dot=document.createElement('i');
    const angle=rnd(0,Math.PI*2), size=rnd(110,big?500:250);
    const x=Math.cos(angle)*size, y=Math.sin(angle)*size;
    dot.style.background=colors[i%colors.length];
    dot.style.left=big?rnd(2,98)+'%':'50%';
    dot.style.top=big?'-3%':'47%';
    fx.appendChild(dot);
    dot.animate([{opacity:1,transform:'scale(.4)'},{opacity:1,offset:.65},{opacity:0,transform:`translate(${big?x/3:x}px,${big?'107vh':y+'px'}) rotate(${rnd(150,720)}deg) scale(1.3)`}],
       {duration:big?rnd(900,1850):rnd(550,900),delay:rnd(0,big?600:100),fill:'both',easing:'ease-out'}).onfinish=()=>dot.remove();
  }
}
function setPage(view,html){
  document.body.dataset.view=view;
  app.innerHTML=html;
  window.scrollTo(0,0);
}
function home(){
  stopVoice();current=null;guided=null;
  const count=stars();
  const tiles=[5,0,1,2,3,4].map(i=>{const {id,title}=topics[i];return `<button data-act="topic" data-k="${i}" class="topic ${id}" aria-label="${title}, ${Math.min(3,state.done[i])} מתוך 3 כוכבים">
      ${badge(id,'topic-art')}<strong>${title}</strong>
      <span class="rating">${[0,1,2].map(n=>n<state.done[i]?badge('star'):icon('star')).join('')}</span>
    </button>`}).join('');
  const resume=state.last>=0&&state.resume[state.last];
  setPage('home',`<header class="top">
      <div class="cluster"><button data-act="album" class="score" aria-label="אספת ${count} כוכבים. פתיחת האלבום">${badge('star')}<span>${count}</span></button>
        <button data-act="album" class="round album" title="האלבום שלי" aria-label="האלבום שלי">${badge('book')}</button></div>
      <div class="cluster">${loud()}${circle('settings','gear','הגדרות ומידע להורים')}</div>
    </header>
    <div class="landing">
      <section class="stage">
        <h1>${art('logo','','Amy’s English')}</h1>
        ${art('pilot','pilot')}
        <button class="primary fly" data-act="play">${icon('go')}<span>${resume?'ממשיכות':'בואי נשחק!'}</span></button>
      </section>
      <nav class="topics" aria-label="בחירת משחק">${tiles}</nav>
    </div>`);
}
function recommended(){
  if(state.last>=0&&state.resume[state.last])return state.last;
  const order=[5,1,0,5,3,2,4,5,0,1,3,4,0,2,1,3,4,2];
  const played=topics.map(()=>0);
  for(const i of order)if(++played[i]>state.done[i])return i;
  return (state.last+1)%topics.length;
}
function start(k){
  guided=null;
  const topic=topics[k], round=state.done[k]%3;
  current={k,topic,round,index:state.resume[k]?.index??0,questions:flights[topic.id][round]};
  review=state.resume[k]?.review||[];
  state.last=k;
  beginTask(true);
}
function flightBar(){
  const {topic,index,solved,free,questions}=current;
  const n=index+(solved?1:0);
  const progress=free?'<bdi>A – Z</bdi>':questions.map((_,i)=>n>i?badge('star'):`<i class="${i===n?'here':''}">${i+1}</i>`).join('');
  return `<header class="top">
    ${circle('home','house','חזרה הביתה')}
    <div class="trail" aria-label="${free?'כל האותיות':topic.title+', משימה '+(index+1)+' מתוך '+questions.length}">
      <div class="trail-title">${badge(topic.id)}${topic.title}</div>
      <div class="${free?'free-path':'pathway'}">${progress}</div>
    </div>
    ${loud()}
  </header>`;
}
function listenBtn(label='להאזנה חוזרת'){
  return `<button class="listen" data-act="listen" title="${label}" aria-label="${label}">${icon('sound')}</button>`;
}
function model(text,markup=text){
  return `<div class="model">${window.clips[text]?listenBtn():''}${eng(markup,'line')}</div>`;
}
function group(id,n=1){
  return `<div class="pictures n${n}">${pic(id).repeat(n)}</div>`;
}
function taskBoard(view,kind='task-'+current.q.kind){
  setPage('flight',`${flightBar()}
    <div class="flight">
      <section class="panel ${kind}" aria-live="polite">${view}</section>
    </div>`);
}
function options(body,cls=''){
  return `<div class="choices ${cls}">${current.choices.map((v,i)=>
    `<button class="option" data-act="option" data-k="${i}">${body(v)}</button>`).join('')}</div>`;
}
const goButton=(act,label)=>`<button class="primary" data-act="${act}">${icon('go')}<span>${label}</span></button>`;
const atlasButton=()=>`<button class="ask atlas-btn" data-act="atlas">${badge('abc')}כל האותיות</button>`;
const symbol=(c,cls='')=>eng(c,'glyph '+cls+(c==='I'?' serif':''));
const printWord=q=>q.id==='yoyo'?'yo-yo':q.id;
// Both cases share a baseline and em size. A touch colours the form, even if
// the child cannot follow the stroke exactly. Keyboard activation fills it too.
function preparePainting(){
  document.querySelectorAll('button.pair-card').forEach(card=>{
    const canvas=card.querySelector('canvas'), c=canvas.getContext('2d');
    const ch=card.dataset.letter, ink=ch===ch.toUpperCase()?'#6034cf':'#e42f7c';
    const width=canvas.width;
    c.font='800 235px '+(ch==='I'?'Georgia,serif':'Rubik,Arial,sans-serif');
    c.textAlign='center';
    c.textBaseline='alphabetic';
    c.fillStyle=ch===ch.toUpperCase()?'#dbcaff':'#ffd1e5';
    c.fillText(ch,width/2,207);
    c.lineWidth=3;c.strokeStyle=ink;
    c.strokeText(ch,width/2,207);
    c.globalCompositeOperation='source-atop';
    c.fillStyle=c.strokeStyle=ink;
    const fill=()=>{
      c.fillRect(0,0,width,canvas.height);
      card.classList.add('colored');
    };
    card.addEventListener('pointerup',e=>{if(e.isPrimary)fill()});
    card.addEventListener('click',fill);
    let stroke=null;
    const draw=e=>{
      const r=canvas.getBoundingClientRect();
      const x=(e.clientX-r.left)*width/r.width;
      const y=(e.clientY-r.top)*canvas.height/r.height;
      c.beginPath();
      if(stroke)c.moveTo(stroke.x,stroke.y);
      else c.moveTo(x,y);
      c.lineTo(x+.01,y);
      c.lineWidth=55;c.lineCap='round';c.stroke();
      stroke={x,y};
    };
    card.addEventListener('pointerdown',e=>{
      if(!e.isPrimary)return;
      card.setPointerCapture(e.pointerId);
      draw(e);
    });
    card.addEventListener('pointermove',e=>{if(stroke&&e.isPrimary)draw(e)});
    card.addEventListener('lostpointercapture',()=>{stroke=null});
  });
}
function pairMarkup(q,interactive){
  const tag=interactive?'button':'div';
  return `<div class="twins" dir="ltr">${[q.upper,q.lower].map((ch,i)=>
    `<${tag} class="pair-card ${i?'small':'big'}" data-letter="${ch}" aria-label="${ch} ${i?'קטנה':'גדולה'}">
      ${interactive?'<canvas width="265" height="270" aria-hidden="true"></canvas>':symbol(ch)}
      <span dir="rtl">${i?'קטנה':'גדולה'}</span>
      ${interactive?badge('star','paint-star')+icon('crayon'):''}
    </${tag}>`).join('')}<i>${icon('heart')}</i></div>`;
}
function learnLetter(){
  const t=current,q=t.q;
  t.preview='letters';
  const nav=t.free?`<div class="browse" dir="ltr">
    ${circle('previousLetter','arrow','לאות הקודמת')}
    ${atlasButton()}
    ${circle('nextLetter','arrow','לאות הבאה','rightward')}
    </div>`:atlasButton();
  taskBoard(`<h2>צבעי את שתי הצורות</h2>
    <div class="letter-example">${pic(q.id)}${eng('<mark>'+q.lower+'</mark>'+printWord(q).slice(1))}</div>
    ${pairMarkup(q,true)}
    ${goButton('try','בואי ננסה')}
    ${nav}`,'lesson alphabet');
  preparePainting();
  repeat();
}
// The library is independent of the three guided flights and their sticker progress.
let guided=null;
function atlas(){
  stopVoice();
  if(!current.free)guided=current;
  current={free:true,topic:topics[5],index:0,questions:[],preview:'library'};
  taskBoard(`<h2>בחרי אות</h2>
    <div class="letter-grid" dir="ltr">${lessons.letterWords.map((id,i)=>{
      const ch=id[0];
      return `<button data-act="study" data-k="${i}">${symbol(ch.toUpperCase())}${symbol(ch)}</button>`;
    }).join('')}</div>
    <button class="ask" data-act="guided">${icon('arrow')}בחזרה למשחק</button>`,'lesson library');
}
function study(i,rev=false){
  const q=lessons.match((i+26)%26,rev);
  current={free:true,topic:topics[5],index:0,questions:[q],q,clip:q.line,choices:shuffle(q.options),miss:0};
  learnLetter();
}
function quantityCue(i){
  const {examples}=current;
  return {key:examples[i].line,node:$('.example-tile[data-k="'+i+'"]')};
}
function dots(n){return `<span class="dots" aria-hidden="true">${'<i></i>'.repeat(n)}</span>`}
function learnQuantity(){
  const t=current;
  t.preview='quantity';
  t.examples=t.questions.filter(x=>x.id===t.q.id).sort((a,b)=>a.n-b.n);
  taskBoard(`<h2>אחד או כמה?</h2>
    <div class="examples" dir="ltr">${t.examples.map((q,i)=>
      `<button class="example-tile" data-act="voiceGroup" data-k="${i}" dir="rtl">
        <span class="demo-label">${icon('sound')}${lessons.countName(q.id,q.n)}</span>
        ${group(q.id,q.n)}
        ${eng('<strong>'+q.n+'</strong>'+dots(q.n),'verb')}
      </button>`).join('')}</div>
    ${goButton('try','בואי ננסה')}`,'lesson quantities');
  repeat();
}
function beginTask(resuming=false){
  const t=current;
  const q=t.q=t.questions[t.index];
  Object.assign(t,{clip:q.line,solved:false,miss:0,answer:null,assisted:false,hidden:false});
  state.resume[t.k]={index:t.index,review};
  save();
  if(q.kind==='match')return learnLetter();
  if(q.kind==='quantity'&&(resuming||t.index%2===0))return learnQuantity();
  ask();
}
function ask(){
  const t=current,q=t.q;
  t.preview=null;
  t.choices=shuffle(q.options);
  const prompt=`<h2>${q.title}</h2>`;
  const tips=`<div class="hints"><button class="tip" data-act="hint">${icon('tip')}רמז</button><p role="status"></p></div>`;
  const listen=`<div class="hear">${listenBtn()}<span class="wave" aria-hidden="true">${'<i></i>'.repeat(9)}</span></div>`;
  let content='';
  switch(q.kind){
    case 'listen':
    case 'compare':
      content=listen+options(v=>{
        if(q.kind==='compare')return q.id?pic(q.id,'size'+v):eng(v,'number');
        return pic(v);
      },'images count'+t.choices.length)+tips;
      break;
    case 'quantity':
      content=`<div class="hear count-hear">${listenBtn()}<span class="quantity-key">${q.n}${dots(q.n)}</span></div>`
        +options(n=>group(q.id,n),'images count2 groups')
        +`<div class="help-row">${tips}<button class="ask" data-act="demo">${icon('sound')}דוגמה</button></div>`;
      break;
    case 'match':{
      const findUpper=q.correct===q.upper;
      const missing='<span class="missing">?</span>';
      const given=symbol(q.prompt);
      content=`<div class="pair-prompt">${pic(q.id)}
        <div dir="ltr">${findUpper?missing+given:given+missing}</div></div>`
        +options(v=>symbol(v),'letters')+`<div class="help-row">${tips}
        <button class="ask" data-act="demo">${badge('abc')}נלמד שוב</button></div>`;
      break;
    }
    case 'feel':
    case 'favorite':
      content=(q.kind==='feel'?listen:`<span class="like-heart">${icon('heart')}</span>`)+options(v=>pic(v),'emotions');
      break;
  }
  taskBoard(prompt+content);
  if(!state.sound&&['listen','compare'].includes(q.kind))hint();
  else repeat();
}
function choose(i){
  const t=current;
  if(!t||t.solved||t.preview)return;
  const q=t.q,v=t.choices[i];
  if(q.kind==='feel')t.answer={id:v,line:"I'm "+v+'.',translation:translateMood(v)};
  else if(q.kind==='favorite')t.answer=lessons.hobby(v);
  else if(v!==q.correct){
    t.miss++;
    const el=$(`.option[data-k="${i}"]`);
    if(state.motion)el.animate([{transform:'translateX(0)'},{transform:'translateX(-7px)'},{transform:'translateX(6px)'},{transform:'translateX(0)'}],{duration:320});
    el.classList.add('retry');
    setTimeout(()=>el.classList.remove('retry'),480);
    hint();
    return;
  }
  solved();
}
function hint(){
  const t=current, q=t.q;
  t.assisted=true;
  const correct=$(`.option[data-k="${t.choices.indexOf(q.correct)}"]`);
  correct.classList.add('guide');
  if(q.kind==='match'){
    $('.missing').innerHTML=symbol(q.correct);
  }else if(q.kind==='quantity'){
    correct.querySelectorAll('img').forEach((img,i)=>img.style.animationDelay=(i*.25)+'s');
  }else $('.hints p').textContent=q.tip;
  repeat(state.sound);
}
function solved(){
  const t=current,q=t.q;
  t.solved=true;
  const result=t.answer||q;
  t.clip=result.line;
  const title=t.answer?'איזה יופי!':['נהדר, איימי!','כל הכבוד!','איזה יופי!','הצלחת!'][t.index];
  const nextButton=goButton('next',t.index===3?'לסיום':'קדימה');
  if(q.kind==='match'){
    taskBoard(`<h2>${title}</h2>
      <div class="letter-example">${pic(q.id)}${eng('<mark>'+q.lower+'</mark>'+printWord(q).slice(1))}</div>
      ${pairMarkup(q,false)}
      <div class="follow">${(t.free?goButton('nextLetter','האות הבאה'):nextButton)+atlasButton()}</div>
      ${t.free?'<button class="ask" data-act="otherCase">הפוך '+icon('arrow')+'</button>':''}`,'result alphabet');
  }else{
    let display=result.id?group(result.id,result.n):'';
    if(q.kind==='compare')display='<div class="comparison">'+t.choices.map(v=>'<span class="'+(v===q.correct?'chosen':'')+'">'+(q.id?pic(q.id,'size'+v):eng(v,'number'))+'</span>').join('')+'</div>';
    let words=result.line;
    if(q.kind==='quantity'){
      const suffix=q.n>1?'<mark>s</mark>':'';
      words='The '+q.id+suffix+' <mark>'+q.verb+'</mark> '+q.line.split(' ').at(-1);
    }
    t.words=words;
    taskBoard(`<h2>${title}</h2>
      <div class="showcase">${display}</div>
      ${model(result.line,words)}
      <p class="translation">${result.translation}</p>
      <p class="turn">עכשיו תורך להגיד בקול</p>
      <div class="follow">${nextButton}<button class="ask" data-act="hide">${icon('eye')}אנסה לבד</button></div>`,'result');
  }
  repeat();
  burst();
}
function hideModel(){
  const t=current;
  t.hidden=!t.hidden;
  $('.line').innerHTML=t.hidden?'• • •':t.words;
  $('.translation').style.visibility=t.hidden?'hidden':'visible';
  $('[data-act=hide]').innerHTML=icon('eye')+(t.hidden?'הראי לי':'אנסה לבד');
  if(t.hidden)stopVoice();
}
function next(){
  if(!current?.solved)return;
  stopVoice();
  const t=current;
  state.tried++;
  if(t.assisted)review.push(t.q.line);
  if(++t.index<4){beginTask();return}
  delete state.resume[t.k];
  const first=state.done[t.k]++<3;
  const id=t.k*3+t.round;
  current=null;
  save();
  const all=stars()===18&&first;
  setPage('win',`<header class="top">${circle('home','house','חזרה הביתה')}${loud()}</header>
    <div class="flight">
    <section class="panel win">
      <h2>${all?'אספת את כל המדבקות!':first?'מדבקה חדשה!':'טיסה נהדרת!'}</h2>
      <div class="prize">${sticker(id)}${badge('star','little-star')}</div>
      <p class="won">${first?'המדבקה שלך':'פגשת שוב את המדבקה שלך'} · ${prizeNames[id]}</p>
      <button class="open-book" data-act="album">${badge('book')}האלבום שלי <bdi>${stars()} / 18</bdi></button>
      <button class="bonus-link" data-act="bonus">${art('pilot')}טיסת בונוס${icon('arrow')}</button>
      <div class="follow"><button class="primary" data-act="play">${icon('arrow')}<span>עוד משחק</span></button>
        <button class="ask" data-act="home">${icon('house')}הביתה</button></div>
    </section></div>`);
  burst(true);
}

// The bonus round reuses familiar spoken models without showing their spelling first.
function bonus(){
  const k=state.last, topic=topics[k].id;
  const batch=(state.done[k]-1)%3;
  let bank=flights[topic][batch];

  const available=bank.filter(q=>q.kind==='match'||(window.clips[q.line]&&q.kind!=='feel'));
  // Revisit models that needed a hint first. Avoid repeating the same line twice.
  const pool=shuffle(available).sort((a,b)=>Number(review.includes(b.line))-Number(review.includes(a.line)));
  const questions=pool.filter((q,i)=>pool.findIndex(v=>v.line===q.line&&v.id===q.id)===i);
  for(const q of pool)if(questions.length<3&&!questions.includes(q))questions.push(q);
  questions.length=3;
  current={bonus:true,topic:{id:'star',title:'טיסת בונוס'},questions,index:0};
  showSky();
}
function showSky(){
  const t=current,q=t.q=t.questions[t.index];
  t.clip=q.line;t.solved=false;t.miss=0;
  if(q.kind==='match'){
    t.target=q.correct;
    t.choices=shuffle(q.options);
  }else if(q.verb){
    t.target=q.n;
    t.choices=shuffle(q.options);
  }else if(q.kind==='compare'){
    t.target=q.correct;
    t.choices=shuffle(q.options);
  }else{
    t.target=q.id;
    const others=q.options||['apple','lemon','dog','pig','cat','horse'];
    t.choices=shuffle([q.id,...shuffle(others.filter(x=>x!==q.id)).slice(0,2)]);
  }
  const orb=v=>{
    if(q.kind==='compare')return q.id?pic(q.id,'size'+v):eng(v,'number');
    if(q.verb)return group(q.id,v);
    if(q.kind==='match')return symbol(v);
    return pic(v);
  };
  const radio=q.kind==='match'?`${pic(q.id,'bonus-pic')}<span class="signal">${symbol(q.prompt)}</span>`: `${listenBtn()}<div class="signal" aria-live="polite">${q.kind==='quantity'?q.title:q.kind==='compare'&&!q.id?'הקשיבי ובחרי מספר':'הקשיבי ובחרי תמונה'}</div>`;
  setPage('bonus',flightBar()+`<section class="sky">
    <div class="radio">${radio}
      <button aria-label="רמז" class="tip" data-act="reveal">${icon('tip')}</button></div>
    <div class="orbs">${t.choices.map((v,i)=>`<button class="orb" data-act="catch" data-k="${i}">${orb(v)}</button>`).join('')}</div>
    <div class="runway">${art('pilot','aviator')}<button class="primary" data-act="advance" hidden>${icon('arrow')}<span>${t.index===2?'לגביע':'הבא'}</span></button></div>
    </section>`);
  if(!state.sound&&q.kind!=='match')reveal();
  say(t.clip);
}
function reveal(){
  const q=current.q;
  $('.signal').innerHTML=q.kind==='match'?eng(q.upper+' '+q.lower):eng(current.clip);
  if(!current.solved)document.querySelectorAll('.orb')[current.choices.indexOf(current.target)].classList.add('target');
}
function catchOrb(b){
  const t=current;
  if(t.solved)return;
  if(t.choices[b.dataset.k]!==t.target){
    if(state.motion)b.animate([{transform:'rotate(-7deg)'},{transform:'rotate(7deg)'},{transform:'none'}],{duration:300});
    reveal();
    if(++t.miss>=2)document.querySelectorAll('.orb')[t.choices.indexOf(t.target)].classList.add('target');
    say(t.clip);
    return;
  }
  t.solved=true;
  reveal();
  const plane=$('.aviator'), r=plane.getBoundingClientRect(), goal=b.getBoundingClientRect();
  const dx=goal.left+goal.width/2-r.left-r.width/2,dy=goal.top+goal.height/2-r.top-r.height/2;
  $('header.top').outerHTML=flightBar();
  for(const orb of document.querySelectorAll('.orb')){
    orb.disabled=true;
    orb.classList.add(orb===b?'target':'faded');
  }
  if(state.motion){
    plane.animate([{transform:'none'},{transform:`translate(${dx*.95}px,${dy*.84}px) rotate(${dx/15}deg) scale(.64)`,offset:.55},{transform:'none'}],{duration:790,easing:'ease-in-out'});
  }
  burst();
  say(t.clip);
  setTimeout(()=>{
    if(plane.isConnected)$('[data-act=advance]').hidden=false;
  },state.motion?730:0);
}
function advance(){
  stopVoice();
  if(++current.index<3){showSky();return}
  current=null;
  setPage('win',`<header class="top">${circle('home','house','חזרה הביתה')}${loud()}</header>
    <div class="flight"><section class="panel win">
    <h2>אלופת הטיסה!</h2>
    <div class="prize">${art('prizes/19','','גביע זהב')}</div>
    <p class="won">אספת שלושה כוכבים!</p>
    <div class="follow"><button class="primary" data-act="play">${icon('arrow')}<span>עוד משחק</span></button>
    <button class="ask" data-act="home">${icon('house')}הביתה</button></div></section></div>`);
  burst(true);
}

function modal(title,content,cls){
  popup.className=cls;
  popup.innerHTML=`<div class="sheet">${circle('close','close','סגירה','dismiss')}
      <h2 id="dialogTitle">${title}</h2>${content}</div>`;
  if(!popup.open)popup.showModal();
}
function settings(){
  const setting=(key,label)=>`<label class="setting">${label}<input type="checkbox" data-pref="${key}" ${state[key]?'checked':''}></label>`;
  modal('הגדרות',`
    ${setting('auto','השמעה אוטומטית')}
    ${setting('slow','דיבור איטי')}
    ${setting('motion','תנועה ונצנצים')}
    <div class="note">
      <h3>להורים</h3>
      <p>נוגעים בשתי הצורות של האות כדי לצבוע אותן. לוחצים על הכפתור הצהוב כדי למצוא את הזוג. ב״כל האותיות״ אפשר לחקור גם את האותיות שעדיין לא נלמדו.</p>
      <p>אין הקלטה או בדיקה של הדיבור. הכוכבים מסמנים סיום סבב. תרגול האותיות חזותי. במשחקי ההאזנה אפשר להפעיל שוב את ההקלטה בלחיצה על הרמקול.</p>
      <p>${persistent?'ההתקדמות נשמרת בדפדפן הזה.':'השמירה אינה זמינה כאן. ההתקדמות תישמר רק עד סגירת המשחק.'}</p>
      <strong>משימות שהושלמו · ${state.tried}</strong>
    </div>`,'settings');
}
popup.addEventListener('change',e=>{
  const key=e.target.dataset.pref;
  if(!['auto','motion','slow'].includes(key))return;
  state[key]=e.target.checked;
  setMotion();save();
});
const earned=id=>id%3<state.done[Math.floor(id/3)];
const defaultPoint=i=>[.11+(i%6)*.156,.2+Math.floor(i/6)*.3];
function album(){
  const shelf=prizeNames.map((name,i)=>{
    const unlocked=earned(i), k=Math.floor(i/3);
    const label=unlocked?name:topics[k].title+' · טיסה '+(i%3+1);
    return `<button class="stamp ${unlocked?'ready':'locked'}" data-act="${unlocked?'stamp':'unlock'}" data-k="${i}" title="${label}" aria-label="${label}">
      ${unlocked?sticker(i):icon('star')}</button>`;
  }).join('');
  modal('אי המדבקות שלי',`<div class="scape"></div>
    <p class="caption" role="status">${stars()?'בחרי מדבקה וגררי אותה לאן שתרצי.':'בחרי כוכב וצאי לטיסה כדי לקבל מדבקה.'}</p>
    <div class="shelf">${shelf}</div>
    <div class="tally">${badge('star')}<bdi>${stars()} / 18</bdi></div>`,'album-dialog');
  refreshScape();
}
function refreshScape(){
  const board=$('.scape');
  board.innerHTML=prizeNames.map((name,i)=>{
    if(!earned(i))return '';
    const p=state.positions[i];
    const stamp=$(`.stamp[data-k="${i}"]`);
    stamp.classList.toggle('placed',!!p);
    stamp.setAttribute('aria-pressed',!!p);
    return p?`<button class="on-map" style="left:${p[0]*100}%;top:${p[1]*100}%" data-k="${i}" aria-label="${name}">${sticker(i)}</button>`:'';
  }).join('');
}
function place(i){
  if(state.positions[i]){
    delete state.positions[i];
  }else{
    state.positions[i]=defaultPoint(i);
    $('.caption').textContent='אפשר לגרור את המדבקה באי או ללחוץ שוב כדי להחזיר אותה.';
  }
  save();refreshScape();
}
function unlock(i){
  const k=Math.floor(i/3);
  $('.caption').innerHTML=`מדבקה מסבב ${i%3+1} במשחק ${topics[k].title} <button data-act="launch" data-k="${k}">למשחק ${icon('arrow')}</button>`;
}
let grab=null;
function positionStamp(b,x,y){
  const lim=(n,min,max)=>Math.max(min,Math.min(n,max));
  const pos=[lim(x,.067,.933),lim(y,.14,.86)];
  b.style.left=pos[0]*100+'%';b.style.top=pos[1]*100+'%';
  state.positions[b.dataset.k]=pos;
}
popup.addEventListener('pointerdown',e=>{
  const b=e.target.closest('.on-map');
  if(!b||grab)return;
  b.setPointerCapture(e.pointerId);
  b.classList.add('held');
  const image=b.getBoundingClientRect();
  grab={b,id:e.pointerId,dx:e.clientX-image.left-image.width/2,dy:e.clientY-image.top-image.height/2,rect:$('.scape').getBoundingClientRect()};
});
popup.addEventListener('pointermove',e=>{
  if(!grab||grab.id!==e.pointerId)return;
  const {b,rect,dx,dy}=grab;
  positionStamp(b,(e.clientX-rect.left-dx)/rect.width,(e.clientY-rect.top-dy)/rect.height);
});
popup.addEventListener('lostpointercapture',e=>{
  if(grab?.id===e.pointerId){grab.b.classList.remove('held');save();grab=null}
});
popup.addEventListener('keydown',e=>{
  const b=e.target.closest('.on-map');
  if(!b||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();
  const [x,y]=state.positions[b.dataset.k];
  positionStamp(b,x+(e.key==='ArrowRight'?.04:e.key==='ArrowLeft'?-.04:0),y+(e.key==='ArrowUp'?-.06:e.key==='ArrowDown'?.06:0));save();
});
popup.addEventListener('close',()=>{grab=null});
document.addEventListener('click',event=>{
  const b=event.target.closest('button[data-act]');
  if(!b||b.disabled)return;
  const action=b.dataset.act;
  switch(action){
    case 'play': start(recommended());break;
    case 'topic': start(+b.dataset.k);break;
    case 'home': home();break;
    case 'sound': toggleSound();if($('.signal')&&!state.sound)reveal();break;
    case 'album': album();break;
    case 'settings': settings();break;
    case 'stamp': place(+b.dataset.k);break;
    case 'unlock': unlock(+b.dataset.k);break;
    case 'launch': popup.close();start(+b.dataset.k);break;
    case 'close': popup.close();break;
    case 'listen': repeat(true);break;
    case 'try': ask();break;
    case 'atlas': atlas();break;
    case 'study': study(+b.dataset.k);break;
    case 'guided': current=guided;guided=null;beginTask(true);break;
    case 'previousLetter': study(current.q.index-1);break;
    case 'nextLetter': study(current.q.index+1);break;
    case 'otherCase': study(current.q.index,current.q.prompt===current.q.upper);break;
    case 'voiceGroup': speak([quantityCue(+b.dataset.k)],true);break;
    case 'demo': current.q.kind==='match'?learnLetter():learnQuantity();break;
    case 'option': choose(+b.dataset.k);break;
    case 'hint': hint();break;
    case 'bonus': bonus();break;
    case 'catch': catchOrb(b);break;
    case 'advance': advance();break;
    case 'reveal': reveal();break;
    case 'next': next();break;
    case 'hide': hideModel();break;
  }
});
popup.addEventListener('click',e=>{if(e.target===popup)popup.close()});
sparkles();
home();
})();
