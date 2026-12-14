export function Flash({ error, done }: { error?: string; done?: string }) {
  if (error) return <p role="alert" className="mb-4 rounded-pill border border-failure/30 bg-failure/[0.12] px-4 py-2 text-sm text-failure">{error}</p>;
  if (done) return <p role="status" className="mb-4 rounded-pill border border-success/30 bg-success/[0.12] px-4 py-2 text-sm text-success">Opération enregistrée.</p>;
  return null;
}
