import { useLocalSearchParams } from 'expo-router';

import { BoardsScreen } from '../catalog/screens/BoardsScreen';
import { BottomNavigationLayout } from '../components/BottomNavigationLayout';
import { getCategoryBackground } from '../config/screenBackgrounds';
import { contentCatalog } from '../content/catalog';

export default function BoardsRoute() {
  const { categoryId } = useLocalSearchParams<{ categoryId: string }>();
  const category = contentCatalog.getCategoryById(categoryId);

  return (
    <BottomNavigationLayout background={getCategoryBackground(category?.id)} categoryId={category?.id}>
      <BoardsScreen category={category} />
    </BottomNavigationLayout>
  );
}
