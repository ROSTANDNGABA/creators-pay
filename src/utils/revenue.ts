/**
 * chartSeries — transforme la série 30 jours du RPC creator_dashboard
 * en données prêtes pour le BarChart du kit (values / labels / pic).
 * « Aucun calcul financier ici » — simple mise en forme (labels jj/mm).
 */
export interface ChartSeries {
  values: number[];
  labels: string[];
  peakIndex: number; // index du revenu maximal (barre verte « Pic »)
}

export function chartSeries(series: { day: string; net_xaf: number }[]): ChartSeries {
  const values = series.map((d) => d.net_xaf);
  const labels = series.map((d) => {
    const isoDay = d.day.slice(0, 10); // "2026-12-31"
    const parts = isoDay.split('-');
    return `${parts[2] ?? ''}/${parts[1] ?? ''}`;
  });
  let peakIndex = 0;
  series.forEach((d, i) => {
    if (d.net_xaf > series[peakIndex].net_xaf) peakIndex = i;
  });
  return { values, labels, peakIndex };
}
