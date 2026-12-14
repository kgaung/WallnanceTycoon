import Svg, { Circle, Path } from 'react-native-svg';

export default function WallnanceMark({ size = 72 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024" accessibilityLabel="Wallnance Tycoon logo">
      <Circle cx="512" cy="512" r="405" fill="#435E3D" />
      <Circle cx="512" cy="545" r="302" fill="#F7F1E5" stroke="#EFC96B" strokeWidth="24" />
      <Path
        d="M336 490 354 350 451 412 489 376 535 376 573 412 670 350 688 490c0 126-74 211-176 211s-176-85-176-211Z"
        fill="#B36D4D"
      />
      <Path d="M512 416v-123" fill="none" stroke="#435E3D" strokeWidth="24" strokeLinecap="round" />
      <Path
        d="M505 321c-48 0-75-27-75-69 44 0 73 19 82 54m7 5c0-49 28-79 72-79 0 45-21 73-62 81"
        fill="#718F69"
        stroke="#435E3D"
        strokeWidth="12"
        strokeLinejoin="round"
      />
      <Circle cx="447" cy="506" r="20" fill="#48281F" />
      <Circle cx="577" cy="506" r="20" fill="#48281F" />
      <Path d="m493 553 19 15 19-15M512 568v20m0 0c-14 17-31 19-47 7m47-7c14 17 31 19 47 7" fill="none" stroke="#48281F" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx="390" cy="565" r="12" fill="#EFC96B" />
      <Circle cx="634" cy="565" r="12" fill="#EFC96B" />
    </Svg>
  );
}
