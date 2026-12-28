package id.netstore.forwarder
import android.content.Context
import androidx.work.Worker
import androidx.work.WorkerParameters
import java.net.HttpURLConnection
import java.net.URL
import org.json.JSONObject
class WebhookWorker(c:Context,p:WorkerParameters):Worker(c,p){
 override fun doWork():Result{
  val endpoint=inputData.getString("url").orEmpty();val token=inputData.getString("token").orEmpty()
  if(!endpoint.startsWith("https://")||token.isBlank()){Config.log(applicationContext,"GAGAL: wajib URL HTTPS dan token");return Result.failure()}
  return try{
   val event=inputData.getString("event_id").orEmpty()
   val json=JSONObject().apply{put("nominal",inputData.getLong("amount",0L).toString());put("message",inputData.getString("message")?:"");put("package",inputData.getString("package")?:"");put("title",inputData.getString("title")?:"");put("event_id",event);put("ts",System.currentTimeMillis())}
   val c=URL(endpoint).openConnection() as HttpURLConnection
   c.requestMethod="POST";c.connectTimeout=10000;c.readTimeout=15000;c.doOutput=true
   c.setRequestProperty("Content-Type","application/json");c.setRequestProperty("X-PayListen-Token",token);c.setRequestProperty("X-Idempotency-Key",event)
   c.outputStream.use{it.write(json.toString().toByteArray(Charsets.UTF_8))}
   val code=c.responseCode;c.disconnect()
   if(code in 200..299){Config.log(applicationContext,"SENT HTTP "+code+" event="+event);Result.success()}
   else{Config.log(applicationContext,"HTTP "+code);if(code>=500||code==429)Result.retry() else Result.failure()}
  }catch(e:Exception){Config.log(applicationContext,"NETWORK ERROR "+e.javaClass.simpleName+"; retry");Result.retry()}
 }
}