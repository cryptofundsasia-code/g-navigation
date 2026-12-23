import {labels, receiver} from './receiver.mjs'
const el = id => document.getElementById(id)
const distance = m => m<1000 ? m+' m' : (m/1000).toLocaleString('vi-VN',{maximumFractionDigits:2})+' km'
let frames=[], index=0, timer, accept
function render(f) {
  const active=f.state==='active' && f.step
  el('state').textContent=({active:'Đang dẫn đường',paused:'Tạm dừng',arrived:'Đã đến nơi',ended:'Đã kết thúc'})[f.state]
  el('step').textContent='BẢN TIN '+index+' / '+frames.length
  el('arrow').textContent=active?labels[f.turn][0]:({paused:'Ⅱ',arrived:'✓',ended:'■'})[f.state]||'◎'
  el('turn').textContent=active?labels[f.turn][1]:f.state==='active'?'Chờ chỉ dẫn':el('state').textContent
  el('dist').textContent=active?distance(f.meters):'—'
  el('speed').textContent=active?f.speed+(f.limit?' / '+f.limit:'')+' km/h':'— km/h'
  el('speed').classList.toggle('hot', f.overspeed)
  el('left').textContent=f.step?distance(f.remaining):'—'
  el('eta').textContent=f.step?Math.floor(f.eta/60)+' phút '+f.eta%60+' giây':'—'
  el('buzz').textContent=f.buzz?'Có':'Không'
}
function stop(){ clearInterval(timer); timer=null; el('play').textContent='Phát lại' }
function next(){
  if(!frames.length)return
  if(index===frames.length)index=0
  const dial=document.querySelector('article')
  dial.classList.remove('flash')
  if(!index)accept=receiver(frames[0].session,render,()=>dial.classList.add('flash'))
  accept(frames[index++])
  if(index===frames.length)stop()
}
function load(text){
  try {
    const data=text.trim().split(/\r?\n/).map(line=>JSON.parse(line))
    const check=receiver(data[0].session,()=>{})
    if(!data.every(check))throw Error()
    stop(); frames=data; index=0; el('err').textContent=''; next()
  } catch {el('err').textContent='Cần một phiên NDJSON hợp lệ, đúng thứ tự.'}
}
el('play').onclick=()=>{
  if(timer)return stop()
  if(!frames.length)return
  if(index===frames.length)index=0
  timer=setInterval(next,2000); el('play').textContent='Dừng phát'; next()
}
el('next').onclick=()=>{stop(); next()}
el('file').onchange=async e=>{
  const file=e.target.files[0]
  if(file && file.size<=2000000)load(await file.text())
  else el('err').textContent='Chọn tệp dưới 2 MB.'
}
try { const response=await fetch('./route.ndjson'); if(!frames.length)load(await response.text()) }
catch {el('err').textContent='Hãy mở tệp NDJSON.'}
