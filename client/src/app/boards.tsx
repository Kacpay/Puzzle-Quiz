import { useLocalSearchParams } from 'expo-router';

import { BoardsScreen } from '../catalog/screens/BoardsScreen';
import { BottomNavigationLayout } from '../components/BottomNavigationLayout';
import { contentCatalog } from '../content/catalog';

export default function BoardsRoute() {
  const { categoryId } = useLocalSearchParams<{ categoryId: string }>();
  const category = contentCatalog.getCategoryById(categoryId);

  return (
    <BottomNavigationLayout>
      <BoardsScreen category={category} />
    </BottomNavigationLayout>
  );
}
