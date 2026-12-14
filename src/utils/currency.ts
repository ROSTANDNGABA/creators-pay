/**
 * Formate un montant en XAF avec l'affichage « FCFA » (usage local).
 * Le backend stocke en XAF (norme ISO), l'UI affiche FCFA.
 */
export function formatCurrency(amountXaf: number, options?: { compact?: boolean }): string {
  const formatted = new Intl.NumberFormat('fr-FR', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amountXaf);

  if (options?.compact && amountXaf >= 1_000_000) {
    const millions = amountXaf / 1_000_000;
    return `${millions.toFixed(1).replace('.0', '')}M FCFA`;
  }

  if (options?.compact && amountXaf >= 1_000) {
    const thousands = amountXaf / 1_000;
    return `${thousands.toFixed(1).replace('.0', '')}K FCFA`;
  }

  return `${formatted} FCFA`;
}

/**
 * Formate un prix d'offre avec « /m » (par mois).
 */
export function formatOfferPrice(priceXaf: number): string {
  return `Dès ${formatCurrency(priceXaf)}/m`;
}
