import { ProfileScreen } from '../account/screens/ProfileScreen';
import { BottomNavigationLayout } from '../components/BottomNavigationLayout';
import { sharedBackground } from '../config/screenBackgrounds';

export default function ProfileRoute() {
  return <BottomNavigationLayout background={sharedBackground} activeSection="profile"><ProfileScreen /></BottomNavigationLayout>;
}
