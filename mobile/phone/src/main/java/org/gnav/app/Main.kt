package org.gnav.app

import android.Manifest.permission.*
import android.app.Activity
import android.content.*
import android.content.pm.PackageManager.PERMISSION_GRANTED
import android.os.*
import android.widget.*
import java.io.File

class Main:Activity(){
    private lateinit var voice:CheckBox
    private lateinit var status:TextView
    private lateinit var route:File
    private val main=Handler(Looper.getMainLooper())
    private val refresh=object:Runnable {
        override fun run(){
            status.text=Guide.status
            main.postDelayed(this,1000)
        }
    }
    override fun onResume(){super.onResume(); main.post(refresh)}
    override fun onPause(){main.removeCallbacks(refresh);super.onPause()}
    override fun onCreate(state:Bundle?){
        super.onCreate(state)
        route=File(filesDir,"route.json")
        val box=LinearLayout(this).apply { orientation=LinearLayout.VERTICAL;setPadding(48,120,48,80) }
        fun label(s:String,size:Float)=TextView(this).also { it.text=s;it.textSize=size;it.setPadding(0,24,0,24);box.addView(it) }
        fun button(s:String,f:()->Unit){box.addView(Button(this).apply { text=s;setOnClickListener { f() } })}
        label("G Navigation",30f)
        label("Mở G Navigation trên Wear OS đã ghép đôi. Chỉ dẫn và sơ đồ tuyến sẽ gửi tới đồng hồ. Bản thử nghiệm, hãy kiểm tra khi đang dừng.",16f)
        status=label("",20f)
        voice=CheckBox(this).apply { text="Đọc chỉ dẫn bằng giọng Việt ngoại tuyến" }
        box.addView(voice)
        button("Chính sách quyền riêng tư"){
            val html=assets.open("index.html").bufferedReader().use { it.readText() }
                .substringAfter("<article>").substringBefore("<footer>")
            val body=TextView(this).apply {
                text=android.text.Html.fromHtml(html,android.text.Html.FROM_HTML_MODE_COMPACT)
                textSize=15f;setPadding(36,18,36,18)
                setTextIsSelectable(true)
            }
            android.app.AlertDialog.Builder(this).setView(ScrollView(this).apply { addView(body) })
                .setPositiveButton("Đóng",null).show()
        }
        button("Phát thử trên đồng hồ"){confirmSession(true)}
        button("Nhập tuyến JSON từ web"){
            startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE),7)
        }
        button("Bắt đầu GPS với tuyến đã nhập"){
            if(!route.exists()) Guide.status="Hãy nhập tuyến trước."
            else confirmSession(false)
        }
        button("Kết thúc"){stopService(Intent(this,Guide::class.java))}
        button("Xóa tuyến đã lưu"){stopService(Intent(this,Guide::class.java));route.delete();Guide.status="Đã xóa tệp tuyến."}
        label("Dữ liệu tuyến © OpenStreetMap contributors • Valhalla",13f)
        button("Nguồn bản đồ"){
            val sources=runCatching {Route(route.readText()).credits}.getOrDefault("")
            android.app.AlertDialog.Builder(this).setTitle("Ghi công").setMessage("© OpenStreetMap contributors · ODbL\nhttps://www.openstreetmap.org/copyright\nValhalla · MIT\n"+sources)
                .setPositiveButton("Đóng",null).show()
        }
        setContentView(ScrollView(this).apply { addView(box) })
    }
    private fun confirmSession(demo:Boolean){
        val scope=if(demo) "Tuyến mẫu không sử dụng GPS." else
            "Vị trí chính xác và tốc độ được xử lý trên điện thoại, kể cả khi tắt màn hình, tới khi bạn kết thúc."
        android.app.AlertDialog.Builder(this).setTitle("Đồng bộ với Wear OS")
            .setMessage("$scope Chỉ dẫn, tốc độ và sơ đồ quanh bạn sẽ gửi tới thiết bị đã ghép đôi qua Google Play services. Bạn đồng ý bắt đầu phiên này?")
            .setNegativeButton("Hủy",null)
            .setPositiveButton("Đồng ý"){_,_ ->
                if(!demo && checkSelfPermission(ACCESS_FINE_LOCATION)!=PERMISSION_GRANTED)
                    requestPermissions(arrayOf(ACCESS_COARSE_LOCATION,ACCESS_FINE_LOCATION)+
                        (if(Build.VERSION.SDK_INT>=33) arrayOf(POST_NOTIFICATIONS) else emptyArray<String>()),1)
                else launch(demo)
            }.show()
    }
    private fun launch(demo:Boolean){
        if(Guide.running){Guide.status="Kết thúc phiên trước khi đổi tuyến.";return}
        startForegroundService(Intent(this,Guide::class.java).putExtra("demo",demo).putExtra("voice",voice.isChecked))
    }
    override fun onRequestPermissionsResult(code:Int,permissions:Array<out String>,results:IntArray){
        super.onRequestPermissionsResult(code,permissions,results)
        if(code==1 && checkSelfPermission(ACCESS_FINE_LOCATION)==PERMISSION_GRANTED) launch(false)
        else Guide.status="Cần vị trí chính xác để theo dõi tuyến."
    }
    override fun onActivityResult(code:Int,result:Int,data:Intent?){
        super.onActivityResult(code,result,data)
        if(code!=7 || result!=RESULT_OK) return
        Guide.status=try {
            val input=contentResolver.openInputStream(requireNotNull(data?.data))!!
            val text=input.bufferedReader().use { reader ->
                val buf=CharArray(8192)
                buildString { while(true){val n=reader.read(buf);if(n<0)break;require(length+n<=2000000);append(buf,0,n)} }
            }
            val loaded=Route(text)
            require(!loaded.demo)
            route.writeText(text)
            "Đã nhập tuyến %.1f km".format(loaded.total/1000)+"\n"+loaded.credits
        }catch(e:Exception){"Tệp tuyến không hợp lệ hoặc là tuyến mẫu."}
    }
}
