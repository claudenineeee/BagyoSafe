// src/components/AlertBanner.tsx
import { Text, View } from 'react-native';

interface AlertBannerProps {
  title: string;
  timeframe: string;
}

export function AlertBanner({ title, timeframe }: AlertBannerProps) {
  return (
    <View className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 rounded-2xl p-4 my-2 flex-row items-center shadow-sm">
      <Text className="text-2xl mr-3">⚠️</Text>
      <View className="flex-1">
        <Text className="text-amber-800 dark:text-amber-300 font-bold text-sm tracking-wide">
          {title}
        </Text>
        <Text className="text-amber-700/80 dark:text-amber-400/80 text-xs mt-0.5">
          {timeframe}
        </Text>
      </View>
    </View>
  );
}