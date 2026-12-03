import Foundation
import BridgeeAiSDK

final class RnAnalyticsProvider: NSObject, AnalyticsProvider {
  private weak var owner: BridgeeSdk?
  private let configurationId: String

  init(owner: BridgeeSdk, configurationId: String) {
    self.configurationId=configurationId
    self.owner = owner
  }

  func setUserProperty(name: String, value: String?) {
    owner?.emitSetUserProperty(name: name, value: value, configurationId: configurationId)
  }

  func logEvent(name: String, parameters: [String: Any]?) {
    owner?.emitLogEvent(name: name, parameters: parameters, configurationId: configurationId)
  }
}
