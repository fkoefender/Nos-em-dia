import AppIntents
import SwiftUI
import WidgetKit

@main
struct Widgets: WidgetBundle {
  var body: some Widget {
    SolNuvem()
  }
}

/// Pergunta discreta e dois botões. Nunca mostra a resposta, só "Anotado".
struct SolNuvem: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: Caderno.tipo, provider: Linha()) { entrada in
      Quadro(entrada: entrada)
    }
    .configurationDisplayName("Nós em Dia")
    .description("Sol ou nuvem, com um toque")
    // Sem versão para a tela bloqueada do iPhone (seriam as famílias "accessory").
    .supportedFamilies([.systemSmall, .systemMedium])
    // Nestes lugares o sistema só deixa de sugerir o widget: quem quiser ainda pode colocar.
    .disfavoredLocations(Self.foraDe, for: [.systemSmall, .systemMedium])
  }

  private static var foraDe: [WidgetLocation] {
    var lugares: [WidgetLocation] = [.lockScreen, .standBy, .iPhoneWidgetsOnMac]
    if #available(iOS 26.0, *) {
      lugares.append(.carPlay)
    }
    return lugares
  }
}

struct Entrada: TimelineEntry {
  enum Situacao {
    case pronto(String)
    case anotado
    case semAceite
  }

  let date: Date
  let situacao: Situacao
}

struct Linha: TimelineProvider {
  static let exemplo = "Como está o tempo aí?"

  func placeholder(in context: Context) -> Entrada {
    Entrada(date: .now, situacao: .pronto(Self.exemplo))
  }

  func getSnapshot(in context: Context, completion: @escaping (Entrada) -> Void) {
    completion(context.isPreview ? placeholder(in: context) : Entrada(date: .now, situacao: Self.situacao()))
  }

  /// "Anotado" já nasce com hora para acabar, então os botões voltam sem o app abrir.
  func getTimeline(in context: Context, completion: @escaping (Timeline<Entrada>) -> Void) {
    let agora = Date.now
    var entradas = [Entrada(date: agora, situacao: Self.situacao())]
    if let fim = Caderno()?.anotadoAte(agora: agora), case .pronto = entradas[0].situacao {
      entradas = [Entrada(date: agora, situacao: .anotado), Entrada(date: fim, situacao: Self.situacao())]
    }
    completion(Timeline(entries: entradas, policy: .never))
  }

  private static func situacao() -> Entrada.Situacao {
    guard let estado = Caderno()?.estado, estado.ativo else { return .semAceite }
    return .pronto(estado.pergunta.isEmpty ? exemplo : estado.pergunta)
  }
}

struct Marcar: AppIntent {
  static var title: LocalizedStringResource = "Marcar"
  /// Fora dos Atalhos, da Siri e da busca.
  static var isDiscoverable = false
  static var openAppWhenRun = false
  static var authenticationPolicy: IntentAuthenticationPolicy = .requiresAuthentication

  @Parameter(title: "Valor")
  var valor: String

  init() {}
  init(_ valor: String) {
    self.valor = valor
  }

  // Ao terminar, o sistema recarrega o widget por conta própria.
  func perform() async throws -> some IntentResult {
    Caderno()?.anotar(valor)
    return .result()
  }
}

struct Quadro: View {
  let entrada: Entrada

  var body: some View {
    conteudo
      .foregroundStyle(Color("tinta"))
      .containerBackground(Color("fundo"), for: .widget)
  }

  @ViewBuilder private var conteudo: some View {
    switch entrada.situacao {
    case .pronto(let pergunta):
      VStack(spacing: 10) {
        Text(pergunta)
          .font(.subheadline.weight(.semibold))
          .multilineTextAlignment(.center)
          .lineLimit(2)
          .minimumScaleFactor(0.8)
        HStack(spacing: 10) {
          botao("Sol", valor: "sol", icone: "sun.max.fill", tom: Color("sol"))
          botao("Nuvem", valor: "nuvem", icone: "cloud.fill", tom: Color("ceu"))
        }
      }
    case .anotado:
      Text("Anotado").font(.headline)
    case .semAceite:
      Text("Abra o app para começar").font(.subheadline.weight(.semibold)).multilineTextAlignment(.center)
    }
  }

  private func botao(_ nome: String, valor: String, icone: String, tom: Color) -> some View {
    Button(intent: Marcar(valor)) {
      VStack(spacing: 2) {
        Image(systemName: icone).font(.title2).foregroundStyle(tom)
        Text(nome).font(.caption)
      }
      .frame(maxWidth: .infinity, maxHeight: .infinity)
      .background(Color("botao"), in: RoundedRectangle(cornerRadius: 16))
    }
    .buttonStyle(.plain)
    .accessibilityLabel(nome)
  }
}
