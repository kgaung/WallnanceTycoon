import { router } from 'expo-router';
import { ArrowLeft, Cat, ShieldCheck, ScrollText } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Text from '@/src/components/LocalizedText';
import BaseColors from '@/src/constants/Colors';
import Layout from '@/src/constants/Layout';
import { useThemeStyles } from '@/src/hooks/settings/useThemeColors';

export interface LegalSection { title: string; body: string; }

export default function LegalDocumentScreen({ title, subtitle, kind, sections }: {
  title: string;
  subtitle: string;
  kind: 'privacy' | 'terms';
  sections: LegalSection[];
}) {
  const { colors: Colors, styles } = useThemeStyles(createStyles);
  const Icon = kind === 'privacy' ? ShieldCheck : ScrollText;
  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back to settings" onPress={() => router.replace('/settings')} style={styles.back}>
          <ArrowLeft size={18} color={Colors.primary[700]} />
          <Text style={styles.backText}>Back to Settings</Text>
        </Pressable>
        <View style={styles.hero}>
          <View style={styles.iconBubble}><Icon size={26} color={Colors.primary[700]} /><Cat size={15} color={Colors.accent[700]} style={styles.cat} /></View>
          <Text style={styles.eyebrow}>THE LITTLE PRINT</Text>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
          <Text style={styles.updated}>Last updated: December 15, 2026</Text>
        </View>
        <View style={styles.note}><Text style={styles.noteText}>Plain language, no legalese maze. Mochi checked it for yarn, not jurisdiction-specific legal compliance.</Text></View>
        {sections.map((section) => (
          <View key={section.title} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <Text style={styles.body}>{section.body}</Text>
          </View>
        ))}
        <Text style={styles.footer}>Questions or corrections? Visit the project page: github.com/kgaung/WallnanceTycoon</Text>
      </ScrollView>
    </View>
  );
}

const createStyles = (Colors: typeof BaseColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { width: '100%', maxWidth: 820, alignSelf: 'center', padding: Layout.spacing.lg, paddingBottom: Layout.spacing.xxl },
  back: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44, paddingHorizontal: 10, marginBottom: Layout.spacing.md, borderRadius: Layout.borderRadius.pill, backgroundColor: Colors.card },
  backText: { color: Colors.primary[700], fontFamily: 'Nunito-Bold', fontSize: 12 },
  hero: { alignItems: 'center', padding: Layout.spacing.xl, borderRadius: Layout.borderRadius.xl, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border, marginBottom: Layout.spacing.md },
  iconBubble: { width: 58, height: 58, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: Colors.primary[50], marginBottom: Layout.spacing.md },
  cat: { position: 'absolute', right: 4, top: 3 },
  eyebrow: { color: Colors.accent[700], fontFamily: 'Nunito-Bold', letterSpacing: 1.5, fontSize: 10 },
  title: { marginTop: 4, color: Colors.text, fontFamily: 'Nunito-Bold', fontSize: 27, textAlign: 'center' },
  subtitle: { marginTop: 5, color: Colors.textSecondary, fontFamily: 'Nunito-Regular', fontSize: 13, textAlign: 'center' },
  updated: { marginTop: 11, color: Colors.neutral[500], fontFamily: 'Nunito-SemiBold', fontSize: 10 },
  note: { marginBottom: Layout.spacing.md, padding: Layout.spacing.md, borderRadius: Layout.borderRadius.md, backgroundColor: Colors.accent[50], borderWidth: 1, borderColor: Colors.accent[100] },
  noteText: { color: Colors.accent[900], fontFamily: 'Nunito-SemiBold', fontSize: 12, lineHeight: 18 },
  section: { marginBottom: Layout.spacing.sm, padding: Layout.spacing.md, borderRadius: Layout.borderRadius.md, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border },
  sectionTitle: { marginBottom: 5, color: Colors.primary[700], fontFamily: 'Nunito-Bold', fontSize: 15 },
  body: { color: Colors.text, fontFamily: 'Nunito-Regular', fontSize: 13, lineHeight: 20 },
  footer: { marginTop: Layout.spacing.sm, color: Colors.textSecondary, fontFamily: 'Nunito-Regular', fontSize: 11, lineHeight: 17, textAlign: 'center' },
});
