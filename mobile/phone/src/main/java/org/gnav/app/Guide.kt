package org.gnav.app

import android.annotation.SuppressLint
import android.app.*
import android.content.*
import android.location.*
import android.os.*
import com.google.android.gms.wearable.*
import org.gnav.Trip
import org.json.JSONObject
import java.io.File
import kotlin.math.*

class Guide:Service(), LocationListener {
    companion object {
        var status="Sẵn sàng"
        var running=false
    }
    private val handler=Handler(Looper.getMainLooper())
    private lateinit var route:Route
    private val trip=Trip((System.currentTimeMillis()%2147483646+1).toInt())
    private var seq=0
    private var progress=0.0
    private var speaker:android.speech.tts.TextToSpeech?=null
    private var voiceReady=false
    private var done=false
    private var lastFix=0L
    private var lastSend=0L
    private val labels=listOf("Đi thẳng","Rẽ trái","Rẽ phải","Giữ trái","Giữ phải","Quay đầu","Vòng xoay","Nhập làn","Lối ra")
    override fun onBind(intent:Intent?)=null
    private fun notify(text:String):Notification {
        val end=PendingIntent.getService(this,0,Intent(this,Guide::class.java).setAction("stop"),PendingIntent.FLAG_IMMUTABLE)
        return Notification.Builder(this,"guide").setSmallIcon(android.R.drawable.ic_dialog_map)
            .setContentTitle("G Navigation").setContentText(text).setOngoing(true)
            .addAction(android.R.drawable.ic_delete,"Kết thúc",end).build()
    }
    @SuppressLint("MissingPermission")
    override fun onStartCommand(intent:Intent?,flags:Int,id:Int):Int {
        if(intent?.action=="stop"){stopSelf();return START_NOT_STICKY}
        if(running)return START_NOT_STICKY
        getSystemService(NotificationManager::class.java).createNotificationChannel(
            NotificationChannel("guide","Dẫn đường",NotificationManager.IMPORTANCE_LOW))
        try {
            val demo=intent?.getBooleanExtra("demo",false)==true
            status=if(demo)"Mô phỏng" else "Đang chờ GPS"
            if(Build.VERSION.SDK_INT>=29)
                startForeground(1,notify(status),if(demo) android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC else android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION)
            else startForeground(1,notify(status))
            route=Route(if(demo) assets.open("demo.json").bufferedReader().use{it.readText()} else File(filesDir,"route.json").readText())
            require(route.demo==demo)
            if(intent?.getBooleanExtra("voice",false)==true){
                speaker=android.speech.tts.TextToSpeech(this){result ->
                    if(result==android.speech.tts.TextToSpeech.SUCCESS){
                        val localVoice=speaker?.voices?.firstOrNull { it.locale.language=="vi" && !it.isNetworkConnectionRequired }
                        if(localVoice!=null) voiceReady=speaker?.setVoice(localVoice)==android.speech.tts.TextToSpeech.SUCCESS
                    }
                }
            }
            running=true
            trip.send(++seq,Trip.Event.START)
            if(!demo) getSystemService(LocationManager::class.java).requestLocationUpdates(LocationManager.GPS_PROVIDER,1000L,0f,this)
            handler.post(tick)
        }catch(e:Exception){status="Không thể khởi động. Kiểm tra GPS, quyền và tệp tuyến.";stopSelf()}
        return START_NOT_STICKY
    }
    private val tick=object:Runnable {
        override fun run(){
            if(done)return
            if(route.demo) advance(progress+route.total/60,30)
            else if(SystemClock.elapsedRealtime()-lastFix>10000) warn("Chờ tín hiệu GPS")
            if(!done)handler.postDelayed(this,if(route.demo)1000L else 5000L)
        }
    }
    override fun onLocationChanged(loc:Location) {
        if(done || route.demo)return
        if(!loc.hasAccuracy() || loc.accuracy>35 || SystemClock.elapsedRealtimeNanos()-loc.elapsedRealtimeNanos>10000000000L){
            warn("GPS thiếu chính xác");return
        }
        lastFix=SystemClock.elapsedRealtime()
        val (at,error)=route.match(loc.longitude,loc.latitude,progress)
        if(error>45 || at<progress-25){warn("Lệch tuyến • kiểm tra điện thoại");return}
        advance(max(at,progress),(loc.speed*3.6).roundToInt().coerceIn(0,999))
    }
    override fun onProviderDisabled(provider:String){warn("GPS đã tắt")}
    override fun onProviderEnabled(provider:String){}
    @Deprecated("GPS legacy")
    override fun onStatusChanged(provider:String?,status:Int,extras:Bundle?){}
    private fun warn(label:String){
        if(!done) send(JSONObject().put("state","waiting").put("buzz",false),label)
    }
    private fun advance(at:Double,speed:Int){
        progress=at.coerceAtMost(route.total)
        val remaining=(route.total-progress).roundToInt()
        if(remaining<=8){
            done=true
            send(JSONObject(trip.send(++seq,Trip.Event.ARRIVE)),"Đã đến nơi")
            handler.postDelayed({stopSelf()},6000)
            return
        }
        val k=route.steps.indexOfFirst {route.meters(it.i)>progress}.coerceAtLeast(0)
        val step=route.steps[k]
        val meters=(route.meters(step.i)-progress).roundToInt()
        val eta=((if(route.demo)60.0 else route.duration)*remaining/route.total).roundToInt()
        val f=JSONObject(trip.send(++seq,Trip.Event.UPDATE,k+1,step.turn,meters,remaining,eta,speed,0))
        f.put("line",route.strip(progress)).put("background",route.background(progress)).put("street",step.name)
        send(f,labels[step.turn.code]+" · "+meters+" m")
    }
    private fun send(f:JSONObject,label:String){
        val title=(if(route.demo)"Thử • " else "")+label
        if(f.optBoolean("buzz") && voiceReady) speaker?.speak(
            label.replace(" m"," mét"),android.speech.tts.TextToSpeech.QUEUE_FLUSH,null,"turn-$seq")
        status=title+if(speaker!=null && !voiceReady)" • Chưa có giọng Việt ngoại tuyến" else ""
        getSystemService(NotificationManager::class.java).notify(1,notify(title))
        val time=max(System.currentTimeMillis(),lastSend+1)
        lastSend=time
        f.put("label",title).put("time",time)
        Wearable.getDataClient(this).putDataItem(PutDataRequest.create("/gnav/v1")
            .setData(f.toString().toByteArray()).setUrgent()).addOnFailureListener {
                if(running && lastSend==time)status=title+" • lỗi gửi Wear OS"
            }
    }
    override fun onDestroy(){
        handler.removeCallbacksAndMessages(null)
        getSystemService(LocationManager::class.java).removeUpdates(this)
        if(running && seq>0)send(JSONObject(trip.send(++seq,Trip.Event.STOP)),"Đã kết thúc")
        speaker?.stop()
        speaker?.shutdown()
        speaker=null
        trip.close()
        running=false
        super.onDestroy()
    }
}
