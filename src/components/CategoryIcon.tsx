import {
  Coffee,
  Fuel,
  Landmark,
  Pill,
  ShoppingBasket,
  Utensils,
  type LucideProps,
} from 'lucide-react-native';
import type { CategoryId } from '@/types/place';

const icons = {
  cafeteria: Coffee,
  restaurante: Utensils,
  farmacia: Pill,
  gasolinera: Fuel,
  supermercado: ShoppingBasket,
  banco: Landmark,
};

export function CategoryIcon({ category, ...props }: LucideProps & { category: CategoryId }) {
  const Icon = icons[category];
  return <Icon {...props} />;
}
