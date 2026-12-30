/* Topic order is also the key for saved rewards. Display order can change independently. */
const lessons=(()=>{
  const topics=[
    ['plural','אחד או כמה'],['words','מה שמעתי?'],['size','גדול וקטן'],
    ['mood','רגשות'],['play','תחביבים'],['abc','אותיות']
  ].map(([id,title])=>({id,title}));
  const names={
    apple:'תפוח',lemon:'לימון',horse:'סוס',dog:'כלב',cat:'חתול',pig:'חזיר',
    banana:'בננה',egg:'ביצה',frog:'צפרדע',grapes:'ענבים',igloo:'איגלו',jacket:'מעיל',kite:'עפיפון',
    milk:'חלב',nest:'קן',orange:'תפוז',queen:'מלכה',rabbit:'ארנב',sun:'שמש',turtle:'צב',
    umbrella:'מטרייה',violin:'כינור',whale:'לווייתן',xylophone:'קסילופון',yoyo:'יו־יו',zebra:'זברה',
    happy:'שמחה',sad:'עצובה',scared:'מפחדת',sleepy:'ישנונית',hungry:'רעבה',hot:'חם לי',cold:'קר לי',
    soccer:'כדורגל',basketball:'כדורסל',baseball:'בייסבול',football:'פוטבול אמריקאי',bowling:'באולינג',sing:'שירה',dance:'ריקוד'
  };
  const colors={apple:'red',lemon:'yellow',horse:'brown',pig:'pink',dog:'brown',cat:'black'};
  const hebrew={red:'אדום',yellow:'צהוב',brown:'חום',pink:'ורוד',black:'שחור'};
  const letterWords='apple banana cat dog egg frog grapes horse igloo jacket kite lemon milk nest orange pig queen rabbit sun turtle umbrella violin whale xylophone yoyo zebra'.split(' ');
  const feelings='happy sad sleepy scared hungry hot cold'.split(' ');
  const prizeNames=['דולפינה','כוכב ים','צב ים','צדפה','תמנון','כדור פורח','פנדה','אננס','שועל','ברווזון','חד־קרן','פרפר','לווייתן','עצלן','פינגווין','נמר','ארנב','תוכי'];
  const pluralName=id=>names[id].replace(/ן$/,'נ')+'ים';
  function countName(id,n){
    return n===1?names[id]+' אחד':(n===2?'שני ':'שלושה ')+pluralName(id);
  }
  function quantity(id,n,groupSize){
    const many=n>1;
    const verb=many?'are':'is';
    const line='The '+id+(many?'s':'')+' '+verb+' '+colors[id]+'.';
    return {kind:'quantity',id,n,verb,line,options:[1,groupSize],correct:n,
      title:'איפה יש '+countName(id,n)+'?',tip:'ספרי עד '+n+' ובחרי את התמונה.',
      translation:'ה'+(many?pluralName(id):names[id])+' '+hebrew[colors[id]]+(many?'ים':'')};
  }
  function pair(id,n,reverse=false){
    const turns=[quantity(id,1,n),quantity(id,n,n)];
    return reverse?turns.reverse():turns;
  }
  function describe(id,...others){
    return {kind:'listen',title:'מה שמעתי?',id,line:'I see a '+colors[id]+' '+id+'.',
      options:[id,...others],correct:id,tip:'חפשי '+names[id]+' '+hebrew[colors[id]]+'.',
      translation:'אני רואה '+names[id]+' '+hebrew[colors[id]]};
  }
  function compare(bigger,pair,id) {
    const word=bigger?'bigger':'smaller';
    return {kind:'compare',id,title:(id?'מה ':'איזה מספר ')+(bigger?'גדול יותר?':'קטן יותר?'),line:'This is '+word+'.',
      options:pair,correct:bigger?Math.max(...pair):Math.min(...pair),translation:bigger?'זה גדול יותר':'זה קטן יותר',
      tip:bigger?'חפשי את הגדול יותר.':'חפשי את הקטן יותר.'};
  }
  function feeling(id,options){
    return {kind:'listen',title:'איך אני מרגישה?',id,options:[id,...options],correct:id,line:"I'm "+id+'.',tip:'חפשי את החתולה ש'+({hot:'חם לה',cold:'קר לה'}[id]||names[id])+'.',translation:translateMood(id)};
  }
  function translateMood(id){return ['hot','cold'].includes(id)?names[id]:'אני '+names[id]}
  function hobby(id,options=[],wordOnly=false) {
    const action=({sing:'sing',dance:'dance',bowling:'go bowling'}[id]||'play '+id);
    const word=({sing:'Singing',dance:'Dancing'}[id]||id[0].toUpperCase()+id.slice(1))+'.';
    const trans={dance:'לרקוד',sing:'לשיר',bowling:'לשחק באולינג'}[id]||'לשחק '+names[id];
    return {kind:'listen',title:wordOnly?'מה שמעתי?':'מה אני אוהבת לעשות?',id,options:[id,...options],correct:id,line:wordOnly?word:'I like to '+action+'.',
      translation:wordOnly?names[id]:'אני אוהבת '+trans,tip:'חפשי את התמונה של '+names[id]+'.'};
  }
  function match(index,rev=false){
    const id=letterWords[index], lower=id[0], upper=lower.toUpperCase();
    const target=rev?upper:lower;
    // Start with just one distractor. Avoid contrasting upper-case I with lower-case l.
    const nearby=[1,0,1,2,5,4,5,6,9,8,9,10][index]??index-1;
    const other=letterWords[nearby][0];
    return {kind:'match',title:rev?'איפה האות הגדולה?':'איפה האות הקטנה?',id,index,upper,lower,
      prompt:rev?lower:upper,correct:target,options:[target,rev?other.toUpperCase():other],
      line:upper,tip:upper+' '+lower,translation:names[id]};
  }
  const chooseFeeling={kind:'feel',line:'How are you?',title:'ואיך את מרגישה?',options:feelings};
  const chooseHobby={kind:'favorite',line:null,title:'מה את אוהבת לעשות?',options:['dance','sing','bowling','soccer','basketball','baseball','football']};
  const flights={
    plural:[
      [...pair('apple',2),...pair('lemon',3,true)],
      [...pair('pig',3,true),...pair('horse',2)],
      [...pair('cat',2),...pair('dog',3,true)]
    ],
    words:[
      [describe('dog','cat'),describe('cat','pig'),describe('pig','dog'),describe('horse','pig','cat')],
      [describe('lemon','apple'),describe('apple','dog','lemon'),describe('dog','pig','apple'),describe('horse','dog','lemon')],
      [describe('horse','dog','cat'),describe('pig','apple','horse'),describe('lemon','apple','cat'),describe('cat','horse','dog')]
    ],
    size:[
      [compare(true,[1,2],'apple'),compare(false,[1,2],'lemon'),compare(true,[2,5]),compare(false,[4,9])],
      [compare(false,[1,2],'cat'),compare(true,[1,2],'dog'),compare(false,[11,17]),compare(true,[18,12])],
      [compare(true,[23,14]),compare(false,[30,27]),compare(true,[19,21]),compare(false,[25,26])]
    ],
    mood:[
      [feeling('happy',['sad','sleepy']),feeling('sad',['happy','scared']),feeling('sleepy',['cold','happy']),chooseFeeling],
      [feeling('hungry',['hot','sad']),feeling('scared',['sleepy','hungry']),feeling('cold',['hot','happy']),chooseFeeling],
      [feeling('hot',['cold','sad']),feeling('sleepy',['sad','scared']),feeling('scared',['hot','happy']),chooseFeeling]
    ],
    play:[
      [hobby('soccer',['basketball','football'],true),hobby('basketball',['baseball','soccer']),hobby('dance',['sing','bowling']),chooseHobby],
      [hobby('baseball',['basketball','football'],true),hobby('football',['soccer','baseball']),hobby('bowling',['dance','baseball']),chooseHobby],
      [hobby('sing',['dance','soccer']),hobby('soccer',['football','basketball']),hobby('baseball',['basketball','bowling']),chooseHobby]
    ],
    abc:[0,1,2].map(batch=>[0,1,2,3].map(i=>match(4*batch+i,i%2===1)))
  };
  return {topics,names,prizeNames,flights,translateMood,match,letterWords,countName,hobby};
})();
