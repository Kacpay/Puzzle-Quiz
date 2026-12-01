import { CategoriesScreen } from '../catalog/screens/CategoriesScreen';
import { BottomNavigationLayout } from '../components/BottomNavigationLayout';

export default function CategoriesRoute() {
  return (
    <BottomNavigationLayout>
      <CategoriesScreen />
    </BottomNavigationLayout>
  );
}
