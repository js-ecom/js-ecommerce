import { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { Passkey } from 'react-native-passkeys';
import { useRouter } from 'expo-router';
import { useAuth } from '../modules/auth/AuthContext';
import { checkBiometricSupport } from '../modules/auth/biometricAuth';
import {
  registerPasskey,
  verifyPasskeyLogin,
  type NativePasskeyBridge,
} from '../modules/auth/passkeyAuth';

const passkeyBridge: NativePasskeyBridge = {
  create: (options) =>
    Passkey.create(options as Parameters<typeof Passkey.create>[0]),
  get: (options) =>
    Passkey.get(options as Parameters<typeof Passkey.get>[0]),
};

export default function BiometricAuthScreen() {
  const router = useRouter();
  const { isAuthenticated, isBiometricReady, loginWithBiometrics, logout } = useAuth();
  const [biometricLabel, setBiometricLabel] = useState('FaceID / Biometrics');
  const [email, setEmail] = useState('');
  const [userId, setUserId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    checkBiometricSupport().then((support) => {
      if (support.supportedTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
        setBiometricLabel('Face ID');
      } else if (support.supportedTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
        setBiometricLabel('Fingerprint');
      }
    });
  }, []);

  const handleBiometricSignIn = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const success = await loginWithBiometrics();
      if (success) {
        router.replace('/catalog');
      } else {
        Alert.alert('Authentication Failed', 'Biometric verification was cancelled or failed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasskeySignIn = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const token = await verifyPasskeyLogin(email.trim() || undefined, passkeyBridge);
      if (token) {
        router.replace('/catalog');
      } else {
        Alert.alert('Passkey Sign-In Failed', 'Could not verify Passkey credential.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterPasskey = async () => {
    if (submitting) return;
    const trimmedUserId = userId.trim();
    if (!trimmedUserId) {
      Alert.alert('User ID Required', 'Enter your User ID to register a Passkey.');
      return;
    }

    setSubmitting(true);
    try {
      const registered = await registerPasskey(trimmedUserId, passkeyBridge);
      if (registered) {
        Alert.alert('Passkey Registered', 'Your device Passkey is ready for sign-in.');
      } else {
        Alert.alert('Registration Failed', 'Could not complete Passkey registration.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Omni-Commerce Mobile</Text>
      <Text style={styles.subtitle}>Secure Multi-Tenant Native Node</Text>

      {isAuthenticated ? (
        <View style={styles.card}>
          <Text style={styles.statusText}>Active session unlocked.</Text>
          <TouchableOpacity style={styles.button} onPress={() => router.push('/catalog')}>
            <Text style={styles.buttonText}>Continue to Catalog</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryButton} onPress={logout}>
            <Text style={styles.secondaryButtonText}>Lock Session</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.card}>
          {isBiometricReady ? (
            <TouchableOpacity
              style={[styles.button, submitting && styles.buttonDisabled]}
              onPress={handleBiometricSignIn}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.buttonText}>Sign In with {biometricLabel}</Text>
              )}
            </TouchableOpacity>
          ) : (
            <Text style={styles.error}>
              Biometric hardware is unavailable or no biometrics are enrolled on this device.
            </Text>
          )}

          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Account email for Passkey login (optional)"
            placeholderTextColor="#94a3b8"
            autoCapitalize="none"
            keyboardType="email-address"
            style={styles.input}
          />

          <TouchableOpacity
            style={[styles.passkeyButton, submitting && styles.buttonDisabled]}
            onPress={handlePasskeySignIn}
            disabled={submitting}
          >
            <Text style={styles.passkeyButtonText}>Sign In with Passkey</Text>
          </TouchableOpacity>

          <TextInput
            value={userId}
            onChangeText={setUserId}
            placeholder="User ID to register a new Passkey"
            placeholderTextColor="#94a3b8"
            autoCapitalize="none"
            style={styles.input}
          />

          <TouchableOpacity
            style={[styles.secondaryButton, submitting && styles.buttonDisabled]}
            onPress={handleRegisterPasskey}
            disabled={submitting}
          >
            <Text style={styles.secondaryButtonText}>Register Passkey on Device</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 20,
  },
  title: { fontSize: 26, fontWeight: 'bold', color: '#0f172a', marginBottom: 6 },
  subtitle: { fontSize: 14, color: '#64748b', marginBottom: 24 },
  card: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#0f172a',
    backgroundColor: '#f8fafc',
  },
  statusText: { fontSize: 14, color: '#0f172a', textAlign: 'center', fontWeight: '500' },
  button: {
    backgroundColor: '#0f172a',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 10,
    width: '100%',
    alignItems: 'center',
  },
  passkeyButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 10,
    width: '100%',
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.65 },
  buttonText: { color: '#ffffff', fontSize: 15, fontWeight: '600' },
  passkeyButtonText: { color: '#ffffff', fontSize: 15, fontWeight: '600' },
  secondaryButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 10,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  secondaryButtonText: { color: '#334155', fontSize: 14, fontWeight: '600' },
  error: { color: '#ef4444', fontSize: 13, textAlign: 'center' },
});
