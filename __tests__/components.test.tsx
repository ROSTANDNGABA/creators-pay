import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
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
import { colors, radius, toneColors, withAlpha } from '../src/theme';

describe('jetons Obsidian Kinetic', () => {
  it('valeurs Obsidian Kinetic (DESIGN.md YAML)', async () => {
    expect([colors.bg, colors.well, colors.card, colors.border]).toEqual(['#131313', '#1c1b1b', '#201f1f', '#484555']);
    expect([colors.text, colors.textMuted, colors.textFaint]).toEqual(['#e5e2e1', '#c9c4d8', '#938ea1']);
    expect(colors.primaryContainer).toBe('#7657f6');
    expect(colors.primary).toBe('#cabeff'); // primary (liens)
    expect([colors.success, colors.pending, colors.failure]).toEqual(['#41deb0', '#ffb95f', '#ffb4ab']);
    expect(radius.pill).toBe(9999);
    expect(radius.card).toBe(32); // alias de lg (2rem)
    expect(radius.field).toBe(16); // alias de DEFAULT (1rem)
    expect(radius.bar).toBe(8);    // alias de sm (0.5rem)
  });
  it('pastilles : fond 12 % du container, bordure 30 % de la couleur', async () => {
    const t = toneColors('success');
    // toneColors utilise successContainer pour le fond, success pour la bordure
    expect(t.bg).toBe(withAlpha(colors.successContainer, 0.12));
    expect(t.border).toBe(withAlpha(colors.success, 0.3));
    expect(withAlpha('#00c295', 0.12)).toBe('#00c2951f');
    expect(withAlpha('#41deb0', 0.3)).toBe('#41deb04d');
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
  it('Badge affiche son libellé', async () => {
    await render(<Badge label="Payé" tone="success" />);
    expect(screen.getByText('Payé')).toBeTruthy();
  });
  it('MobileMoneySelector : choix MTN / Orange', async () => {
    const fn = jest.fn();
    await render(<MobileMoneySelector value={null} onChange={fn} />);
    await fireEvent.press(screen.getByLabelText('Orange Money'));
    expect(fn).toHaveBeenCalledWith('orange_money');
    await fireEvent.press(screen.getByLabelText('MTN MoMo'));
    expect(fn).toHaveBeenCalledWith('mtn_momo');
  });
  it('BarChart : une barre par jour, hauteur proportionnelle', async () => {
    await render(<BarChart data={[{ label: 'a', value: 100 }, { label: 'b', value: 50 }, { label: 'c', value: 0 }]} height={100} />);
    const bars = screen.getAllByTestId('bar').map((b) => (Array.isArray(b.props.style) ? Object.assign({}, ...b.props.style) : b.props.style).height);
    expect(bars).toEqual([100, 50, 2]);
  });
  it('ProgressBar borne la valeur', async () => {
    await render(<ProgressBar value={3} />);
    expect(screen.getByRole('progressbar').props.accessibilityValue.now).toBe(100);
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
