import { useColorScheme } from 'nativewind';
import { Switch, Text, View } from 'react-native';

export default function ThemeToggle() {
  const { colorScheme, toggleColorScheme } = useColorScheme();

  return (
    <View className="flex-row items-center justify-between p-4 bg-white dark:bg-slate-900 rounded-2xl border border-sky-100 dark:border-slate-800 shadow-sm">
      <Text className="text-slate-900 dark:text-white font-medium text-base">
        Dark Mode ({colorScheme})
      </Text>
      
      <Switch
        value={colorScheme === 'dark'}
        onValueChange={toggleColorScheme}
        trackColor={{ false: '#BAE6FD', true: '#0284C7' }}
      />
    </View>
  );
}