import assert from "node:assert/strict";
import { chromium, webkit } from 'playwright';
import { mkdtempSync } from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const standalone=process.argv.includes('--standalone');
const localSite=process.argv.includes('--site')?'http://127.0.0.1:4861/':null;
const useWebkit=process.argv.includes('--webkit');
const browser=useWebkit?await webkit.launch():await chromium.launch();
const dir=mkdtempSync(join(tmpdir(),'amy-browser-'));
console.log(dir);
try {
 const page=await browser.newPage({viewport:localSite?{width:390,height:844}:{width:1440,height:900},isMobile:!!localSite,offline:!localSite,hasTouch:true});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
 page.on('console',e=>{if(e.type()==='error'){errors.push(e.text().slice(0,100));console.log(errors.at(-1))}});
 await page.addInitScript(()=>{const Base=Audio;window.Audio=class extends Base{constructor(){super();window.teacher=this}};});
 page.on("request",req=>{if(/^https?:/.test(req.url())&&!(localSite&&req.url().startsWith(localSite)))errors.push(req.url())});
 const response=await page.goto(localSite||new URL(standalone?'../Amys-English.html':'../dist/index.html',import.meta.url).href);
 if(localSite)assert.match(response.headers()['content-type'],/text\/html/);
 page.setDefaultTimeout(3500);
 await page.evaluate(()=>document.fonts.ready);
 const size=async(width,height)=>{await page.setViewportSize({width,height});await page.waitForTimeout(100)};
 const shot=async name=>page.screenshot({path:dir+'/'+name+'.jpg',type:'jpeg',quality:93,scale:'css',animations:'disabled'});
 if(process.argv.includes('--preview')){
  for(const [w,h] of [[1440,900],[1366,768],[390,844],[320,568],[430,932],[1024,768],[768,1024],[820,390],[568,320]]){
    await size(w,h); await shot('home'+w);
  }
 }
 const action=(a,k)=>`[data-act="${a}"]`+(k==null?'':`[data-k="${k}"]`);
 const tap=async(a,k)=>page.locator(action(a,k)).first().tap();
 const visible=sel=>page.locator(sel).first().isVisible();
 const valid=async label=>{
   const issues=await page.evaluate(async()=>{
    const bad=[];
    await Promise.all([...document.images].map(async im=>{try{await im.decode()}catch{bad.push('Image: '+im.src.slice(0,80))}}));
    for (const b of document.querySelectorAll('#app button, #app h2, .line, .panel .pictures img, .slot, .trail, .turn, .starter, .panel p')){
      if(b.hidden) continue;
      const r=b.getBoundingClientRect();
      if(r.left<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+1||r.top<-.5) bad.push(b.className+' '+b.textContent.slice(0,25)+' outside screen');
      if(b.clientWidth<b.scrollWidth-2&&b.matches('.slot,.line,.answers .option'))bad.push('overflow '+b.className+' '+b.innerText);
      if (b.matches('button:enabled')) {
        const c=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
        if(c!==b&&!b.contains(c))bad.push('blocked '+b.className+' by '+c?.className);
      }
    }
    return bad
   });
   if(issues.length) {errors.push([label,issues]);console.log(label,issues)}
 };
 const checkAudio=async()=>{
    await page.waitForFunction(()=>teacher.currentTime>0&&!teacher.error);
    assert((await page.evaluate(()=>teacher.duration))>0.3);
 };
 if(localSite&&process.argv.includes('--phone')){
   await valid('phone');await tap('play');await checkAudio();
   await page.locator('.option:has(.n1)').tap();
   assert.equal(await page.locator('.result .line').textContent(),'The apple is red.');
   await tap('next');await page.reload();await tap('play');
   assert(await visible('.task-gap'));await valid('phone-resume');
   console.log('Mobile site served as HTML. Touch, audio, answer and resume passed.');
 }
 if(process.argv.includes('--walk')){
   const doShot=async (name,widths=[390])=>{
    for(const w of widths) {
     const h=({1440:900,768:1024,320:568,390:844,568:320,844:390})[w];
     await size(w,h);
     await page.waitForTimeout(240);
     await valid(name+w); await shot(name+w);
    }
   };
   await tap('play');await checkAudio();
   await doShot('pick',[1440,390,320,844]);
   await page.locator('.option:has(.n3)').tap();
   await doShot('wrong',[390]);
   await tap('hint');await page.locator('.guide').tap();
   await doShot('model',[1440,390,844]);
   await tap('hide');await tap('hide');
   await tap('next');await doShot('gap',[1440,390,320,844]);
   await tap('home');await page.reload();await tap('play');
   assert(await visible('.task-gap'));
   await page.getByRole('button',{name:'are',exact:true}).tap();await tap('next');
   await page.getByRole('button',{name:'is',exact:true}).tap();await tap('next');
   await doShot('say',[1440,390,320,844]);await tap('hint');await tap('next');
   await doShot('win',[390,1440]);
   await tap('album');
   await tap('stamp',0);
   await shot('album');await size(390,844);await shot('albumphone');await tap('close');
   await tap('home');await tap('topic',1);
   await tap('hint');await page.locator('.guide').tap();await tap('next');
   await doShot('build',[1440,390,320,844]);
   await tap('home'); await tap('topic',5);await doShot('letters',[1440,390,320,844]);
 }
 if(process.argv.includes('--all')){
   await size(390,844);await valid('home');
   await tap('settings');await page.locator('input[data-pref="motion"]').uncheck();
   await page.locator('input[data-pref="slow"]').check();await tap('close');
   await tap('play');await checkAudio();
   assert.equal(await page.evaluate(()=>teacher.playbackRate),.8);
   await tap('sound');assert(await page.evaluate(()=>teacher.paused));
   await tap('listen');await checkAudio();await tap('home');
   const shots = new Set();
   for(let k=0;k<6;k++)for(let round=0;round<3;round++){
      await tap('topic',k);
      for(let i=0;i<4;i++){
        const name=[k,round,i].join('_');
        const kind=await page.locator('.panel').evaluate(b=>b.classList[1].slice(5));
        const [w,h]=[[390,844],[320,568],[844,390],[1440,900],[768,1024],[568,320]][(k+i+round)%6];
        await size(w,h);await valid(name+kind+'_'+w);
        if(!shots.has(kind)||['build','feel','prefer'].includes(kind)){await shot('test'+kind+name);shots.add(kind)}
        await page.evaluate(()=>{
           const click=act=>document.querySelector('[data-act="'+act+'"]').click();
           if(document.querySelector('.task-say'))click('said');
           else if(document.querySelector('.task-feel,.task-prefer'))document.querySelector('.option:last-child').click();
           else for(let j=0;j<3&&!document.querySelector('.result');j++){
             click('hint');
             const guide=document.querySelector('.guide');
             if(!guide)throw Error('Guide missing');
             guide.click();
           }
        });
        assert(await visible('.result'));
        await valid('solved'+name+'_'+w);
        await page.evaluate(()=>document.querySelector('[data-act="next"]').click());
      }
      assert(await visible('.win'));
      await valid('win'+k+round);
      if(k===0&&round===0){
        await tap('album');await tap('stamp',0);
        const stick=page.locator('.on-map');
        const r=await stick.boundingBox();
        await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();
        await page.mouse.move(r.x+100,r.y+40,{steps:7});await page.mouse.up();
        assert((await stick.boundingBox()).x>r.x+20);
        await tap('close');
      }
      await page.locator('[data-act="bonus"]').evaluate(b=>b.click());
      for(let j=0;j<3;j++){
        assert(await visible('.sky'));
        assert(!(await visible('[data-act="advance"]')));
        await valid('bonus_'+k+'_'+round+'_'+j);
        if(round===0 && j===0)await shot('sky'+k);
        await page.evaluate(()=>{
          const options=document.querySelectorAll('.orb');
          for(const b of options){
            b.click();
            if(b.disabled)break;
          }
        });
        await page.waitForSelector('[data-act="advance"]:visible');
        await valid('postBonus_'+k+'_'+round+'_'+j);
        await page.locator('[data-act="advance"]').evaluate(b=>b.click());
      }
      assert(await visible('.win'));
      await tap('home');
      assert.equal(+(await page.textContent('.score')),3*k+round+1);
   }
   await page.reload();assert.equal(await page.textContent('.score'),'18');
   await tap('album');assert.equal(await page.locator('.stamp.ready').count(),18);
   assert.equal(await page.locator('.on-map').count(),1);
   await tap('close');await tap('play');assert(await visible('.flight'));
   console.log('18 flights / 72 interactions, audio, album and saved progress verified.');
 }
 assert.deepEqual(errors,[]);
 console.log(useWebkit?'WebKit':'Chrome','PASS');
}finally{await browser.close()}
