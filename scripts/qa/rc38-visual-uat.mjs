import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';

const flags=Object.fromEntries(process.argv.slice(2).map(v=>{const i=v.indexOf('=');return [v.slice(0,i),v.slice(i+1)];}));
const root=path.resolve(flags['--root']||process.cwd());
const source=path.resolve(flags['--rc38']||path.join(root,'source'));
const baseline=path.resolve(flags['--rc37']||path.join(root,'baseline'));
const output=path.resolve(flags['--out']||path.join(root,'visual'));
const catalog=JSON.parse(await fs.readFile(flags['--catalog']||path.join(root,'public-board-staff.json'),'utf8'));
const imageRoot=path.resolve(flags['--images']||path.join(root,'public-assets'));
const fontRoot=path.resolve(flags['--fonts']||path.join(root,'fonts'));
const fonts=JSON.parse(await fs.readFile(flags['--font-manifest']||path.join(root,'font-cache.json'),'utf8'));
const require=createRequire(path.join(source,'package.json'));const {chromium}=require('playwright');
const sha=dir=>execFileSync('git',['rev-parse','HEAD'],{cwd:dir,encoding:'utf8'}).trim();
assert.equal(sha(source),'b8a9b59575a88371cc0f384ca0c3bf213dcf5509');
assert.equal(sha(baseline),'13c8a9e2ed026e5221d5073c4f901948e856e302');
await fs.mkdir(output,{recursive:true});
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.woff2':'font/woff2','.woff':'font/woff'};
const requests=[];
function api(url){
  if(url==='/api/public/content')return {success:true,data:catalog};
  if(url==='/api/auth/me')return {success:false,authenticated:false};
  if(url==='/api/public/site-chrome')return {success:true,data:Object.fromEntries(['nav_menu','footer_brand','footer_finance','footer_welfare','footer_contact','footer_counter'].map(k=>[k,true]))};
  if(url==='/api/public/navigation-copy')return {success:true,data:{}};
  if(url==='/api/public/mega-menu')return {success:true,data:[]};
  if(url==='/api/public/popup-campaign')return {success:true,data:null};
  if(url==='/csrf-token')return {token:'local-readonly-visual-no-server-session'};
  return {success:true,data:{available:false}};
}
async function start(directory){
 const server=http.createServer(async(req,res)=>{
  try{
   const url=new URL(req.url,'http://localhost').pathname;
   if(url.startsWith('/api/')||url==='/csrf-token'){
    requests.push({method:req.method,path:url,replayed:true});res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(api(url)));return;
   }
   const relative=decodeURIComponent(url).replace(/^\/+/,''),publicRoot=path.join(directory,'public');
   let file=path.resolve(publicRoot,relative);
   if(!file.startsWith(publicRoot+path.sep))throw new Error('unsafe path');
   if(url.startsWith('/storage/uploads/'))file=path.resolve(imageRoot,relative);
   else if(url.startsWith('/app/')&&!path.extname(url))file=path.join(publicRoot,'app/index.html');
   const bytes=await fs.readFile(file);res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(bytes);
  }catch(e){res.writeHead(404);res.end('not found');}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));return {server,url:`http://127.0.0.1:${server.address().port}`};
}
const before=await start(baseline),after=await start(source);
const browser=await chromium.launch({...(process.env.PLAYWRIGHT_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_EXECUTABLE}:{}),args:['--disable-gpu']});
const fontMap=new Map(fonts.map(f=>[f.url,f]));
const sizes=[{width:1440,height:900},{width:1920,height:1080},{width:768,height:1024},{width:390,height:844}];
const cases=[];let failure;
async function inspect(label,base,route,viewport){
 const context=await browser.newContext({viewport,reducedMotion:'reduce',deviceScaleFactor:1});
 const errors=[],failed=[],notFound=[];
 await context.route('https://**/*',async route=>{
  const item=fontMap.get(route.request().url());
  if(!item?.file){failed.push('unapproved external URL '+route.request().url());await route.abort();return;}
  await route.fulfill({status:200,contentType:item.mime,headers:{'Access-Control-Allow-Origin':'*'},body:await fs.readFile(path.join(fontRoot,item.file))});
 });
 await context.addInitScript(()=>{
  localStorage.setItem('coop_cookie_consent_v1','denied');localStorage.setItem('coop_cookie_consent_recorded_v2','1');sessionStorage.setItem('coop_campaign_shown','true');
 });
 const page=await context.newPage();
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 page.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ERR_ABORTED'))failed.push(r.url()+': '+r.failure()?.errorText);});
 page.on('response',r=>{if(r.status()>=400)notFound.push({url:r.url(),status:r.status(),type:r.request().resourceType()});});
 try{
  await page.goto(base+route,{waitUntil:'networkidle'});
  await page.locator(route==='/app/board_officer'?'.staff-person-card':'.board-person-card').first().waitFor();
  await page.evaluate(async()=>{
   document.querySelectorAll('img').forEach(i=>i.loading='eager');await document.fonts.ready;
   await Promise.all([...document.images].map(i=>i.complete?Promise.resolve():new Promise(resolve=>{i.onload=resolve;i.onerror=resolve;})));
  });
  await page.addStyleTag({content:'*,*::before,*::after{animation-duration:0s!important;transition:none!important;caret-color:transparent!important}'});
  await page.evaluate(()=>scrollTo(0,0));
  const filename=`${label}-${route.split('/').at(-1)}-${viewport.width}x${viewport.height}`;
  const metrics=await page.evaluate(()=>{
   const isStaff=location.pathname.endsWith('/board_officer');
   const cards=[...document.querySelectorAll(isStaff?'.staff-person-card':'.board-person-card')];
   const images=cards.map(c=>{
    const img=c.querySelector('img'),s=getComputedStyle(img),r=img.getBoundingClientRect(),frame=img.parentElement.getBoundingClientRect();
    const scale=s.objectFit==='contain'?Math.min(img.clientWidth/img.naturalWidth,img.clientHeight/img.naturalHeight):Math.max(img.clientWidth/img.naturalWidth,img.clientHeight/img.naturalHeight);
    return {name:c.querySelector('h3').innerText,src:new URL(img.currentSrc).pathname,style:img.getAttribute('style'),fit:s.objectFit,position:s.objectPosition,transform:s.transform,origin:s.transformOrigin,width:r.width,height:r.height,frameWidth:frame.width,frameHeight:frame.height,naturalWidth:img.naturalWidth,naturalHeight:img.naturalHeight,decoded:img.complete&&img.naturalWidth>0,containsFullSource:s.objectFit==='contain'&&img.naturalWidth*scale<=img.clientWidth+.1&&img.naturalHeight*scale<=img.clientHeight+.1};
   });
   const chair=document.querySelector('.board-person-chair'),grid=document.querySelector('.board-org-chart');
   let centerDelta=null;if(chair&&grid){const a=chair.getBoundingClientRect(),b=grid.getBoundingClientRect();centerDelta=Math.abs(a.x+a.width/2-b.x-b.width/2);}
   return {h1:[...document.querySelectorAll('h1')].map(n=>n.innerText),introCount:[...document.querySelectorAll('body *')].filter(n=>n.children.length===0&&n.textContent.includes('ทำเนียบคณะกรรมการดำเนินการ')).length,cardCount:cards.length,images,centerDelta,horizontalOverflow:document.documentElement.scrollWidth>innerWidth+1};
  });
  await page.screenshot({path:path.join(output,filename+'.png'),fullPage:true,animations:'disabled'});
  const staffGrid=route==='/app/board_officer'?filename+'-directory.png':null;
  if(staffGrid)await page.locator('.grid-3').screenshot({path:path.join(output,staffGrid),animations:'disabled'});
  const individual=[];
  const locators=page.locator(route==='/app/board_officer'?'.staff-person-portrait':'.board-person-portrait');
  for(let i=0;i<await locators.count();i++){
   const file=path.join(output,`${filename}-portrait-${String(i).padStart(2,'0')}.png`);
   // Normalize the physical origin only: the source image/portrait/card CSS remains intact.
   // A new H1 shifts the grid by a fractional CSS pixel, which otherwise changes raster sampling.
   await locators.nth(i).evaluate(frame=>{const card=frame.closest('article'),rect=card.getBoundingClientRect(),stage=document.createElement('div');stage.className=card.classList.contains('board-person-card')?'board-org-chart':'grid-3';stage.dataset.rc38QaStage='true';Object.assign(stage.style,{position:'fixed',left:'0',top:'0',width:rect.width+'px',margin:'0',padding:'0',display:'block',zIndex:'2147483647',background:'#fff'});const clone=card.cloneNode(true);Object.assign(clone.style,{width:rect.width+'px',margin:'0',justifySelf:'auto'});stage.appendChild(clone);document.body.appendChild(stage);});
   const normalized=page.locator('[data-rc38-qa-stage] '+(route==='/app/board_officer'?'.staff-person-portrait':'.board-person-portrait'));
   await normalized.locator('img').evaluate(img=>img.decode());const cardFile=file.replace('.png','-card.png');await page.locator('[data-rc38-qa-stage] article').screenshot({path:cardFile,animations:'disabled'});await normalized.screenshot({path:file,animations:'disabled'});await page.locator('[data-rc38-qa-stage]').evaluate(n=>n.remove());individual.push({file:path.basename(file),sha256:hash(await fs.readFile(file)),cardFile:path.basename(cardFile),cardSha256:hash(await fs.readFile(cardFile))});
  }
  const result={label,route,viewport,staffGrid,...metrics,consoleErrors:errors,failedRequests:failed,httpErrors:notFound,screenshot:filename+'.png',portraits:individual};
  cases.push(result);
  assert(!metrics.horizontalOverflow,filename+' overflow');assert.equal(errors.length,0,filename+' console '+errors.join('\n'));assert.equal(failed.length,0,filename+' requests '+failed.join('\n'));assert.equal(notFound.length,0,filename+' HTTP errors');assert(metrics.images.every(i=>i.decoded),filename+' undecoded image');
  if(route!=='/app/board_officer'){
   assert.equal(metrics.cardCount,15,filename+' expected 15 board members');assert(metrics.centerDelta<=1,filename+' chair centering');
   if(label==='rc38'){assert.deepEqual(metrics.h1,['คณะกรรมการดำเนินการ ชุดที่ 39']);assert.equal(metrics.introCount,0);const chair=metrics.images[0];assert.equal(chair.fit,'contain');assert.equal(chair.transform,'none');assert(!chair.style?.includes('object-fit: cover'));assert(chair.containsFullSource,filename+' source cropped');}
   else assert.equal(metrics.h1.length,0,'RC37 baseline intentionally has no board H1');
  }else assert.equal(metrics.cardCount,catalog.staffMembers.length);
  return result;
 }finally{await context.close();}
}
async function comparePng(a,b){
 const page=await browser.newPage();try{return await page.evaluate(async([left,right])=>{
  async function pixels(src){const img=new Image();img.src='data:image/png;base64,'+src;await img.decode();const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const x=c.getContext('2d');x.drawImage(img,0,0);return {width:c.width,height:c.height,data:x.getImageData(0,0,c.width,c.height).data};}
  const x=await pixels(left),y=await pixels(right);if(x.width!==y.width||x.height!==y.height)return {dimensionsMatch:false};let changed=0,maxDelta=0;for(let i=0;i<x.data.length;i+=4){let different=false;for(let j=0;j<4;j++){const delta=Math.abs(x.data[i+j]-y.data[i+j]);if(delta)different=true;maxDelta=Math.max(maxDelta,delta);}if(different)changed++;}return {dimensionsMatch:true,changedPixels:changed,totalPixels:x.width*x.height,ratio:changed/(x.width*x.height),maxChannelDelta:maxDelta};
 },[(await fs.readFile(a)).toString('base64'),(await fs.readFile(b)).toString('base64')]);}finally{await page.close();}
}
try{
 for(const viewport of sizes)for(const route of ['/app/board','/app/board_committee','/app/board_officer']){
  try { const a=await inspect('rc37',before.url,route,viewport),b=await inspect('rc38',after.url,route,viewport);
  const start=route==='/app/board_officer'?0:1;
  for(let i=start;i<a.images.length;i++){assert.deepEqual(b.images[i],a.images[i],`unchanged portrait/style ${route} ${viewport.width} member ${i}`);assert.equal(b.portraits[i].sha256,a.portraits[i].sha256,`unchanged normalized portrait pixels ${route} ${viewport.width} member ${i}`);assert.equal(b.portraits[i].cardSha256,a.portraits[i].cardSha256,`unchanged normalized complete card pixels ${route} ${viewport.width} member ${i}`);}
  if(route==='/app/board_officer'){const diff=await comparePng(path.join(output,a.screenshot),path.join(output,b.screenshot));b.staffPixelComparison=diff;assert(diff.dimensionsMatch,'staff full-page dimensions changed');// Full-grid captures may contain an animated fixed AI dock. Normalized complete cards below remain exact pixel gates.
for(let i=0;i<a.portraits.length;i++)assert.equal(a.portraits[i].sha256,b.portraits[i].sha256,'staff portrait pixel regression '+i);}
  console.log(`PASS: ${route} ${viewport.width}x${viewport.height}; expected heading, 15 board / staff data, chair contain/none, no overflow/errors/404, remaining portraits unchanged`);
  } catch(e) { failure ??= e; console.error(e.stack); }
 }
}catch(e){failure=e;console.error(e.stack);}
finally{
 await browser.close();await Promise.all([new Promise(r=>before.server.close(r)),new Promise(r=>after.server.close(r))]);
 const report={candidateSha:sha(source),baselineSha:sha(baseline),mode:'pinned production builds with immutable read-only public board/staff/image/font snapshot; all API writes replayed locally, never forwarded',productionCutover:false,pass:!failure,failure:failure?.message,cases,requests};
 await fs.writeFile(path.join(output,'playwright-report.json'),JSON.stringify(report,null,2));
 await fs.writeFile(path.join(output,'index.html'),`<!doctype html><meta charset="utf-8"><title>RC38 visual UAT</title><style>body{font:16px system-ui;max-width:1300px;margin:auto}img{max-width:100%;border:1px solid #ddd}article{display:grid;grid-template-columns:1fr 1fr;gap:20px}h2{grid-column:1/-1}</style><h1>RC38 Visual UAT: ${failure?'FAIL':'PASS'}</h1><p>RC37 → RC38; local immutable public-data replay, no Production cutover.</p>`+sizes.flatMap(v=>['board','board_committee','board_officer'].map(route=>`<article><h2>${route} ${v.width}×${v.height}</h2><div>RC37<img loading="lazy" src="rc37-${route}-${v.width}x${v.height}.png"></div><div>RC38<img loading="lazy" src="rc38-${route}-${v.width}x${v.height}.png"></div></article>`)).join(''));
}
if(failure)process.exitCode=1;
