import * as SecureStore from 'expo-secure-store';

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';

export interface NativePasskeyBridge {
  create?: (options: unknown) => Promise<unknown>;
  get?: (options: unknown) => Promise<unknown>;
}

export async function registerPasskey(
  userId: string,
  nativeBridge?: NativePasskeyBridge,
): Promise<boolean> {
  try {
    // 1. Fetch WebAuthn registration options from AuthController
    const optionsRes = await fetch(`${API_BASE_URL}/auth/passkey/register-options`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    });
    if (!optionsRes.ok) return false;
    const options = await optionsRes.json();

    // 2. Invoke native platform authenticator (iCloud Keychain / Google Password Manager)
    if (!nativeBridge?.create) {
      throw new Error('Native Passkey module not linked. Provide nativeBridge.create.');
    }
    const attestation = await nativeBridge.create(options);

    // 3. Verify attestation & store credential in PostgreSQL via AuthController
    const verifyRes = await fetch(`${API_BASE_URL}/auth/passkey/register-verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, attestation }),
    });
    if (!verifyRes.ok) return false;

    const result = (await verifyRes.json()) as { verified?: boolean; credentialId?: string };
    if (result.verified && result.credentialId) {
      await SecureStore.setItemAsync(`passkey_id_${userId}`, result.credentialId);
      return true;
    }
    return false;
  } catch (error) {
    console.error('Passkey registration failed:', error);
    return false;
  }
}

export async function verifyPasskeyLogin(
  identifier?: string,
  nativeBridge?: NativePasskeyBridge,
): Promise<string | null> {
  try {
    // 1. Request login challenge & allowCredentials from AuthController
    const optionsRes = await fetch(`${API_BASE_URL}/auth/passkey/login-options`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(identifier ? { identifier } : {}),
    });
    if (!optionsRes.ok) return null;
    const options = (await optionsRes.json()) as { challenge: string; [key: string]: unknown };

    // 2. Sign challenge with device Passkey authenticator
    if (!nativeBridge?.get) {
      throw new Error('Native Passkey module not linked. Provide nativeBridge.get.');
    }
    const assertion = await nativeBridge.get(options);

    // 3. Submit assertion + challenge to /auth/passkey/login-verify
    const verifyRes = await fetch(`${API_BASE_URL}/auth/passkey/login-verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        assertion,
        challenge: options.challenge,
      }),
    });
    if (!verifyRes.ok) return null;

    // MultiAuthService.issueSessionToken returns { accessToken, user }
    const data = (await verifyRes.json()) as { accessToken?: string };
    if (data.accessToken) {
      await SecureStore.setItemAsync('user_session_token', data.accessToken);
      return data.accessToken;
    }
    return null;
  } catch (error) {
    console.error('Passkey login failed:', error);
    return null;
  }
}
