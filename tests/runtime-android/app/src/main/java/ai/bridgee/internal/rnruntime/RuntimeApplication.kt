package ai.bridgee.internal.rnruntime
import android.app.Application
import com.facebook.react.*
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.load
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.facebook.react.defaults.DefaultReactNativeHost
import com.facebook.react.shell.MainReactPackage
import com.facebook.soloader.SoLoader
import ai.bridgee.reactnative.BridgeeSdkPackage
class RuntimeApplication : Application(), ReactApplication {
 val transport = SyntheticTransport(null)
 override val reactNativeHost: ReactNativeHost = object : DefaultReactNativeHost(this) {
  override fun getPackages(): List<ReactPackage> = listOf(MainReactPackage(), BridgeeSdkPackage(), RuntimePackage())
  override fun getJSMainModuleName(): String = "tests/runtime-android/runtime"
  override fun getUseDeveloperSupport(): Boolean = false
  override val isNewArchEnabled: Boolean = BuildConfig.IS_NEW_ARCHITECTURE_ENABLED
  override val isHermesEnabled: Boolean = true
 }
 override val reactHost: ReactHost
  get() = getDefaultReactHost(applicationContext, reactNativeHost)
 override fun onCreate() {
  super.onCreate()
  java.net.URL.setURLStreamHandlerFactory(transport)
  SoLoader.init(this, false)
  if (BuildConfig.IS_NEW_ARCHITECTURE_ENABLED) load()
 }
}
