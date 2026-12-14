import type { BarDatum } from '../components/ui/BarChart';

/** Série quotidienne du SQL => données d'histogramme (étiquette jj/mm). Aucun calcul financier ici. */
export function chartSeries(series: { day: string; net_xaf: number }[]): BarDatum[] {
  return series.map((s) => {
    const [, m, d] = s.day.slice(0, 10).split('-');
    return { label: `${d}/${m}`, value: s.net_xaf };
  });
}
