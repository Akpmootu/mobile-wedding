const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const admin=path.join(__dirname,'../public/admin.js');
test('LINE session must be a verified provider session with CSRF, not just an ok response',()=>{
 const {verifiedSession}=require(admin);
 assert.equal(verifiedSession({authenticated:true,provider:'line',name:'Admin',csrf:'token'}),true);
 for(const session of [null,{authenticated:false},{authenticated:true,provider:'google',csrf:'x'},{authenticated:true,provider:'line'},{authenticated:true,provider:'line',csrf:''}])assert.equal(verifiedSession(session),false);
});
test('login errors in the URL fragment become Thai messages; only well-formed LINE IDs are shown',()=>{
 const {loginError}=require(admin);const id='U'+'0123456789abcdef'.repeat(2);
 assert.equal(loginError(''),null);assert.equal(loginError('#other=1'),null);
 const denied=loginError('#login_error=denied&line_id='+id);assert.match(denied.message,/ไม่ได้รับสิทธิ์/);assert.equal(denied.lineId,id);
 assert.equal(loginError('#login_error=denied&line_id=<img src=x>').lineId,'');
 for(const [code,pattern] of [['cancelled',/ยกเลิก/],['state',/หมดอายุ|ไม่ถูกต้อง/],['failed',/ไม่สำเร็จ/],['not_configured',/ยังไม่ได้ตั้งค่า/],['weird',/ไม่สำเร็จ/]])assert.match(loginError('#login_error='+code).message,pattern);
});
function bootAdmin(responses,{hash='',responseHeaders={}}={}){
 const vm=require('node:vm');const elements=new Map();const calls=[];const replaced=[];let ready;
 const element=selector=>{if(!elements.has(selector))elements.set(selector,{hidden:false,value:'',textContent:'',innerHTML:'',dataset:{},elements:new Proxy({},{get:(target,key)=>target[key]??=( {value:'',checked:false,addEventListener(){},focus(){}} )}),classList:{toggle(){}},addEventListener(){},appendChild(){},setAttribute(){},focus(){},showModal(){},close(){},reset(){}});return elements.get(selector);};
 const context={console,URL,URLSearchParams,location:{origin:'https://studio.test',pathname:'/admin.html',hash},history:{replaceState:(...args)=>replaced.push(args)},setTimeout,clearTimeout,document:{querySelector:element,querySelectorAll:()=>[],addEventListener:(name,fn)=>{ready=fn;}},fetch:async(url,options)=>{calls.push([url,options]);const value=responses[url];if(value instanceof Error)throw value;const data=await (typeof value==='function'?value(options):value);return {ok:!data?.status||data.status<400,status:data?.status||200,headers:{get:name=>responseHeaders[url]?.[name]||null},json:async()=>data||{}};}};
 vm.runInNewContext(fs.readFileSync(admin,'utf8'),context);ready();
 return {elements,element,calls,replaced,flush:async()=>{for(let i=0;i<8;i++)await new Promise(resolve=>setImmediate(resolve));}};
}
test('unconfigured LINE login is blocked clearly without a password fallback',async()=>{
 const ui=bootAdmin({'/api/session':{authenticated:false},'/api/auth/config':{configured:false,provider:'line',loginUrl:null},'/api/health':{sheets:{configured:false,connected:false}}});await ui.flush();
 assert.equal(ui.element('#admin-workspace').hidden,true);assert.equal(ui.element('#line-login').hidden,true);assert.match(ui.element('#login-feedback').textContent,/ยังไม่ได้ตั้งค่า LINE/);assert.match(ui.element('#sheets-status').textContent,/ยังไม่ได้ตั้งค่า/);
 const html=fs.readFileSync(path.join(__dirname,'../public/admin.html'),'utf8');assert.doesNotMatch(html,/type="password"|id="login-form"/);assert.doesNotMatch(fs.readFileSync(admin,'utf8'),/['"]\/api\/login['"]/);
});
test('admin page offers LINE as the only sign-in method',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../public/admin.html'),'utf8'),js=fs.readFileSync(admin,'utf8');
 assert.match(html,/id="line-login"/);assert.match(html,/เข้าสู่ระบบด้วย LINE/);assert.match(html,/name="robots" content="noindex,nofollow"/);
 for(const source of [html,js])assert.doesNotMatch(source,/accounts\.google\.com\/gsi|google-signin|auth\/google|akaporn1234@gmail\.com/);
});
test('configured LINE button points at the server login route and a valid session opens the workspace',async()=>{
 const ui=bootAdmin({'/api/session':{authenticated:false},'/api/auth/config':{configured:true,provider:'line',loginUrl:'/api/auth/line',adminsConfigured:true},'/api/health':{sheets:{configured:true,connected:true}}});await ui.flush();
 assert.equal(ui.element('#line-login').hidden,false);assert.equal(ui.element('#line-login').href,'/api/auth/line');assert.equal(ui.element('#admin-workspace').hidden,true);
 const ok=bootAdmin({'/api/session':{authenticated:true,provider:'line',name:'คุณแอดมิน',csrf:'csrf-secret'},'/api/admin/cards':[], '/api/settings':{brand:'MOBILE WEDDING INVITATION'},'/api/health':{sheets:{configured:true,connected:true}}});await ok.flush();
 assert.equal(ok.element('#admin-workspace').hidden,false);assert.equal(ok.element('#login-panel').hidden,true);assert.match(ok.element('#signed-in-email').textContent,/LINE.*คุณแอดมิน/);
});
test('a denied LINE login shows the message and own LINE ID, then cleans the URL',async()=>{
 const id='U'+'f'.repeat(32);const ui=bootAdmin({'/api/session':{authenticated:false},'/api/auth/config':{configured:true,provider:'line',loginUrl:'/api/auth/line',adminsConfigured:false},'/api/health':{}},{hash:'#login_error=denied&line_id='+id});await ui.flush();
 assert.match(ui.element('#login-feedback').textContent,/ไม่ได้รับสิทธิ์/);assert.equal(ui.element('#line-user-id').textContent,id);assert.equal(ui.element('#line-user-id-row').hidden,false);assert.equal(ui.element('#admin-workspace').hidden,true);
 assert.deepEqual(ui.replaced,[[null,'','/admin.html']]);
});
test('session expiry returns to the LINE login panel',async()=>{
 const ui=bootAdmin({'/api/session':{authenticated:true,csrf:'old',provider:'line',name:'A'},'/api/admin/cards':{status:401,error:'Session expired'},'/api/auth/config':{configured:true,provider:'line',loginUrl:'/api/auth/line'},'/api/health':{}});await ui.flush();
 assert.equal(ui.element('#admin-workspace').hidden,true);assert.equal(ui.element('#login-panel').hidden,false);assert.equal(ui.element('#line-login').hidden,false);
});
test('logout uses CSRF and shows the LINE login again',async()=>{
 let authenticated=true;const ui=bootAdmin({'/api/session':()=>authenticated?{authenticated:true,csrf:'session-csrf',provider:'line',name:'A'}:{authenticated:false},'/api/auth/config':{configured:true,provider:'line',loginUrl:'/api/auth/line'},'/api/logout':()=>{authenticated=false;return {ok:true};},'/api/admin/cards':[], '/api/settings':{},'/api/health':{}});await ui.flush();
 assert.equal(ui.element('#admin-workspace').hidden,false);await ui.element('#logout').onclick({currentTarget:ui.element('#logout')});await ui.flush();
 const logout=ui.calls.find(([url])=>url==='/api/logout')[1];assert.equal(logout.headers['X-CSRF-Token'],'session-csrf');assert.equal(ui.element('#admin-workspace').hidden,true);assert.equal(ui.element('#line-login').hidden,false);
});
test('flat health config does not claim real connectivity without a probe',async()=>{
 for(const configured of [false,true]){const ui=bootAdmin({'/api/session':{authenticated:false},'/api/auth/config':{configured:false},'/api/health':{ok:true,sheetsConfigured:configured,source:configured?'google-sheets':'seed'}});await ui.flush();assert.match(ui.element('#sheets-status').textContent,configured?/ตั้งค่าแล้ว.*ยังไม่ยืนยัน/:/ยังไม่ได้ตั้งค่า/);assert.doesNotMatch(ui.element('#sheets-status').textContent,/เชื่อมต่อแล้ว/);}
});
test('verified Sheets card read updates status, survives late config-only health, and clears on read failure',async()=>{
 let releaseHealth;const responses={'/api/session':{authenticated:true,csrf:'token',provider:'line',name:'Admin'},'/api/admin/cards':[], '/api/settings':{},'/api/health':()=>new Promise(resolve=>{releaseHealth=resolve;})};
 const ui=bootAdmin(responses,{responseHeaders:{'/api/admin/cards':{'x-data-source':'google-sheets'}}});await ui.flush();
 assert.match(ui.element('#sheets-status').textContent,/เชื่อมต่อแล้ว/);
 releaseHealth({sheetsConfigured:true});await ui.flush();assert.match(ui.element('#sheets-status').textContent,/เชื่อมต่อแล้ว/);
 responses['/api/admin/cards']=new Error('Datastore unavailable');responses['/api/health']={sheetsConfigured:true};await ui.element('#refresh-cards').onclick();await ui.flush();
 assert.doesNotMatch(ui.element('#sheets-status').textContent,/เชื่อมต่อแล้ว/);
 for(const body of [[],{}]){const unverified=bootAdmin({'/api/session':{authenticated:true,csrf:'token',provider:'line',name:'Admin'},'/api/admin/cards':body,'/api/settings':{},'/api/health':{sheetsConfigured:true}});await unverified.flush();assert.doesNotMatch(unverified.element('#sheets-status').textContent,/เชื่อมต่อแล้ว/);}
});
test('stale card success cannot replace a newer failed read or restore verified status',async()=>{
 let releaseOld;const responses={'/api/session':{authenticated:true,csrf:'token',provider:'line',name:'Admin'},'/api/admin/cards':()=>new Promise(resolve=>{releaseOld=resolve;}),'/api/settings':{},'/api/health':{sheetsConfigured:true}};
 const ui=bootAdmin(responses,{responseHeaders:{'/api/admin/cards':{'x-data-source':'google-sheets'}}});await ui.flush();
 responses['/api/admin/cards']=new Error('Latest read failed');await ui.element('#refresh-cards').onclick();await ui.flush();
 const latestStatus=ui.element('#sheets-status').textContent;const latestCards=ui.element('#admin-list').innerHTML;
 assert.doesNotMatch(latestStatus,/เชื่อมต่อแล้ว/);
 releaseOld([{id:'old',title:'Stale card'}]);await ui.flush();
 assert.equal(ui.element('#sheets-status').textContent,latestStatus);assert.equal(ui.element('#admin-list').innerHTML,latestCards);
});
test('stale card failure cannot overwrite a newer verified read',async()=>{
 let rejectOld;const responses={'/api/session':{authenticated:true,csrf:'token',provider:'line',name:'Admin'},'/api/admin/cards':()=>new Promise((resolve,reject)=>{rejectOld=reject;}),'/api/settings':{},'/api/health':{sheetsConfigured:true}};
 const ui=bootAdmin(responses,{responseHeaders:{'/api/admin/cards':{'x-data-source':'google-sheets'}}});await ui.flush();
 responses['/api/admin/cards']=[{id:'new',title:'Latest card'}];await ui.element('#refresh-cards').onclick();await ui.flush();
 const latestStatus=ui.element('#sheets-status').textContent;const latestCards=ui.element('#admin-list').innerHTML;
 assert.match(latestStatus,/เชื่อมต่อแล้ว/);assert.match(latestCards,/Latest card/);
 rejectOld(new Error('Old read failed'));await ui.flush();
 assert.equal(ui.element('#sheets-status').textContent,latestStatus);assert.equal(ui.element('#admin-list').innerHTML,latestCards);
});
test('delayed health rejection cannot overwrite a newer verified card read',async()=>{
 let rejectHealth;const ui=bootAdmin({'/api/session':{authenticated:true,csrf:'token',provider:'line',name:'Admin'},'/api/admin/cards':[{id:'new',title:'Latest card'}],'/api/settings':{},'/api/health':()=>new Promise((resolve,reject)=>{rejectHealth=reject;})},{responseHeaders:{'/api/admin/cards':{'x-data-source':'google-sheets'}}});await ui.flush();
 const latestStatus=ui.element('#sheets-status').textContent;assert.match(latestStatus,/เชื่อมต่อแล้ว/);
 rejectHealth(new Error('Delayed probe failure'));await ui.flush();
 assert.equal(ui.element('#sheets-status').textContent,latestStatus);assert.match(ui.element('#admin-list').innerHTML,/Latest card/);
});
test('configured-but-disconnected Sheets is not success',async()=>{
 const ui=bootAdmin({'/api/session':{authenticated:false},'/api/auth/config':{configured:true,provider:'line',loginUrl:'/api/auth/line'},'/api/health':{sheets:{configured:true,connected:false}}});await ui.flush();assert.match(ui.element('#sheets-status').textContent,/เชื่อมต่อไม่ได้/);
});
test('new card editor starts in Modern and submits a backend-valid category',async()=>{
 let saved;const ui=bootAdmin({'/api/session':{authenticated:true,csrf:'token',provider:'line',name:'Admin'},'/api/health':{},'/api/admin/cards':()=>saved?[{id:'new',...saved}]:[],'/api/settings':{},'/api/cards':options=>{saved=JSON.parse(options.body);require('../lib/validation').validateCard(saved);return {id:'new'};}});await ui.flush();
 ui.element('#add-card').onclick();const form=ui.element('#card-form');assert.equal(form.elements.category.value,'Modern');
 form.elements.title.value='New card';form.elements.url.value='https://example.com/invite';await form.onsubmit({preventDefault(){}});
 assert.equal(saved.category,'Modern');assert.equal(ui.element('#global-feedback').textContent,'บันทึกการ์ดแล้ว');
});
test('blank cover is normalized before create and readback, toggle sends only one mutable field',async()=>{
 let cards=[];const ui=bootAdmin({'/api/session':{authenticated:true,csrf:'token',provider:'line',name:'Admin'},'/api/health':{},'/api/admin/cards':()=>cards.map(c=>({...c})), '/api/settings':{},'/api/cards':options=>{const payload=JSON.parse(options.body);cards=[{id:'one',...payload,cover:payload.cover||'/assets/card-1.jpg'}];return {id:'one'};},'/api/cards/one':options=>{Object.assign(cards[0],JSON.parse(options.body));return {ok:true};}});await ui.flush();
 const form=ui.element('#card-form');form.elements.title.value='Test';form.elements.url.value='https://example.com';form.elements.sort_order.value='0';form.elements.published.checked=true;await form.onsubmit({preventDefault(){}});
 assert.equal(JSON.parse(ui.calls.find(([url])=>url==='/api/cards')[1].body).cover,'/assets/card-1.jpg');assert.equal(ui.element('#global-feedback').textContent,'บันทึกการ์ดแล้ว');
 const toggle={dataset:{toggle:'published',id:'one'}};await ui.element('#admin-list').onclick({target:{closest:selector=>selector==='[data-toggle]'?toggle:null}});assert.deepEqual(JSON.parse(ui.calls.find(([url])=>url==='/api/cards/one')[1].body),{published:false});
});
test('cover compression scales to 900px, iterates JPEG quality, and enforces 160KB',async()=>{
 const {compressCover}=require(admin);assert.equal(typeof compressCover,'function');let closed=false,draws=[],qualities=[];
 const image={width:1800,height:1200,close(){closed=true;}};const canvas={width:0,height:0,getContext:()=>({fillRect(){},drawImage(...args){draws.push(args);}}),toBlob(callback,type,quality){qualities.push(quality);assert.equal(type,'image/jpeg');callback(new Blob([new Uint8Array(quality>.7?180000:150000)],{type}));}};
 const blob=await compressCover({type:'image/png',size:1000000},{decode:async()=>image,makeCanvas:()=>canvas});assert.equal(blob.type,'image/jpeg');assert.ok(blob.size<=160*1024);assert.equal(canvas.width,900);assert.equal(canvas.height,600);assert.ok(qualities.length>1);assert.ok(draws.length);assert.equal(closed,true);
 canvas.toBlob=cb=>cb(new Blob([new Uint8Array(170000)],{type:'image/jpeg'}));await assert.rejects(compressCover({type:'image/png',size:1},{decode:async()=>image,makeCanvas:()=>canvas}),/160/);
 await assert.rejects(compressCover({type:'image/svg+xml',size:1}),/JPEG/);
 canvas.toBlob=cb=>cb(null);await assert.rejects(compressCover({type:'image/png',size:1},{decode:async()=>image,makeCanvas:()=>canvas}),/JPEG/);
});
test('cover validation restricts MIME and five megabyte upload limit',()=>{assert.ok(fs.existsSync(admin),'admin implementation must exist');const {validateCover}=require(admin);assert.equal(validateCover({type:'image/webp',size:5*1024*1024}), '');assert.match(validateCover({type:'image/svg+xml',size:1}),/JPEG/);assert.match(validateCover({type:'image/png',size:5*1024*1024+1}),/5 MB/);});
