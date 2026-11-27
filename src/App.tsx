import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { registerBackground } from './background';
import { deviceStrings } from './lib/i18n';
import * as store from './lib/store';
import { configureNotifications } from './notifications';
import { SettingsScreen } from './screens/SettingsScreen';
import { TasksScreen } from './screens/TasksScreen';
import { useColors } from './theme';

export default function App() {
  const c = useColors();
  const s = deviceStrings();
  const [paired, setPaired] = useState(() => store.getPairing() !== null);
  const [settings, setSettings] = useState(false);

  useEffect(() => {
    configureNotifications()
      .then(registerBackground)
      .catch((e) => console.warn('setup', e));
  }, []);

  const afterPairing = () => {
    setPaired(store.getPairing() !== null);
    setSettings(false);
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
        <StatusBar style="auto" />
        {!paired || settings ? (
          <SettingsScreen s={s} c={c} onPaired={afterPairing} onBack={paired ? () => setSettings(false) : undefined} />
        ) : (
          <TasksScreen s={s} c={c} onSettings={() => setSettings(true)} />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
