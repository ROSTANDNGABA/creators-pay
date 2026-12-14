import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

const mockPush = jest.fn();
const mockReplace = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockParams,
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: jest.fn() }),
}));
jest.mock('@/context/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View, SafeAreaProvider: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});
jest.mock('react-native-youtube-iframe', () => {
  const { View } = require('react-native');
  return { __esModule: true, default: (p: { videoId: string }) => <View testID={`yt-${p.videoId}`} /> };
});

const mockOffer = { id: 'o1', creator_id: 'c1', name: 'Pass 30 jours', price_xaf: 5000, duration_days: 30, status: 'active', creators: { username: 'creator_a' } };
jest.mock('@/services/offerService', () => ({
  getOfferById: jest.fn(async () => mockOffer),
  getCreatorOffers: jest.fn(async () => [mockOffer]),
}));
const mockInitiate = jest.fn();
jest.mock('@/services/subscriptionService', () => {
  class PaymentInitError extends Error { code?: string; constructor(m: string, code?: string) { super(m); this.code = code; } }
  return { initiateMobileMoneyPayment: (...a: unknown[]) => mockInitiate(...a), PaymentInitError };
});
let mockState = 'pending';
jest.mock('@/hooks/usePaymentStatus', () => ({ usePaymentStatus: () => mockState }));
const mockContent = jest.fn();
const mockSource = jest.fn();
jest.mock('@/services/contentService', () => ({
  getContentById: (...a: unknown[]) => mockContent(...a),
  getAuthorizedContentSource: (...a: unknown[]) => mockSource(...a),
}));
jest.mock('@/services/reportService', () => ({ submitReport: jest.fn(async () => ({ ok: true })) }));

import CheckoutScreen from '../src/app/checkout/[offerId]';
import ContentScreen from '../src/app/content/[id]';

const wrap = (ui: React.ReactElement) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>
);

describe('Checkout (critères 3 et 4 côté client)', () => {
  beforeEach(() => { mockInitiate.mockReset(); mockState = 'pending'; mockParams = { offerId: 'o1' }; });

  it('affiche le montant de l’offre et refuse un numéro invalide sans appeler le serveur', async () => {
    await render(wrap(<CheckoutScreen />));
    expect((await screen.findByTestId('checkout-amount')).props.children).toContain('5');
    await fireEvent.press(screen.getByLabelText('MTN MoMo'));
    await fireEvent.changeText(screen.getByTestId('phone-input'), '123');
    await fireEvent.press(screen.getByTestId('pay-button'));
    expect(await screen.findByText(/Numéro invalide/)).toBeTruthy();
    expect(mockInitiate).not.toHaveBeenCalled();
  });

  it('exige un opérateur', async () => {
    await render(wrap(<CheckoutScreen />));
    await screen.findByTestId('checkout-amount');
    await fireEvent.changeText(screen.getByTestId('phone-input'), '677123456');
    await fireEvent.press(screen.getByTestId('pay-button'));
    expect(await screen.findByText(/Choisissez MTN MoMo ou Orange Money/)).toBeTruthy();
  });

  it('paiement valide : appelle initiate-payment avec offre, numéro, opérateur et clé d’idempotence, puis attend', async () => {
    mockInitiate.mockResolvedValue({ payment_id: 'p1', provider_reference: 'CP-1', amount_xaf: 5000, status: 'pending' });
    await render(wrap(<CheckoutScreen />));
    await screen.findByTestId('checkout-amount');
    await fireEvent.press(screen.getByLabelText('Orange Money'));
    await fireEvent.changeText(screen.getByTestId('phone-input'), '6 99 00 00 03');
    await fireEvent.press(screen.getByTestId('pay-button'));
    await waitFor(() => expect(mockInitiate).toHaveBeenCalledTimes(1));
    const arg = mockInitiate.mock.calls[0][0];
    expect(arg).toMatchObject({ offerId: 'o1', operator: 'orange_money', phone: '6 99 00 00 03' });
    expect(typeof arg.idempotencyKey).toBe('string');
    expect(arg).not.toHaveProperty('amount');
    expect(await screen.findByTestId('status-pending')).toBeTruthy();
    expect(screen.queryByText('Voir le reçu')).toBeNull(); // pas de succès sans confirmation serveur
  });

  it.each([
    ['succeeded', 'status-succeeded', 'Paiement confirmé'],
    ['failed', 'status-failed', 'Paiement échoué'],
    ['cancelled', 'status-cancelled', 'Paiement annulé'],
    ['expired', 'status-expired', 'Délai dépassé'],
  ])('état %s', async (state, testId, label) => {
    mockInitiate.mockResolvedValue({ payment_id: 'p1', provider_reference: 'CP-1', amount_xaf: 5000, status: 'pending' });
    await render(wrap(<CheckoutScreen />));
    await screen.findByTestId('checkout-amount');
    await fireEvent.press(screen.getByLabelText('MTN MoMo'));
    await fireEvent.changeText(screen.getByTestId('phone-input'), '677123456');
    mockState = state;
    await fireEvent.press(screen.getByTestId('pay-button'));
    expect(await screen.findByTestId(testId)).toBeTruthy();
    expect(screen.getByText(label)).toBeTruthy();
    if (state === 'succeeded') expect(screen.getByText('Voir le reçu')).toBeTruthy();
    else expect(screen.getByText('Réessayer')).toBeTruthy();
  });

  it('erreur serveur (limite de tentatives) affichée en français', async () => {
    const { PaymentInitError } = jest.requireMock('@/services/subscriptionService');
    mockInitiate.mockRejectedValue(new PaymentInitError('Trop de tentatives. Réessayez dans quelques minutes.', 'rate_limited'));
    await render(wrap(<CheckoutScreen />));
    await screen.findByTestId('checkout-amount');
    await fireEvent.press(screen.getByLabelText('MTN MoMo'));
    await fireEvent.changeText(screen.getByTestId('phone-input'), '677123456');
    await fireEvent.press(screen.getByTestId('pay-button'));
    expect(await screen.findByText(/Trop de tentatives/)).toBeTruthy();
  });
});

describe('Lecteur (critère 5 côté client)', () => {
  const content = { id: 'k1', creator_id: 'c1', title: 'Masterclass', description: 'x', access_type: 'paid', status: 'published', creators: { username: 'creator_a' }, categories: null };
  beforeEach(() => { mockParams = { id: 'k1' }; mockContent.mockResolvedValue(content); });

  it('sans autorisation : écran verrouillé et CTA, aucun lecteur', async () => {
    mockSource.mockResolvedValue(null);
    await render(wrap(<ContentScreen />));
    expect(await screen.findByTestId('locked')).toBeTruthy();
    expect(screen.queryByTestId('player')).toBeNull();
    await fireEvent.press(screen.getByText(/Pass 30 jours/));
    expect(mockPush).toHaveBeenCalledWith('/checkout/o1');
  });

  it('avec autorisation : lecteur YouTube sur l’identifiant renvoyé par la RPC', async () => {
    mockSource.mockResolvedValue({ youtube_url: 'https://youtu.be/dQw4w9WgXcQ', youtube_video_id: 'dQw4w9WgXcQ' });
    await render(wrap(<ContentScreen />));
    expect(await screen.findByTestId('player')).toBeTruthy();
    expect(screen.getByTestId('yt-dQw4w9WgXcQ')).toBeTruthy();
    expect(screen.queryByTestId('locked')).toBeNull();
  });
});
