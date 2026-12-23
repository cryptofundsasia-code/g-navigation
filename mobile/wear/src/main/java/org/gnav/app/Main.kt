package org.gnav.app

import android.app.Activity
import android.graphics.*
import android.os.*
import android.view.*
import com.google.android.gms.wearable.*
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.*

class Main:Activity(),DataClient.OnDataChangedListener {
    private val client by lazy { Wearable.getDataClient(this) }
    private var time=0L
    private var frame=JSONObject()
    private lateinit var face:View
    private val handler=Handler(Looper.getMainLooper())
    private val clock=object:Runnable{
        override fun run(){face.invalidate();handler.postDelayed(this,1000)}
    }
    override fun onCreate(b:Bundle?){
        super.onCreate(b)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        face=object:View(this){
            private val p=Paint(Paint.ANTI_ALIAS_FLAG).apply { textAlign=Paint.Align.CENTER;strokeCap=Paint.Cap.ROUND }
            override fun onDraw(c:Canvas){
                c.drawColor(Color.rgb(9,21,29))
                c.save()
                c.translate(width/2f,height/2f)
                val scale=minOf(width,height)/400f
                c.scale(scale,scale)
                fun text(s:String,y:Float,size:Float){
                    p.textSize=size;p.color=Color.WHITE
                    if(p.measureText(s)>315)p.textSize*=315/p.measureText(s)
                    c.drawText(s,0f,y,p)
                }
                if(time==0L)text("Chờ điện thoại",8f,28f)
                else if(System.currentTimeMillis()-time>15000)text("Dữ liệu đã cũ",8f,28f)
                else if(frame.optString("state")!="active")text(frame.optString("label"),8f,27f)
                else {
                    val line=frame.optJSONArray("line")
                    c.save();c.clipRect(-115f,-154f,115f,-34f)
                    val bg=frame.optJSONArray("background")
                    if(bg!=null) for(i in 0 until bg.length()-4 step 5){
                        val building=bg.getInt(i)==1
                        p.strokeWidth=if(building)1.5f else 4f
                        p.color=if(building)Color.rgb(78,93,108) else Color.rgb(106,134,148)
                        c.drawLine(bg.getInt(i+1)*.55f,-75-bg.getInt(i+2)*.55f,bg.getInt(i+3)*.55f,-75-bg.getInt(i+4)*.55f,p)
                    }
                    p.color=Color.rgb(76,206,255);p.strokeWidth=8f
                    if(line!=null) for(i in 2 until line.length()-1 step 2)
                        c.drawLine(line.getInt(i-2)*.55f,-75-line.getInt(i-1)*.55f,line.getInt(i)*.55f,-75-line.getInt(i+1)*.55f,p)
                    p.color=Color.GREEN;c.drawCircle(0f,-75f,10f,p);c.restore()
                    val arrow=when(frame.optString("turn")){
                        "right"->"↱";"left"->"↰";"keep_left"->"↖";"keep_right"->"↗"
                        "uturn"->"↶";"roundabout"->"⟳";"exit"->"↗";"merge"->"⤴";else->"↑"
                    }
                    text(arrow+" "+frame.optString("label"),5f,32f)
                    text(frame.optString("street").take(24),44f,23f)
                    val eta=SimpleDateFormat("HH:mm",Locale.getDefault()).format(Date(time+1000L*frame.optInt("eta")))
                    text("Đến $eta • "+frame.optInt("remaining")+" m",87f,22f)
                    text("© OpenStreetMap",121f,14f)
                }
                c.restore()
            }
        }
        setContentView(face)
    }
    override fun onStart(){
        super.onStart()
        client.addListener(this)
        client.dataItems.addOnSuccessListener { items -> try{for(item in items)read(item,false)}finally{items.release()} }
        handler.post(clock)
    }
    override fun onStop(){handler.removeCallbacks(clock);client.removeListener(this);super.onStop()}
    override fun onDataChanged(events:DataEventBuffer){
        for(event in events)if(event.type==DataEvent.TYPE_CHANGED)read(event.dataItem,true)
    }
    private fun read(item:DataItem,live:Boolean){
        if(item.uri.path!="/gnav/v1")return
        val data=item.data?:return
        val f=runCatching { JSONObject(String(data,Charsets.UTF_8)) }.getOrNull()?:return
        val t=f.optLong("time")
        if(t<=time || t>System.currentTimeMillis()+5000)return
        time=t;frame=f;face.invalidate()
        if(live && f.optBoolean("buzz") && System.currentTimeMillis()-t<4000)
            getSystemService(Vibrator::class.java).vibrate(VibrationEffect.createOneShot(240,VibrationEffect.DEFAULT_AMPLITUDE))
    }
}
