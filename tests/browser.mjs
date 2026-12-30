import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chromium, webkit } from 'playwright';

const args = process.argv.slice(2);
const wk = args.includes('--webkit');
const executablePath = args.find(a => a.startsWith('--webkit-path='))?.split('=').slice(1).join('=');
const chrome = args.includes('--chrome') || existsSync('/Applications/Google Chrome.app');
const browser = wk ? await webkit.launch({ executablePath }) :
  await chromium.launch(chrome ? { channel: 'chrome' } : {});
// Safari blocks local cross-file web fonts. Use the served site or a single-file build.
const site = (args.includes('--site') || (wk && !args.includes('--standalone'))) ? 'http://127.0.0.1:4861/' : null;
const entry = args.includes('--standalone') ? '../Amys-English.html' : '../dist/index.html';
const sizes = [[390,844], [320,568], [844,390], [1440,900], [768,1024], [568,320]];
const errors = [];

try {
  const page = await browser.newPage({ hasTouch:true, isMobile:true, reducedMotion:'reduce',
    viewport:{ width:390, height:844 }, offline:!site });
  page.setDefaultTimeout(6000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type()==='error') errors.push(m.text().slice(0,160)); });
  page.on('request', r => { if (/^https?:/.test(r.url()) && !r.url().startsWith(site || 'file:')) errors.push(r.url()); });
  await page.addInitScript(() => {
    const Base = window.Audio;
    window.Audio = class extends Base { constructor(){ super(); window.teacher=this; } };
  });
  const response = await page.goto(site || new URL(entry,import.meta.url).href);
  if (site) assert.match(response.headers()['content-type'], /text\/html/);
  const el = s => page.locator(s).first();
  const act = (a,k) => el(`[data-act="${a}"]${k===undefined?'':`[data-k="${k}"]`}`);
  const tap = (a,k) => act(a,k).tap();
  const audio = () => page.waitForFunction(() => teacher.currentTime>0 && teacher.duration>.25 && !teacher.error);
  async function layout(label) {
    const bad = await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map(img=>img.decode()));
      const issues=[];
      for (const e of document.querySelectorAll('#app button:not([hidden]), #app h2, .trail, .line, .glyph, .letter-example, .panel canvas')) {
        const r=e.getBoundingClientRect(), id=e.dataset.act || e.className;
        if (r.left<-1 || r.top<-1 || r.right>innerWidth+1 || r.bottom>innerHeight+1) issues.push('outside '+id);
        if (e.matches('button:enabled') && !e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))) issues.push('blocked '+id);
      }
      return issues;
    });
    if (bad.length) errors.push([label,bad]);
  }

  await layout('home');
  await tap('play');
  for (const ch of ['A','a']) {
    const card=el(`button[data-letter="${ch}"]`);
    const ink=()=>card.locator('canvas').evaluate(canvas=>canvas.toDataURL());
    const before=await ink();
    await card.tap();
    assert.notEqual(await ink(),before);
  }
  assert.equal(await page.locator('.colored').count(),2);
  await tap('atlas');
  await layout('atlas');
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  assert.deepEqual(await page.locator('.letter-grid button').allTextContents(),[...alphabet].map(c=>c+c.toLowerCase()));
  await tap('study',0);
  await tap('previousLetter');
  for (const ch of 'Z'+alphabet.slice(0,-1)) {
    assert.equal(await el('.pair-card.big').getAttribute('data-letter'),ch);
    await el('.letter-example img').evaluate(img=>img.decode());
    await tap('nextLetter');
  }
  await tap('try');
  await page.getByRole('button',{name:'z',exact:true}).tap();
  await tap('otherCase');
  await tap('try');
  await page.getByRole('button',{name:'Z',exact:true}).tap();
  await tap('atlas');
  await tap('guided');
  await tap('try');
  await page.getByRole('button',{name:'b',exact:true}).tap();
  assert.equal(await el('.guide').textContent(),'a');
  await tap('demo');
  await tap('try');
  await page.getByRole('button',{name:'a',exact:true}).tap();
  await tap('next');
  await page.reload();
  await tap('play');
  assert.equal(await el('.pair-card.big').getAttribute('data-letter'),'B');
  await tap('home');
  assert.equal(await el('.score').textContent(),'0');

  await tap('settings');
  await page.locator('[data-pref="slow"]').check();
  await tap('close');
  await tap('topic',0);
  await audio();
  assert(Math.abs(await page.evaluate(()=>teacher.playbackRate)-.92)<.001);
  await tap('sound');
  assert(await page.evaluate(()=>teacher.paused));
  await tap('voiceGroup',1);
  await audio();
  await tap('try');
  await tap('demo');
  await tap('try');
  await el('.option:has(.n1)').tap();
  const line=el('.result .line');
  assert.equal(await line.textContent(),'The apple is red.');
  await tap('hide');
  assert.equal(await line.textContent(),'• • •');
  await tap('hide');
  await tap('listen');
  await audio();
  await tap('home');

  if (args.includes('--all')) {
    for (let k=0;k<6;k++) for (let round=0;round<3;round++) {
      await tap('topic',k);
      for (let i=k===5 && !round?1:0;i<4;i++) {
        const [width,height]=sizes[(k+round+i)%sizes.length];
        await page.setViewportSize({width,height});
        const label=`${k}/${round}/${i} @ ${width}`;
        if (await act('try').isVisible()) {
          await layout('learn '+label);
          await tap('try');
        }
        await layout('ask '+label);
        // No sentence or word decoding is required to choose an answer.
        assert.equal(await page.locator('.panel .line, .panel .tiles, .panel .blank').count(),0);
        assert.doesNotMatch((await el('.choices').innerText()),/[A-Za-z]{2}/);
        if (k===0) {
          const count=await page.locator('.dots i').count();
          assert(count>=1 && count<=3);
          await el(`.option:has(.n${count})`).tap();
        } else if (await act('hint').isVisible()) {
          await tap('hint');
          await el('.option.guide').tap();
        } else await tap('option',0);
        assert(await el('.result').isVisible(),label);
        if (k!==5) assert(await line.isVisible() && await act('listen').isVisible());
        await layout('result '+label);
        await tap('next');
      }
      await layout('win '+k);
      await tap('bonus');
      for(let j=0;j<3;j++){
        assert(!await act('advance').isVisible());
        await layout('bonus '+k);
        await tap('reveal');
        await el('.orb.target').tap();
        await tap('advance');
      }
      assert(await el('.win').isVisible());
      await tap('home');
      assert.equal(Number(await el('.score').textContent()),3*k+round+1);
    }
    await tap('album');
    assert.equal(await page.locator('.stamp.ready').count(),18);
    await tap('stamp',0);
    await page.reload();
    await tap('album');
    assert.equal(await page.locator('.on-map').count(),1);
    assert.equal(await el('.score').textContent(),'18');
  }
  assert.deepEqual(errors,[]);
  console.log(wk?'WebKit':'Chromium',args.includes('--all')?'18 flights and bonuses':'smoke test','passed');
} finally {
  await browser.close();
}
