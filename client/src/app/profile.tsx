import { ProfileScreen } from '../account/screens/ProfileScreen';
import { BottomNavigationLayout } from '../components/BottomNavigationLayout';

export default function ProfileRoute() {
  return <BottomNavigationLayout activeSection="profile"><ProfileScreen /></BottomNavigationLayout>;
}
