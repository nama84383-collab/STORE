package id.netstore.forwarder
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import androidx.work.*
import java.security.MessageDigest
import java.util.concurrent.TimeUnit
class PaymentNotificationListener:NotificationListenerService(){
 override fun onNotificationPosted(sbn:StatusBarNotification){
  val pkg=sbn.packageName?:return
  val allowed=Config.packages(this).split(",").map{it.trim()}.filter{it.isNotEmpty()}
  if(allowed.isNotEmpty()&&pkg !in allowed)return
  val e=sbn.notification.extras
  val title=e.getCharSequence("android.title")?.toString().orEmpty()
  val body=e.getCharSequence("android.text")?.toString().orEmpty()
  val big=e.getCharSequence("android.bigText")?.toString().orEmpty()
  val message=listOf(title,body,big).filter{it.isNotBlank()}.joinToString(" | ")
  if(message.isBlank())return
  val words=Config.keywords(this).split(",").map{it.trim().lowercase()}.filter{it.isNotEmpty()}
  if(words.isNotEmpty()&&words.none{message.lowercase().contains(it)})return
  val amount=Regex("""(?i)(?:rp\.?\s*)?([0-9][0-9.,]*)\s*(?:rupiah)?""").findAll(message)
   .mapNotNull{it.groupValues[1].replace(".","").replace(",","").toLongOrNull()}.lastOrNull()?:0L
  val rawEvent=pkg+"|"+sbn.key+"|"+sbn.postTime+"|"+message
  val event=MessageDigest.getInstance("SHA-256").digest(rawEvent.toByteArray()).joinToString(""){"%02x".format(it)}
  if(Config.seen(this,event))return
  Config.log(this,"DETECTED ["+pkg+"] nominal="+amount+" | "+message.take(180))
  val data=workDataOf("url" to Config.url(this),"token" to Config.token(this),"package" to pkg,"title" to title,"message" to message,"amount" to amount,"event_id" to event)
  val req=OneTimeWorkRequestBuilder<WebhookWorker>().setInputData(data).setBackoffCriteria(BackoffPolicy.EXPONENTIAL,30,TimeUnit.SECONDS).build()
  WorkManager.getInstance(this).enqueue(req)
 }
}