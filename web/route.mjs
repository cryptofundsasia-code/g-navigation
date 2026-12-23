import {coord} from './sources.mjs'
export const turns={
 straight:['↑','Đi thẳng'],left:['↰','Rẽ trái'],right:['↱','Rẽ phải'],uturn:['↶','Quay đầu'],
 keep_left:['↖','Giữ trái'],keep_right:['↗','Giữ phải'],roundabout:['⟳','Vào vòng xoay'],
 merge:['⤴','Nhập làn'],exit:['↗','Rời đường'],arrive:['⚑','Đến đích']
}
// valhalla/valhalla proto/descriptors/directions.proto • DirectionsLeg.Maneuver.Type
export const codes={
 7:'straight',8:'straight',9:'keep_right',10:'right',11:'right',12:'uturn',13:'uturn',
 14:'left',15:'left',16:'keep_left',17:'straight',18:'keep_right',19:'keep_left',
 20:'keep_right',21:'keep_left',22:'straight',23:'keep_right',24:'keep_left',
 25:'merge',26:'roundabout',27:'exit',37:'keep_right',38:'keep_left'
}
export function decode(shape){
 if(typeof shape!=='string'||shape.length>1200000)throw Error('Thiếu hình học tuyến')
 let i=0,x=0,y=0
 function read(){
   let b,n=0,k=0
   do{
    b=shape.charCodeAt(i++)-63
    if(!(b>=0&&b<=63)||k>30)throw Error('Polyline không hợp lệ')
    n+=(b&31)*2**k;k+=5
   }while(b>=32)
   return n%2?-(n+1)/2:n/2
 }
 const points=[]
 while(i<shape.length){y+=read();x+=read();points.push([x/1e6,y/1e6])}
 return points
}
export function parseRoute(response){
 const leg=response?.trip?.legs?.[0]
 if(!leg?.maneuvers?.length)throw Error('Không tìm thấy tuyến')
 const points=decode(leg.shape),steps=[]
 for(const m of leg.maneuvers){
   const i=m.begin_shape_index
   if(i<=0||i>=points.length-1||i<=steps.at(-1)?.i)continue
   if(!Object.hasOwn(codes,m.type))throw Error('Thao tác chưa hỗ trợ trên tuyến này ('+m.type+')')
   steps.push({i,turn:codes[m.type],street:String(m.street_names?.[0]||m.begin_street_names?.[0]||'').slice(0,80)})
 }
 steps.push({i:points.length-1,turn:'arrive',street:'Điểm đến'})
 return {v:1,demo:false,points,steps,duration:Math.max(1,Math.round(leg.summary.time))}
}
export function prepare(doc){
 const {points,steps,duration}=doc
 if(doc.v!==1||!Array.isArray(points)||points.length<2||points.length>50000||!points.every(coord)
    ||!Number.isFinite(duration)||duration<1||duration>604800||!Array.isArray(steps)||steps.at(-1)?.i!==points.length-1||
    steps.some((s,j)=>!Number.isInteger(s.i)||s.i<=(steps[j-1]?.i||0)||!Object.hasOwn(turns,s.turn)||(s.turn==='arrive')!==(j===steps.length-1)))
    throw Error('Tuyến không hợp lệ')
 const [x,y]=points[0],scale=111195*Math.cos(y*Math.PI/180)
 const xy=([a,b])=>[(a-x)*scale,(b-y)*111195]
 const path=points.map(xy),d=[0]
 for(let i=1;i<path.length;i++)d.push(d[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]))
 const total=d.at(-1)
 if(total<5||total>500000)throw Error('Chọn tuyến từ 5 m đến 500 km')
 function frame(at){
   at=Math.max(0,Math.min(total,at))
   let i=1
   while(i<d.length-1&&d[i]<=at)i++
   const t=(at-d[i-1])/Math.max(.001,d[i]-d[i-1])
   const point=points[i-1].map((a,k)=>a+(points[i][k]-a)*t)
   const step=steps.find(s=>d[s.i]>at)||steps.at(-1)
   return {step,point,i,at,meters:Math.round(d[step.i]-at),remaining:Math.round(total-at),eta:Math.round((total-at)/total*duration)}
 }
 function match(p,previous=0){
   const [a,b]=xy(p)
   let error=Infinity,at=previous
   for(let i=1;i<path.length;i++){
     if(d[i]<previous-30)continue
     const [x,y]=path[i-1],u=path[i][0]-x,v=path[i][1]-y
     const t=Math.max(0,Math.min(1,((a-x)*u+(b-y)*v)/(u*u+v*v||1)))
     const diff=Math.hypot(a-x-u*t,b-y-v*t)
     if(diff<error){error=diff;at=d[i-1]+(d[i]-d[i-1])*t}
   }
   return {at,error}
 }
 return {doc,total,frame,match,xy,path,d}
}
