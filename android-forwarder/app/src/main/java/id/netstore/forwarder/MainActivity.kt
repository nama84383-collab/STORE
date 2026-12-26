package id.netstore.forwarder
import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.text.InputType
import android.view.ViewGroup
import android.widget.*
class MainActivity:Activity(){
 private lateinit var logs:TextView
 private val handler=Handler(Looper.getMainLooper())
 private val task=object:Runnable{override fun run(){refresh();handler.postDelayed(this,1000)}}
 override fun onCreate(savedInstanceState:Bundle?){super.onCreate(savedInstanceState)
  val scroll=ScrollView(this);val box=LinearLayout(this).apply{orientation=1;setPadding(28,28,28,28)};scroll.addView(box);setContentView(scroll)
  box.addView(TextView(this).apply{text="NETSTORE Notification Forwarder";textSize=23f})
  box.addView(TextView(this).apply{text="Deteksi notifikasi → filter → webhook HTTPS"})
  val url=field(box,"Webhook URL",Config.url(this));val token=field(box,"Webhook token",Config.token(this),true)
  val apps=field(box,"Filter package aplikasi (pisahkan koma; kosong = semua)",Config.packages(this))
  val keys=field(box,"Keyword filter (pisahkan koma)",Config.keywords(this))
  box.addView(Button(this).apply{text="SIMPAN KONFIGURASI";setOnClickListener{Config.save(this@MainActivity,url.text.toString(),token.text.toString(),apps.text.toString(),keys.text.toString());Config.log(this@MainActivity,"Konfigurasi disimpan")}})
  box.addView(Button(this).apply{text="BUKA IZIN NOTIFICATION ACCESS";setOnClickListener{startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))}})
  box.addView(TextView(this).apply{text="LIVE LOG";textSize=18f})
  logs=TextView(this).apply{textSize=12f;setTextIsSelectable(true)};box.addView(logs,ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);refresh()
 }
 private fun field(b:LinearLayout,label:String,value:String,secret:Boolean=false):EditText{b.addView(TextView(this).apply{text=label});return EditText(this).also{it.setText(value);if(secret)it.inputType=InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD;b.addView(it)}}
 private fun refresh(){if(::logs.isInitialized)logs.text=Config.logs(this)}
 override fun onResume(){super.onResume();handler.post(task)}
 override fun onPause(){handler.removeCallbacks(task);super.onPause()}
}