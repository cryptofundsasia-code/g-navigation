import {defaults} from './sources.mjs'
const icons={
 layers:'M2 7 12 2 22 7 12 12Z M2 12l10 5 10-5M2 17l10 5 10-5',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6M12 7v.5',
 gps:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M1 12h5m12 0h5M12 1v5m0 12v5M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 swap:'M6 20V4L2 8m4-4 4 4m8-4v16l4-4m-4 4-4-4',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
 motorcycle:'M8 16a3 3 0 1 1-6 0 3 3 0 1 1 6 0m14 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0M2 9h6l3 3 3-3h2M19 16 15 5h-3M5 16h7l4-7',
 bicycle:'M9 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0m14 0a4 4 0 1 1-8 0 4 4 0 1 1 8 0M5 16l4-8h7l-5 8-3-11H6m13 11L15 4h-2',
 pedestrian:'M15 4a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 1 1 3.2 0M5 12l2-3 6-2 3 5h4m-7-5-2 7-5 7m5-7 5 2 1 6',
 auto:'M3 17V11l3-6h12l3 6v6H3M3 11h18M6 14h2m8 0h2M5 17v3m14-3v3',
 route:'M6 21a3 3 0 1 1 0-6 3 3 0 1 1 0 6M18 9a3 3 0 1 1 0-6 3 3 0 1 1 0 6M9 18h9a3 3 0 0 0 0-6H6a3 3 0 0 1 0-6h9',
 fit:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M10 12h4',
 sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
 download:'M12 3v12l-5-5m5 5 5-5M4 16v5h16v-5'
}
export const $=id=>document.getElementById(id)
for(const b of document.querySelectorAll('[data-ico]'))b.insertAdjacentHTML('afterbegin','<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[b.dataset.ico]+'"/></svg>')
export function paint(canvas,track,frame,mini=false){
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 ctx.clearRect(0,0,w,h)
 const [x,y]=track.xy(frame.point)
 const path=track.path
 let scale=0.6,ox=w*.52,oy=h*.67
 if(!mini){
   const r=w/canvas.offsetWidth
   ctx.fillStyle='#e1eeea';ctx.fillRect(0,0,w,h)
   ctx.strokeStyle='#cbded9';ctx.lineWidth=1;ctx.beginPath()
   for(let i=0;i<w+h;i+=42*r){ctx.moveTo(i,0);ctx.lineTo(i-h,h);ctx.moveTo(i-h,0);ctx.lineTo(i,h)}
   ctx.stroke()
   const [a,b,c,d]=bounds(path)
   const space=(canvas.offsetWidth<550?155:275)*r
   scale=Math.min((w-space)*.72/(c-a||1),h*.63/(d-b||1))
   ox=(w-space)/2-((a+c)/2-x)*scale
   oy=h*.5+((b+d)/2-y)*scale
 }
 const pt=([a,b])=>[ox+(a-x)*scale,oy-(b-y)*scale]
 function dot(p,color,size){
   ctx.beginPath();ctx.arc(...pt(p),size,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=3;ctx.stroke()
 }
 ctx.lineCap='round';ctx.lineJoin='round'
 function line(start,points,width,color){
   ctx.beginPath();ctx.moveTo(...pt(start))
   for(const p of points)ctx.lineTo(...pt(p))
   ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
 }
 if(!mini){
   line(path[0],path,12,'white');line(path[0],path,7,'#9cb3ba')
   dot(path[0],'#007461',8);dot(path.at(-1),'#ec713b',9)
 }
 line([x,y],path.slice(frame.i,mini?frame.i+120:undefined),mini?11:7,mini?'#4ed5ff':'#136ed9')
 dot([x,y],'#008c70',mini?13:10)
}
function bounds(path){
 return path.reduce(([a,b,c,d],[x,y])=>[Math.min(a,x),Math.min(b,y),Math.max(c,x),Math.max(d,y)],[Infinity,Infinity,-Infinity,-Infinity])
}
export function viewport(pick,report){
 let map,ready=false,track,frame,pins=[],terrain=false
 const imported=new Map()
 function fit(){
   if(!ready||!track)return
   const [a,b,c,d]=bounds([...track.doc.points,...pins])
   const w=$('map').offsetWidth
   map.fitBounds([[a,b],[c,d]],{padding:{top:70,left:38,right:w<560?Math.min(170,Math.floor(w*.46)):Math.min(305,Math.floor(w*.46)),bottom:78},maxZoom:17,duration:350})
 }
 function geo(id,data,kind,paint){
   if(!ready)return
   if(map.getSource(id))return map.getSource(id).setData(data)
   map.addSource(id,{type:'geojson',data})
   map.addLayer({id,type:kind,source:id,paint,...(kind==='line'?{layout:{'line-cap':'round','line-join':'round'}}:{})})
 }
 const line=points=>({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:points}})
 function update(t,f,reset=false){
   track=t;frame=f
   const canvas=$('schema')
   if(!ready){
     canvas.width=canvas.offsetWidth*2;canvas.height=canvas.offsetHeight*2;paint(canvas,t,f)
     return
   }
   if(reset){
     geo('gn-road',line(t.doc.points),'line',{'line-width':10,'line-color':'#ffffff'})
     geo('gn-line',line(t.doc.points),'line',{'line-width':6,'line-color':'#2173eb'})
     markers(pins);fit()
   }
   geo('gn-here',{type:'Point',coordinates:f.point},'circle',{'circle-radius':8,'circle-color':'#087965','circle-stroke-color':'#fff','circle-stroke-width':3})
 }
 function markers(p){
   pins=p
   geo('gn-pins',{type:'FeatureCollection',features:p.map((coordinates,i)=>({type:'Feature',properties:{i},geometry:{type:'Point',coordinates}}))},'circle',
    {'circle-radius':9,'circle-color':['case',['==',['get','i'],0],'#087965','#f16a3a'],'circle-stroke-color':'white','circle-stroke-width':3})
 }
 function add(id,data){
   imported.set(id,data)
   if(!ready)return
   const key='gn-'+id,isNew=!map.getSource(key)
   if(id==='buildings')geo(key,data,'fill',{'fill-color':'#976bd4','fill-opacity':0.58})
   else if(id==='roads')geo(key,data,'line',{'line-width':3,'line-color':'#c84c99'})
   else geo(key,data,'circle',{'circle-radius':6,'circle-color':id==='taiwan'?'#e04323':'#8842ba','circle-stroke-color':'white','circle-stroke-width':1})
   if(isNew)map.on('click',key,e=>{
      const p=e.features[0].properties
      report([p.name,p.limit&&p.limit+' km/h',p.direct].filter(Boolean).join(' · '))
   })
   let point=data.features[0].geometry.coordinates
   while(Array.isArray(point[0]))point=point[0]
   map.easeTo({center:point,zoom:15,padding:{right:Math.min(270,$('map').offsetWidth*.4)},retainPadding:false})
 }
 function clear(){
   if(ready)for(const id of imported.keys()){
     const key='gn-'+id
     if(map.getLayer(key))map.removeLayer(key)
     if(map.getSource(key))map.removeSource(key)
   }
   imported.clear()
 }
 function shade(on){
   terrain=on
   if(!ready)return
   if(on&&!map.getSource('gn-dem')){
     map.addSource('gn-dem',{type:'raster-dem',tiles:[defaults.terrain],tileSize:256,encoding:'terrarium',maxzoom:15})
     map.addLayer({id:'gn-shade',source:'gn-dem',type:'hillshade',paint:{'hillshade-exaggeration':.45}},'gn-road')
   }else if(map.getLayer('gn-shade'))map.setLayoutProperty('gn-shade','visibility',on?'visible':'none')
 }
 function init(){
   if(!window.maplibregl)return
   try{
     map=new window.maplibregl.Map({container:'map',style:defaults.style,center:[106.701,10.776],zoom:14,attributionControl:false})
     map.on('load',()=>{
       ready=true;$('map').classList.add('ready');$('mapstate').textContent='Bản đồ · OpenFreeMap'
       if(track)update(track,frame,true)
       for(const [id,data] of imported)add(id,data)
       shade(terrain)
     })
     map.on('click',e=>{
       const ids=[...imported.keys()].map(id=>'gn-'+id).filter(k=>map.getLayer(k))
       if(ids.length&&map.queryRenderedFeatures(e.point,{layers:ids}).length)return
       pick([e.lngLat.wrap().lng,e.lngLat.lat])
     })
     map.on('error',()=>{$('mapstate').textContent=ready?'Một số lớp chưa tải được':'Sơ đồ tuyến'})
   }catch{$('mapstate').textContent='Sơ đồ tuyến'}
 }
 $('fit').onclick=fit
 $('zoomIn').onclick=()=>map?.zoomIn()
 $('zoomOut').onclick=()=>map?.zoomOut()
 window.addEventListener('resize',()=>{if(track)update(track,frame,true)})
 function connect(){
   if(window.maplibregl)return init()
   for(const url of ['https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap','https://unpkg.com/maplibre-gl@5.6.2/dist/maplibre-gl.css']){
     const link=document.createElement('link')
     link.rel='stylesheet';link.href=url;link.referrerPolicy='no-referrer'
     document.head.append(link)
   }
   const js=document.createElement('script')
   js.src='https://unpkg.com/maplibre-gl@5.6.2/dist/maplibre-gl.js'
   js.referrerPolicy='no-referrer'
   js.onload=init
   js.onerror=()=>$('mapstate').textContent='Sơ đồ tuyến · chưa có bản đồ'
   document.head.append(js)
 }
 return {connect,update,markers,add,clear,shade,fit,center:()=>map?.getCenter().toArray()||pins[0]||[106.7,10.77]}
}
