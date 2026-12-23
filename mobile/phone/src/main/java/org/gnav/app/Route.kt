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
    // Local coordinates in metres, relative to the current position.
    fun strip(at:Double): org.json.JSONArray {
        val end=dist.indexOfFirst { it>at }.let { if(it<0) count-1 else it.coerceAtLeast(1) }
        val t=((at-dist[end-1])/(dist[end]-dist[end-1]).coerceAtLeast(.001)).coerceIn(0.0,1.0)
        val cx=x[end-1]+(x[end]-x[end-1])*t
        val cy=y[end-1]+(y[end]-y[end-1])*t
        val out=org.json.JSONArray().put(0).put(0)
        for(i in end until min(count,end+96)){
            out.put((x[i]-cx).roundToInt()).put((y[i]-cy).roundToInt())
            if(dist[i]-at>400) break
        }
        return out
    }
}
