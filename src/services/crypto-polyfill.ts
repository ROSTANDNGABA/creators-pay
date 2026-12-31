import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';

/**
 * Supabase Auth uses WebCrypto for PKCE. Hermes in Expo Go may expose
 * `crypto.getRandomValues` without `crypto.subtle`, which makes Supabase fall
 * back to the weaker `plain` challenge. Bridge the missing SHA-256 digest with
 * Expo Crypto on native platforms while leaving browser WebCrypto untouched.
 */
if (Platform.OS !== 'web') {
  const existingCrypto = globalThis.crypto;
  const nativeCrypto = Object.create(existingCrypto ?? null) as Crypto;

  const digest = async (algorithm: AlgorithmIdentifier, data: BufferSource) => {
    const name = typeof algorithm === 'string' ? algorithm : algorithm.name;
    if (name.toUpperCase() !== 'SHA-256' && name.toUpperCase() !== 'SHA256') {
      throw new Error(`Algorithme WebCrypto non pris en charge : ${name}`);
    }

    return Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, data);
  };

  Object.defineProperties(nativeCrypto, {
    getRandomValues: {
      configurable: true,
      value: existingCrypto?.getRandomValues?.bind(existingCrypto) ?? Crypto.getRandomValues,
    },
    subtle: {
      configurable: true,
      value: existingCrypto?.subtle ?? { digest },
    },
  });

  Object.defineProperty(globalThis, 'crypto', {
    configurable: true,
    value: nativeCrypto,
  });
}
