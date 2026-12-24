import Foundation

/**
 O que o app e o widget dividem: se pode funcionar, a pergunta discreta e os toques ainda não lidos.
 Cada toque é um arquivo vazio, com horário e valor no nome. Assim o app apaga só o que leu, sem perder
 um toque que chegue no meio. A pasta fica cifrada pelo sistema e fora da cópia de segurança.

 Este arquivo existe igual em `targets/widget` e em `modules/widget-sol-nuvem/ios`, porque o widget e o app
 são compilados à parte. Um teste confere se os dois continuam iguais.
 */
struct Caderno {
  struct Estado: Codable {
    var ativo: Bool
    var pergunta: String
  }
  struct Toque {
    let id: String
    let valor: String
    let em: Double
  }

  static let tipo = "SolNuvem"
  static let segundosAnotado: TimeInterval = 3
  static let valores = ["sol", "nuvem"]

  private let raiz: URL
  private var toquesDir: URL { raiz.appendingPathComponent("toques", isDirectory: true) }
  private var estadoArquivo: URL { raiz.appendingPathComponent("estado.json") }
  private var anotadoArquivo: URL { raiz.appendingPathComponent("anotado") }

  init?(grupo: String? = Bundle.main.object(forInfoDictionaryKey: "GrupoDoWidget") as? String) {
    guard let grupo, let pasta = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: grupo) else { return nil }
    self.init(pasta: pasta.appendingPathComponent("widget", isDirectory: true))
  }

  init?(pasta: URL) {
    raiz = pasta
    do {
      try FileManager.default.createDirectory(at: toquesDir, withIntermediateDirectories: true)
      var semCopia = URLResourceValues()
      semCopia.isExcludedFromBackup = true
      var alvo = raiz
      try alvo.setResourceValues(semCopia)
    } catch {
      return nil
    }
  }

  var estado: Estado {
    guard let dados = try? Data(contentsOf: estadoArquivo), let e = try? JSONDecoder().decode(Estado.self, from: dados) else {
      return Estado(ativo: false, pergunta: "")
    }
    return e
  }

  /// Sem aceite, some tudo o que estava guardado aqui.
  func configurar(ativo: Bool, pergunta: String) throws {
    if ativo {
      try gravar(JSONEncoder().encode(Estado(ativo: true, pergunta: pergunta)), em: estadoArquivo)
    } else {
      try? FileManager.default.removeItem(at: estadoArquivo)
      try? FileManager.default.removeItem(at: anotadoArquivo)
      descartar(toques().map(\.id))
    }
  }

  @discardableResult
  func anotar(_ valor: String, agora: Date = Date()) -> Bool {
    guard estado.ativo, Self.valores.contains(valor) else { return false }
    let ms = Int64(agora.timeIntervalSince1970 * 1000)
    do {
      try gravar(Data(), em: toquesDir.appendingPathComponent("\(ms)-\(valor)"))
      try gravar(Data(String(ms).utf8), em: anotadoArquivo)
      return true
    } catch {
      return false
    }
  }

  func toques() -> [Toque] {
    let nomes = (try? FileManager.default.contentsOfDirectory(atPath: toquesDir.path)) ?? []
    return nomes.compactMap { nome -> Toque? in
      let partes = nome.split(separator: "-")
      guard partes.count == 2, let em = Double(partes[0]), Self.valores.contains(String(partes[1])) else { return nil }
      return Toque(id: nome, valor: String(partes[1]), em: em)
    }.sorted { $0.em < $1.em }
  }

  func descartar(_ ids: [String]) {
    let meus = Set(toques().map(\.id))
    for id in ids where meus.contains(id) {
      try? FileManager.default.removeItem(at: toquesDir.appendingPathComponent(id))
    }
  }

  /// Até quando mostrar "Anotado", ou nada se já passou.
  func anotadoAte(agora: Date = Date()) -> Date? {
    guard let texto = try? String(contentsOf: anotadoArquivo, encoding: .utf8), let ms = Double(texto) else { return nil }
    let em = Date(timeIntervalSince1970: ms / 1000)
    let fim = em.addingTimeInterval(Self.segundosAnotado)
    return em <= agora && agora < fim ? fim : nil
  }

  private func gravar(_ dados: Data, em arquivo: URL) throws {
    #if os(iOS)
    try dados.write(to: arquivo, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    #else
    try dados.write(to: arquivo, options: [.atomic])
    #endif
  }
}
