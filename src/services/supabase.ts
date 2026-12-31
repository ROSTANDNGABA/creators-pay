
import 'react-native-url-polyfill/auto';
import './crypto-polyfill';

import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    throw new Error(
        'Configuration Supabase manquante. Vérifiez votre fichier .env.'
    );
}

// Stockage compatible avec Android, iOS et Web (y compris SSR).
export const kvStorage = {
    getItem: async (key: string): Promise<string | null> => {
        if (Platform.OS === 'web') {
            // localStorage existe uniquement dans le navigateur.
            if (typeof window === 'undefined') {
                return null;
            }

            return window.localStorage.getItem(key);
        }

        return SecureStore.getItemAsync(key);
    },

    setItem: async (key: string, value: string): Promise<void> => {
        if (Platform.OS === 'web') {
            if (typeof window === 'undefined') {
                return;
            }

            window.localStorage.setItem(key, value);
            return;
        }

        await SecureStore.setItemAsync(key, value);
    },

    removeItem: async (key: string): Promise<void> => {
        if (Platform.OS === 'web') {
            if (typeof window === 'undefined') {
                return;
            }

            window.localStorage.removeItem(key);
            return;
        }

        await SecureStore.deleteItemAsync(key);
    },
};

export const supabase = createClient(
    supabaseUrl,
    supabaseKey,
    {
        auth: {
            storage: kvStorage,
            autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: false,
            flowType: 'pkce',
        },
    }
);
