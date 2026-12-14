import { Badge, Button, Card, PageHeader, inputClass } from '@/components/ui';
import { Flash } from '@/components/Flash';
import { requireRole } from '@/lib/session';
import { saveCategory } from '../actions';

type Cat = { id: string; name: string; slug: string; description: string | null; is_active: boolean };

export default async function CategoriesPage({ searchParams }: { searchParams: Promise<{ error?: string; done?: string }> }) {
  const { error, done } = await searchParams;
  const { supabase } = await requireRole(['admin']);
  const { data } = await supabase.from('categories').select('id, name, slug, description, is_active').order('name');
  return (
    <>
      <PageHeader title="Catégories" />
      <Flash error={error} done={done} />
      <div className="grid gap-4 md:grid-cols-2">
        {((data as Cat[] | null) ?? []).map((c) => (
          <Card key={c.id}>
            <form action={saveCategory} className="flex flex-col gap-3">
              <input type="hidden" name="id" value={c.id} />
              <div className="flex items-center justify-between"><Badge tone={c.is_active ? 'success' : 'neutral'}>{c.is_active ? 'Active' : 'Masquée'}</Badge></div>
              <input name="name" defaultValue={c.name} required className={inputClass} aria-label="Nom" />
              <input name="slug" defaultValue={c.slug} required pattern="[a-z0-9]+(-[a-z0-9]+)*" className={inputClass} aria-label="Slug" />
              <input name="description" defaultValue={c.description ?? ''} className={inputClass} aria-label="Description" />
              <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" name="is_active" defaultChecked={c.is_active} /> Visible dans l’application</label>
              <Button type="submit" variant="secondary">Enregistrer</Button>
            </form>
          </Card>
        ))}
        <Card>
          <form action={saveCategory} className="flex flex-col gap-3">
            <p className="font-title font-bold">Nouvelle catégorie</p>
            <input name="name" placeholder="Nom" required className={inputClass} />
            <input name="slug" placeholder="slug-en-minuscules" required pattern="[a-z0-9]+(-[a-z0-9]+)*" className={inputClass} />
            <input name="description" placeholder="Description" className={inputClass} />
            <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" name="is_active" defaultChecked /> Visible</label>
            <Button type="submit">Créer</Button>
          </form>
        </Card>
      </div>
    </>
  );
}
