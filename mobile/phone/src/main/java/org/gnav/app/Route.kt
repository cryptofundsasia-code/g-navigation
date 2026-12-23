package org.gnav.app

import org.gnav.Trip
import org.json.JSONObject
import kotlin.math.*

class Route(text: String) {
    private val doc = JSONObject(text)
    val demo = doc.optBoolean("demo",false)
    val duration = doc.getDouble("duration").also { require(it in 1.0..604800.0) }
    private val raw = doc.getJSONArray("points")
    private val count = raw.length().also { require(doc.getInt("v")==1 && it in 2..50000) }
    private val lon = DoubleArray(count) { raw.getJSONArray(it).getDouble(0).also { x -> require(x in -180.0..180.0) } }
    private val lat = DoubleArray(count) { raw.getJSONArray(it).getDouble(1).also { y -> require(y in -90.0..90.0) } }
    private val scale = 111195 * cos(Math.toRadians(lat[0]))
    private val x = DoubleArray(count) { (lon[it]-lon[0])*scale }
    private val y = DoubleArray(count) { (lat[it]-lat[0])*111195 }
    private val dist = DoubleArray(count)
    data class Step(val i:Int, val turn:Trip.Turn, val name:String)
    private val actions = doc.getJSONArray("steps")
    val steps = List(actions.length().also { require(it in 1..count) }) {
        val a = actions.getJSONObject(it)
        val turn = a.getString("turn")
        require((turn=="arrive") == (it==actions.length()-1))
        Step(a.getInt("i"),if(turn=="arrive") Trip.Turn.STRAIGHT else Trip.Turn.valueOf(turn.uppercase()),
             a.optString("street").take(80))
    }
    init {
        for(i in 1 until count) dist[i]=dist[i-1]+hypot(x[i]-x[i-1],y[i]-y[i-1])
        require(dist.last() in 5.0..500000.0 && steps.last().i==count-1)
        var prev=0
        for(step in steps){ require(step.i>prev && step.i<count); prev=step.i }
    }
    val total get()=dist.last()
    fun meters(i:Int)=dist[i]
    fun match(longitude:Double,latitude:Double,previous:Double): Pair<Double,Double> {
        val px=(longitude-lon[0])*scale
        val py=(latitude-lat[0])*111195
        var error=Double.MAX_VALUE
        var progress=previous
        for(i in 1 until count){
            val length=dist[i]-dist[i-1]
            if(length<0.01 || dist[i]<previous-30) continue
            val dx=x[i]-x[i-1]; val dy=y[i]-y[i-1]
            val t=(((px-x[i-1])*dx+(py-y[i-1])*dy)/(length*length)).coerceIn(0.0,1.0)
            val d=hypot(px-x[i-1]-t*dx,py-y[i-1]-t*dy)
            if(d<error){error=d;progress=dist[i-1]+length*t}
        }
        return progress to error
    }
    private val backdrop=doc.optJSONArray("lines")
    private val segments=List((backdrop?.length()?:0).also { require(it<=20000) }) { i ->
        val line=backdrop!!.getJSONArray(i)
        IntArray(5){j -> line.getInt(j).also { require(it in -1000000..1000000) } }
    }
    val credits=doc.optJSONArray("credits")?.let { items ->
        (0 until min(2,items.length())).joinToString("\n"){items.getJSONArray(it).getString(0).take(120)}
    }.orEmpty()
    fun background(at:Double):org.json.JSONArray {
        val (cx,cy)=center(at)
        val out=org.json.JSONArray()
        for(s in segments){
            val ax=s[1]-cx;val ay=s[2]-cy;val bx=s[3]-cx;val by=s[4]-cy
            if(min(ax,bx)>220 || max(ax,bx)< -220 || min(ay,by)>220 || max(ay,by)< -220)continue
            out.put(s[0]).put(ax.roundToInt()).put(ay.roundToInt()).put(bx.roundToInt()).put(by.roundToInt())
            if(out.length()>=1500)break
        }
        return out
    }
    private fun center(at:Double):Pair<Double,Double>{
        val end=dist.indexOfFirst { it>at }.let { if(it<0) count-1 else it.coerceAtLeast(1) }
        val t=((at-dist[end-1])/(dist[end]-dist[end-1]).coerceAtLeast(.001)).coerceIn(0.0,1.0)
        return (x[end-1]+(x[end]-x[end-1])*t) to (y[end-1]+(y[end]-y[end-1])*t)
    }
    // Local coordinates in metres, relative to the current position.
    fun strip(at:Double): org.json.JSONArray {
        val end=dist.indexOfFirst { it>at }.let { if(it<0) count-1 else it.coerceAtLeast(1) }
        val (cx,cy)=center(at)
        val out=org.json.JSONArray().put(0).put(0)
        for(i in end until min(count,end+96)){
            out.put((x[i]-cx).roundToInt()).put((y[i]-cy).roundToInt())
            if(dist[i]-at>400) break
        }
        return out
    }
}
