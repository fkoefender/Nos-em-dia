import ExpoModulesCore
import WidgetKit

public final class WidgetSolNuvemModule: Module {
  public func definition() -> ModuleDefinition {
    Name("WidgetSolNuvem")

    AsyncFunction("configurar") { (ativo: Bool, pergunta: String) in
      try Caderno()?.configurar(ativo: ativo, pergunta: pergunta)
      WidgetCenter.shared.reloadTimelines(ofKind: Caderno.tipo)
    }

    AsyncFunction("toques") { () -> [[String: Any]] in
      (Caderno()?.toques() ?? []).map { ["id": $0.id, "valor": $0.valor, "em": $0.em] }
    }

    AsyncFunction("descartar") { (ids: [String]) in
      Caderno()?.descartar(ids)
    }

    // O iPhone não deixa um app pôr o widget na tela inicial: a pessoa faz isso por conta própria.
    AsyncFunction("fixar") { () -> Bool in
      false
    }
  }
}
