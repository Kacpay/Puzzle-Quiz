import { useState } from 'react';
import { FlatList, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import puzzleQuizLogo from '../../../assets/puzzlequiz-logo.png';
import { colors, commonStyles } from '../../config/theme';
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
        colors={['rgba(38, 23, 16, 0.62)', 'rgba(38, 23, 16, 0.32)', 'rgba(38, 23, 16, 0)']}
        locations={[0, 0.62, 1]}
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
      <FlatList
        style={styles.tilesPanel}
        contentContainerStyle={styles.tilesContent}
        onLayout={({ nativeEvent: { layout: { width, y } } }) => setListLayout({ width, top: y })}
        numColumns={columnCount}
        columnWrapperStyle={[styles.row, { width: rowWidth }]}
        data={contentCatalog.getCategories()}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.name}
            style={({ pressed }) => [
              !item.tileImage && commonStyles.card,
              { width: tileWidth },
              pressed && styles.pressed,
            ]}
            onPress={() => router.push({ pathname: '/boards', params: { categoryId: item.id } })}
          >
            {item.tileImage ? (
              <Image
                accessible={false}
                source={item.tileImage}
                resizeMode="contain"
                style={{ width: tileWidth, height: tileWidth * 3 / 4 }}
              />
            ) : (
              <>
                <Text style={{ fontSize: 32 }}>{item.icon}</Text>
                <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800', marginTop: 8 }}>{item.name}</Text>
                <Text style={{ color: colors.muted, marginTop: 5 }}>{item.description}</Text>
              </>
            )}
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { paddingTop: 12, paddingHorizontal: 28, paddingBottom: 8 },
  headingBackdrop: { position: 'absolute', top: 0, left: 0, right: 0 },
  heading: { alignSelf: 'center', width: '100%', maxWidth: columnCount * maxTileWidth + tileGap, marginBottom: 16 },
  logo: { width: '100%', maxWidth: 216, height: 72, marginLeft: -8, marginBottom: 10 },
  title: {
    color: '#FCFAF4',
    fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia' }),
    fontSize: 30,
    lineHeight: 36,
    textShadowColor: 'rgba(27, 18, 12, 0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  tilesPanel: { flex: 1, backgroundColor: 'rgba(43, 28, 20, 0.30)', borderRadius: 16, overflow: 'hidden' },
  tilesContent: { paddingHorizontal: panelInset, paddingTop: panelInset },
  row: { alignSelf: 'center', alignItems: 'stretch', gap: tileGap, marginBottom: tileGap },
  pressed: { opacity: 0.7 },
});
