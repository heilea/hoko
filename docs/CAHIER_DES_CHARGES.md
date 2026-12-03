# Hoko — Cahier des charges

> **Version 0.2 — brouillon à valider.**
> Ce document fixe ce que Hoko doit faire, pour que le site grandisse dans une direction commune.
> Il est tiré de l'état réel du dépôt (MVP au commit `6cda6ac`) et de la spécification interne du projet.
> Chaque règle est étiquetée :
> **[Acquis]** déjà décidé et présent dans le code · **[Proposé]** proposition à confirmer · **[À décider]** question ouverte, voir section 12.
>
> Le code renvoie à un `SPEC.md` : c'est la spécification interne, qui n'est pas publiée dans ce dépôt. Elle reste la référence ; ce document en est la version publiée et doit toujours dire la même chose.

---

## 1. Présentation

**Hoko** est un site de petites annonces pour la Polynésie française. Des particuliers et des professionnels y publient des annonces ; les acheteurs les trouvent par catégorie ou par recherche et appellent directement le vendeur.

### 1.1 Objectifs

1. Offrir aux Polynésiens un endroit simple pour vendre, acheter, louer et trouver un service, sur toutes les îles.
2. Rester gratuit pour les particuliers.
3. Gagner de l'argent par quatre offres claires : le **boost** d'annonce, la **vitrine pro**, l'**espace publicitaire de l'accueil** et l'**espace publicitaire d'en-tête de catégorie**.
4. Rester rapide, lisible et utilisable sur un téléphone avec une connexion moyenne.

### 1.2 Hors périmètre en V1

- **[Acquis]** Messagerie interne, paiement en ligne automatisé (en V1, l'administrateur active à la main après réception des fonds), application mobile native, avis et notes, statistiques avancées, packs d'annonces pour les particuliers (V2, voir 5.1).
- **[Proposé]** Paiement entre acheteur et vendeur, livraison, version anglaise ou tahitienne de l'interface.

### 1.3 Principes qui guident les choix

- **Le contact passe par le téléphone.** L'e-mail n'est jamais affiché et le numéro n'est jamais présent dans le HTML de la page ([Acquis], voir 5.4).
- **Le serveur fait foi.** Toute règle vérifiée dans le navigateur est revérifiée côté serveur.
- **Le texte est en français simple.** Les messages d'erreur disent quoi faire (« Écrivez le prix en chiffres, sans centimes. Exemple : 25 000. »).
- **Un seul point d'accès aux données.** Les pages ne lisent la base que par les fonctions de `web/src/lib/` ; changer de fournisseur ne doit toucher que ces fichiers.

---

## 2. Utilisateurs

| Profil | Qui | Ce qu'il fait |
|---|---|---|
| **Visiteur** | Toute personne, sans compte | Parcourt, cherche, consulte une annonce ou une vitrine, révèle un numéro |
| **Particulier** | Vendeur occasionnel, avec compte | Dépose et gère ses annonces (5 actives au plus), achète un boost |
| **Pro** | Entreprise vérifiée (numéro TAHITI et documents de la DICP prouvant que l'entreprise existe). **[Acquis]** Réservé aux vraies entreprises : un particulier sans entreprise reste à 5 annonces | Ouvre une vitrine, publie jusqu'à 20 annonces, ne peut pas booster |
| **Administrateur** | Équipe Hoko | Valide les annonces, vérifie les pros, modère, gère la publicité |

---

## 3. Périmètre fonctionnel

Légende : ✅ présent dans le MVP (avec données d'exemple) · 🟡 maquette ou partiel · ⬜ à construire.

### 3.1 Côté visiteur

| Fonction | État | Règle |
|---|---|---|
| Accueil : recherche, catégories, annonces de particuliers, pros mis en avant | ✅ | Lu dans la base, trié par date de création (les plus récentes d'abord), sans boost. 12 annonces par page (3.1.1, 5.9)
| Pages de catégorie | ✅ | Les annonces boostées passent en tête de la page 1. 20 annonces par page (5.9) |
| Recherche par mot-clé | ✅ | Insensible aux accents et à la casse. Ne renvoie **pas** les annonces pro |
| Page d'annonce | 🟡 | Titre, prix, description, lieu, date, vendeur, annonces similaires. Photos : emplacement vide tant que l'envoi n'existe pas |
| Bouton « Voir le numéro » | ✅ | Numéro servi à la demande (5.4) |
| Annuaire des pros, filtre par secteur | ✅ | Seuls les pros vérifiés y figurent |
| Vitrine d'un pro | ✅ | Présentation, horaires, téléphone, annonces, site web ou page Facebook vérifié par l'administrateur |
| Liste et recherche par île | 🟡 | [Acquis] V1. Aujourd'hui, le nom de l'île est seulement reconnu dans la recherche par mot-clé |
| Filtres avancés (prix, tri) | ⬜ | [Proposé] V1.1 |
| Signaler une annonce | ✅ | Sans compte, motif à choisir ; une fois par annonce et par visiteur, 5 par heure (5.6) |

#### 3.1.1 Annonces de l'accueil [Acquis]

- **Tri** : de la plus récente à la plus ancienne, sur une vraie date de publication enregistrée en base (le champ texte `publiee`, du type « hier », est remplacé par une date, et le libellé est calculé à l'affichage).
- **Limite** : 12 annonces par page, avec la pagination décrite en 5.9.
- **Boost** : aucun boost sur l'accueil. Il n'en change pas l'ordre, trié uniquement par date de création, et le badge « Boost » n'y est pas affiché, recherche comprise. Une annonce boostée ne passe en tête, avec son badge, que dans sa catégorie.
- **Exclusions** : les annonces pro n'y figurent pas, comme dans la recherche et les catégories ; les annonces `en attente de validation`, `refusée`, `vendue` ou `expirée` n'y figurent pas non plus.
- **Recherche** : le tri par date s'applique aussi aux résultats, sauf si un tri par pertinence est choisi plus tard.

### 3.2 Côté annonceur

| Fonction | État | Règle |
|---|---|---|
| Dépôt d'annonce | ✅ | Réservé aux particuliers connectés. L'annonce est enregistrée « en attente de validation », avec le téléphone du compte, puis ses photos (6 au plus) partent une par une |
| Photos | ✅ | Stockage Supabase. Ajout, suppression et choix de la vignette depuis « Modifier » ; une photo ajoutée renvoie l'annonce à la validation. L'administrateur voit les photos avant de valider |
| Inscription | ✅ | Particulier ou pro (5.8), avec Supabase Auth et confirmation de l'adresse par e-mail. La vitrine d'un pro est créée « en attente de paiement » |
| Connexion par e-mail + mot de passe | ✅ | Supabase Auth. 10 essais ratés en 15 minutes au plus par e-mail, 50 par adresse IP. Plus de comptes de démonstration |
| Tableau de bord, mes annonces, mon profil | 🟡 | Statuts et chiffres d'exemple |
| Modifier / retirer / marquer « vendue » / republier | ⬜ | [Acquis] V1, règles en 5.1 |
| Achat d'un boost | ✅ | Commande « en attente de paiement » avec numéro, 3 places par catégorie, activation par l'administrateur (page « Boosts ») |
| Statistiques réelles (vues, contacts) | ✅ | « Contacts » = numéros révélés ; « Vues » = affichages de la page de l'annonce, rechargements compris (pas les vitrines en V1) |
| Réinitialisation du mot de passe | ✅ | Lien envoyé par e-mail |

### 3.3 Côté administrateur 🟡

- ✅ **File de validation des annonces** (`/admin`) : les plus anciennes d'abord ; valider, ou refuser avec un motif que l'annonceur lit dans « Mes annonces ». La base vérifie le rôle d'administrateur à chaque décision et garde qui a décidé et quand.
- ✅ Vitrines : badge « Pro vérifié », activation, suspension, vérification du lien du site web (5.3).
- ✅ Espaces pub : création, activation, annulation, retrait (5.5).
- ✅ Signalements (`/admin/signalements`) : annonces signalées, les plus signalées d'abord ; retirer l'annonce avec un motif lu par l'annonceur, ou classer sans suite (5.6).
- ⬜ Suspension de compte, statistiques globales.

---

## 4. Contenu et catégories

### 4.1 Catégories [Acquis, liste à confirmer]

Véhicules · Immobilier · Emploi · Services · Maison · Multimédia · Mode · Sports · Nautisme · Animaux.

Une annonce a **une seule** catégorie. Toute nouvelle catégorie exige un slug, un nom, une icône et une description courte (`web/src/lib/data.ts`).

### 4.2 Îles [Acquis, liste à confirmer]

Tahiti, Moorea, Raiatea, Bora Bora, Huahine, Nuku Hiva — liste d'exemple.
**[À décider]** : les îles couvertes en V1 (les archipels des Tuamotu, Gambier, Australes et Marquises sont-ils tous proposés ?). Le choix de l'île est une liste fermée ; la commune est un texte libre (60 caractères maximum).

---

## 5. Règles métier

### 5.1 Annonce [Acquis]

| Champ | Règle |
|---|---|
| Titre | Obligatoire, 80 caractères maximum |
| Catégorie | Obligatoire, dans la liste |
| Prix | Obligatoire, entier **en XPF**, supérieur à 0, sans centimes. « 220 000 » et « 220000 XPF » sont acceptés |
| Suffixe de prix | Optionnel (par exemple « / mois » pour une location) |
| Description | De 20 à 2 000 caractères. **Toute adresse e-mail est refusée** |
| Île / commune | Obligatoires |
| Téléphone | 8 chiffres, indicatif +689 accepté, enregistré au format « 87 12 34 56 » |
| Accord | Case obligatoire : le vendeur accepte l'affichage de son numéro |
| Photos | JPEG uniquement, 4 Mo maximum chacune ; **6 photos maximum [À confirmer]** |

**Limite par particulier [Acquis]** : **5 annonces actives au plus**. Elle évite les annonces sans intérêt et empêche un professionnel de se faire passer pour un particulier. Au-delà, le particulier retire une annonce ou ouvre une vitrine pro. Les annonces en attente de validation ne comptent pas dans les 5, mais elles ont leur propre limite **[Acquis]** : **5 en attente au plus** en même temps (20 pour une vitrine pro), pour qu'un compte ne puisse pas remplir la file de validation.

**Packs d'annonces : reportés en V2 [Acquis]**. Idée pour les particuliers qui vendent beaucoup sans avoir d'entreprise ; pas la cible principale, et trop de gestion pour la V1. En V1, au-delà de 5 annonces, le particulier ouvre une vitrine pro. Règles proposées pour la V2 : achats uniques, sans abonnement, réservés aux particuliers, valables **30 jours** chacun.
- **Pack 1** : 8 000 XPF pour **10 annonces supplémentaires**.
- **Pack 2** : 5 000 XPF pour **5 annonces supplémentaires**, proposé **uniquement après l'achat du pack 1**.
- Plafond : **20 annonces actives** au total pour un particulier, packs compris. Au-delà, il doit ouvrir une vitrine pro.
- **[Acquis]** Les packs n'incluent aucun avantage pro (ni vitrine, ni annuaire, ni badge « Pro vérifié », ni présence sur l'accueil) et aucun boost.
- Prix : les deux packs (13 000 XPF pour 20 annonces) restent supérieurs à la vitrine pro (10 000 XPF pour 20 annonces, avec ses avantages de visibilité), pour que la vitrine reste l'offre la plus avantageuse pour un pro.

**Cycle de vie** : `en attente de validation` → `active` ou `refusée`. Un administrateur valide chaque annonce avant publication [Acquis]. Un refus s'accompagne d'un motif lisible par l'annonceur, de 5 à 500 caractères [Acquis].

**Durée et gestion par l'annonceur [Acquis]** : la gestion doit rester simple, chaque annonce de « Mes annonces » montre son état, sa date de fin et un ou deux boutons clairs.

| Action ou événement | Effet |
|---|---|
| Validation | L'annonce est en ligne pour **30 jours**, comptés à partir de la validation |
| Marquer « vendue » | Elle quitte le site tout de suite et libère une des 5 places ; pas de badge « Vendu » public |
| Retirer | Même effet, sans être vendue |
| Fin des 30 jours | Statut `expirée` : elle quitte le site et libère sa place |
| Republier (expirée, retirée ou vendue) | 30 nouveaux jours, sans nouvelle validation si le contenu n'a pas changé ; dans la limite de 5 annonces en ligne |
| Modifier le contenu ou les photos | Retour **en attente de validation** ; à la validation, 30 jours repartent |
| Boost qui dépasse la fin | La fin de l'annonce est repoussée jusqu'à la fin du boost |

Les photos d'une annonce terminée (vendue, retirée, expirée ou refusée) sont effacées 30 jours après la fin, par une purge automatique quotidienne ; une annonce republiée ensuite revient sans photos **[Acquis]**. Rappel par e-mail avant expiration : avec Resend. Annonces pro : pas de date de fin, elles suivent leur vitrine (5.3) **[Acquis]**.

### 5.2 Boost [Acquis]

- Un boost fait remonter l'annonce **en tête de sa catégorie pendant 7 jours**, pour **700 XPF** au lancement.
- Statuts : `aucun`, `en attente de paiement`, `actif`.
- Réservé aux particuliers : **un pro ne peut pas booster**. Seule une annonce en ligne, sans boost en cours ni en attente, peut être boostée.
- Il reste « en attente de paiement » jusqu'à réception des fonds (5.7). Les **7 jours commencent à l'activation** par l'administrateur.
- **Places par catégorie [Acquis]** : **3 boosts au plus** par catégorie, **garantis en tête 100 % du temps**, sans rotation. Une commande en attente de paiement réserve sa place. Quand les 3 places sont prises, le site affiche « Complet » avec la date de la prochaine place libre.
- **Limite par particulier [Acquis]** : **2 boosts au maximum** à la fois (actifs ou en attente).
- **Paiement V1 [Acquis]** : la commande porte un numéro (`B-000123`) à mettre en référence ; Hoko contacte le particulier pour le paiement (virement ou espèces). Le particulier peut annuler tant que ce n'est pas payé ; l'administrateur annule une commande qui n'est jamais payée.
- **Paiement par carte [Visé]** : un virement de 700 XPF ou une remise en espèces sont peu réalistes. Cible : carte bancaire, boost activé automatiquement au retour du paiement. Passerelle à choisir entre OSB (PayZen) et NiuPay, après devis (frais fixes et pourcentage par transaction, abonnement mensuel, conditions d'ouverture). En attendant, commande et activation manuelle.
- **Prix par catégorie [Acquis]** : le prix est fixé par catégorie dans la base, sans modifier le code (700 XPF partout au lancement). Le prix payé est enregistré sur chaque commande. Chaque tentative tombée sur « Complet » est comptée par catégorie : une catégorie souvent complète justifie une hausse de son prix (attendu : véhicules et immobilier plus chers). Prix revus après quelques mois de données réelles.
- **[À décider]** : remboursement d'un boost.

### 5.3 Vitrine pro [Acquis]

- **10 000 XPF par mois.**
- Contenu : page à son nom (présentation, horaires, téléphone), jusqu'à **20 annonces actives**, badge « Pro vérifié », présence dans l'annuaire, sur l'accueil et dans sa catégorie.
- Le badge n'est accordé qu'**après contrôle du numéro TAHITI**.
- Les annonces d'un pro **vivent uniquement dans sa vitrine** : elles n'apparaissent ni dans la recherche ni dans les pages de catégorie.
- Statuts de vitrine : `active`, `en attente de paiement`, `suspendue`. Pas de période d'essai en V1 : la vitrine s'active à réception de l'abonnement (5.7).
- **[Acquis]** Une vitrine est **en ligne** quand elle est active **et** vérifiée. Sinon rien n'est public : ni la page, ni l'annuaire, ni ses annonces, ni son numéro.
- **[Acquis]** Les annonces pro **n'ont pas de date de fin** : elles restent en ligne tant que la vitrine l'est. Abonnement non payé : l'administrateur suspend la vitrine, ses annonces partent avec elle.
- **[Acquis]** Le pro publie avec le même formulaire que le particulier, avec la même validation ; l'annonce va dans sa vitrine. Il peut préparer vitrine et annonces avant la mise en ligne.
- **[Acquis]** Le pro modifie lui-même secteur, lieu, présentation (1 000 caractères, sans e-mail) et horaires (7 lignes). Le nom de l'entreprise et le numéro TAHITI ne se changent qu'en contactant Hoko. **[Proposé]** Les changements du profil ne repassent pas par la validation.
- **[Acquis]** Documents de la DICP en V1 : Hoko écrit au pro à l'adresse de son compte et les reçoit par e-mail, sans dépôt sur le site (dépôt en ligne en V2).
- **[Acquis]** Administration « Vitrines » : numéro TAHITI, e-mail et téléphone du compte, gestes « Pro vérifié », « Activer », « Suspendre ».
- **[Acquis]** Site web de la vitrine : un seul lien facultatif (site web ou page Facebook, en `https://`). Il n'apparaît qu'après vérification par l'administrateur (« Valider le lien » ou « Refuser »). Un nouveau lien attend à son tour ; pendant ce temps, la vitrine reste en ligne sans lien. Bouton « Voir sur Facebook » ou « Voir le site web », ouvert dans un nouvel onglet, non compté par Google comme une recommandation. Ni les particuliers ni les annonces n'ont de lien cliquable.
- **[À décider]** : engagement minimum, résiliation, liste exacte des documents de la DICP.

### 5.4 Contact et protection des données de contact [Acquis]

- Le numéro n'est **jamais** présent dans la page : il n'est envoyé qu'au clic sur « Voir le numéro » (action serveur `revealPhone`).
- Chaque révélation est enregistrée (table `contact_reveals`) : c'est la statistique « contacts reçus ».
- Une limite de demandes par visiteur empêche le moissonnage des numéros : 20 par heure et par visiteur (cookie signé, car les abonnés mobiles partagent souvent une adresse IP), plafond de 300 par heure et par adresse IP. Seul le serveur demande les numéros à la base ; les traces sont effacées au bout d'une heure.
- L'e-mail de l'annonceur est privé : il ne sert qu'à la connexion et aux notifications.

### 5.5 Publicité [Acquis]

- Deux espaces, **payés d'avance**, sans reconduction automatique en V1 :
  - **page d'accueil** : 100 000 XPF pour 30 jours ;
  - **en-tête d'une catégorie** : 45 000 XPF pour 30 jours, même tarif pour toutes les catégories en V1. L'espace est lié à la catégorie : un garage achète « Véhicules ».
- ✅ **[Acquis] V1 : exclusif seulement**, un annonceur à la fois par emplacement. La rotation attend la V2, quand son prix sera décidé.
- ✅ **[Acquis] 30 jours à partir de l'activation**, comme le boost : la période commence quand le paiement est reçu.
- ✅ **[Acquis] Saisie par l'administrateur** (`/admin/pubs`), sans compte annonceur : il crée la pub (annonceur, emplacement, visuel, lien), qui reste « en attente de paiement » avec un numéro de commande `P-000123`, puis l'active à réception des fonds. L'activation est refusée si l'emplacement est occupé. Il peut annuler une commande non payée ou retirer une pub en place.
- ✅ **[Acquis] Visuel** : JPEG, 4 Mo au plus, bandeau 1600 × 400 px (recadré au centre sinon). Lien `https://` obligatoire, ouvert dans un nouvel onglet et marqué « sponsorisé ». Mention « Publicité » toujours visible.
- ✅ Prix dans la base (table `pub_tarifs`), modifiables depuis le tableau de bord, recopiés sur chaque commande.
- ✅ Page `/publicite` : tarifs, emplacements libres ou occupés (avec la date de fin), marche à suivre ; adresse de contact facultative (`CONTACT_EMAIL`).
- **[À décider]** : tarif de la rotation (V2), règles sur les contenus acceptés.

### 5.6 Modération [Proposé]

- ✅ **Signalement par les visiteurs**, sans compte : bouton « Signaler cette annonce » sous le contact. Motifs : arnaque ou fraude, article interdit, annonce en double ou spam, mauvaise catégorie, autre (précision obligatoire). Un visiteur signale une même annonce une seule fois ; 5 signalements par heure au plus par visiteur, 50 par adresse IP.
- L'annonce reste en ligne jusqu'à la décision de l'administrateur (pas de retrait automatique, pour qu'un concurrent ne puisse pas faire tomber une annonce). Délai de traitement visé : 48 h.
- **[À décider]** : liste des contenus interdits (armes, produits illicites, annonces trompeuses, etc.), sanctions graduées (avertissement, suspension de compte), signalement d'une vitrine.

### 5.7 Paiement et activation [Acquis]

| Mode | Qui peut l'utiliser | Remarque |
|---|---|---|
| Carte bancaire | Tous les comptes | Passerelle à confirmer : OSB/PayZen ou NiuPay. Stripe n'est pas disponible pour une entreprise basée en Polynésie |
| Virement | Tous les comptes | Numéro de commande en référence, rapproché à la main |
| Espèces | Tous les comptes | Lieu et modalités de remise à définir |
| Bon de commande | Pros d'une liste de comptes habituels validée par l'administrateur | Paiement à réception du virement |

- Vitrine, boost et espace publicitaire restent **« en attente de paiement »** jusqu'à réception des fonds.
- En V1, l'administrateur active à la main. Le paiement en ligne automatisé est hors V1.
- Prix affichés en XPF, sans centimes.
- **[À décider]** : passerelle carte retenue, lieu de remise des espèces, critères d'entrée dans la liste des comptes habituels, TVA et mentions obligatoires d'une facture (à confirmer avec un expert-comptable).

### 5.8 Inscription [Acquis, valeurs à confirmer]

Gratuite, réservée aux annonceurs : un acheteur n'a pas besoin de compte.

| Champ | Règle |
|---|---|
| Type de compte | Particulier ou professionnel |
| Prénom ou nom de l'entreprise | 2 à 60 caractères [À confirmer] |
| E-mail | Sert à se connecter, jamais affiché. Un seul compte par e-mail |
| Téléphone | 8 chiffres |
| Mot de passe | 8 caractères au moins [À confirmer], saisi deux fois |
| Pro : numéro TAHITI | Obligatoire. Format exact à vérifier ; en attendant : lettres, chiffres, espaces et tirets, 20 caractères au plus |
| Pro : secteur, île, commune | Obligatoires |

**[À décider]** : confirmation de l'e-mail par un lien, conditions d'utilisation à accepter.

### 5.9 Pagination des listes [Acquis, construite]

Pages numérotées dans l'adresse (`?page=2`, recherche gardée : `?q=pirogue&page=2`), liens « Précédent », « 1 2 3 … », « Suivant ». Catégorie : 20 annonces par page [À confirmer], plus les annonces boostées en tête de la première page seulement. Accueil et recherche : 12 annonces par page, triées par date de création (3.1.1). Pas de défilement infini. Seules les annonces de la page demandée sont lues dans la base. Une page au-delà de la dernière affiche « Page introuvable ».

---

## 6. Exigences non fonctionnelles

| Domaine | Exigence |
|---|---|
| **Langue** | Interface en français. Prix en XPF, format « 220 000 XPF » |
| **Mobile d'abord** | Conçu pour un téléphone ; toutes les fonctions utilisables sans souris |
| **Performance** | Pages publiques rendues côté serveur ou mises en cache ; images redimensionnées et compressées à l'envoi ; objectif [Proposé] : page de catégorie utilisable en moins de 3 s sur une connexion 4G moyenne |
| **Accessibilité** | Cible RGAA / WCAG 2.1 AA [Proposé] : contrastes, libellés de champs, navigation clavier, `aria-live` sur les erreurs |
| **SEO** | Une URL stable par annonce, par catégorie et par vitrine ; titres et descriptions propres ; sitemap ; annonces expirées retirées proprement |
| **Disponibilité** | [À décider] niveau visé et sauvegardes (au minimum une sauvegarde quotidienne de la base) |
| **Evolutivité** | Prévoir dès maintenant : pagination des listes, index de recherche, stockage externe des photos |

---

## 7. Sécurité et conformité

### 7.1 Sécurité

- **Mots de passe** : gérés par Supabase Auth, qui les hache. Jamais en clair. Les comptes de démonstration ont été retirés.
- **Session** : cookie `httpOnly`, `sameSite=lax`, `secure` en production, signé avec `SESSION_SECRET`. **Sans cette variable, la connexion est désactivée en production** [Acquis].
- **Connexion** ✅ : même message d'erreur pour e-mail inconnu et mot de passe faux. Après 10 mots de passe faux en 15 minutes sur un même e-mail, la connexion à ce compte attend la fin des 15 minutes ; une connexion réussie remet le compteur à zéro. Plafond de 50 essais ratés en 15 minutes par adresse IP (les abonnés mobiles partagent souvent une adresse).
- **Envoi de photos** ✅ : le serveur vérifie le type réel du fichier (pas seulement l'extension), retire toutes les métadonnées (position GPS, modèle du téléphone) et réduit l'image (1 600 px, vignette 480 px) avec la bibliothèque sharp, puis la stocke dans Supabase Storage. Seul le serveur dépose et efface dans le stockage (clé secrète, jamais envoyée au navigateur) : un compte ne peut pas y déposer de fichier lui-même. Une photo par requête, pour rester sous la limite d'envoi de Vercel (4,5 Mo). Les adresses des fichiers sont publiques mais impossibles à deviner ; elles ne sont données que par les pages qui montrent l'annonce. Purge ✅ : une fois par jour, une tâche planifiée Vercel efface les photos des annonces terminées depuis plus de 30 jours (fichiers puis lignes de la base) ; l'adresse de la purge n'obéit qu'à Vercel (`CRON_SECRET`).
- **Validation** : toujours côté serveur ; échapper tout texte saisi par les utilisateurs.
- **Anti-abus** ✅ :
  - inscription et mot de passe oublié : 3 demandes par heure au plus par e-mail, 20 par adresse IP ;
  - piège à robots invisible sur l'inscription, le mot de passe oublié et le dépôt : un champ caché que seuls les robots remplissent, et 3 secondes au moins entre l'ouverture du formulaire et l'envoi. Rien à cocher pour les gens ; Cloudflare Turnstile pourra s'ajouter si des robots passent ;
  - dépôt : pas de limite par jour, la limite de 5 annonces en attente de validation (20 pour une vitrine) suffit ;
  - limite de révélations de numéro (section 5) et de signalements ;
  - seules des empreintes de l'e-mail et de l'adresse IP sont gardées, effacées au bout d'une heure ; seul le serveur compte les essais.
- **Secrets** : uniquement dans les variables d'environnement, jamais dans le dépôt.

### 7.2 Données personnelles [À valider avec un juriste]

Hoko traite des noms, numéros de téléphone et e-mails de résidents polynésiens. À prévoir : mentions légales, politique de confidentialité, conditions générales d'utilisation, consentement à l'affichage du numéro (déjà recueilli au dépôt), droit d'accès et de suppression des données, durée de conservation, bandeau de cookies si des traceurs sont ajoutés.
**[À décider]** : le cadre juridique applicable en Polynésie française (loi Informatique et libertés, RGPD, ou règles locales) à faire confirmer.

---

## 8. Architecture technique

### 8.1 Existant [Acquis]

- **Next.js 16 + React 19 + TypeScript**, dossier `web/`. Next.js 16 diffère des versions précédentes : lire `node_modules/next/dist/docs/` avant de coder (voir `web/AGENTS.md`).
- Données lues dans Supabase (`annonces-donnees.ts`, `compte-donnees.ts`, `admin-donnees.ts`) ; règles en fonctions pures testées (`validation.ts`, `inscription.ts`, `annonces.ts`, `moderation.ts`).
- **Démo client** : un second projet Supabase (« hoko-demo ») contient des annonces et des vitrines d'exemple ; le même code s'y branche avec d'autres clés (`npm run dev:demo`). Toute migration s'applique aux deux projets.
- Actions serveur dans `web/src/app/actions.ts`.
- Tests **Vitest** dans `web/tests/` (annonces, comptes, dépôt, inscription).
- Polices Clash Display et Satoshi (fichiers locaux). Maquettes HTML dans `maquettes/`.

### 8.2 Choix techniques

| Sujet | Choix |
|---|---|
| Base de données | **[Acquis]** Supabase (PostgreSQL). Branché, projet en us-west-1 (Californie). Formule payante obligatoire en production (la formule gratuite se met en pause). Sécurité par ligne (RLS) active : chaque annonceur ne voit que ses annonces |
| Authentification | **[Acquis]** Supabase Auth. Remplace `session.ts`, `session-token.ts` et les comptes de démonstration de `accounts.ts`, via `@supabase/ssr`. Limite d'essais de connexion faite. Prévoir un service SMTP pour les e-mails de production et la compatibilité avec Next.js 16 |
| Stockage des photos | **[Acquis]** Supabase Storage. Règles d'accès par bucket ; le retrait des métadonnées GPS et le redimensionnement restent à écrire (le redimensionnement automatique dépend de la formule) |
| Paiement | Voir 5.7. Passerelle carte **[À décider]** : OSB/PayZen ou NiuPay |
| Hébergement du site | **[Acquis]** Vercel. Prix lié au trafic ; la formule gratuite interdit l'usage commercial. Au plus près de Supabase (San Francisco), choisie après mesure de la latence depuis Tahiti (côte ouest des États-Unis ou Sydney) |
| E-mails | **[Acquis]** Resend, branché en SMTP sur Supabase Auth : réinitialisation du mot de passe, validation d'annonce, rappel d'expiration. Exige un nom de domaine avec SPF et DKIM configurés, sinon les e-mails arrivent en courrier indésirable |
| Recherche | **[Acquis]** PostgreSQL (Supabase) au départ : recherche plein texte en français, `unaccent` (insensible aux accents), `pg_trgm` (tolère les fautes) et index. Les annonces pro restent exclues. Typesense ou Meilisearch si le volume l'exige |

### 8.3 Modèle de données cible [Proposé]

`utilisateurs` · `annonces` (statut, boost, date d'expiration) · `photos` · `categories` · `pros` (numéro TAHITI, statut de vérification, abonnement) · `contact_reveals` · `boosts` · `bons_de_commande` (numéro unique, à mettre en référence du virement) · `comptes_habituels` (pros autorisés à payer par bon de commande) · `paiements` · `reservations_pub` (accueil ou catégorie, exclusif ou rotation) · `signalements` · `journal_moderation`.

### 8.4 Règles de développement

- Une règle métier = une fonction pure testée. Pas de règle cachée dans un composant.
- Aucun accès aux données hors de `web/src/lib/`.
- Toute nouvelle page publique précise son titre, sa description et son état « vide » / « chargement » / « erreur ».
- `npm run lint` et `npm test` passent avant chaque fusion.
- Un changement de règle métier passe d'abord par la spécification interne (`SPEC.md`), puis **ce document** est mis à jour dans la même demande de fusion.

---

## 9. Charte et ergonomie [Acquis]

Les maquettes `maquettes/accueil.html` et `maquettes/polices.html` font référence pour l'identité visuelle : typographie (Clash Display pour les titres, Satoshi pour le texte), icônes de catégorie (`Icon.tsx`), composants (carte d'annonce, badge « Pro vérifié », bandeau d'offre). Toute nouvelle page réutilise ces éléments plutôt que d'en créer d'autres.

---

## 10. Plan de livraison [Proposé]

| Phase | Contenu | Condition de sortie |
|---|---|---|
| **0 — Cadrage** | Valider ce document, trancher les points critiques de la section 12 | Document signé |
| **1 — Fondations** | Base de données, vraie authentification, inscription, enregistrement des annonces, photos | Un particulier publie une vraie annonce |
| **2 — Modération** | Espace administrateur, file de validation, signalements | Aucune annonce publique sans validation |
| **3 — Revenus** | Boost payant, ouverture d'une vitrine pro avec vérification TAHITI, réservation de publicité | Un premier paiement réel |
| **4 — Croissance** | Filtres, expiration et rappels, statistiques réelles, SEO, notifications | Suivi des indicateurs de la section 11 |
| **5 — Lancement public** | Juridique, sauvegardes, supervision, campagne | Mise en ligne |

Les phases 1 et 2 sont un **prérequis** à toute ouverture au public : aujourd'hui, rien n'est enregistré.

---

## 11. Indicateurs de succès [Proposé]

Annonces actives · nouvelles annonces par semaine · numéros révélés par annonce · part des annonces validées sous 24 h · nombre de pros vérifiés · revenus mensuels par offre (boost, vitrine, publicité) · taux d'annonces signalées.

---

## 12. Points à décider

Classés par urgence : les premiers bloquent la phase 1. Les choix techniques sont décidés (8.2) : Supabase, Vercel, Resend, recherche PostgreSQL. Le paiement par carte reste à trancher.

| # | Question | Pourquoi c'est bloquant |
|---|---|---|
| 2 | Îles et catégories couvertes en V1 | Structure des filtres et du SEO |
| 3 | Nombre de photos par annonce (6 proposé) | Stockage et formulaire |
| 5 | Qui valide les annonces, et sous quel délai ? | Charge d'exploitation |
| 6 | Passerelle carte (OSB/PayZen ou NiuPay), lieu de remise des espèces, critères des comptes habituels, tarif de la rotation des pubs (V2) | Phase 3 |
| 6 bis | TVA et mentions obligatoires d'une facture, à confirmer avec un expert-comptable | Phase 3 |
| 7 | Procédure de vérification d'un pro : liste exacte des documents de la DICP demandés, et comment ils sont envoyés | Phase 3 |
| 8 | Cadre juridique et données personnelles | Avant toute ouverture |
| 9 | Niveau de disponibilité visé. Région décidée : us-west-1, Californie (125 ms depuis Tahiti, contre 236 ms pour Séoul et 261 ms pour Sydney) | Coût |
| 10 | Nom de domaine et exploitant légal du site | Mentions légales, et **bloque l'envoi d'e-mails** (SPF, DKIM de Resend) |

---

## 13. Maintenance de ce document

- Une décision prise → passer l'étiquette de **[À décider]** à **[Acquis]** et retirer la ligne de la section 12.
- Une fonction livrée → mettre à jour la colonne « État » de la section 3.
- Ce document suit la spécification interne (`SPEC.md`) : en cas d'écart, c'est elle qui fait foi et ce document est corrigé.
