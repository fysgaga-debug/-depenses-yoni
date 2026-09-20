# Dépenses Yoni — V3

Application PWA mobile pour le suivi du coût réel d’une année scolaire étudiante.

## Nouveautés V3
- total global explicite par année scolaire, du 1er septembre au 31 août ;
- saisie manuelle d’une dépense sans photo (date, montant, intitulé, catégorie, payeur, nature) ;
- photo du jour pour Yoni, Sabrina et Florent ;
- compteur de flammes basé sur les jours consécutifs avec une photo ;
- kudos/flammes sur les photos du jour ;
- messages entre Yoni et ses parents ;
- conservation des fonctions V2 : import intelligent de tickets, import multiple, catégories, dépenses récurrentes, loyer/charges, historique et statistiques.

## Important
Cette version GitHub Pages conserve les données dans le navigateur de l’appareil (localStorage + IndexedDB). Pour que photos, messages et dépenses se synchronisent réellement entre les trois téléphones, il faudra connecter l’application à une base partagée (par exemple Supabase).
