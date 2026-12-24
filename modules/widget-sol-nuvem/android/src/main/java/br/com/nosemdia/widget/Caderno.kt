package br.com.nosemdia.widget

import android.content.Context

/**
 * O que o widget sabe: se pode funcionar, a pergunta discreta e os toques ainda não lidos pelo app.
 * Fica na área privada do app, que não entra em cópia de segurança (allowBackup é falso).
 */
internal class Caderno(contexto: Context) {
  data class Toque(val id: String, val valor: String, val em: Long)

  private val dados = contexto.applicationContext.getSharedPreferences("widget_sol_nuvem", Context.MODE_PRIVATE)

  val ativo get() = dados.getBoolean(ATIVO, false)
  val pergunta get() = dados.getString(PERGUNTA, null)

  /** Sem aceite, some tudo o que estava guardado aqui. */
  fun configurar(ativo: Boolean, pergunta: String) {
    val e = dados.edit()
    if (ativo) e.putBoolean(ATIVO, true).putString(PERGUNTA, pergunta) else e.clear()
    e.commit()
  }

  /** Uma chave por toque: o app apaga só o que leu, sem perder um toque que chegue no meio. */
  fun anotar(valor: String, agora: Long): Boolean {
    if (!ativo || valor !in VALORES) return false
    return dados.edit().putString("$TOQUE$agora", valor).putLong(ANOTADO, agora).commit()
  }

  fun toques(): List<Toque> = dados.all.mapNotNull { (chave, valor) ->
    val em = chave.removePrefix(TOQUE).toLongOrNull()
    if (chave.startsWith(TOQUE) && em != null && valor is String) Toque(chave, valor, em) else null
  }.sortedBy { it.em }

  fun descartar(ids: List<String>) {
    val e = dados.edit()
    ids.filter { it.startsWith(TOQUE) }.forEach { e.remove(it) }
    e.commit()
  }

  /** Verdadeiro só nos instantes depois do toque, mesmo que o relógio do celular mude. */
  fun mostraAnotado(agora: Long) = agora - dados.getLong(ANOTADO, 0) in 0 until ANOTADO_MS

  companion object {
    const val ANOTADO_MS = 3000L
    val VALORES = setOf("sol", "nuvem")
    private const val ATIVO = "ativo"
    private const val PERGUNTA = "pergunta"
    private const val ANOTADO = "anotadoEm"
    private const val TOQUE = "toque:"
  }
}
