import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {createServer} from 'vite';
import react from '@vitejs/plugin-react';
const require=createRequire(path.resolve(process.env.PLAYWRIGHT_PACKAGE_ROOT||'.','package.json'));const{chromium}=require('playwright');
const before=process.env.ADMIN_UI_BASELINE==='1';const port=before?5197:5196;
const out=`storage/tmp/admin-ui-qa/${before?'before':'after'}`;await fs.mkdir(out,{recursive:true});
const plugin={name:'isolated-admin-presentations',enforce:'pre',load(id){const relative=path.relative(process.cwd(),id).replaceAll('\\','/');
  if(before&&relative==='src/components/admin/AdminUI.css')return '';
  if(before&&(/src\/pages\/Admin[^/]+\.jsx$/.test(relative)||['src/pages/ContentAdminPage.jsx','src/pages/PublicContentAdminPage.jsx','src/components/member/AdminMemberShell.jsx','src/components/admin/AdminControlCenterShell.jsx','src/components/admin/AdminControlCenter.css','src/components/dashboard/DashboardHeader.jsx'].includes(relative)))return execFileSync('git',['show',`8ac8202:${relative}`],{encoding:'utf8'});
  if(relative==='src/context/AuthContext.jsx')return 'export const useAuth=()=>({user:{id:900,name:"Fixture administrator",role:"super_admin",permissions:[]},isLoggedIn:true,sessionStatus:"online",can:()=>true,logout:async()=>{},refreshSession:async()=>{},setShowAuthModal:()=>{}});';
  if(relative==='src/context/ToastContext.jsx')return 'export const useToast=()=>({toast:{success:()=>{},error:()=>{},info:()=>{},warning:()=>{}},confirmDialog:async()=>false});';
},configureServer(vite){vite.middlewares.use('/__admin_fixture',async(request,response)=>{response.setHeader('Content-Type','text/html');response.end(await vite.transformIndexHtml('/__admin_fixture',`<html lang="th"><script>window.__adminBaseline=${before}</script><meta name="viewport" content="width=device-width,initial-scale=1"><body><div id="root"></div><script type="module" src="/tests/fixtures/AdminUI.jsx"></script></body></html>`));});}};
const server=await createServer({configFile:false,cacheDir:`storage/tmp/vite-admin-ui-${before?'before':'after'}`,plugins:[plugin,react()],resolve:{alias:{'react-router-dom':'react-router'}},server:{host:'127.0.0.1',port,strictPort:true,watch:{ignored:['**/public/app/**','**/storage/tmp/**']}},optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','react-router','lucide-react','quill','dompurify','canvas-confetti','clsx']}});
let browser,qaPage;const qaErrors=[];
try{
  await server.listen();browser=await chromium.launch(process.env.PLAYWRIGHT_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_EXECUTABLE}:{});
  const page=await browser.newPage({reducedMotion:'reduce'});qaPage=page;page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',error=>{errors.push(error.message);qaErrors.push(error.message);});
  const roles=[{id:1,name:'Fixture Super Admin',slug:'super_admin',permissions:['news.view'],users:1,builtin:true,protected:true,version:'fixture-v1'},{id:2,name:'Fixture editor',slug:'fixture_editor',permissions:['news.view'],users:1,builtin:false,protected:false,version:'fixture-v2'}];
  let operationCalls=0,verificationCalls=0,roleWrites=0,galleryWrites=0,verified=false,scenario='required';
  const json=(route,body,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
  await page.route('**/csrf-token',route=>json(route,{token:'synthetic-csrf'}));
  await page.route('**/api/**',route=>{
    const request=route.request(),url=new URL(request.url()),pathname=url.pathname;
    if(pathname==='/api/auth/mfa/step-up'){
      verificationCalls++;if(scenario==='rate-limit')return json(route,{success:false,code:'STEP_UP_MFA_RATE_LIMITED',message:'Fixture rate limited'},429);if(scenario==='replay')return json(route,{success:false,code:'STEP_UP_MFA_REPLAY_BLOCKED',message:'Fixture replay blocked'},403);const input=request.postDataJSON();if(input.code!=='123456')return json(route,{success:false,code:'STEP_UP_MFA_INVALID',message:'รหัสไม่ถูกต้อง'},403);
      verified=true;return json(route,{success:true,code:'STEP_UP_MFA_VERIFIED'});
    }
    if(pathname==='/api/admin/access/roles'){
      if(request.method()==='POST'){roleWrites++;if(!verified)return json(route,{success:false,code:'STEP_UP_MFA_REQUIRED',message:'Step-Up required'},403);verified=false;roles.push({...request.postDataJSON(),id:8,users:0,builtin:false,protected:false,version:'fixture-v8'});return json(route,{success:true});}
      return json(route,{success:true,roles,modules:{news:'ข่าวประชาสัมพันธ์',members:'ข้อมูลสมาชิก'},actions:{view:'ดูข้อมูล',create:'เพิ่ม',update:'แก้ไข',delete:'ลบ'},catalog:{news:['view','create','update','delete'],members:['view','update']}});
    }
    if(pathname==='/api/admin/access/users')return json(route,{success:true,page:1,total:1,users:[{id:901,name:'Fixture staff',username:'fixture.staff',email:'staff@example.invalid',status:'active',roles:[roles[1]],version:'fixture-account-v1'}]});
    if(pathname==='/api/admin/news'){if(request.method()==='POST'){const body=request.postDataJSON();assert.equal(body.gallery_images.length,1);assert.equal(body.gallery_images[0].alt,'Synthetic activity alt');assert.ok(body.gallery_images[0].src.startsWith('data:image/png;base64,'));galleryWrites++;}return json(route,{success:true,data:[]});}
    if(pathname==='/api/admin/staff/')return json(route,{success:true,staff:[{id:901,name:'Fixture staff',username:'fixture.staff',email:'staff@example.invalid',role_name:'Fixture editor',role_slug:'fixture_editor',status:'active',mfa:{enrolled:true},google:{linked:true}},{id:901,name:'Fixture staff',username:'fixture.staff',email:'staff@example.invalid',role_name:'Fixture reviewer',role_slug:'fixture_reviewer',status:'active',mfa:{enrolled:true},google:{linked:true}}],invitations:[],roles});
    if(pathname==='/api/admin/dashboard/summary')return json(route,{success:true,kpis:[{key:'active_staff',title:'บัญชีทดสอบ',value:1,unit:'บัญชี',subtitle:'Synthetic fixture',variant:'primary'}]});
    if(pathname==='/api/admin/dashboard/trends')return json(route,{success:true,charts:{}});
    if(pathname==='/api/admin/backups')return json(route,{success:true,total_backups:1,total_size_mb:1,verified_backups:1,latest_backup_at:'2026-10-29 10:00:00',recent_history:[{filename:'fixture-backup.sql',category_label:'Fixture backup',size_kb:1,created_at:'2026-10-29 10:00:00',integrity_verified:true}],categories_status:[]});
    if(pathname==='/api/admin/approvals')return json(route,{success:true,restore_execution_enabled:false,requests:[{id:1,request_no:'FIXTURE-SELF',action_key:'backup.restore.request',target_id:'fixture-backup.sql',requested_by:900,requested_by_name:'Fixture administrator',status:'pending',created_at:'2026-10-29 10:00:00',expires_at:'2099-01-01 00:00:00',reason:'Synthetic fixture only'},{id:2,request_no:'FIXTURE-OTHER',action_key:'backup.restore.request',target_id:'fixture-backup.sql',requested_by:901,requested_by_name:'Fixture maker',status:'pending',created_at:'2026-10-29 10:00:00',expires_at:'2099-01-01 00:00:00',reason:'Synthetic fixture only'},{id:3,request_no:'FIXTURE-APPROVED',action_key:'backup.restore.request',target_id:'fixture-backup.sql',requested_by:901,reviewed_by:902,status:'approved',expires_at:'2099-01-01 00:00:00'}]});
    // Other module fixtures deliberately exercise safe API-unavailable states, not fake metrics.
    return json(route,{success:false,message:'ข้อมูลทดสอบ: API ส่วนนี้ยังไม่เชื่อมต่อ'},503);
  });
  await page.route('**/__test-action',route=>{operationCalls++;if(scenario==='server-error')return json(route,{message:'Fixture unavailable',code:'INTERNAL_ERROR'},500);if(scenario==='revoked')return json(route,{message:'Fixture session revoked',code:'SESSION_REVOKED'},401);if(!verified||scenario==='always-required')return json(route,{message:'Fixture requires MFA',code:scenario==='expired'?'STEP_UP_MFA_EXPIRED':scenario==='consumed'?'STEP_UP_MFA_ALREADY_CONSUMED':'STEP_UP_MFA_REQUIRED'},403);verified=false;return json(route,{success:true});});
  const goto=async(kind,width=1440,theme='light')=>{await page.setViewportSize({width,height:1000});await page.goto(`http://127.0.0.1:${port}/__admin_fixture?kind=${kind}&theme=${theme}`);if(!before||!['access','workspace','content','publicContent','cms','ledDashboard','ledSearch','ledReview','ledBatch','ledSchema'].includes(kind))await page.locator(before&&kind.startsWith('member')||before&&kind==='dividendImport'?'.member-admin-layout':'.acc-shell').waitFor();};
  if(!before){
  await goto('access');
  const nav = page.locator('.acc-sidebar-nav');
  const account = page.locator('.acc-account-menu');
  const accountToggle = account.locator('.acc-account-trigger');
  await accountToggle.waitFor();
  assert.equal(await accountToggle.getAttribute('aria-expanded'),'false','profile closed by default');
  await accountToggle.click();
  assert.equal(await accountToggle.getAttribute('aria-expanded'),'true','profile opens');
  await account.getByRole('button',{name:'โหมดมืด'}).waitFor();
  await account.getByRole('button',{name:'รหัสผ่าน'}).waitFor();
  await account.getByRole('link',{name:'หน้าเว็บ'}).waitFor();
  await account.getByRole('button',{name:'ออกระบบ'}).waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await accountToggle.getAttribute('aria-expanded'),'false','Escape closes profile');
  assert.equal(await page.locator('.acc-account-footer').count(),0,'account panel removed from footer');
  assert.equal(await page.locator('.acc-sidebar-footer').count(),0,'account card removed from sidebar');
  assert.ok(await nav.isVisible(),'navigation stays visible and scrollable');
  assert.equal(await nav.evaluate(el=>getComputedStyle(el).overflowY),'auto','navigation scrolls independently');
  const desktopSidebar = page.locator('.acc-sidebar');
  const sidebarBounds = await desktopSidebar.boundingBox();
  const viewportSize = page.viewportSize();
  assert.ok(sidebarBounds && viewportSize,'sidebar and viewport dimensions available');
  assert.ok(Math.abs(sidebarBounds.y) <= 2,'desktop sidebar starts at viewport top');
  assert.ok(Math.abs(sidebarBounds.height - viewportSize.height) <= 2,'desktop sidebar fills viewport height');
  assert.equal(await desktopSidebar.evaluate(el=>getComputedStyle(el).position),'fixed','desktop sidebar stays visible while page scrolls');
  await page.evaluate(() => window.scrollTo(0, 600));
  const afterScroll = await desktopSidebar.boundingBox();
  assert.ok(Math.abs(afterScroll.y) <= 2,'desktop sidebar remains pinned after scrolling');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.setViewportSize({width:390,height:720});
  await page.getByRole('button',{name:'เปิดเมนูผู้ดูแลระบบ'}).click();
  const mobileSidebar = page.locator('.acc-sidebar');
  const mobileBounds = await mobileSidebar.boundingBox();
  assert.ok(mobileBounds && Math.abs(mobileBounds.height - 720)<=2,'mobile sidebar fills viewport');
  assert.ok(mobileBounds.width <= 346,'mobile sidebar leaves backdrop visible');
  assert.equal(await nav.evaluate(el=>getComputedStyle(el).overflowY),'auto','mobile menu can scroll');
  await mobileSidebar.getByRole('button',{name:'ปิดเมนูผู้ดูแลระบบ',exact:true}).click();
  await page.setViewportSize({width:1280,height:720});


  const footerUtilities = page.getByRole('button',{name:'ระบบทั้งหมด'});
  await footerUtilities.waitFor();
  assert.equal(await footerUtilities.getAttribute('aria-expanded'),'false','system footer closed by default');
  await footerUtilities.click();
  assert.equal(await page.getByRole('button',{name:'ปิดเมนูระบบ'}).getAttribute('aria-expanded'),'true','system footer expands on click');
  await page.getByRole('navigation',{name:'เมนูเครื่องมือระบบ'}).getByRole('link',{name:'ภาพรวมการสำรองข้อมูล'}).waitFor();
  await page.getByRole('button',{name:'ปิดเมนูระบบ'}).click();
  assert.equal(await footerUtilities.getAttribute('aria-expanded'),'false','system footer closes on click');
  await page.getByRole('button',{name:'เพิ่มบทบาท',exact:true}).click();
  const editor=page.getByRole('dialog',{name:'เพิ่มบทบาท',exact:true});await editor.getByLabel('ชื่อบทบาท').fill('Fixture reviewer');await editor.getByLabel('รหัสภาษาอังกฤษ').fill('fixture_reviewer');await editor.getByRole('checkbox',{name:'ข่าวประชาสัมพันธ์: ดูข้อมูล',exact:true}).check();
  await page.screenshot({path:`${out}/role-modal-light-1440.png`,fullPage:true,animations:'disabled',timeout:60000});
  await editor.getByRole('button',{name:'บันทึกบทบาท',exact:true}).click();await page.getByRole('button',{name:'ยืนยันดำเนินการ',exact:true}).click();
  const mfa=page.getByRole('dialog',{name:'ยืนยันตัวตนสำหรับคำสั่งสำคัญ',exact:true});await mfa.getByLabel('รหัสยืนยัน 6 หลัก').fill('000000');await mfa.getByRole('button',{name:'ยืนยันและทำคำสั่งนี้',exact:true}).click();await mfa.getByText('รหัสไม่ถูกต้อง',{exact:true}).waitFor();await page.screenshot({path:`${out}/stepup-error-light-1440.png`,fullPage:true,animations:'disabled',timeout:60000});
  await mfa.getByLabel('รหัสยืนยัน 6 หลัก').fill('123456');await mfa.getByRole('button',{name:'ยืนยันและทำคำสั่งนี้',exact:true}).click();await page.getByText('Fixture reviewer',{exact:true}).first().waitFor();assert.equal(roleWrites,2);assert.equal(verificationCalls,2);
  await goto('action');operationCalls=0;verified=false;await page.getByRole('button',{name:'ทำคำสั่งทดสอบ'}).click();await mfa.getByLabel('รหัสยืนยัน 6 หลัก').fill('123456');await mfa.getByRole('button',{name:'ยืนยันและทำคำสั่งนี้',exact:true}).click();await page.getByText('ACTION_OK',{exact:true}).waitFor();assert.equal(operationCalls,2);
  scenario='always-required';verified=false;operationCalls=0;await page.getByRole('button',{name:'ทำคำสั่งทดสอบ'}).click();await mfa.getByLabel('รหัสยืนยัน 6 หลัก').fill('123456');await mfa.getByRole('button',{name:'ยืนยันและทำคำสั่งนี้',exact:true}).click();await page.getByText('STEP_UP_MFA_REQUIRED',{exact:true}).waitFor();assert.equal(operationCalls,2,'retry bounded to one');
  for(const [mode,expected] of [['server-error','INTERNAL_ERROR'],['revoked','SESSION_REVOKED']]){scenario=mode;operationCalls=0;await page.getByRole('button',{name:'ทำคำสั่งทดสอบ'}).click();await page.getByText(expected,{exact:true}).waitFor();assert.equal(operationCalls,1);assert.equal(await mfa.isVisible(),false);}
  for(const mode of ['expired','consumed']){scenario=mode;verified=false;operationCalls=0;await page.getByRole('button',{name:'ทำคำสั่งทดสอบ'}).click();await mfa.getByLabel('รหัสยืนยัน 6 หลัก').fill('123456');await mfa.getByRole('button',{name:'ยืนยันและทำคำสั่งนี้',exact:true}).click();await page.getByText('ACTION_OK',{exact:true}).waitFor();assert.equal(operationCalls,2);}
  for(const [mode,text] of [['rate-limit','ลองหลายครั้งเกินกำหนด กรุณารอแล้วลองใหม่'],['replay','รหัสนี้ถูกใช้แล้ว กรุณารอรหัสรอบใหม่']]){scenario=mode;verified=false;operationCalls=0;await page.getByRole('button',{name:'ทำคำสั่งทดสอบ'}).click();await mfa.getByLabel('รหัสยืนยัน 6 หลัก').fill('123456');await mfa.getByRole('button',{name:'ยืนยันและทำคำสั่งนี้',exact:true}).click();await mfa.getByText(text,{exact:true}).waitFor();await mfa.getByRole('button',{name:'ยกเลิก',exact:true}).click();await page.getByText('ACTION_CANCELLED',{exact:true}).waitFor();assert.equal(operationCalls,1);}
  scenario='required';verified=false;operationCalls=0;await page.getByRole('button',{name:'ทำคำสั่งทดสอบ'}).click();await mfa.waitFor();await page.evaluate(()=>window.__fixtureNavigate('/__alternate'));await mfa.waitFor({state:'hidden'});assert.equal(operationCalls,1,'navigation cancels pending operation without retry');
  assert.ok(!await page.evaluate(()=>JSON.stringify(localStorage).includes('123456')),'OTP is not stored');
  await goto('approvals');await page.getByText('FIXTURE-SELF',{exact:true}).waitFor();assert.equal(await page.getByRole('row').filter({hasText:'FIXTURE-SELF'}).getByRole('button',{name:'อนุมัติ',exact:true}).count(),0,'maker cannot approve self');assert.equal(await page.getByRole('row').filter({hasText:'FIXTURE-OTHER'}).getByRole('button',{name:'อนุมัติ',exact:true}).count(),1);assert.equal(await page.getByRole('button',{name:'กู้คืนตามคำขอ',exact:true}).isDisabled(),true,'restore policy locked');
  await goto('content');await page.getByRole('button',{name:'เพิ่มข่าว',exact:true}).click();await page.getByLabel('หัวข้อข่าว').fill('Synthetic activity');await page.locator('.ql-editor').fill('Synthetic activity body');await page.getByLabel('เพิ่มภาพหลายภาพ').setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a6V0AAAAASUVORK5CYII=','base64')});await page.locator('.gallery-editor img').waitFor();await page.getByLabel('ข้อความทดแทนภาพ').fill('Synthetic activity alt');await page.getByRole('button',{name:'บันทึก',exact:true}).click();await page.locator('.admin-module > p[role="status"]').filter({hasText:'บันทึกร่าง / ส่งตรวจแล้ว ยังไม่เผยแพร่'}).waitFor();assert.equal(galleryWrites,1,'gallery editor and shared admin shell preserve album payload');
  await goto('users');await page.getByText('Fixture staff',{exact:true}).first().waitFor();assert.equal(await page.getByRole('table',{name:'ทะเบียนเจ้าหน้าที่และ MFA'}).locator('tbody tr').count(),1,'staff roles are grouped by account');
  await goto('access',390);const opener=page.getByRole('button',{name:'เปิดเมนูผู้ดูแลระบบ',exact:true});await opener.click();await page.getByRole('dialog',{name:'เมนูศูนย์ควบคุมผู้ดูแลระบบ'}).waitFor();await page.keyboard.press('Escape');await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='เปิดเมนูผู้ดูแลระบบ');
  await page.getByRole('button',{name:'เพิ่มบทบาท',exact:true}).click();await page.getByRole('dialog',{name:'เพิ่มบทบาท',exact:true}).waitFor();await page.screenshot({path:`${out}/role-modal-light-390.png`,fullPage:true,animations:'disabled',timeout:60000});await page.keyboard.press('Escape');
  roles.splice(2);
  }
  const sections=['access','dashboard','visitor-analytics','operations','users','roles','permissions','departments','audit-logs','security','sessions','mfa','backups','backups-history','health','reports','settings','approvals','workspace','content','publicContent','cms','membersDashboard','members','memberDetail','membersHealth','dividendImport','ledDashboard','ledSearch','ledReview','ledBatch','ledSchema'];
  const findings=[];
  for(const theme of ['light','dark'])for(const width of [390,768,1440])for(const kind of sections.filter(kind=>!before||kind!=='approvals')){
    await goto(kind,width,theme);await page.getByText('กำลังโหลด component…',{exact:true}).waitFor({state:'hidden'});
    // Wait for asynchronous fixture responses and layout, without polling or refreshing the page.
    await page.waitForTimeout(150);
    if(!before)assert.equal(await page.locator('.acc-shell').count(),1,`one shared shell for ${kind}`);
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);findings.push({kind,width,theme,overflow});
    await page.screenshot({path:`${out}/${kind}-${theme}-${width}.png`,fullPage:true,animations:'disabled',timeout:60000});
  }
  for(const width of [360,1024,1920]){await goto('access',width);await page.getByText('Fixture staff',{exact:true}).first().waitFor();findings.push({kind:'access',width,theme:'light',overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)});await page.screenshot({path:`${out}/access-light-${width}.png`,fullPage:true,animations:'disabled',timeout:60000});}
  await fs.writeFile(`${out}/findings.json`,JSON.stringify({findings,errors},null,2));if(!before){assert.deepEqual(errors,[],'no uncaught JS exceptions');assert.deepEqual(findings.filter(item=>item.overflow),[],'no horizontal page overflow');}
  console.log(before?`BASELINE: ${findings.length} screenshots; ${errors.length} reported JS errors (see findings.json)`:`PASS: Access CRUD/Step-Up invalid+valid, bounded retries, no retry on 401/500, no OTP storage, self-approval guard, restore lock, staff contract, drawer Escape/focus and ${findings.length} responsive presentation screenshots`);
}catch(error){if(qaPage){await qaPage.screenshot({path:`${out}/failure.png`,fullPage:true,animations:'disabled',timeout:60000});console.log(JSON.stringify(await qaPage.evaluate(()=>({alerts:[...document.querySelectorAll('[role="alert"]')].map(node=>node.textContent),fields:[...(document.querySelector('.admin-module form')?.querySelectorAll('input,select,textarea')||[])].map(node=>({label:node.closest('label')?.textContent,type:node.type,required:node.required,hasValue:!!node.value,valid:node.validity.valid,message:node.validationMessage}))}))));}console.log(JSON.stringify({pageErrors:qaErrors}));throw error;}finally{await browser?.close();await server.close();}
