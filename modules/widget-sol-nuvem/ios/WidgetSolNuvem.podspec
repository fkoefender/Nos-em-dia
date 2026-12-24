Pod::Spec.new do |s|
  s.name           = 'WidgetSolNuvem'
  s.version        = '0.1.0'
  s.summary        = 'Ponte entre o app e o widget de sol e nuvem'
  s.license        = 'UNLICENSED'
  s.author         = 'Nós em Dia'
  s.homepage       = 'https://example.com'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { :path => '.' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = '**/*.swift'
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
