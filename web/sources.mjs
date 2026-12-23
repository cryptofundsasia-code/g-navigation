// [id, display credit, URL, terms, purpose, integration]
export const sources = [
 ['osm','© OpenStreetMap contributors','https://www.openstreetmap.org/copyright','ODbL 1.0','Đường và địa điểm','Bản đồ và tìm kiếm'],
 ['omt','OpenMapTiles','https://github.com/openmaptiles/openmaptiles/blob/master/LICENSE.md','BSD 3-Clause · CC BY 4.0','Lược đồ lớp','Qua OpenFreeMap'],
 ['ofm','OpenFreeMap','https://openfreemap.org/','MIT cho phần mềm · dữ liệu theo nguồn','Ô bản đồ','Trực tuyến'],
 ['roads','© Overture Maps Foundation · © TomTom','https://docs.overturemaps.org/attribution/#transportation','ODbL 1.0 · xem nguồn từng bản phát hành','Đường bổ sung','Nhập GeoJSON'],
 ['buildings','Microsoft Building Footprints','https://github.com/microsoft/GlobalMLBuildingFootprints','CDLA Permissive 2.0 · kiểm tra phiên bản','Tòa nhà','Nhập GeoJSON'],
 ['terrain','Mapzen Terrain Tiles','https://github.com/tilezen/joerd/blob/master/docs/attribution.md','NASA SRTM, USGS GMTED2010, NOAA ETOPO1 và nguồn theo khu vực','Địa hình','Bật lớp Terrarium'],
 ['maplibre','MapLibre GL JS','https://github.com/maplibre/maplibre-gl-js/blob/main/LICENSE.txt','BSD 3-Clause','Vẽ bản đồ web','Trình duyệt'],
 ['photon','Photon','https://github.com/komoot/photon','Apache 2.0 · dữ liệu OSM','Tìm kiếm','Trực tuyến khi tìm'],
 ['places','Overture Maps Foundation','https://docs.overturemaps.org/attribution/#places','CDLA Permissive 2.0 và nguồn thành phần, gồm Apache 2.0','Địa điểm','Nhập GeoJSON'],
 ['fsq','Foursquare OS Places','https://docs.foursquare.com/data-products/docs/fsq-places-open-source','Apache 2.0 · giữ NOTICE theo bản phát hành','Địa điểm','Nhập GeoJSON'],
 ['geo','Powered by Geoapify','https://www.geoapify.com/','Điều khoản dịch vụ · © OpenStreetMap contributors','Tìm kiếm bổ sung','Khóa API theo phiên'],
 ['valhalla','Valhalla','https://github.com/valhalla/valhalla','MIT · dữ liệu theo máy chủ','Tìm đường','Trực tuyến khi yêu cầu'],
 ['taiwan','National Police Agency, Taiwan · 內政部警政署','https://data.gov.tw/dataset/7320','Open Government Data License, Taiwan 1.0','Camera tốc độ Đài Loan','Nhập JSON hoặc GeoJSON'],
 ['sherpa','sherpa-onnx','https://github.com/k2-fsa/sherpa-onnx','Apache 2.0 · mô hình có điều khoản riêng','Tổng hợp tiếng nói','Bộ chuyển đổi Python'],
 ['piper','Piper (rhasspy)','https://github.com/rhasspy/piper','MIT cho kho gốc · kiểm tra giọng và nhánh khác','Giọng đọc','Bộ chuyển đổi CLI'],
 ['gip','gipformer-68M-rnnt · G-Group AI Lab','https://huggingface.co/g-group-ai-lab/gipformer-68M-rnnt','CC BY-NC 4.0 · phi thương mại','Nhận dạng tiếng Việt','Tùy chọn riêng, tắt mặc định'],
 ['cam','3D-Speaker CAM++','https://github.com/modelscope/3D-Speaker','Apache 2.0 cho mã · kiểm tra trọng số','Đặc trưng người nói','Bộ chuyển đổi ONNX']
]
export const defaults = {
  style:'https://tiles.openfreemap.org/styles/liberty',
  photon:'https://photon.komoot.io/api/',
  route:'https://valhalla1.openstreetmap.de/route',
  terrain:'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
}
export const modes=['motorcycle','auto','bicycle','pedestrian']
export const coord=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90
export function layer(id,data){
 const types={roads:['LineString','MultiLineString'],buildings:['Polygon','MultiPolygon'],places:['Point'],fsq:['Point'],taiwan:['Point']}
 if(!Object.hasOwn(types,id))throw Error('Nguồn không phù hợp')
 const arr=id==='taiwan'&&Array.isArray(data)?data.map(r=>({
    type:'Feature',properties:{name:r.Address,limit:r.limit,direct:r.direct},
    geometry:{type:'Point',coordinates:[Number.parseFloat(r.Longitude),Number.parseFloat(r.Latitude)]}
 })):data.features
 if(!Array.isArray(arr)||!arr.length||arr.length>25000)throw Error('Cần từ 1 đến 25.000 đối tượng')
 const features=arr.map(f=>{
    const g=f.geometry,p=f.properties||{}
    if(!types[id].includes(g?.type))throw Error('Sai kiểu hình học')
    const check=(c,n)=>n===0?coord(c):Array.isArray(c)&&c.length>0&&c.every(a=>check(a,n-1))
    if(!check(g.coordinates,({Point:0,LineString:1,MultiLineString:2,Polygon:2,MultiPolygon:3})[g.type]))throw Error('Tọa độ không hợp lệ')
    const name=String(p.names?.primary||p.name||p.Address||id).slice(0,120)
    return {type:'Feature',geometry:g,properties:{name,source:id,limit:String(p.limit||'').slice(0,6),direct:String(p.direct||'').slice(0,40)}}
 })
 return {type:'FeatureCollection',features}
}
export async function fetchJSON(url,options={}){
 const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),18000)
 try{
   const r=await fetch(url,{...options,signal:controller.signal,referrerPolicy:'no-referrer'})
   if(!r.ok)throw Error('Dịch vụ trả mã '+r.status)
   return await r.json()
 }finally{clearTimeout(timer)}
}
export async function search(query,center,key=''){
 const url=new URL(key?'https://api.geoapify.com/v1/geocode/search':defaults.photon)
 if(key){url.searchParams.set('text',query);url.searchParams.set('apiKey',key)}
 else{url.searchParams.set('q',query);url.searchParams.set('lon',center[0]);url.searchParams.set('lat',center[1])}
 url.searchParams.set('limit','6')
 const data=await fetchJSON(url)
 return data.features.filter(f=>coord(f.geometry.coordinates)).map(f=>{
    const p=f.properties
    return {point:f.geometry.coordinates,name:p.formatted||[p.name,p.street,p.city,p.country].filter(Boolean).join(', ')||query}
 })
}
export async function requestRoute(from,to,mode){
 if(!modes.includes(mode)||![from,to].every(coord))throw Error('Điểm hoặc phương tiện không hợp lệ')
 const json={locations:[from,to].map(([lon,lat])=>({lat,lon})),costing:mode,units:'kilometers',shape_format:'polyline6'}
 const url=new URL(defaults.route)
 url.searchParams.set('json',JSON.stringify(json))
 return fetchJSON(url,{headers:{'X-Client-Id':'cryptofundsasia-code.github.io/g-navigation'}})
}
