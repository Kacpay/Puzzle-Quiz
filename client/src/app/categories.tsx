import { CategoriesScreen } from '../catalog/screens/CategoriesScreen';
import { BottomNavigationLayout } from '../components/BottomNavigationLayout';
import { FocusedScreenContent } from '../components/FocusedScreenContent';

export default function CategoriesRoute() {
  return (
    <BottomNavigationLayout>
      <FocusedScreenContent>
        <CategoriesScreen />
      </FocusedScreenContent>
    </BottomNavigationLayout>
  );
}
