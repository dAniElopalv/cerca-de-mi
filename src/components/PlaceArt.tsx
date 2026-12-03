import { StyleSheet, Text, View } from 'react-native';
import { getCategory } from '@/constants/categories';
import type { CategoryId } from '@/types/place';
import { CategoryIcon } from './CategoryIcon';

export function PlaceArt({
  categoryId,
  small = false,
}: {
  categoryId: CategoryId;
  small?: boolean;
}) {
  const category = getCategory(categoryId)!;
  return (
    <View
      accessible={false}
      style={[
        styles.art,
        {
          backgroundColor: category.background,
          height: small ? 112 : 166,
          width: small ? 108 : '100%',
        },
      ]}
    >
      <View style={[styles.circle, { width: small ? 100 : 170, height: small ? 100 : 170 }]} />
      <View style={[styles.circle, styles.secondCircle]} />
      <CategoryIcon
        category={categoryId}
        size={small ? 40 : 66}
        strokeWidth={1.2}
        color={category.color}
      />
      {!small ? (
        <Text style={[styles.label, { color: category.color }]}>
          {category.singular.toUpperCase()}
        </Text>
      ) : null}
      <View style={[styles.corner, { backgroundColor: category.color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  art: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', gap: 15 },
  circle: {
    position: 'absolute',
    borderRadius: 100,
    backgroundColor: '#FFFFFF45',
    top: -45,
    right: -25,
  },
  secondCircle: {
    width: 100,
    height: 100,
    bottom: -55,
    left: -20,
    top: undefined,
    right: undefined,
    backgroundColor: '#FFFFFF30',
  },
  label: { fontSize: 9, fontWeight: '700', letterSpacing: 2.4 },
  corner: {
    width: 20,
    height: 3,
    borderRadius: 2,
    opacity: 0.25,
    position: 'absolute',
    bottom: 18,
    right: 18,
  },
});
