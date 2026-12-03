// App-fixture only: every URLSession request is intercepted, never forwarded.
#import "BridgeeCampaignTransport.h"
#import <objc/runtime.h>
static NSUInteger requests = 0;
static BOOL requestsValid = YES;
static NSString *installation = nil;
@interface BridgeeCampaignProtocol : NSURLProtocol
@end
@implementation BridgeeCampaignProtocol
+ (BOOL)canInitWithRequest:(NSURLRequest *)request { return YES; }
+ (NSURLRequest *)canonicalRequestForRequest:(NSURLRequest *)request { return request; }
- (void)startLoading {
  NSURLRequest *request = self.request;
  NSMutableData *body = [NSMutableData dataWithData:request.HTTPBody ?: [NSData data]];
  if (!request.HTTPBody && request.HTTPBodyStream) {
    NSInputStream *stream = request.HTTPBodyStream;
    [stream open]; uint8_t buffer[1024]; NSInteger size;
    while ((size = [stream read:buffer maxLength:sizeof(buffer)]) > 0) {
      [body appendBytes:buffer length:(NSUInteger)size];
      if (body.length > 8192) break;
    }
    [stream close];
  }
  NSDictionary *payload = body.length <= 8192 ? [NSJSONSerialization JSONObjectWithData:body options:0 error:nil] : nil;
  if (![payload isKindOfClass:[NSDictionary class]]) payload = @{};
  NSString *identifier = payload[@"installation_id"];
  NSUUID *uuid = [identifier isKindOfClass:[NSString class]] ? [[NSUUID alloc] initWithUUIDString:identifier] : nil;
  NSString *expectedToken = [[@"synthetic-runtime;synthetic-not-a-credential" dataUsingEncoding:NSUTF8StringEncoding] base64EncodedStringWithOptions:0];
  BOOL valid = [request.URL.absoluteString isEqualToString:@"https://api.bridgee.ai/match"] &&
    [request.HTTPMethod isEqualToString:@"POST"] &&
    [[request valueForHTTPHeaderField:@"x-tenant-token"] isEqualToString:expectedToken] &&
    [payload[@"consent_granted"] isEqual:@YES] && uuid &&
    [[identifier substringWithRange:NSMakeRange(14,1)] isEqualToString:@"4"];
  NSUInteger count;
  @synchronized([BridgeeCampaignProtocol class]) {
    requests++;
    requestsValid = requestsValid && valid && (!installation || [installation isEqualToString:identifier]);
    if (valid && !installation) installation = [identifier copy];
    count = requests;
  }
  if (!valid) {
    [self.client URLProtocol:self didFailWithError:[NSError errorWithDomain:NSURLErrorDomain code:NSURLErrorUnsupportedURL userInfo:nil]];
    return;
  }
  NSData *responseBody = [@"{\"utm_source\":\"fixture-source\",\"utm_medium\":\"fixture-medium\",\"utm_campaign\":\"fixture-campaign\"}" dataUsingEncoding:NSUTF8StringEncoding];
  NSHTTPURLResponse *response = [[NSHTTPURLResponse alloc] initWithURL:request.URL statusCode:count == 1 ? 404 : 200 HTTPVersion:@"HTTP/1.1" headerFields:@{@"Content-Type":@"application/json",@"Content-Length":[NSString stringWithFormat:@"%lu",(unsigned long)responseBody.length]}];
  [self.client URLProtocol:self didReceiveResponse:response cacheStoragePolicy:NSURLCacheStorageNotAllowed];
  [self.client URLProtocol:self didLoadData:responseBody];
  [self.client URLProtocolDidFinishLoading:self];
}
- (void)stopLoading {}
@end
@interface NSURLSessionConfiguration (BridgeeCampaignFixture)
+ (NSURLSessionConfiguration *)bridgee_fixtureEphemeral;
@end
@implementation NSURLSessionConfiguration (BridgeeCampaignFixture)
+ (NSURLSessionConfiguration *)bridgee_fixtureEphemeral {
  NSURLSessionConfiguration *configuration = [self bridgee_fixtureEphemeral];
  configuration.protocolClasses = @[[BridgeeCampaignProtocol class]];
  return configuration;
}
@end
void BridgeeInstallCampaignTransport(void) {
  // Changes only the test application's ephemeral-session factory, never SDK code.
  method_exchangeImplementations(class_getClassMethod([NSURLSessionConfiguration class], @selector(ephemeralSessionConfiguration)),
    class_getClassMethod([NSURLSessionConfiguration class], @selector(bridgee_fixtureEphemeral)));
}
NSDictionary *BridgeeCampaignTransportState(void) {
  NSURL *support = [[[NSFileManager defaultManager] URLsForDirectory:NSApplicationSupportDirectory inDomains:NSUserDomainMask] firstObject];
  BOOL exists = [[NSFileManager defaultManager] fileExistsAtPath:[[support URLByAppendingPathComponent:@"ai.bridgee.installation"] path]];
  @synchronized([BridgeeCampaignProtocol class]) {
    return @{@"requestCount":@(requests),@"requestsValid":@(requestsValid),@"stableUUIDv4":@(installation != nil && requestsValid),@"identityStoreExists":@(exists)};
  }
}
