// Background tasks must be defined at module scope before the app starts, so Android can run
// them (periodic sync, notification buttons) while the app is closed.
import './src/background';
import { registerRootComponent } from 'expo';
import App from './src/App';

registerRootComponent(App);
