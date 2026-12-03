package ai.bridgee.reactnative;

import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import androidx.annotation.NonNull;
import com.android.installreferrer.api.InstallReferrerClient;
import com.android.installreferrer.api.InstallReferrerStateListener;
import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.ReadableMap;
import com.facebook.react.bridge.ReadableMapKeySetIterator;
import com.facebook.react.bridge.WritableMap;
import ai.bridgee.android.sdk.BridgeeSDK;
import ai.bridgee.android.sdk.MatchBundle;
import ai.bridgee.android.sdk.MatchResponse;
import ai.bridgee.android.sdk.ResponseCallback;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

public class BridgeeSdkModule extends ReactContextBaseJavaModule {

  public static final String NAME = "BridgeeSdk";

  private final ReactApplicationContext reactContext;
  private volatile BridgeeSDK sdk;

  public BridgeeSdkModule(ReactApplicationContext reactContext) {
    super(reactContext);
    this.reactContext = reactContext;
  }

  @NonNull
  @Override
  public String getName() {
    return NAME;
  }

  @ReactMethod
  public void configure(String tenantId, String tenantKey, boolean dryRun, Promise promise) {
    try {
      String configurationId=java.util.UUID.randomUUID().toString();
      RnAnalyticsProvider provider = new RnAnalyticsProvider(reactContext,configurationId);
      sdk = BridgeeSDK.create(reactContext.getApplicationContext(), provider, tenantId, tenantKey, dryRun);
      promise.resolve(configurationId);
    } catch (Exception e) {
      sdk=null;promise.reject("BRIDGEE_CONFIGURE_ERROR", "configuration_failed");
    }
  }

  @ReactMethod
  public void firstOpen(ReadableMap bundle,Promise promise) {performFirstOpen(bundle,null,promise);}

  @ReactMethod
  public void firstOpenWithConsent(ReadableMap bundle,boolean consentGranted,boolean preserveNativeGoogleAttribution,Promise promise) {
    if(!consentGranted){promise.reject("BRIDGEE_FIRST_OPEN_ERROR","attribution_consent_required");return;}
    if(preserveNativeGoogleAttribution){
      WritableMap result=Arguments.createMap();result.putString("utm_source","");result.putString("utm_medium","");result.putString("utm_campaign","");result.putString("match_state","native_google_preserved");promise.resolve(result);return;
    }
    performFirstOpen(bundle,true,promise);
  }

  private static String publicMatchError(Exception error) {
    String message=error.getMessage();
    if(message!=null && (message.matches("match_http_error:[0-9]{3}") || message.equals("installation_store_unavailable") || message.equals("attribution_consent_required")))return message;
    return "attribution_request_failed";
  }

  private void performFirstOpen(ReadableMap matchBundleMap,Boolean consent,Promise promise) {
    final BridgeeSDK requestSdk=sdk;
    if (requestSdk == null) {
      promise.reject("BRIDGEE_NOT_CONFIGURED", "configure() must be called before firstOpen()");
      return;
    }

    try {
      MatchBundle matchBundle = new MatchBundle();
      ReadableMapKeySetIterator it = matchBundleMap.keySetIterator();
      while (it.hasNextKey()) {
        String key = it.nextKey();
        String value = matchBundleMap.getString(key);
        if (value != null) {
          matchBundle.withCustomParam(key, value);
        }
      }

      ResponseCallback<MatchResponse> callback=new ResponseCallback<MatchResponse>() {
        @Override
        public void ok(MatchResponse response) {
          WritableMap result = Arguments.createMap();
          result.putString("utm_source", nullToEmpty(response.getUtmSource()));
          result.putString("utm_medium", nullToEmpty(response.getUtmMedium()));
          result.putString("utm_campaign", nullToEmpty(response.getUtmCampaign()));
          result.putString("match_state",response.getMatchState());
          promise.resolve(result);
        }

        @Override
        public void error(Exception e) {
          promise.reject("BRIDGEE_FIRST_OPEN_ERROR", publicMatchError(e));
        }
      };
      if(consent==null) requestSdk.firstOpen(matchBundle,callback);
      else requestSdk.firstOpenWithConsent(matchBundle,true,false,callback);
    } catch (Exception e) {
      promise.reject("BRIDGEE_FIRST_OPEN_ERROR", publicMatchError(e));
    }
  }

  @ReactMethod
  public void getDeferredLink(Promise promise) {
    InstallReferrerClient client = InstallReferrerClient.newBuilder(reactContext).build();
    AtomicBoolean settled = new AtomicBoolean(false);
    Handler handler = new Handler(Looper.getMainLooper());
    Runnable timeout = () -> {
      if (settled.compareAndSet(false, true)) {
        promise.resolve(null);
        client.endConnection();
      }
    };
    handler.postDelayed(timeout, 3000);
    try {
      client.startConnection(new InstallReferrerStateListener() {
        @Override
        public void onInstallReferrerSetupFinished(int responseCode) {
          if (!settled.compareAndSet(false, true)) return;
          handler.removeCallbacks(timeout);
          try {
            if (responseCode != InstallReferrerClient.InstallReferrerResponse.OK) {
              promise.resolve(null);
              return;
            }
            String raw = client.getInstallReferrer().getInstallReferrer();
            if (raw == null || raw.length() > 4096) {
              promise.resolve(null);
              return;
            }
            List<String> values = Uri.parse("https://bridgee.invalid/?" + raw)
                .getQueryParameters("bridgee_link");
            promise.resolve(values.size() == 1 ? values.get(0) : null);
          } catch (Exception ignored) {
            promise.resolve(null);
          } finally {
            client.endConnection();
          }
        }

        @Override
        public void onInstallReferrerServiceDisconnected() {
          if (settled.compareAndSet(false, true)) {
            handler.removeCallbacks(timeout);
            promise.resolve(null);
            client.endConnection();
          }
        }
      });
    } catch (Exception ignored) {
      if (settled.compareAndSet(false, true)) {
        handler.removeCallbacks(timeout);
        client.endConnection();
        promise.resolve(null);
      }
    }
  }

  @ReactMethod
  public void addListener(String eventName) {
    // Required for NativeEventEmitter; no-op on Android.
  }

  @ReactMethod
  public void removeListeners(int count) {
    // Required for NativeEventEmitter; no-op on Android.
  }

  private static String nullToEmpty(String v) {
    return v == null ? "" : v;
  }
}
