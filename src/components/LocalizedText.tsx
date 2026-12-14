import { Text as NativeText, type TextProps } from 'react-native';
import { useTranslation } from '@/src/hooks/settings/translations';

export default function LocalizedText({ children, ...props }: TextProps) {
  const t = useTranslation();
  const content = typeof children === 'string' ? t(children.trim()) : children;

  return <NativeText {...props}>{content}</NativeText>;
}
