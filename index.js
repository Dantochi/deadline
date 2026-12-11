// App entry: loads the desktop/web polyfills (empty on phones), registers the Android widget handler, then starts
// Expo Router.
import { Platform } from 'react-native';
import './src/desktop/polyfills';

if (Platform.OS === 'android') {
  const { registerWidgetTaskHandler } = require('react-native-android-widget');
  const { widgetTaskHandler } = require('./src/widgets/handler');
  registerWidgetTaskHandler(widgetTaskHandler);
}

require('expo-router/entry');
