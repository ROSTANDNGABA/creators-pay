# Guide de démonstration (5 minutes)

Prérequis : base migrée, `scripts/seed.mjs` exécuté, Edge Functions déployées avec `PAYMENT_PROVIDER=mock`, admin lancé (`npm run dev`), application lancée sur un téléphone ou un émulateur.

1. **Onboarding et inscription** (30 s). Premier lancement : trois écrans d'accueil, puis création d'un compte (le numéro Mobile Money est facultatif).
2. **Catalogue** (30 s). L'accueil montre les contenus recommandés ; Explorer filtre par catégorie, gratuit/abonnement, avec recherche. Ouvrir « Introduction à JavaScript » (gratuit) : le lecteur s'affiche.
3. **Contenu verrouillé** (30 s). Ouvrir « Masterclass React Native » : écran verrouillé et bouton vers l'offre « Pass 30 jours ».
4. **Paiement** (1 min). Choisir MTN MoMo, saisir `677 12 34 56`, payer 5 000 XAF. L'écran affiche « En attente de confirmation ». Dans un terminal : `scripts/mock-confirm.sh <référence affichée> succeeded`. L'écran passe à « Paiement confirmé » sans action de l'utilisateur ; ouvrir le reçu, puis la Masterclass : la vidéo se lit.
5. **Côté créateur** (1 min). Se connecter avec `createur@creatorspay.test` : Espace créateur → revenus : brut 5 000, commission 750, net 4 250, histogramme 30 jours. Demander un retrait de 4 000 XAF (solde restant 250), voir le reçu de demande.
6. **Côté admin** (1 min 30). Se connecter sur http://localhost:3000 avec `admin@creatorspay.test` : le tableau de bord affiche volume et commission, Transactions liste le paiement, Retraits permet d'approuver puis de marquer payé le retrait, le Journal d'audit trace les actions. Paramètres : changer la commission à 20 % (appliquée aux paiements suivants).
7. **Preuve de sécurité** (facultatif). `psql` avec un jeton utilisateur : `select public.process_payment_webhook('x','succeeded','{}')` renvoie « permission denied ».
