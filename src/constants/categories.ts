import type { CategoryId } from '@/types/place';

export const categories: {
  id: CategoryId;
  name: string;
  singular: string;
  description: string;
  color: string;
  background: string;
}[] = [
  {
    id: 'cafeteria',
    name: 'Cafeterías',
    singular: 'Cafetería',
    description: 'Una pausa que sabe bien',
    color: '#8C5636',
    background: '#F5E7D9',
  },
  {
    id: 'restaurante',
    name: 'Restaurantes',
    singular: 'Restaurante',
    description: 'Tu próxima mesa favorita',
    color: '#A35242',
    background: '#F8E5DF',
  },
  {
    id: 'farmacia',
    name: 'Farmacias',
    singular: 'Farmacia',
    description: 'Lo que necesitas, a mano',
    color: '#317563',
    background: '#E2EEE7',
  },
  {
    id: 'gasolinera',
    name: 'Gasolineras',
    singular: 'Gasolinera',
    description: 'Sigue con tu camino',
    color: '#A57822',
    background: '#F7EECF',
  },
  {
    id: 'supermercado',
    name: 'Supermercados',
    singular: 'Supermercado',
    description: 'Todo para tu día',
    color: '#6F658E',
    background: '#EDE8F5',
  },
  {
    id: 'banco',
    name: 'Bancos',
    singular: 'Banco',
    description: 'Resuelve tus pendientes',
    color: '#4F748B',
    background: '#E3EDF3',
  },
];

export function getCategory(id: string | undefined) {
  return categories.find((category) => category.id === id);
}
