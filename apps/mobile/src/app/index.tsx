import { Text, View } from 'react-native';
import { palette } from '@content-os/config/tokens';

export default function Index() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.graphite }}>
      <Text style={{ color: palette.textMuted }}>CONTENT OS</Text>
    </View>
  );
}
