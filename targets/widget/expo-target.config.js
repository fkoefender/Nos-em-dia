/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({
  type: 'widget',
  name: 'WidgetSolNuvem',
  displayName: 'Nós em Dia',
  bundleIdentifier: '.widget',
  // Botões em widget existem a partir do iOS 17. O app continua aceitando versões anteriores.
  deploymentTarget: '17.0',
  frameworks: ['SwiftUI', 'WidgetKit', 'AppIntents'],
  colors: { fundo: '#FDE4EC', tinta: '#521436', botao: '#FFFFFF', sol: '#FFC766', ceu: '#F59BB9' },
  entitlements: {
    'com.apple.security.application-groups': config.ios.entitlements['com.apple.security.application-groups'],
  },
});
