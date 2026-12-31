import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

// expo-router tire standard-navigation (ESM non transformé par Jest) via AppHeader.
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
  useLocalSearchParams: () => ({}),
}));

import {
    Badge,
    BarChart,
    Button,
    Card,
    MobileMoneySelector,
    PaymentSteps,
    PeriodSelector,
    ProgressBar,
    SubscriptionCard,
    TransactionRow,
} from '../src/components/ui';
import { alpha, colors, radius, withAlpha } from '../src/theme';

describe('jetons Obsidian Kinetic', () => {
  it('valeurs du système de design clair', async () => {
    expect([colors.surface, colors.well, colors.card, colors.border]).toEqual(['#F7F9F8', '#FFFFFF', '#FFFFFF', 'rgba(23, 35, 28, 0.10)']);
    expect([colors.text, colors.textMuted, colors.textFaint]).toEqual(['#111111', '#666666', '#858585']);
    expect(colors.primaryContainer).toBe('#111111');
    expect(colors.primary).toBe('#111111');
    expect([colors.success, colors.warning, colors.danger]).toEqual(['#167D52', '#94620D', '#B43434']);
    expect(radius.pill).toBe(9999);
    expect(radius.card).toBe(16);
    expect(radius.field).toBe(16);
    expect(radius.small).toBe(12);
  });
  it('pastilles : alphas de statut cohérents', async () => {
    expect(alpha.success10).toBe(withAlpha(colors.success, 0.1));
    expect(alpha.success30).toBe(withAlpha(colors.success, 0.3));
    expect(alpha.primary12).toBe(withAlpha(colors.primaryContainer, 0.12));
    expect(withAlpha('#00c295', 0.12)).toBe('rgba(0, 194, 149, 0.12)');
  });
});

describe('composants', () => {
  it('Button déclenche onPress sauf si désactivé ou en chargement', async () => {
    const fn = jest.fn();
    const { rerender } = await render(<Button label="Payer" onPress={fn} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Payer' }));
    expect(fn).toHaveBeenCalledTimes(1);
    await rerender(<Button label="Payer" onPress={fn} disabled />);
    await fireEvent.press(screen.getByRole('button', { name: 'Payer' }));
    await rerender(<Button label="Payer" onPress={fn} loading />);
    await fireEvent.press(screen.getByLabelText('Payer'));
    expect(fn).toHaveBeenCalledTimes(1);
  });
  it('Button : zone tactile d’au moins 44 px', async () => {
    await render(<Button label="OK" />);
    const style = screen.getByRole('button', { name: 'OK' }).props.style;
    const flat = Array.isArray(style) ? Object.assign({}, ...style.flat(Infinity).filter(Boolean)) : style;
    expect(flat.minHeight).toBeGreaterThanOrEqual(44);
  });
  it('Badge affiche son libellé (en micro-label majuscule)', async () => {
    await render(<Badge label="Payé" tone="success" />);
    expect(screen.getByLabelText('Payé')).toBeTruthy();
    expect(screen.getByText('PAYÉ')).toBeTruthy();
  });
  it('MobileMoneySelector : choix MTN / Orange', async () => {
    const fn = jest.fn();
    await render(<MobileMoneySelector value={null} onChange={fn} />);
    await fireEvent.press(screen.getByLabelText('Orange Money'));
    expect(fn).toHaveBeenCalledWith('orange_money');
    await fireEvent.press(screen.getByLabelText('MTN MoMo'));
    expect(fn).toHaveBeenCalledWith('mtn_momo');
  });
  it('BarChart : une barre par jour, labels, pic et maximum', async () => {
    await render(<BarChart values={[100, 50, 0]} labels={['a', 'b', 'c']} peakIndex={0} height={100} />);
    expect(screen.getByText('a')).toBeTruthy();
    expect(screen.getByText('b')).toBeTruthy();
    expect(screen.getByText('c')).toBeTruthy();
    expect(screen.getByText(/Max 100/)).toBeTruthy();
    expect(screen.getByText('Pic')).toBeTruthy();
  });
  it('ProgressBar borne la valeur', async () => {
    await render(<ProgressBar percent={150} />);
    const bar = screen.getByLabelText('100%');
    expect(bar.props.accessibilityRole).toBe('progressbar');
    await render(<ProgressBar percent={-5} />);
    expect(screen.getByLabelText('0%')).toBeTruthy();
  });
  it('Card cliquable', async () => {
    const fn = jest.fn();
    await render(<Card onPress={fn} accessibilityLabel="carte"><></></Card>);
    await fireEvent.press(screen.getByLabelText('carte'));
    expect(fn).toHaveBeenCalled();
  });
  it('PeriodSelector change la période', async () => {
    const fn = jest.fn();
    await render(<PeriodSelector value="30J" onChange={fn} />);
    await fireEvent.press(screen.getByLabelText('Période 7J'));
    expect(fn).toHaveBeenCalledWith('7J');
  });
  it('TransactionRow et SubscriptionCard affichent les montants XAF', async () => {
    await render(
      <>
        <TransactionRow
          title="Abonnement"
          subtitle="MTN MoMo"
          amountFormatted="+2 500 XAF"
          statusLabel="Confirmé"
          tone="success"
        />
        <SubscriptionCard
          creatorName="@alex"
          offerName="Pass Mensuel"
          priceFormatted="2 500 XAF"
          expiresLabel="Expire le 10 janv."
          statusLabel="Actif"
          tone="success"
        />
        <PaymentSteps currentStep={2} />
      </>
    );
    expect(screen.getByText('+2 500 XAF')).toBeTruthy();
    expect(screen.getByText('Pass Mensuel')).toBeTruthy();
    expect(screen.getByText('Mobile Money')).toBeTruthy();
  });
});
