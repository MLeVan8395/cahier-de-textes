# Cahier de textes – MAA/Jazz

Site de devoirs à sens unique (prof → élèves), conçu pour des élèves mineurs, **sans aucune donnée personnelle d'élève**.

## Pages
- `index.html` : page élèves (choix du cours, devoirs à faire, devoirs passés).
- `prof.html` : formulaire du prof → génère `devoirs.json`.
- `confidentialite.html` : notice simple pour élèves et parents.
- `devoirs.json` : le seul fichier à modifier pour publier.

## Publier un devoir
1. Ouvrir `prof.html`, remplir le formulaire.
2. « Copier le contenu » (ou « Télécharger devoirs.json »).
3. « Ouvrir devoirs.json sur GitHub » → crayon → tout remplacer → *Commit changes*.
4. Le site se met à jour en 1 à 2 minutes.

## Protection des données (privacy by design)
- Aucun compte, aucun formulaire élève, aucun cookie, aucune mesure d'audience.
- Aucune ressource externe chargée (polices, scripts, vidéos intégrées) : politique de sécurité `default-src 'self'`.
- `no-referrer` sur les liens sortants, pages non indexées par les moteurs.
- Le choix du cours est stocké sur l'appareil de l'élève uniquement (localStorage, exempté de consentement car strictement nécessaire au service demandé).
- La page prof détecte e-mails, téléphones et adresses et refuse de les publier ; bouton de purge des devoirs de plus de 4 semaines.
- Seule donnée technique : l'adresse IP reçue par l'hébergeur (GitHub Pages). Si le DPO de la collectivité préfère un hébergeur européen, le site, 100 % statique, se déplace tel quel.

## Règles d'usage
- Jamais de nom, photo, voix ou travail d'élève identifiable.
- Le site est public : uniquement des consignes valables pour tout un cours.
- Informer la direction du conservatoire / le DPO de la mairie de l'existence de l'outil.

## Licence

- **Tout le projet** (code, textes, exercices, schémas, partitions) : © 2026 Mickael Le Van, **tous droits réservés** (voir [`LICENSE`](LICENSE)). Reproduction, diffusion et usage commercial interdits sans autorisation écrite de l’auteur. Les éléments de tiers cités restent sous leur propre licence.
