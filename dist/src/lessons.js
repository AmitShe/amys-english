/* Each flight pairs receptive and expressive practice. A spoken turn is
   self-paced, and only a choice with a single answer can count as a miss. */
const lessons = (() => {
  const topics = [
    ['plural','יחיד ורבים'], ['words','משפטים'], ['size','גדול וקטן'],
    ['mood','רגשות'], ['play','תחביבים'], ['abc','אותיות']
  ].map(([id,title])=>({id,title}));
  const names = {
    apple:'תפוח', lemon:'לימון', horse:'סוס', dog:'כלב', cat:'חתול', pig:'חזיר',
    banana:'בננה', egg:'ביצה', frog:'צפרדע', grapes:'ענבים', igloo:'איגלו', jacket:'מעיל', kite:'עפיפון',
    happy:'שמחה', sad:'עצובה', scared:'מפחדת', sleepy:'ישנונית', hungry:'רעבה', hot:'חם לי', cold:'קר לי',
    soccer:'כדורגל', basketball:'כדורסל', baseball:'בייסבול', football:'פוטבול אמריקאי', bowling:'באולינג', sing:'שירה', dance:'ריקוד'
  };
  const color = {apple:'red', lemon:'yellow',horse:'brown',pig:'pink',dog:'brown',cat:'black'};
  const hebrew = {red:'אדום', yellow:'צהוב', brown:'חום', pink:'ורוד', black:'שחור'};
  const letterWords = 'apple banana cat dog egg frog grapes horse igloo jacket kite lemon'.split(' ');
  const feelings = 'happy sad sleepy scared hungry hot cold'.split(' ');
  const prizeNames = ['דולפינה','כוכב ים','צב ים','צדפה','תמנון','כדור פורח','פנדה','אננס','שועל','ברווזון','חד־קרן','פרפר','לווייתן','עצלן','פינגווין','נמר','ארנב','תוכי'];
  const capital = word=>word[0].toUpperCase()+word.slice(1);
  const isAre = (id,n,kind) => {
    const many=n>1, noun=id+(many?'s':''), verb=many?'are':'is';
    const parts=['The '+noun,verb,color[id]];
    const line=parts.join(' ')+'.';
    const tip=many?'יש כאן כמה. בסוף השם נוסיף s ונבחר are.':'יש כאן רק אחד. עם אחד נבחר is.';
    const q={kind,id,n,line,tip,verb,parts,translation:'ה'+names[id]+(many?'ים':'')+' '+hebrew[color[id]]+(many?'ים':'')};
    if(kind==='listen') return {...q, title:'איזו תמונה מתאימה?', options:[1, n===1?3:n], correct:n,tip:many?'שומעת are? חפשי יותר מאחד.':'שומעת is? חפשי אחד בלבד.'};
    if(kind==='gap') return {...q,title:'איזו מילה חסרה?',options:['is','are'],correct:verb};
    if(kind==='build') return {...q,title:'בני את המשפט',extra:many?'is':'are',tip:'קודם מה רואים, אחר כך is או are ובסוף הצבע.'};
    return {...q,title:'אמרי בקול מה הצבע',question:'What color '+verb+' the '+noun+'?',start:parts[0]+' …'};
  };
  function describe(id,kind,other) {
    const parts=['I see a',color[id],id];
    const q={kind,id,parts,line:parts.join(' ')+'.',translation:'אני רואה '+names[id]+' '+hebrew[color[id]],tip:'באנגלית אומרים קודם את הצבע ואז את השם.'};
    if(kind==='listen') return {...q,title:'מה אני רואה?',options:[id,...other],correct:id,tip:'חפשי '+names[id]+' '+hebrew[color[id]]+'.'};
    if(kind==='build') return {...q,title:'סדרי את המילים'};
    return {...q,title:'תארי את התמונה בקול',start:'I see a …',question:'What do you see?'};
  }
  function compare(bigger,pair,id) {
    const word=bigger?'bigger':'smaller';
    return {kind:'compare',id,title:id?'איזו תמונה מתאימה?':'איזה מספר מתאים?',line:'This is '+word+'.',
      options:pair,correct:bigger?Math.max(...pair):Math.min(...pair),translation:bigger?'זה גדול יותר':'זה קטן יותר',
      tip:bigger?'bigger זה גדול יותר.':'smaller זה קטן יותר.'};
  }
  function feeling(id,options){
    return {kind:'listen',title:'איך אני מרגישה?',id,options:[id,...options],correct:id,line:"I'm "+id+'.',tip:'חפשי את החתולה ש'+({hot:'חם לה',cold:'קר לה'}[id]||names[id])+'.',translation:translateMood(id)};
  }
  function translateMood(id){return ['hot','cold'].includes(id)?names[id]:'אני '+names[id]}
  function hobby(id,options,wordOnly=false) {
    const action=({sing:'sing',dance:'dance',bowling:'go bowling'}[id]||'play '+id);
    const word=({sing:'Singing',dance:'Dancing'}[id]||capital(id))+'.';
    const line='I like to '+action+'.';
    const trans={dance:'לרקוד',sing:'לשיר',bowling:'לשחק באולינג'}[id]||'לשחק '+names[id];
    if(!options) return {kind:'prefer',title:'ומה איתך, איימי?',id,word,line,translation:'אני אוהבת '+trans,negative:"I don't like to "+action+'.',noText:'אני לא אוהבת '+trans};
    return {kind:'listen',title:wordOnly?'איזו תמונה מתאימה?':'מה אני אוהבת לעשות?',id,options:[id,...options],correct:id,line:wordOnly?word:line,
      translation:wordOnly?names[id]:'אני אוהבת '+trans,tip:'חפשי את התמונה של '+names[id]+'.'};
  }
  function match(index,rev){
    const id=letterWords[index], letter=id[0], answer=rev?letter.toUpperCase():letter;
    const options=[0,1,3].map(offset=>letterWords[(index+offset)%12][0]).map(s=>rev?s.toUpperCase():s);
    return {kind:'match',title:rev?'איפה האות הגדולה?':'איפה האות הקטנה?',id,options,correct:answer,prompt:rev?letter:letter.toUpperCase(),
      line:letter.toUpperCase()+letter+' · '+id,translation:names[id],tip:'הזוג של המילה '+id+' הוא '+letter.toUpperCase()+letter+'.'};
  }
  const chooseFeeling={kind:'feel',line:'How are you?',title:'ואיך את מרגישה?',options:feelings};
  const flights={
    plural:[
      [isAre('apple',1,'listen'),isAre('apple',2,'gap'),isAre('lemon',1,'gap'),isAre('lemon',3,'say')],
      [isAre('pig',3,'listen'),isAre('horse',1,'gap'),isAre('dog',2,'build'),isAre('cat',1,'say')],
      [isAre('cat',2,'gap'),isAre('dog',1,'build'),isAre('horse',2,'build'),isAre('pig',1,'say')]
    ],
    words:[
      [describe('dog','listen',['cat','pig']),describe('dog','build'),describe('cat','build'),describe('pig','say')],
      [describe('lemon','listen',['apple','pig']),describe('lemon','build'),describe('apple','build'),describe('horse','say')],
      [describe('horse','listen',['dog','cat']),describe('pig','build'),describe('horse','build'),describe('dog','say')]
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
      [hobby('soccer',['basketball','football'],true),hobby('basketball',['baseball','soccer']),hobby('dance',['sing','bowling']),hobby('dance')],
      [hobby('baseball',['basketball','football'],true),hobby('football',['soccer','baseball']),hobby('bowling',['dance','baseball']),hobby('bowling')],
      [hobby('sing',['dance','soccer']),hobby('soccer',['football','basketball']),hobby('baseball',['basketball','bowling']),hobby('football')]
    ],
    abc:[0,1,2].map(batch=>[0,1,2,3].map(i=>match(4*batch+i,i%2===1)))
  };
  return {topics,names,prizeNames,flights,translateMood};
})();
