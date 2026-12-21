import { registerRootComponent } from 'expo';

import App from './App';
import { startSync } from './src/sync/sync';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);

// Share Together with a partner's phone (does nothing until set up).
startSync();
