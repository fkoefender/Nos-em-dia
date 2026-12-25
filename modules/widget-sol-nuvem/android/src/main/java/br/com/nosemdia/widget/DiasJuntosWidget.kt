package br.com.nosemdia.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.view.View
import android.widget.RemoteViews
import java.text.NumberFormat
import java.text.ParseException
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale
import java.util.TimeZone

/** Quantos dias o casal tem junto. Só o número: sem nomes, sem nível e sem tema. O dia vira na atualização de 30 em 30 minutos. */
class DiasJuntosWidget : AppWidgetProvider() {
  override fun onUpdate(contexto: Context, gerente: AppWidgetManager, ids: IntArray) = desenhar(contexto)

  companion object {
    private const val INICIO = "inicio"
    private const val UM_DIA = 86_400_000L
    private val UTC = TimeZone.getTimeZone("UTC")

    /** Na área privada do app, à parte do sol e nuvem: um funciona sem o outro. */
    private fun dados(contexto: Context) = contexto.applicationContext.getSharedPreferences("widget_dias", Context.MODE_PRIVATE)

    internal fun componente(contexto: Context) = ComponentName(contexto, DiasJuntosWidget::class.java)

    /** `dia` vem como AAAA-MM-DD, ou vazio quando não há data. */
    internal fun configurar(contexto: Context, dia: String) {
      val e = dados(contexto).edit()
      if (dia.isEmpty()) e.clear() else e.putString(INICIO, dia)
      e.commit()
      desenhar(contexto)
    }

    /** A mesma conta de diasJuntos, em src/core/inicioJuntos.ts: dias do calendário, sem hora nem fuso. */
    internal fun contar(dia: String, hoje: Calendar): Long? {
      val inicio = try {
        SimpleDateFormat("yyyy-MM-dd", Locale.US).apply { timeZone = UTC; isLenient = false }.parse(dia)?.time ?: return null
      } catch (_: ParseException) {
        return null
      }
      val agora = Calendar.getInstance(UTC).apply {
        clear()
        set(hoje.get(Calendar.YEAR), hoje.get(Calendar.MONTH), hoje.get(Calendar.DAY_OF_MONTH))
      }.timeInMillis
      return maxOf(0L, (agora - inicio) / UM_DIA)
    }

    private fun desenhar(contexto: Context) {
      AppWidgetManager.getInstance(contexto)?.updateAppWidget(componente(contexto), montar(contexto))
    }

    private fun montar(contexto: Context): RemoteViews {
      val n = dados(contexto).getString(INICIO, null)?.let { contar(it, Calendar.getInstance()) }
      return RemoteViews(contexto.packageName, R.layout.widget_dias).apply {
        setViewVisibility(R.id.widget_dias_painel, if (n == null) View.GONE else View.VISIBLE)
        setViewVisibility(R.id.widget_dias_aviso, if (n == null) View.VISIBLE else View.GONE)
        if (n != null) {
          setTextViewText(R.id.widget_dias_numero, if (n == 0L) contexto.getString(R.string.widget_dias_hoje) else NumberFormat.getIntegerInstance(Locale("pt", "BR")).format(n))
          setTextViewText(R.id.widget_dias_embaixo, contexto.getString(when (n) { 0L -> R.string.widget_dias_primeiro; 1L -> R.string.widget_dias_um; else -> R.string.widget_dias_varios }))
        }
        contexto.packageManager.getLaunchIntentForPackage(contexto.packageName)?.let {
          setOnClickPendingIntent(R.id.widget_dias_raiz, PendingIntent.getActivity(contexto, 0, it, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
        }
      }
    }
  }
}
