import Foundation
import React
import BridgeeAiSDK

@objc(BridgeeSdk)
public class BridgeeSdk: RCTEventEmitter {

  private static let eventLog = "BridgeeAnalytics.logEvent"
  private static let eventUserProperty = "BridgeeAnalytics.setUserProperty"

  private var provider: RnAnalyticsProvider?
  private let sdk=BridgeeSDK()
  private var hasListeners = false

  public override static func requiresMainQueueSetup() -> Bool {
    return false
  }

  public override func supportedEvents() -> [String]! {
    return [BridgeeSdk.eventLog, BridgeeSdk.eventUserProperty]
  }

  public override func startObserving() {
    hasListeners = true
  }

  public override func stopObserving() {
    hasListeners = false
  }

  @objc
  func configure(_ tenantId: String,
                 tenantKey: String,
                 dryRun: Bool,
                 resolve: @escaping RCTPromiseResolveBlock,
                 reject: @escaping RCTPromiseRejectBlock) {
    let configurationId=UUID().uuidString.lowercased()
    let provider = RnAnalyticsProvider(owner: self,configurationId: configurationId)
    self.provider = provider

    sdk.configure(
      provider: provider,
      tenantId: tenantId,
      tenantKey: tenantKey,
      dryRun: dryRun
    )
    resolve(configurationId)
  }

  @objc
  func firstOpen(_ matchBundleMap: NSDictionary,resolve: @escaping RCTPromiseResolveBlock,reject: @escaping RCTPromiseRejectBlock) {
    performFirstOpen(matchBundleMap,consent: nil,resolve: resolve,reject: reject)
  }
  @objc
  func firstOpenWithConsent(_ matchBundleMap: NSDictionary,consentGranted: Bool,preserveNativeGoogleAttribution: Bool,
                            resolve: @escaping RCTPromiseResolveBlock,reject: @escaping RCTPromiseRejectBlock) {
    guard consentGranted else {reject("BRIDGEE_FIRST_OPEN_ERROR","attribution_consent_required",nil);return}
    if preserveNativeGoogleAttribution {resolve(["utm_source":"","utm_medium":"","utm_campaign":"","match_state":"native_google_preserved"]);return}
    performFirstOpen(matchBundleMap,consent: true,resolve: resolve,reject: reject)
  }
  private func performFirstOpen(_ matchBundleMap: NSDictionary,consent: Bool?,resolve: @escaping RCTPromiseResolveBlock,reject: @escaping RCTPromiseRejectBlock) {
    let bundle = MatchBundle()
    for (rawKey, rawValue) in matchBundleMap {
      guard let key = rawKey as? String, let value = rawValue as? String else { continue }
      switch key {
      case "email":
        bundle.set(email: value)
      case "phone":
        bundle.set(phone: value)
      case "name":
        bundle.set(name: value)
      case "gclid":
        bundle.set(gclid: value)
      default:
        bundle.setCustom(key: key, value: value)
      }
    }

    let completion: (UTMData?,String?)->Void = {data,error in
      if let error=error {reject("BRIDGEE_FIRST_OPEN_ERROR",error,nil);return}
      guard let data=data else {reject("BRIDGEE_FIRST_OPEN_ERROR","attribution_request_failed",nil);return}
      resolve(["utm_source":data.utm_source,"utm_medium":data.utm_medium,"utm_campaign":data.utm_campaign,"match_state":data.match_state])
    }
    if let consent=consent {sdk.firstOpen(with: bundle,consentGranted: consent,preserveNativeGoogleAttribution: false,completion: completion)}
    else {sdk.firstOpen(with: bundle,completion: completion)}
  }

  @objc
  func getDeferredLink(_ resolve: RCTPromiseResolveBlock,
                       reject: RCTPromiseRejectBlock) {
    // Play Install Referrer has no iOS equivalent in this SDK.
    // TurboModule interop maps Objective-C nil to JS undefined. An explicit
    // NSNull preserves the declared Promise<string | null> in both bridges.
    resolve(NSNull())
  }

  func emitLogEvent(name: String, parameters: [String: Any]?,configurationId: String) {
    guard hasListeners else { return }
    sendEvent(
      withName: BridgeeSdk.eventLog,
      body: ["configuration_id":configurationId,"name": name, "params": parameters ?? [:]]
    )
  }

  func emitSetUserProperty(name: String, value: String?,configurationId: String) {
    guard hasListeners else { return }
    sendEvent(
      withName: BridgeeSdk.eventUserProperty,
      body: ["configuration_id":configurationId,"name": name, "value": value as Any]
    )
  }
}
