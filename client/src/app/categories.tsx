import { CategoriesScreen } from '../catalog/screens/CategoriesScreen';
import { BottomNavigationLayout } from '../components/BottomNavigationLayout';
import { sharedBackground } from '../config/screenBackgrounds';

export default function CategoriesRoute() {
  return (
    <BottomNavigationLayout background={sharedBackground} barAppearance="library">
      <CategoriesScreen />
    </BottomNavigationLayout>
  );
}
