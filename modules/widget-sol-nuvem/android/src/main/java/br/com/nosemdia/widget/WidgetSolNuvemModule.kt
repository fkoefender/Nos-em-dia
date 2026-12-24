package br.com.nosemdia.widget

import android.appwidget.AppWidgetManager
import android.content.Context
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class WidgetSolNuvemModule : Module() {
  private val contexto: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("WidgetSolNuvem")

    AsyncFunction("configurar") { ativo: Boolean, pergunta: String ->
      Caderno(contexto).configurar(ativo, pergunta)
      SolNuvemWidget.desenhar(contexto)
    }

    AsyncFunction("toques") {
      Caderno(contexto).toques().map { mapOf("id" to it.id, "valor" to it.valor, "em" to it.em.toDouble()) }
    }

    AsyncFunction("descartar") { ids: List<String> ->
      Caderno(contexto).descartar(ids)
    }

    /** Abre o pedido do próprio Android para pôr o widget na tela inicial. Nem toda tela inicial aceita. */
    AsyncFunction("fixar") {
      val gerente = AppWidgetManager.getInstance(contexto)
      gerente != null && gerente.isRequestPinAppWidgetSupported && gerente.requestPinAppWidget(SolNuvemWidget.componente(contexto), null, null)
    }
  }
}
