import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type SeasonalShopAvatarId = 'seasonal_snow_mochi' | 'seasonal_gingerbread';

export default function SeasonalShopAvatar({
  avatarId,
  size = 56,
}: {
  avatarId: SeasonalShopAvatarId;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges">
      {avatarId === 'seasonal_snow_mochi' ? (
        <>
          <Circle cx="32" cy="32" r="29" fill="#E7F0EC" />
          <Path d="M13 25V14h8v6h22v-6h8v11h5v23H8V25Z" fill="#435E3D" />
          <Path d="M17 27V18h7v6h16v-6h7v9h5v16H12V27Z" fill="#F7F1E5" />
          <Rect x="23" y="31" width="4" height="5" fill="#48281F" />
          <Rect x="37" y="31" width="4" height="5" fill="#48281F" />
          <Path d="m29 38 3 3 3-3" fill="none" stroke="#B36D4D" strokeWidth="2.5" />
          <Rect x="10" y="44" width="44" height="7" fill="#B36D4D" />
          <Rect x="38" y="44" width="7" height="13" fill="#B36D4D" />
          <Rect x="14" y="21" width="36" height="5" fill="#EFC96B" />
          <Rect x="24" y="8" width="16" height="7" fill="#719477" />
          <Rect x="19" y="12" width="26" height="5" fill="#719477" />
        </>
      ) : (
        <>
          <Circle cx="32" cy="32" r="29" fill="#FFF0D7" />
          <Path d="M20 14h8v5h8v-5h8v7h5v9h-5v8h7v9h-9v8H22v-8h-9v-9h7v-8h-5v-9h5Z" fill="#9D583A" />
          <Rect x="24" y="22" width="4" height="5" fill="#48281F" />
          <Rect x="37" y="22" width="4" height="5" fill="#48281F" />
          <Circle cx="32" cy="33" r="2.5" fill="#EFC96B" />
          <Circle cx="32" cy="41" r="2.5" fill="#EFC96B" />
          <Path d="M19 15h9v4h8v-4h8v7H19Z" fill="#F7F1E5" />
          <Rect x="20" y="47" width="24" height="4" fill="#F7F1E5" />
          <Rect x="15" y="30" width="5" height="5" fill="#719477" />
          <Rect x="44" y="30" width="5" height="5" fill="#719477" />
        </>
      )}
    </Svg>
  );
}
