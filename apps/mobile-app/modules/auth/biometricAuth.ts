import * as LocalAuthentication from 'expo-local-authentication';

export interface BiometricSupportStatus {
  hasHardware: boolean;
  isEnrolled: boolean;
  supportedTypes: LocalAuthentication.AuthenticationType[];
}

export async function checkBiometricSupport(): Promise<BiometricSupportStatus> {
  const [hasHardware, isEnrolled, supportedTypes] = await Promise.all([
    LocalAuthentication.hasHardwareAsync(),
    LocalAuthentication.isEnrolledAsync(),
    LocalAuthentication.supportedAuthenticationTypesAsync(),
  ]);

  return {
    hasHardware,
    isEnrolled,
    supportedTypes,
  };
}

export async function authenticateWithBiometrics(
  promptMessage = 'Authenticate to access JSEcommerce POS',
): Promise<boolean> {
  const status = await checkBiometricSupport();
  if (!status.hasHardware || !status.isEnrolled) {
    return false;
  }

  const result = await LocalAuthentication.authenticateAsync({
    promptMessage,
    cancelLabel: 'Cancel',
    fallbackLabel: 'Use Passcode',
    disableDeviceFallback: false,
  });

  return result.success;
}
