require 'xcodeproj'

root = File.expand_path(__dir__)
project = Xcodeproj::Project.new(File.join(root, 'BridgeeSdkCompile.xcodeproj'))
target = project.new_target(:application, 'BridgeeSdkCompile', :ios, '14.0')
['main.m', 'BridgeeRuntimeDelegate.mm', 'BridgeeRuntimeReporter.m', 'BridgeeCampaignTransport.m'].each do |filename|
  source = project.main_group.new_file(File.join(root, filename))
  target.source_build_phase.add_file_reference(source)
end
bundle = project.main_group.new_file(File.join(root, 'bridgee-runtime.jsbundle'))
target.resources_build_phase.add_file_reference(bundle)
swift_source = project.main_group.new_file(File.join(root, 'SwiftRuntime.swift'))
target.source_build_phase.add_file_reference(swift_source)
target.build_configurations.each do |config|
  config.build_settings['PRODUCT_BUNDLE_IDENTIFIER'] = 'ai.bridgee.internal.compile'
  config.build_settings['GENERATE_INFOPLIST_FILE'] = 'YES'
  config.build_settings['CODE_SIGNING_ALLOWED'] = 'NO'
  config.build_settings['SWIFT_VERSION'] = '5.0'
  config.build_settings['ALWAYS_EMBED_SWIFT_STANDARD_LIBRARIES'] = 'YES'
  config.build_settings['GCC_PREPROCESSOR_DEFINITIONS'] = ['$(inherited)']
  if ENV['RCT_NEW_ARCH_ENABLED'] == '1'
    config.build_settings['GCC_PREPROCESSOR_DEFINITIONS'] << 'RCT_NEW_ARCH_ENABLED=1'
  end
end
project.save
scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(target)
scheme.save_as(project.path, 'BridgeeSdkCompile', true)
