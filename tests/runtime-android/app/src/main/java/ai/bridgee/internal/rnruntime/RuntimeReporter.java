package ai.bridgee.internal.rnruntime;
import com.facebook.react.bridge.*;
import java.io.*;
import org.json.JSONObject;
public final class RuntimeReporter extends ReactContextBaseJavaModule {
 private final ReactApplicationContext context;
 RuntimeReporter(ReactApplicationContext c){super(c);context=c;}
 public String getName(){return "BridgeeRuntimeReporter";}
 @ReactMethod public void expectedArchitecture(Promise p){p.resolve(BuildConfig.IS_NEW_ARCHITECTURE_ENABLED);}
 @ReactMethod public void campaignTransportState(Promise p){
  SyntheticTransport t=((RuntimeApplication)context.getApplicationContext()).getTransport();
  WritableMap m=Arguments.createMap();synchronized(t){m.putInt("requestCount",t.count);m.putBoolean("requestsValid",t.valid);m.putBoolean("stableUUIDv4",t.valid&&t.identity!=null);}
  m.putBoolean("identityStoreExists",new File(context.getNoBackupFilesDir(),"bridgee-installations.db").isFile());p.resolve(m);
 }
 @ReactMethod public void report(ReadableMap value,Promise p){
  try{File f=new File(context.getFilesDir(),"runtime.json"),tmp=new File(context.getFilesDir(),"runtime.json.tmp");
   try(FileOutputStream out=new FileOutputStream(tmp)){out.write(new JSONObject(value.toHashMap()).toString().getBytes(java.nio.charset.StandardCharsets.UTF_8));out.getFD().sync();}
   if(!tmp.renameTo(f))throw new IOException();p.resolve(null);
  }catch(Exception error){p.reject("FIXTURE_REPORT_FAILED","fixture_report_failed");}
 }
}
