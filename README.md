# Dépenses Yoni — V2

Application PWA mobile de suivi du coût réel de la vie étudiante.

## Nouveautés V2
- Deux espaces : **Yoni** et **Parents**.
- Yoni voit ses dépenses quotidiennes / hebdomadaires et aussi le **coût global payé par lui + ses parents**.
- Total global en haut pour l'**année universitaire septembre → août**.
- Saisie manuelle par les parents de dépenses anciennes ou actuelles.
- Dépenses mensuelles récurrentes, par exemple **loyer + charges**.
- Import d'**une ou plusieurs photos de tickets** à la fois.
- Analyse OCR locale des tickets avec proposition de date, commerce, montant et catégorie.
- Validation obligatoire avant enregistrement.
- Détection de doublons probables lors d'un import multiple.
- Classification commune : **Transport, Hébergement, Études, Alimentation, Frais courants**.
- Nature séparée : **courante** ou **exceptionnelle / installation** afin qu'un achat IKEA reste en Hébergement sans fausser la lecture des charges ordinaires.
- Filtres par payeur et catégorie.
- Vue mensuelle et annuelle.

## Important
Cette version fonctionne sans serveur : les données sont stockées dans le navigateur de l'appareil (`localStorage`). Les appareils ne sont donc **pas encore synchronisés entre eux**.

Pour une version réellement familiale sur les trois téléphones avec connexion par numéro de téléphone, il faudra connecter l'application à une base sécurisée (par exemple Supabase) et à un stockage des justificatifs.

## Installation GitHub Pages
1. Envoyer tous les fichiers de ce dossier à la racine du dépôt GitHub.
2. `Settings > Pages > Deploy from a branch > main > /(root)`.
3. Ouvrir le lien GitHub Pages dans Safari.
4. `Partager > Sur l'écran d'accueil`.
