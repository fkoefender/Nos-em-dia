import { NotificationFeedbackType, notificationAsync, selectionAsync } from 'expo-haptics';

export const vibrar = () => void selectionAsync().catch(() => {});
export const festejar = () => void notificationAsync(NotificationFeedbackType.Success).catch(() => {});
