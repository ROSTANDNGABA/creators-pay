import { Button, Card, PageHeader, inputClass } from '@/components/ui';
import { Flash } from '@/components/Flash';
import { requireRole } from '@/lib/session';
import { saveSetting } from '../actions';

const FIELDS = [
  { key: 'commission_rate', label: 'Commission plateforme (%)', hint: 'Appliquée aux paiements à venir. Entre 0 et 50.', pick: (v: Record<string, number>) => v.rate },
  { key: 'payment_fee_rate', label: 'Frais de paiement (%)', hint: 'Frais opérateur déduits du revenu créateur. Entre 0 et 20.', pick: (v: Record<string, number>) => v.rate },
  { key: 'min_withdrawal_xaf', label: 'Retrait minimum (XAF)', hint: 'Montant minimal par demande.', pick: (v: Record<string, number>) => v.value },
];

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ error?: string; done?: string }> }) {
  const { error, done } = await searchParams;
  const { supabase } = await requireRole(['admin']);
  const { data } = await supabase.from('platform_settings').select('key, value');
  const map = new Map(((data as { key: string; value: Record<string, number> }[] | null) ?? []).map((r) => [r.key, r.value]));
  return (
    <>
      <PageHeader title="Paramètres" />
      <Flash error={error} done={done} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {FIELDS.map((f) => (
          <Card key={f.key}>
            <form action={saveSetting} className="flex flex-col gap-3">
              <input type="hidden" name="key" value={f.key} />
              <label className="text-sm text-muted" htmlFor={f.key}>{f.label}</label>
              <input id={f.key} name="value" type="number" step="0.01" min="0" required defaultValue={map.has(f.key) ? f.pick(map.get(f.key)!) : ''} className={`${inputClass} figure`} />
              <p className="text-xs text-faint">{f.hint}</p>
              <Button type="submit">Enregistrer</Button>
            </form>
          </Card>
        ))}
      </div>
    </>
  );
}
