// Pages légales publiques (politique de confidentialité / suppression de compte).
// Le contenu est stocké dans le bucket Storage public `legal` et servi en text/html,
// car l'endpoint public de Storage renvoie text/plain pour les fichiers .html.

const BUCKET_BASE =
  "https://vasjxvnvnwurelnradab.supabase.co/storage/v1/object/public/legal";

Deno.serve(async (req: Request) => {
  const { pathname } = new URL(req.url);
  // Le chemin vu par la fonction inclut le préfixe /functions/v1/legal-pages.
  const file = pathname.endsWith("/delete-account")
    ? "delete-account.html"
    : pathname.endsWith("/privacy") || pathname.endsWith("/legal-pages")
      ? "privacy.html"
      : null;

  if (!file) {
    return new Response("Page introuvable", { status: 404 });
  }

  const stored = await fetch(`${BUCKET_BASE}/${file}`);
  if (!stored.ok) {
    return new Response("Contenu indisponible", { status: 502 });
  }

  return new Response(await stored.text(), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
});
