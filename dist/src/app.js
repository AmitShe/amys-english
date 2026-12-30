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
function stopVoice(){
  audio.pause();
  document.querySelectorAll('.talking').forEach(b=>b.classList.remove('talking'));
}
audio.onended=stopVoice;
function say(line,manual=false){
  stopVoice();
  const file=window.clips[line];
  if(!file||(!manual&&(!state.sound||!state.auto)))return;
  if(manual&&!state.sound){state.sound=true;save();refreshSound()}
  const btn=$('.listen');
  btn?.classList.add('talking');
  audio.src=path(file);
  audio.playbackRate=state.slow?0.8:1;
  audio.play().catch(()=>btn?.classList.remove('talking'));
}
function refreshSound(){if($('.sound'))$('.sound').outerHTML=loud()}
const toggleSound=()=>{
  state.sound=!state.sound;
  save();refreshSound();
  if(state.sound)say(current?.clip,true);
  else stopVoice();
};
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
  stopVoice();current=null;
  const count=stars();
  const tiles=topics.map(({id,title},i)=>`<button data-act="topic" data-k="${i}" class="topic ${id}" aria-label="${title}, ${Math.min(3,state.done[i])} מתוך 3 כוכבים">
      ${badge(id,'topic-art')}<strong>${title}</strong>
      <span class="rating">${[0,1,2].map(n=>n<state.done[i]?badge('star'):icon('star')).join('')}</span>
    </button>`).join('');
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
  // Revisit subject agreement between topics instead of chaining the same lesson.
  const order=[0,1,0,2,3,4,0,5,1,4,3,5,2,1,3,4,5,2];
  const played=topics.map(()=>0);
  for(const i of order)if(++played[i]>state.done[i])return i;
  return (state.last+1)%topics.length;
}
function start(k){
  const topic=topics[k], round=state.done[k]%3;
  current={k,topic,round,index:state.resume[k]?.index??0,questions:flights[topic.id][round]};
  review=state.resume[k]?.review||[];
  state.last=k;
  beginTask();
}
function flightBar(){
  const {topic,index,solved}=current;
  const n=index+(solved?1:0);
  return `<header class="top">
    ${circle('home','house','חזרה הביתה')}
    <div class="trail" aria-label="${topic.title}, משימה ${index+1} מתוך ${current.questions.length}">
      <div class="trail-title">${badge(topic.id)}${topic.title}</div>
      <div class="pathway">${current.questions.map((_,i)=>n>i?badge('star'):`<i class="${i===n?'here':''}">${i+1}</i>`).join('')}</div>
    </div>
    ${loud()}
  </header>`;
}
function listenBtn(label='להאזנה חוזרת'){
  return `<button class="listen" data-act="listen" title="${label}" aria-label="${label}">${icon('sound')}</button>`;
}
function model(text,showAudio=true,markup=text){
  return `<div class="model">${showAudio&&window.clips[text]?listenBtn():''}${eng(markup,'line')}</div>`;
}
function group(id,n=1){
  return `<div class="pictures n${n}">${pic(id).repeat(n)}</div>`;
}
function taskBoard(view){
  setPage('flight',`${flightBar()}
    <div class="flight">
      <section class="panel ${current.solved?'result':'task-'+current.q.kind}" aria-live="polite">${view}</section>
    </div>`);
}
function options(body,cls=''){
  const {choices}=current;
  return `<div class="choices ${cls}">${choices.map((v,i)=>
    `<button class="option" data-act="option" data-k="${i}">${body(v)}</button>`).join('')}</div>`;
}
function beginTask(){
  const t=current;
  const q=t.q=t.questions[t.index];
  Object.assign(t,{clip:q.line,used:[],solved:false,miss:0,answer:null,assisted:false,hidden:false});
  state.resume[t.k]={index:t.index,review};
  save();
  const prompt=`<h2>${q.title}</h2>`;
  let content='', auto=false, hasTip=true;
  t.choices=shuffle(q.options||[]);
  switch(q.kind){
    case 'listen':
    case 'compare':
      auto=true;
      content=model(q.line)+options(v=>{
        if(q.kind==='compare')return q.id?pic(q.id,'relative-size size'+v):eng(v,'number');
        return typeof v==='number'?group(q.id,v):pic(v);
      },'images count'+t.choices.length);
      break;
    case 'gap': {
      const [subject,,adj]=q.parts;
      content=group(q.id,q.n)+`<div class="model">${eng(subject+' <span class="blank">?</span> '+adj+'.','line')}</div>`
        +options(v=>eng(v),'answers');
      break;
    }
    case 'build':{
      t.choices=shuffle(q.extra?[...q.parts,q.extra]:q.parts);
      if(t.choices.every((v,i)=>v===q.parts[i])) t.choices.reverse();
      content=`<div class="build-picture">${group(q.id,q.n)}${listenBtn('לשמוע את המשפט')}</div>
        <div class="slots" dir="ltr">${q.parts.map(p=>`<span class="slot" style="--len:${p.length}"></span>`).join('')}</div>`
        +options(v=>eng(v),'answers tiles');
      break;
    }
    case 'match':
      t.clip=null;
      content=`<div class="match-prompt">${eng(q.prompt,'letter')}${pic(q.id)}</div>`+options(v=>eng(v),'answers letters');
      break;
    case 'feel':
      auto=true;hasTip=false;
      content=model(q.line)+options(v=>pic(v),'emotions');
      break;
    case 'prefer':
      auto=true;hasTip=false;t.clip=q.word;t.choices=[true,false];
      content=pic(q.id,'feature')+model(q.word)+options(v=>v?icon('heart')+'אוהבת':icon('close')+'לא אוהבת','answers prefer-buttons');
      break;
    case 'say':
      hasTip=false;
      content=eng(q.question,'question')+group(q.id,q.n)+`<div class="starter" dir="ltr">${q.start}</div>
      <div class="speaking-actions"><button class="primary" data-act="said">${icon('check')}<span>אמרתי!</span></button>
      <button class="ask" data-act="hint">${icon('sound')}לשמוע דוגמה</button></div>`;
      break;
  }
  taskBoard(prompt+content+(hasTip?`<div class="hints"><button class="tip" data-act="hint">${icon('tip')}רמז</button><p role="status"></p></div>`:''));
  if(auto)say(t.clip);else stopVoice();
}
function choose(i){
  const t=current;
  if(!t||t.solved)return;
  const q=t.q,v=t.choices[i];
  if(q.kind==='feel'){
    t.answer={id:v,line:"I'm "+v+'.',translation:translateMood(v)};
  }else if(q.kind==='prefer'){
    t.answer=v?q:{id:q.id,line:q.negative,translation:q.noText};
  }else if(q.kind==='build'){
    if(t.used.includes(v))return;
    if(q.parts[t.used.length]!==v){miss(i);return}
    const slot=document.querySelectorAll('.slot')[t.used.length];
    slot.textContent=v;
    slot.classList.add('filled');
    $(`.option[data-k="${i}"]`).disabled=true;
    t.used.push(v);
    $('.hints p').textContent='';
    $('.option.guide')?.classList.remove('guide');
    if(t.used.length<q.parts.length)return;
  }else if(v!==q.correct){miss(i);return}
  solved();
}
function miss(i){
  const t=current;
  t.miss++;
  t.assisted=true;
  const el=$(`.option[data-k="${i}"]`);
  if(state.motion)el.animate([{transform:'translateX(0)'},{transform:'translateX(-7px)'},{transform:'translateX(6px)'},{transform:'translateX(-3px)'},{transform:'translateX(0)'}],{duration:320});
  el.classList.add('retry');
  setTimeout(()=>el.classList.remove('retry'),530);
  hint(t.miss>1);
}
function hint(guide=true){
  const t=current, q=t.q;
  if(t.solved)return;
  t.assisted=true;
  if(q.kind==='say'){solved();return}
  let text=q.tip;
  if(q.kind==='build'){
    if(t.used.length===0) text='התחילי במילים '+q.parts[0]+'.';
    else if(q.verb&&t.used.length===1)text=q.n>1?'יש כאן כמה. בחרי are.':'יש רק אחד. בחרי is.';
    else if(t.used.length===2)text=q.verb?'סיימי בצבע.':'סיימי בשם של מה שרואים.';
  }
  $('.hints p').textContent=text;
  if(guide){
    const correct=q.kind==='build'?q.parts[t.used.length]:q.correct;
    $(`.option[data-k="${t.choices.indexOf(correct)}"]`).classList.add('guide');
  }
  say(t.clip,guide&&state.sound);
}
function solved(){
  const t=current;
  if(!t||t.solved)return;
  stopVoice();
  const q=t.q;
  t.solved=true;
  const result=t.answer||q;
  t.clip=window.clips[result.line]?result.line:null;
  const match=q.kind==='match', voice=q.kind==='say';
  const personal=['prefer','feel'].includes(q.kind);
  const cheers=['נהדר, איימי!','כל הכבוד!','איזה יופי!','הצלחת!'];
  let title=personal?'זו הבחירה שלך!':voice?(t.assisted?'נאמר יחד!':'יופי שניסית!'):cheers[t.index];
  let display=result.id?group(result.id,result.n):"";
  if(q.kind==='compare')display='<div class="comparison">'+t.choices.map(v=>'<span class="'+(v===q.correct?'chosen':'')+'">'+(q.id?pic(q.id,'size'+v):eng(v,'number'))+'</span>').join('')+'</div>';
  if(match)display=pic(q.id,'feature');
  // Highlight the two linked changes in a plural and the position of a color word.
  let words=result.line;
  if(q.verb){
    const suffix=q.n>1?'<mark>s</mark>':'';
    words='The '+q.id+suffix+' <mark>'+q.verb+'</mark> '+q.parts[2]+'.';
  }else if(q.parts){
    words=q.parts[0]+' <mark>'+q.parts[1]+'</mark> '+q.id+'.';
  }else if(match){
    words=q.line.replace(' · '+q.id,' · <mark>'+q.id[0]+'</mark>'+q.id.slice(1));
  }
  t.words=words;
  const prompt=match?'אמרי את האות ואת המילה בקול':voice&&!t.assisted?'הקשיבי והשווי למה שאמרת':'עכשיו אמרי את המשפט בקול';
  taskBoard(`<h2>${title}</h2>
    <div class="showcase">${display}</div>
    ${model(result.line,true,words)}
    <p class="translation">${result.translation}</p>
    <p class="turn">${q.kind==='listen'&&q.line.split(' ').length===1?'עכשיו אמרי את המילה בקול':prompt}</p>
    <div class="follow">
      <button class="primary" data-act="next">${icon('arrow')}<span>${t.index===3?'לסיום':'הבא'}</span></button>
      <button class="ask" data-act="hide">אנסה לבד</button>
    </div>`);
  if(t.clip)say(t.clip,voice&&t.assisted);
  burst();
}
function hideModel(){
  const t=current;
  t.hidden=!t.hidden;
  $('.line').innerHTML=t.hidden?'• • •':t.words;
  $('.translation').style.visibility=t.hidden?'hidden':'visible';
  $('[data-act=hide]').textContent=t.hidden?'הראי לי':'אנסה לבד';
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
  if(topic==='abc')bank=flights.words[batch];
  const available=bank.filter(q=>window.clips[q.line]&&!['feel','prefer'].includes(q.kind));
  // Revisit models that needed a hint first. Avoid repeating the same line twice.
  const pool=shuffle(available).sort((a,b)=>Number(review.includes(b.line))-Number(review.includes(a.line)));
  const questions=pool.filter((q,i)=>pool.findIndex(v=>v.line===q.line&&v.id===q.id)===i);
  for(const q of pool)if(questions.length<3&&!questions.includes(q))questions.push(q);
  questions.length=3;
  current={topic:{id:'star',title:'טיסת בונוס'},questions,index:0};
  showSky();
}
function showSky(){
  const t=current,q=t.q=t.questions[t.index];
  t.clip=q.line;t.solved=false;t.miss=0;
  if(q.verb){
    t.target=q.n;
    t.choices=shuffle([1,q.n>1?q.n:2]);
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
    return pic(v);
  };
  setPage('bonus',flightBar()+`<section class="sky">
    <div class="radio">${listenBtn()}<div class="signal" aria-live="polite">${q.kind==='compare'&&!q.id?'הקשיבי ובחרי מספר':'הקשיבי ובחרי תמונה'}</div>
      <button aria-label="גלי את המילים" class="tip" data-act="reveal">${icon('tip')}</button></div>
    <div class="orbs">${t.choices.map((v,i)=>`<button class="orb" data-act="catch" data-k="${i}">${orb(v)}</button>`).join('')}</div>
    <div class="runway">${art('pilot','aviator')}<button class="primary" data-act="advance" hidden>${icon('arrow')}<span>${t.index===2?'לגביע':'הבא'}</span></button></div>
    </section>`);
  if(!state.sound||!state.auto)reveal();
  say(t.clip);
}
function reveal(){
  $('.signal').innerHTML=eng(current.clip);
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
    <h2>אלופת השמיעה!</h2>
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
      <p>בכל טיסה ארבע משימות. תנו לאיימי רגע לנסות לבד, ואז לחצו על הרמקול כדי לשמוע דוגמה. לחיצה על ״אנסה לבד״ מסתירה את המילים.</p>
      <p>אין הקלטה או בדיקה של הדיבור. הכוכבים מסמנים סיום סבב. במשחק האותיות ובחלק מהמשפטים התרגול חזותי.</p>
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
    case 'listen': say(current.clip,true);break;
    case 'option': choose(+b.dataset.k);break;
    case 'hint': hint();break;
    case 'bonus': bonus();break;
    case 'catch': catchOrb(b);break;
    case 'advance': advance();break;
    case 'reveal': reveal();break;
    case 'next': next();break;
    case 'said': solved();break;
    case 'hide': hideModel();break;
  }
});
popup.addEventListener('click',e=>{if(e.target===popup)popup.close()});
sparkles();
home();
})();
