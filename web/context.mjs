// Clip by route bounds and simplify by vertex spacing. Only explicit local imports are eligible.
export function context(track, local){
 const lines=[]
 const [minX,minY,maxX,maxY]=track.path.reduce(([a,b,c,d],[x,y])=>[Math.min(a,x),Math.min(b,y),Math.max(c,x),Math.max(d,y)],[Infinity,Infinity,-Infinity,-Infinity])
 const add=(path,kind)=>{
   let prev
   for(const coord of path){
     const [x,y]=track.xy(coord).map(Math.round)
     if(prev){
       const [a,b]=prev
       if(Math.hypot(x-a,y-b)<2)continue
       if(Math.max(a,x)>=minX-400&&Math.min(a,x)<=maxX+400&&Math.max(b,y)>=minY-400&&Math.min(b,y)<=maxY+400)
         lines.push([kind,a,b,x,y])
       if(lines.length>20000)throw Error('Nền quá lớn. Hãy cắt vùng dữ liệu hoặc bỏ chọn nền bản đồ.')
     }
     prev=[x,y]
   }
 }
 for(const id of ['roads','buildings']){
    for(const {geometry:g} of local.get(id)?.features||[]){
      if(g.type==='LineString')add(g.coordinates,0)
      if(g.type==='MultiLineString')g.coordinates.forEach(p=>add(p,0))
      if(g.type==='Polygon')add(g.coordinates[0],1)
      if(g.type==='MultiPolygon')g.coordinates.forEach(p=>add(p[0],1))
    }
 }
 if(!lines.length)throw Error('Chưa có đường hoặc nhà gần tuyến. Nạp dữ liệu hoặc bỏ chọn nền.')
 return lines
}
