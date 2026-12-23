const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
 for(const width of [390,1366]){
  const page=await browser.newPage({viewport:{width,height:860}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.hostname==='127.0.0.1')return r.continue()
   if(u.hostname==='valhalla1.openstreetmap.de')return r.fulfill({json:{trip:{legs:[{shape:'_p~iF~ps|U_ulLnnqC_mqNvxq`@',summary:{time:300},maneuvers:[{type:11,begin_shape_index:1}]}]}}})
   if(u.hostname==='photon.komoot.io')return r.fulfill({json:{features:[{geometry:{coordinates:[1,2]},properties:{name:'Hà Nội'}}]}})
   return r.abort()
  })
  await page.goto('http://127.0.0.1:8200/')
  page.setDefaultTimeout(6000)
  await page.click('#online')
  await page.waitForSelector('#directions li',{state:'attached'})
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await page.click('#play');await page.waitForFunction(()=>+document.querySelector('#progress').value>0)
  await page.click('#play')
  await page.click('#shapes button:nth-child(3)')
  assert.match(await page.getAttribute('#dial','class'),/band/)
  await page.click('#credits');assert.equal(await page.locator('#list a').count(),17);await page.keyboard.press('Escape')
  await page.fill('#to','Hà Nội');await page.click('#find');await page.click('#results button')
  await page.click('#route')
  const d=page.waitForEvent('download');await page.click('#export')
  const json=JSON.parse(require('fs').readFileSync(await (await d).path()))
  assert.equal(json.steps[0].turn,'right');assert.equal(json.demo,false)
  assert.deepEqual(errors,[])
  await page.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
