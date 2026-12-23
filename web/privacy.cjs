const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox']})
 try{
   const origin='http://127.0.0.1:8200'
   const p=await browser.newPage({viewport:{width:360,height:740}})
   const requests=[]
   p.on('request',request=>requests.push(request.url()))
   const response=await p.goto(origin+'/privacy/')
   assert.equal(response.status(),200)
   assert(!response.headers()['set-cookie'])
   assert.equal(await p.locator('script,iframe,object,embed').count(),0)
   assert.equal(await p.locator('time').getAttribute('datetime'),'2026-12-23')
   assert((await p.innerText('body')).includes('Trang này không đặt cookie, không chạy JavaScript và không dùng công cụ phân tích hay quảng cáo.'))
   assert((await p.innerText('body')).includes('hỏi lại sự đồng ý khi pháp luật yêu cầu'))
   assert.deepEqual(requests,[origin+'/privacy/'])
   assert.deepEqual(await p.context().cookies(),[])
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   await p.goto(origin)
   await p.click('#offline')
   await p.click('#play')
   await p.waitForFunction(()=>+document.querySelector('#progress').value>0)
   await p.fill('#to','Hà Nội')
   await p.click('#find')
   assert(requests.every(url=>new URL(url).origin===origin))
   assert.deepEqual(await p.context().cookies(),[])
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
