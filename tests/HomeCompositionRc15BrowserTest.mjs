import { chromium } from 'playwright';

const base = process.env.RC15_BROWSER_BASE || 'http://127.0.0.1:4173';
const browser = await chromium.launch({ headless: true });
const output = [];
let failures = 0;
try {
  const context = await browser.newContext({viewport:{width:1366,height:850},reducedMotion:'reduce'});
  const page = await context.newPage();
  const errors = [];
  const network = [];
  const browserConsole = [];
  page.on('console', m => {if(m.type()==='error')browserConsole.push(m.text());});
  page.on('response', r => {if(r.status()>=400)network.push({url:r.url(),status:r.status()});});
  page.on('pageerror', error => errors.push(error.message));
  await context.route('**/api/public/content', route => route.fulfill({
    status:200,contentType:'application/json',
    body:JSON.stringify({success:true,data:{
      coopInfo:{nameTh:'ทดสอบสหกรณ์',slogan:'ข้อมูลทดสอบ'},
      boardMembers:[],boardGroups:[],staffMembers:[],loanProducts:[],
      interestRates:{deposits:[],loans:[],depositSource:null,loanSource:null},
      publication:{}
    }})
  }));
  await context.route('**/api/public/home-composition', route => route.fulfill({
    status:200,contentType:'application/json',
    body:JSON.stringify({success:true,data:{
      order:['hero','highlights','rates_news','quick_services','statistics','products','calculator','welfare'],
      visible:Object.fromEntries(['hero','highlights','rates_news','quick_services','statistics','products','calculator','welfare'].map(x=>[x,true])),
      theme:'royal-blue',autoplay_seconds:6,
      slides:[],layers:Object.fromEntries(['hero','highlights','rates_news','quick_services','statistics','products','calculator','welfare'].map(x=>[x,{surface:'original',spacing:'comfortable'}]))
    }})
  }));
  const response=await page.goto(base+'/app/',{waitUntil:'domcontentloaded',timeout:20000});
  await page.waitForTimeout(1500);
  const heading=await page.locator('body').innerText();
  const hasReactCrash=heading.includes('เกิดข้อผิดพลาด')||heading.includes('Something went wrong');
  const hasRate=heading.includes('อัตราดอกเบี้ย');
  const hasNews=heading.includes('ข่าวสาร');
  const pass=!errors.length&&!hasReactCrash&&hasRate&&hasNews&&response?.ok();
  output.push({name:'Homepage null interest source',pass,errors:errors.slice(0,4),status:response?.status(),hasRate,hasNews,body:heading.slice(0,400),network:network.slice(0,8),browserConsole:browserConsole.slice(-30)});
  if(!pass)failures++;
  // The homepage no longer renders a highlight carousel or photo sections (HomeHighlightSlider is not
  // used by HomePage), so this checks what a published composition still controls today: section order.
  const keys=['hero','highlights','rates_news','quick_services','statistics','products','calculator','welfare'];
  const compose=data=>context.route('**/api/public/home-composition',route=>route.fulfill({
    status:200,contentType:'application/json',
    body:JSON.stringify({success:true,data:{
      order:data.order,
      visible:Object.fromEntries(keys.map(x=>[x,data.visible?.[x]!==false])),
      theme:'ocean',autoplay_seconds:6,slides:[],
      layers:Object.fromEntries(keys.map(x=>[x,{surface:'original',spacing:'comfortable'}]))
    }})
  }));
  // Published order puts the rates/news block before the hero; the service tiles must still follow the hero.
  await compose({order:['rates_news','hero','highlights','quick_services','statistics','products','calculator','welfare']});
  const second=await context.newPage();
  const secondErrors=[];
  second.on('pageerror',err=>secondErrors.push(err.message));
  await second.goto(base+'/app/',{waitUntil:'domcontentloaded',timeout:20000});
  await second.locator('.hp-hero').first().waitFor({timeout:15000});
  const positions=await second.evaluate(()=>{
    const find=selector=>document.querySelector(selector);
    const before=(a,b)=>Boolean(a&&b&&(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING));
    const hero=find('.hp-hero'),main=find('.hp-main'),tiles=find('.hp-tiles');
    return {hero:Boolean(hero),main:Boolean(main),tiles:Boolean(tiles),
      mainBeforeHero:before(main,hero),tilesAfterHero:before(hero,tiles)};
  });
  const pass2=positions.hero&&positions.main&&positions.tiles&&positions.mainBeforeHero&&positions.tilesAfterHero&&!secondErrors.length;
  output.push({name:'Published section ordering',pass:pass2,positions,errors:secondErrors.slice(0,4)});
  if(!pass2)failures++;
  // A section the editor hides must not be rendered (the hero here).
  const third=await context.newPage();
  const thirdErrors=[];
  third.on('pageerror',err=>thirdErrors.push(err.message));
  await context.unroute('**/api/public/home-composition');
  await compose({order:['hero','quick_services','rates_news'],visible:{hero:false}});
  const composed=third.waitForResponse(r=>r.url().includes('/api/public/home-composition'),{timeout:15000});
  await third.goto(base+'/app/',{waitUntil:'domcontentloaded',timeout:20000});
  await composed;
  await third.locator('.hp-main').first().waitFor({timeout:15000});
  await third.waitForTimeout(500);
  const heroCount=await third.locator('.hp-hero').count();
  const pass3=heroCount===0&&!thirdErrors.length;
  output.push({name:'Hidden section is not rendered',pass:pass3,heroCount,errors:thirdErrors.slice(0,4)});
  if(!pass3)failures++;
  await context.close();
} finally {
  await browser.close();
}
for(const item of output)console.log(JSON.stringify(item));
if(failures)process.exit(1);
console.log('RC15_BROWSER_RUNTIME_NULL_SAFETY=PASS');
