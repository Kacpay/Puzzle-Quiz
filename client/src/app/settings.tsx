import { BottomNavigationLayout } from '../components/BottomNavigationLayout';
import { sharedBackground } from '../config/screenBackgrounds';
import { SettingsScreen } from '../settings/screens/SettingsScreen';

export default function SettingsRoute() {
  return <BottomNavigationLayout background={sharedBackground} activeSection="settings"><SettingsScreen /></BottomNavigationLayout>;
}
