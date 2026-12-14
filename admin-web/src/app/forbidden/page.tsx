import Link from 'next/link';
import { Card } from '@/components/ui';

export default function Forbidden() {
  return (
    <main className="grid min-h-screen place-items-center p-6">
      <Card className="max-w-md text-center">
        <h1 className="mb-2 font-title text-2xl font-extrabold">Accès refusé</h1>
        <p className="mb-4 text-muted">Votre rôle ne permet pas d’ouvrir cette page.</p>
        <Link href="/" className="text-primary">Retour</Link>
      </Card>
    </main>
  );
}
