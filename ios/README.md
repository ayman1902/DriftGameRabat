# Rabat Rush pour iPhone

Cette première version native reprend la carte de Rabat et les 18 véhicules de la version Windows. Elle utilise Swift, UIKit, SceneKit et un moteur de conduite et de vol en C. Le jeu fonctionne hors ligne, en paysage. La cible minimale est iOS 16.

## Installer sur un iPhone 14

Dans l’archive du projet, les données de Rabat sont déjà préparées. Si vous partez des sources GitHub, utilisez la branche `feat/rabat-handling` et lancez ces commandes depuis la racine du dépôt.

```sh
npm ci
node ios/export.mjs
```

1. Ouvrez `RabatRush.xcodeproj` sur un Mac équipé de Xcode.
2. Ajoutez votre compte Apple dans les réglages de Xcode. Dans la cible **RabatRush**, ouvrez **Signing & Capabilities** et choisissez votre équipe. Personnalisez le Bundle Identifier si nécessaire.
3. Connectez l’iPhone au Mac, validez la relation de confiance et activez le mode développeur sur l’iPhone si demandé.
4. Sélectionnez l’iPhone comme destination, puis **Product → Run**. Pour essayer le jeu sur Mac, sélectionnez un simulateur iPhone.

[Guide Apple pour exécuter une application sur un appareil](https://developer.apple.com/documentation/xcode/running-your-app-on-simulated-or-physical-devices)

## Prise en main

| Commande | Voiture | Avion |
| --- | --- | --- |
| Pouce gauche | Tourner | Incliner, monter ou descendre |
| Bouton rouge | Accélérer | Augmenter les gaz |
| Frein ou Gaz − | Ralentir, puis reculer | Réduire les gaz |
| Drift ou Boost | Frein à main | Poussée supplémentaire |
| Changer | Passer en vol | Retourner sur la Corniche |
| ↻ | Repartir sur la Corniche | Recommencer en altitude |

Le menu permet de choisir les voitures et les avions avec les flèches. **Drift Park** lance une session sur le terrain d’entraînement. **Pause** suspend la partie. Le record de drift et le véhicule choisi sont enregistrés sur l’iPhone.

## Portée de cette version

La conduite libre, le drift et le vol libre utilisent les formes 3D du jeu avec éclairage précalculé et des commandes adaptées au tactile. Des sons de moteur synthétiques suivent la vitesse et les gaz. Les textures détaillées, le trafic, le combat aérien, la carrière, les replays et les commandes musicales restent à porter. Les sauvegardes Windows et iPhone sont indépendantes.

Les données cartographiques proviennent des [contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright) sous ODbL. L’exporteur utilise Three.js, dont la licence est jointe à l’archive. La carte source est disponible dans [project/src/rabat.json](https://github.com/ayman1902/DriftGameRabat/blob/feat/rabat-handling/project/src/rabat.json).
