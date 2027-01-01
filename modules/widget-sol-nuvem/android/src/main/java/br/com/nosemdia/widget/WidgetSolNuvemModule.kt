package br.com.nosemdia.widget

import android.appwidget.AppWidgetManager
import android.content.ComponentName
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

    AsyncFunction("fixar") { fixar(SolNuvemWidget.componente(contexto)) }

    AsyncFunction("configurarDias") { dia: String, emMeses: Boolean -> DiasJuntosWidget.configurar(contexto, dia, emMeses) }

    AsyncFunction("fixarDias") { fixar(DiasJuntosWidget.componente(contexto)) }
  }

  /** Abre o pedido do próprio Android para pôr o widget na tela inicial. Nem toda tela inicial aceita. */
  private fun fixar(widget: ComponentName): Boolean {
    val gerente = AppWidgetManager.getInstance(contexto)
    return gerente != null && gerente.isRequestPinAppWidgetSupported && gerente.requestPinAppWidget(widget, null, null)
  }
}
