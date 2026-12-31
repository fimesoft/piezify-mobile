import { Link, Stack } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { Screen } from '@/shared/ui';
import { colors, MIN_TOUCH, typography } from '@/shared/theme';

export default function NotFound() {
  return (
    <Screen>
      <Stack.Screen options={{ title: 'No encontrado' }} />
      <Text style={typography.heading}>Esta pantalla no existe</Text>
      <Link href="/" style={styles.link}>
        Volver al inicio
      </Link>
    </Screen>
  );
}

const styles = StyleSheet.create({
  link: { ...typography.label, color: colors.primaryPressed, minHeight: MIN_TOUCH, paddingVertical: 12 },
});
