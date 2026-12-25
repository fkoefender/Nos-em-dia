package br.com.nosemdia.widget

import android.app.Notification
import android.content.Context
import expo.modules.notifications.notifications.model.NotificationBehaviorRecord
import expo.modules.notifications.service.NotificationsService
import expo.modules.notifications.service.delegates.ExpoPresentationDelegate
import expo.modules.notifications.service.interfaces.PresentationDelegate

/**
 * Faz o mesmo que o serviço do Expo, com uma diferença: o que sai no canal reservado não aparece com o celular bloqueado.
 * O Android ignora essa escolha quando ela vem do app no canal, então ela vai em cada notificação.
 */
class AvisosReservados : NotificationsService() {
  override fun getPresentationDelegate(context: Context): PresentationDelegate = object : ExpoPresentationDelegate(context) {
    override suspend fun createNotification(
      notification: expo.modules.notifications.notifications.model.Notification,
      notificationBehavior: NotificationBehaviorRecord?
    ): Notification = super.createNotification(notification, notificationBehavior).apply {
      if (notification.notificationRequest.trigger?.getNotificationChannel() == CANAL) visibility = Notification.VISIBILITY_SECRET
    }
  }

  private companion object {
    /** O mesmo nome de CANAL_RESERVADO, em src/nativo/avisos.ts. */
    const val CANAL = "previsao"
  }
}
