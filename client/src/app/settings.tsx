import { BottomNavigationLayout } from '../components/BottomNavigationLayout';
import { SettingsScreen } from '../settings/screens/SettingsScreen';

export default function SettingsRoute() {
  return <BottomNavigationLayout activeSection="settings"><SettingsScreen /></BottomNavigationLayout>;
}
