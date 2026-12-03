// App-fixture module only. Not shipped in the SDK pod or npm tarball.
#import <Foundation/Foundation.h>
#import "BridgeeCampaignTransport.h"
#import <React/RCTBridgeModule.h>

@interface BridgeeRuntimeReporter : NSObject <RCTBridgeModule>
@end

@implementation BridgeeRuntimeReporter
RCT_EXPORT_MODULE(BridgeeRuntimeReporter)
+ (BOOL)requiresMainQueueSetup { return NO; }
RCT_EXPORT_METHOD(expectedArchitecture:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject)
{
#if RCT_NEW_ARCH_ENABLED
  resolve(@YES);
#else
  resolve(@NO);
#endif
}
RCT_EXPORT_METHOD(campaignTransportState:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject)
{ resolve(BridgeeCampaignTransportState()); }
RCT_EXPORT_METHOD(report:(NSDictionary *)result resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject)
{
  NSError *error = nil;
  NSData *data = [NSJSONSerialization dataWithJSONObject:result options:NSJSONWritingSortedKeys error:&error];
  NSURL *directory = [[[NSFileManager defaultManager] URLsForDirectory:NSDocumentDirectory inDomains:NSUserDomainMask] firstObject];
  NSURL *destination = [directory URLByAppendingPathComponent:@"bridgee-runtime-result.json"];
  if (!data || ![data writeToURL:destination options:NSDataWritingAtomic error:&error]) {
    reject(@"FIXTURE_WRITE_FAILED", @"runtime_report_failed", nil);
    return;
  }
  resolve(@YES);
}
@end
