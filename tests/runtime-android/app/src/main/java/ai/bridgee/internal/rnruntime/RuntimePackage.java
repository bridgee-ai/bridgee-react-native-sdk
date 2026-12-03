package ai.bridgee.internal.rnruntime;
import com.facebook.react.ReactPackage;
import com.facebook.react.bridge.*;
import com.facebook.react.uimanager.ViewManager;
import java.util.*;
public final class RuntimePackage implements ReactPackage {
 public List<NativeModule> createNativeModules(ReactApplicationContext c){return Collections.singletonList(new RuntimeReporter(c));}
 public List<ViewManager> createViewManagers(ReactApplicationContext c){return Collections.emptyList();}
}
