#import <RCTAppDelegate.h>
#import "BridgeeCampaignTransport.h"
#import <React/RCTBridge.h>

@interface BridgeeRuntimeDelegate : RCTAppDelegate
@end

@implementation BridgeeRuntimeDelegate
- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)options
{
  BridgeeInstallCampaignTransport();
  self.moduleName = @"BridgeeSdkCompile";
  self.initialProps = @{};
  return [super application:application didFinishLaunchingWithOptions:options];
}
- (NSURL *)sourceURLForBridge:(RCTBridge *)bridge { return [self bundleURL]; }
- (NSURL *)bundleURL
{
  return [[NSBundle mainBundle] URLForResource:@"bridgee-runtime" withExtension:@"jsbundle"];
}
@end
