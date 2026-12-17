# FortisBC

Consommation de gaz naturel et d'électricité de votre compte FortisBC (Colombie-Britannique).

## Installation

Dans Gladys, ouvrez **Intégrations**, puis le store d'intégrations externes, cherchez **FortisBC** et cliquez sur **Installer**. Attendez le démarrage du conteneur.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez l'e-mail et le mot de passe de votre compte FortisBC (Mon compte), ainsi que votre numéro de compte (indiqué sur la facture). Le mot de passe est stocké comme un secret et jamais journalisé. Le bouton **Tester la connexion** vérifie le tout. FortisBC publie la consommation une fois par jour : l'intervalle par défaut est d'une heure. Fixez une limite quotidienne en kWh pour activer le déclencheur _Forte consommation_ (0 le désactive).

## Appareils

Deux appareils sont créés : **FortisBC gaz naturel** et **FortisBC électricité**. Chacun porte la consommation quotidienne (kWh ; le gaz est converti depuis les gigajoules) et le coût quotidien (CAD).

## Scènes et tableaux de bord

- Déclencheur **Nouveau relevé de consommation** : FortisBC a publié un nouveau jour (filtre par énergie). Variables : fuel, date, consumption_kwh, cost.
- Déclencheur **Forte consommation** : un jour dépasse votre limite, une fois par jour et par énergie.
- Action **Actualiser la consommation FortisBC** : lit tout de suite ; sorties gas_kwh, electricity_kwh, date.
- Widget **Consommation FortisBC** : tuiles gaz et électricité en direct, date du dernier relevé, bouton d'actualisation.

## Bon à savoir

Cette intégration utilise le portail en ligne de FortisBC (cloud uniquement, Canada). FortisBC ne propose pas d'API publique documentée : si le portail change, les lectures peuvent échouer jusqu'à une mise à jour. Rien n'est écrit sur le disque.
