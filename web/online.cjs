// Explicit manual check with public landmarks. No user location or account required.
const {chromium}=require('playwright-core')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const p=await b.newPage({viewport:{width:1366,height:880}})
   p.on('pageerror',e=>console.log(e.message))
   p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
   await p.goto('http://127.0.0.1:8201/',{waitUntil:'domcontentloaded'})
   await p.click('#online')
  await p.waitForSelector('#directions li',{state:'attached'})
   await p.click('#route')
   await p.waitForSelector('#route:enabled')
   console.log('Valhalla',await p.innerText('#note'))
   await p.fill('#to','Ho Chi Minh City')
   await p.click('#find')
   await p.waitForTimeout(5000)
   console.log('Photon',await p.locator('#results button').count())
   await p.click('#reset')
   await p.waitForTimeout(4000)
   console.log('MapLibre',await p.innerText('#mapstate'),await p.getAttribute('#map','class'))
   await p.screenshot({path:'preview.png'})
 } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
