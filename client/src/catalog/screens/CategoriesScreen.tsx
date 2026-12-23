import { useState } from 'react';
import { FlatList, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import puzzleQuizLogo from '../../../assets/puzzlequiz-logo.png';
import { BrassButton } from '../../components/BrassButton';
import { brassColors, commonStyles, libraryColors } from '../../config/theme';
import { contentCatalog } from '../../content/catalog';

const columnCount = 2;
const tileGap = 16;
const maxTileWidth = 156;
const panelInset = 8;

export function CategoriesScreen() {
  const router = useRouter();
  const [listLayout, setListLayout] = useState({ width: 0, top: 0 });
  const availableWidth = listLayout.width - 2 * panelInset - tileGap;
  const tileWidth = Math.min(maxTileWidth, Math.max(0, Math.floor(availableWidth / columnCount)));
  const rowWidth = tileWidth * columnCount + tileGap;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[commonStyles.screenContent, styles.screen]}>
      <LinearGradient
        pointerEvents="none"
        colors={libraryColors.headingGradient}
        locations={libraryColors.headingGradientLocations}
        style={[styles.headingBackdrop, { height: listLayout.top }]}
      />
      <View style={styles.heading}>
        <Image
          source={puzzleQuizLogo}
          resizeMode="contain"
          accessible
          accessibilityLabel="PuzzleQuiz"
          style={styles.logo}
        />
        <Text accessibilityRole="header" style={styles.title}>Wybierz kategorię</Text>
      </View>
      <View
        style={styles.tilesPanel}
        onLayout={({ nativeEvent: { layout: { width, y } } }) => setListLayout({ width, top: y })}
      >
        <LinearGradient
          pointerEvents="none"
          colors={libraryColors.categoryListGradient}
          style={StyleSheet.absoluteFill}
        />
        <FlatList
          contentContainerStyle={styles.tilesContent}
          numColumns={columnCount}
          columnWrapperStyle={[styles.row, { width: rowWidth }]}
          data={contentCatalog.getCategories()}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            const openCategory = () => router.navigate({ pathname: '/boards', params: { categoryId: item.id } });
            return item.tileImage ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={item.name}
                style={({ pressed }) => [{ width: tileWidth }, pressed && styles.pressed]}
                onPress={openCategory}
              >
                <Image
                  accessible={false}
                  source={item.tileImage}
                  resizeMode="contain"
                  style={{ width: tileWidth, height: tileWidth * 3 / 4 }}
                />
              </Pressable>
            ) : (
              <BrassButton accessibilityLabel={item.name} style={[styles.tile, { width: tileWidth }]} onPress={openCategory}>
                <Text style={{ fontSize: 32 }}>{item.icon}</Text>
                <Text style={styles.tileTitle}>{item.name}</Text>
                <Text style={styles.tileDescription}>{item.description}</Text>
              </BrassButton>
            );
          }}
        />
        <View pointerEvents="none" style={styles.tilesHighlight} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { paddingTop: 12, paddingHorizontal: 28, paddingBottom: 8 },
  headingBackdrop: { position: 'absolute', top: 0, left: 0, right: 0 },
  heading: { alignSelf: 'center', width: '100%', maxWidth: columnCount * maxTileWidth + tileGap, marginBottom: 16 },
  logo: { width: '100%', maxWidth: 216, height: 72, marginLeft: -8, marginBottom: 10 },
  title: {
    color: libraryColors.text,
    fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia' }),
    fontSize: 30,
    lineHeight: 36,
    textShadowColor: libraryColors.categoryTitleShadow,
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  tilesPanel: { flex: 1, borderRadius: 16, overflow: 'hidden' },
  tilesHighlight: {
    ...StyleSheet.absoluteFill,
    borderRadius: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: libraryColors.categoryListHighlight,
  },
  tilesContent: { paddingHorizontal: panelInset, paddingTop: panelInset },
  row: { alignSelf: 'center', alignItems: 'stretch', gap: tileGap, marginBottom: tileGap },
  tile: { borderRadius: 18, marginBottom: 14, padding: 18 },
  tileTitle: { color: brassColors.highlightedText, fontSize: 18, fontWeight: '800', marginTop: 8 },
  tileDescription: { color: brassColors.text, marginTop: 5 },
  pressed: { opacity: 0.7 },
});
