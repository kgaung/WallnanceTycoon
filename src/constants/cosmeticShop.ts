import type { GameThemeId } from '@/src/constants/Colors';

export const SHOP_OWNED_STORAGE_KEY = '@wallnance_shop_owned';
export const PROFILE_AVATAR_KEY = '@wallnance_player_avatar';
export const PROFILE_BORDER_STORAGE_KEY = '@wallnance_player_border';

export interface ShopCosmetic {
  id: string;
  name: string;
  description: string;
  category: 'avatar' | 'border' | 'theme';
  priceWlc: number;
  avatarId?: 'seasonal_snow_mochi' | 'seasonal_gingerbread';
  themeId?: Exclude<GameThemeId, 'cozy'>;
  borderId?: 'frosted';
}

export const SHOP_COSMETICS: ShopCosmetic[] = [
  {
    id: 'avatar_snow_mochi',
    name: 'Snow Mochi',
    description: 'A winter-ready Mochi portrait made just for your profile.',
    category: 'avatar',
    priceWlc: 5,
    avatarId: 'seasonal_snow_mochi',
  },
  {
    id: 'avatar_gingerbread_tycoon',
    name: 'Gingerbread Tycoon',
    description: 'A little cookie character in a frosted scarf.',
    category: 'avatar',
    priceWlc: 5,
    avatarId: 'seasonal_gingerbread',
  },
  {
    id: 'border_frosted',
    name: 'Frosted Frame',
    description: 'A cool, snowy frame for your profile portrait.',
    category: 'border',
    priceWlc: 3,
    borderId: 'frosted',
  },
  {
    id: 'theme_pine',
    name: 'Pine Garden',
    description: 'A calm sage-and-pine variation of the cozy theme.',
    category: 'theme',
    priceWlc: 8,
    themeId: 'pine',
  },
  {
    id: 'theme_berry',
    name: 'Berry Cottage',
    description: 'A soft berry, cream, and sage color palette.',
    category: 'theme',
    priceWlc: 8,
    themeId: 'berry',
  },
];
