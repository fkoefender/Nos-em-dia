package br.com.nosemdia.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.view.View
import android.widget.RemoteViews

/** Pergunta discreta e dois botões. Nunca mostra a resposta, só "Anotado". */
class SolNuvemWidget : AppWidgetProvider() {
  override fun onUpdate(contexto: Context, gerente: AppWidgetManager, ids: IntArray) = desenhar(contexto)

  override fun onReceive(contexto: Context, intent: Intent) {
    if (intent.action != TOCOU) return super.onReceive(contexto, intent)
    val valor = intent.data?.lastPathSegment ?: return
    val anotou = Caderno(contexto).anotar(valor, System.currentTimeMillis())
    desenhar(contexto)
    if (!anotou) return
    // Se o sistema encerrar o app antes, a atualização de 30 em 30 minutos traz os botões de volta.
    val espera = goAsync()
    Handler(Looper.getMainLooper()).postDelayed({
      desenhar(contexto)
      espera?.finish()
    }, Caderno.ANOTADO_MS + 100)
  }

  companion object {
    private const val TOCOU = "br.com.nosemdia.widget.TOCOU"

    internal fun componente(contexto: Context) = ComponentName(contexto, SolNuvemWidget::class.java)

    internal fun desenhar(contexto: Context) {
      AppWidgetManager.getInstance(contexto)?.updateAppWidget(componente(contexto), montar(contexto, System.currentTimeMillis()))
    }

    internal fun montar(contexto: Context, agora: Long): RemoteViews {
      val c = Caderno(contexto)
      val anotado = c.ativo && c.mostraAnotado(agora)
      val pronto = c.ativo && !anotado
      return RemoteViews(contexto.packageName, R.layout.widget_sol_nuvem).apply {
        setViewVisibility(R.id.widget_painel, if (pronto) View.VISIBLE else View.GONE)
        setViewVisibility(R.id.widget_aviso, if (pronto) View.GONE else View.VISIBLE)
        setTextViewText(R.id.widget_aviso, contexto.getString(if (anotado) R.string.widget_anotado else R.string.widget_comecar))
        setTextViewText(R.id.widget_pergunta, c.pergunta ?: contexto.getString(R.string.widget_pergunta))
        setOnClickPendingIntent(R.id.widget_sol, toque(contexto, "sol"))
        setOnClickPendingIntent(R.id.widget_nuvem, toque(contexto, "nuvem"))
        abrirApp(contexto)?.let { setOnClickPendingIntent(R.id.widget_raiz, it) }
      }
    }

    private const val MARCAS = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE

    private fun toque(contexto: Context, valor: String): PendingIntent {
      val i = Intent(TOCOU, Uri.parse("nosemdia://widget/$valor")).setComponent(componente(contexto))
      return PendingIntent.getBroadcast(contexto, 0, i, MARCAS)
    }

    private fun abrirApp(contexto: Context): PendingIntent? =
      contexto.packageManager.getLaunchIntentForPackage(contexto.packageName)?.let { PendingIntent.getActivity(contexto, 0, it, MARCAS) }
  }
}
