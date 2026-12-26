package id.netstore.forwarder
import android.content.Context
object Config {
 private const val PREF="netstore_forwarder"
 private fun p(c:Context)=c.getSharedPreferences(PREF,Context.MODE_PRIVATE)
 fun url(c:Context)=p(c).getString("url","")?:""
 fun token(c:Context)=p(c).getString("token","")?:""
 fun packages(c:Context)=p(c).getString("packages","")?:""
 fun keywords(c:Context)=p(c).getString("keywords","berhasil,diterima,pembayaran")?:""
 fun save(c:Context,u:String,t:String,a:String,k:String){p(c).edit().putString("url",u.trim()).putString("token",t.trim()).putString("packages",a.trim()).putString("keywords",k.trim()).apply()}
 fun log(c:Context,s:String){val old=p(c).getString("logs","")?:"";p(c).edit().putString("logs",(listOf(s)+old.lines()).filter{it.isNotBlank()}.take(100).joinToString("\n")).apply()}
 fun logs(c:Context)=p(c).getString("logs","")?:""
 fun seen(c:Context,k:String):Boolean {val key="seen_$k";if(p(c).getBoolean(key,false))return true;p(c).edit().putBoolean(key,true).apply();return false}
}