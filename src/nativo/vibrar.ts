import { selectionAsync } from 'expo-haptics';

export const vibrar = () => void selectionAsync().catch(() => {});
