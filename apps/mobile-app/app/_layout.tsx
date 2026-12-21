import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../modules/auth/AuthContext';

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: '#0f172a' },
          headerTintColor: '#ffffff',
          headerTitleStyle: { fontWeight: 'bold' },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'JSEcommerce Secure Auth' }} />
        <Stack.Screen name="catalog" options={{ title: 'Product & Template Library' }} />
        <Stack.Screen name="checkout" options={{ title: 'Secure Multi-Rail Checkout' }} />
      </Stack>
    </AuthProvider>
  );
}
