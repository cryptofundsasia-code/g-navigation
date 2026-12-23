import {context} from './context.mjs'
import {sources,coord,layer,search,requestRoute,modes} from './sources.mjs'
import {prepare,parseRoute,turns} from './route.mjs'
import {$,viewport,paint} from './view.mjs'

const report=text=>$('note').textContent=text
const fields=['from','to'],pins=[],local=new Map()
const view=viewport(point=>choose(active,point),report)
let online=false
let active=0,choice=0,track,frame,playing,watch=null,speech=false,announced=-1,revision=0,dirty=false
const demo=await fetch('./mobile/phone/src/main/assets/demo.json').then(r=>r.json())
const nameOf=p=>p[1].toFixed(5)+', '+p[0].toFixed(5)
const distance=n=>n>=1000?(n/1000).toLocaleString('vi-VN',{maximumFractionDigits:1})+' km':n+' m'
const clock=date=>new Date(date).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})
function group(id,idx,callback){
 const children=[...$(id).children]
 children.forEach((b,i)=>{
   b.classList.toggle('active',idx===i)
   b.setAttribute('aria-pressed',String(idx===i))
   b.onclick=()=>{group(id,i,callback);callback(i)}
 })
}
group('modes',0,i=>{if(i!==choice){choice=i;invalidate()}})
group('shapes',0,i=>$('dial').className='dial '+['','square','band'][i])
function stop(){
 clearInterval(playing);playing=null
 if(watch!==null)navigator.geolocation.clearWatch(watch)
 watch=null
 $('gps').lastChild.textContent='Theo GPS'
 $('play').textContent='Phát thử'
 $('progress').disabled=dirty
 $('mode').textContent=track?.doc.demo?'Mẫu':'Xem trước'
 window.speechSynthesis?.cancel()
}
function invalidate(){
 dirty=true;revision++;stop()
 $('results').replaceChildren()
 for(const id of ['play','gps','export','progress'])$(id).disabled=true
 $('badge').textContent='TUYẾN CŨ'
 $('mode').textContent='Chưa tính lại'
 report('Tuyến đang hiển thị chưa cập nhật. Chọn Tìm đường.')
}
function choose(i,point,label=nameOf(point)){
 invalidate()
 pins[i]=point
 $(fields[i]).value=label
 active=1-i
 view.markers(pins.filter(Boolean))
 report('Đã chọn '+(i?'điểm đến':'điểm đi')+'. Chọn Tìm đường để cập nhật.')
}
function parsePoint(text){
 const parts=text.split(',').map(x=>x.trim())
 const p=parts.map(Number).reverse()
 return parts.every(Boolean)&&coord(p)?p:null
}
fields.forEach((id,i)=>{
 $(id).onfocus=()=>active=i
 $(id).oninput=()=>{invalidate();active=i;pins[i]=parsePoint($(id).value)}
})
$('swap').onclick=()=>{
 pins.reverse()
 const old=$('to').value
 $('to').value=$('from').value;$('from').value=old
 invalidate();view.markers(pins.filter(Boolean))
}
async function find(i){
 const q=$(fields[i]).value.trim()
 if(!q)return report('Nhập địa điểm hoặc chọn trên bản đồ.')
 const point=parsePoint(q)
 if(point)return choose(i,point)
 const rev=++revision
 const el=$('results');el.replaceChildren()
 function result({point,name}){
   const b=document.createElement('button');b.type='button';b.textContent=name
   b.onclick=()=>choose(i,point,name);el.append(b)
 }
 for(const data of local.values()){
   data.features.filter(f=>f.geometry.type==='Point'&&f.properties.name.toLowerCase().includes(q.toLowerCase())).slice(0,5)
     .forEach(f=>result({point:f.geometry.coordinates,name:f.properties.name}))
 }
 if(!online)return report('Đang dùng mẫu cục bộ. Tải lại để bật tìm kiếm trực tuyến.')
 report('Đang tìm địa điểm…')
 try{
   const data=await search(q,view.center(),$('key').value.trim())
   if(rev!==revision)return
   data.forEach(result)
   report(el.children.length?'Chọn một kết quả bên trên.':'Không tìm thấy địa điểm. Thử tên khác.')
 }catch{if(rev===revision)report('Chưa kết nối được dịch vụ tìm kiếm. Có thể nhập vĩ độ, kinh độ.')}
}
$('places').onsubmit=e=>{e.preventDefault();find(active)}
function gpsError(){stop();report('Không có GPS. Kiểm tra quyền vị trí, HTTPS và tín hiệu.')}
$('locate').onclick=()=>{
 if(!navigator.geolocation)return gpsError()
 const rev=++revision
 report('Đang xác định vị trí…')
 navigator.geolocation.getCurrentPosition(({coords:c})=>{if(rev===revision)choose(0,[c.longitude,c.latitude],'Vị trí của tôi')},()=>{if(rev===revision)gpsError()},{enableHighAccuracy:true,timeout:15000})
}
$('route').onclick=async()=>{
 if(!online)return report('Tải lại trang để bật tìm đường trực tuyến.')
 for(let i=0;i<2;i++)if(!pins[i]){active=i;await find(i);return}
 invalidate()
 const rev=revision
 $('route').disabled=true;report('Đang tính tuyến với Valhalla…')
 try{
   const data=await requestRoute(...pins,modes[choice])
   if(rev!==revision)return
   load(parseRoute(data))
   report('Đã tính tuyến. Phát thử hoặc xuất JSON cho Android.')
 }catch(e){if(rev===revision)report('Không thể tính tuyến. Kiểm tra mạng và hai điểm. '+e.message)}
 finally{$('route').disabled=false}
}
function load(doc){
 const next=prepare(doc)
 revision++;dirty=false;stop()
 track=next;announced=-1
 $('badge').textContent=doc.demo?'MÔ PHỎNG':'TUYẾN VALHALLA'
 $('mode').textContent=doc.demo?'Mẫu':'Xem trước'
 $('export').disabled=$('gps').disabled=doc.demo
 $('play').disabled=false
 $('results').replaceChildren()
 $('directions').replaceChildren(...doc.steps.map(s=>{
   const li=document.createElement('li')
   li.textContent=turns[s.turn][1]+' · '+s.street+' · '+distance(Math.round(track.d[s.i]))
   return li
 }))
 view.markers(pins)
 render(0,true)
}
function reset(){
 pins[0]=demo.points[0];pins[1]=demo.points.at(-1)
 $('from').value='Nhà thờ Đức Bà';$('to').value='Phố đi bộ Nguyễn Huệ'
 load(demo);report('Tuyến minh họa tại TP.HCM. Chọn ô rồi bấm bản đồ để đổi điểm.')
}
$('reset').onclick=reset
function render(at,initial=false,speed=0){
 frame=track.frame(at)
 const {step,meters,remaining,eta}=frame
 const [arrow,turn]=turns[step.turn]
 const now=Date.now()
 $('distance').textContent=distance(remaining)
 $('duration').textContent=eta>=60?Math.ceil(eta/60)+' phút':eta+' giây'
 $('eta').textContent=clock(now+eta*1000)
 $('progress').value=1000*frame.at/track.total
 $('clock').textContent=clock(now)
 $('arrow').textContent=arrow
 $('turn').textContent=remaining===0?'Đã đến nơi':step.turn==='arrive'?'Tới đích':turn
 $('meters').textContent=distance(meters)
 $('street').textContent=step.street||'Tiếp tục theo tuyến'
 $('arrival').textContent='Đến '+$('eta').textContent
 paint($('mini'),track,frame,true)
 view.update(track,frame,initial)
 if((playing||watch!==null)&&announced!==step.i&&meters<=Math.max(30,speed*5)){
   announced=step.i
   $('dial').animate?.([{outlineColor:'#2fffc7'},{outlineColor:'#657276'}],700)
   if(speech)talk('Còn '+meters+' mét, '+turn+' '+step.street)
 }
}
function talk(text){
 if(!window.speechSynthesis){report('Trình duyệt chưa hỗ trợ giọng nói.');return}
 const sentence=new SpeechSynthesisUtterance(text)
 sentence.lang='vi-VN';speechSynthesis.cancel();speechSynthesis.speak(sentence)
}
$('voice').onclick=()=>{
 if(!speech && !confirm('Trình duyệt có thể gửi nội dung chỉ dẫn tới dịch vụ giọng nói. Bật đọc chỉ dẫn?'))return
 speech=!speech;$('voice').setAttribute('aria-pressed',String(speech))
 if(speech)talk('Đã bật chỉ dẫn bằng giọng nói')
 else window.speechSynthesis?.cancel()
}
$('progress').oninput=e=>{stop();announced=-1;render(track.total*Number(e.target.value)/1000)}
$('play').onclick=()=>{
 if(playing){stop();return}
 stop()
 if(!frame.remaining){announced=-1;render(0)}
 $('mode').textContent='Đang phát';$('play').textContent='Tạm dừng'
 playing=setInterval(()=>{
   render(frame.at+track.total/240,false,track.total/60)
   if(frame.at>=track.total){stop();if(speech)talk('Đã đến nơi')}
 },250)
}
$('gps').onclick=()=>{
 if(watch!==null){stop();report('Đã dừng GPS.');return}
 stop()
 if(!navigator.geolocation)return gpsError()
 render(0);announced=-1
 $('gps').lastChild.textContent='Dừng GPS';$('progress').disabled=true
 $('mode').textContent='Chờ GPS'
 report('Bật màn hình và giữ trang mở khi theo dõi GPS.')
 watch=navigator.geolocation.watchPosition(({coords:c})=>{
   if(watch===null)return
   const {at,error}=track.match([c.longitude,c.latitude],frame.at)
   if(c.accuracy>35||error>45||at<frame.at-25){
     $('mode').textContent='Tạm ngưng';$('turn').textContent='Kiểm tra GPS'
     $('arrow').textContent='!';$('meters').textContent='—'
     report('GPS yếu hoặc lệch tuyến. Lấy vị trí hiện tại rồi chọn Tìm đường để tính lại.');return
   }
   $('mode').textContent='GPS';report('Sai số GPS khoảng '+Math.round(c.accuracy)+' m.')
   render(track.total-at<8?track.total:Math.max(frame.at,at),false,c.speed||0)
   if(frame.remaining===0){stop();report('Đã đến nơi.')}
 },gpsError,{enableHighAccuracy:true,maximumAge:3000,timeout:20000})
}
$('export').onclick=()=>{
 if(dirty||track.doc.demo)return
 const a=document.createElement('a')
 const data={...track.doc,source:'© OpenStreetMap contributors / Valhalla'}
 if($('include').checked){
   try{data.lines=context(track,local)}catch(e){report(e.message);return}
   data.credits=sources.filter(([id])=>['roads','buildings'].includes(id)&&local.has(id)).map(s=>s.slice(1,4))
 }
 const blob=new Blob([JSON.stringify(data)],{type:'application/json'})
 if(blob.size>2000000)return report('Tuyến quá lớn để nhập trên điện thoại.')
 a.href=URL.createObjectURL(blob);a.download='gnav-route.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function show(credits){
 $('options').hidden=credits;$('attributions').hidden=!credits;$('dialog').showModal();$('dialog').scrollTop=0
}
$('settings').onclick=()=>show(false)
$('credits').onclick=()=>show(true)
function link(name,url){
 const a=document.createElement('a');a.textContent=name;a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a
}
for(const [id,name,url,terms,purpose,status] of sources){
 const item=document.createElement('div'),info=document.createElement('small')
 info.textContent=[purpose,status,terms].join(' · ')
 item.append(link(name,url),info);$('list').append(item)
 if(['roads','buildings','places','fsq','taiwan'].includes(id))$('source').add(new Option(name,id))
}
const original=$('creditbar').innerHTML
function credits(){
 $('creditbar').innerHTML=original
 for(const [id,name,url] of sources){
   if(local.has(id)||(id==='geo'&&$('key').value)||(id==='terrain'&&$('terrain').checked))
     $('creditbar').append(' · ',link(id==='terrain'?'Mapzen · NASA SRTM, USGS GMTED2010, NOAA ETOPO1 et al.':name,url))
 }
}
$('key').oninput=credits
$('terrain').onchange=e=>{view.shade(e.target.checked);credits()}
$('file').onchange=async e=>{
 const f=e.target.files[0],id=$('source').value
 if(!f)return
 try{
   if(f.size>8000000)throw Error('Tệp lớn hơn 8 MB')
   const data=layer(id,JSON.parse(await f.text()))
   view.add(id,data);local.set(id,data);credits()
   $('fileStatus').textContent='Đã nạp '+data.features.length+' đối tượng. Cần nền bản đồ để xem lớp.'
 }catch(err){$('fileStatus').textContent='Không thể nhập. '+err.message}
 e.target.value=''
}
$('clear').onclick=()=>{view.clear();local.clear();$('include').checked=false;credits();$('fileStatus').textContent='Đã gỡ các lớp cục bộ.'}
reset()

function selectAccess(allow){
 online=allow
 $('consent').close()
 if(allow)view.connect()
 else{
   for(const id of ['key','terrain','route','locate','voice','zoomIn','zoomOut','fit'])$(id).disabled=true
   $('mapstate').textContent='Sơ đồ cục bộ'
   report('Chế độ cục bộ. Chọn Phát thử hoặc tải lại để bật bản đồ trực tuyến.')
 }
}
$('online').onclick=()=>selectAccess(true)
$('offline').onclick=()=>selectAccess(false)
$('consent').oncancel=e=>{e.preventDefault();selectAccess(false)}
$('revoke').onclick=()=>{stop();location.reload()}
$('consent').showModal()
