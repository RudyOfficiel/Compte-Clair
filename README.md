<p align="center">
  <img src="build/icon.png" width="112" alt="Icône de Compte Clair" />
</p>

<h1 align="center">Compte Clair</h1>

<p align="center"><strong>Votre argent, en toute clarté.</strong></p>

Compte Clair est une application de finances personnelles **locale et hors ligne**. Elle suit l’argent d’un compte, met en évidence les soldes négatifs en rouge, organise les dépenses avec des budgets, prépare les projets d’épargne et rappelle les charges récurrentes. Elle est disponible pour **Windows**, **Android** et le **navigateur**, avec une interface bleue, blanche et noire.

## Fonctionnalités

- **Vue d’ensemble** : solde du compte, revenus et dépenses du mois, courbe d’évolution du solde, flux des six derniers mois, suivi du budget du mois et prochaines échéances.
- **Transactions** : ajout, modification et suppression, recherche, filtres, catégories, regroupement par date et total du jour. Les dépenses apparaissent en rouge, les revenus en vert.
- **Projets d’épargne** : objectifs avec montant cible, dépôts et retraits, progression, date d’échéance facultative, suggestion de versement mensuel et animation de célébration. Les mouvements d’épargne sont isolés des statistiques de revenus et de dépenses.
- **Budgets** : enveloppes mensuelles par catégorie de dépense, avec consommation, reste disponible et dépassement.
- **Charges récurrentes** : charges hebdomadaires, mensuelles ou annuelles, prochaine date d’échéance, bouton « payer » et gestion des jours de fin de mois.
- **Réglages** : profil, 9 devises d’affichage (euro par défaut), thème clair, sombre ou système, volume des sons, code PIN, sauvegarde et restauration.
- **Code PIN** : code à 4 chiffres, stocké sous forme de hachage dans les données locales. Verrouillage manuel, automatique quand l’application passe en arrière-plan et après 3 minutes d’inactivité. En cas de code oublié, les données locales sont effacées.
- **Sauvegarde et export** : sauvegarde JSON complète, export CSV des transactions, restauration avec validation du fichier. Le code PIN n’est jamais inclus dans les sauvegardes.
- **Design** : interface soignée en CSS personnalisé, polices Manrope et Inter, animations discrètes et sons d’action légers générés par Web Audio (jamais sur la navigation).

## Téléchargements

Les binaires prêts à installer sont dans les [versions publiées](https://github.com/RudyOfficiel/Compte-Clair/releases/latest) :

| Fichier | Plateforme | Remarque |
| --- | --- | --- |
| `Compte-Clair-1.0.0-Windows-Setup.exe` | Windows 10/11 (64 bits) | Installateur pour l’utilisateur courant, sans droits administrateur. |
| `Compte-Clair-1.0.0-Windows-portable.zip` | Windows 10/11 (64 bits) | Version portable : décompresser puis lancer `CompteClair.exe`. |
| `Compte-Clair-1.0.0-Android.apk` | Android 8.0 et plus | APK signé en mode debug, à installer manuellement (sources inconnues autorisées). |

> Les binaires Windows ne sont pas signés par un certificat de code : Windows SmartScreen peut afficher un avertissement. L’APK est signé en debug et n’est pas destiné au Google Play Store.

## Stack technique

- **Interface** : React 19, TypeScript, Vite 8, Zustand 5 (persistance locale), Motion, Lucide React, CSS personnalisé, graphiques SVG maison.
- **Windows** : Electron 45, `@electron/packager`, installateur NSIS.
- **Android** : Capacitor 9, Gradle 9.8.2, plugins Filesystem et Share pour l’export natif.
- **Web** : la même interface, servie par Vite et utilisable dans un navigateur récent.

## Développement

Prérequis : Node.js 22.12 ou plus récent (ou 20.19+) et npm.

```bash
npm install
npm run dev        # serveur de développement sur http://localhost:3001
npm run build      # vérification TypeScript + compilation dans dist/
npm run preview    # prévisualisation du build sur le port 4173
npm run typecheck  # vérification TypeScript seule
```

Au premier lancement, l’application charge un compte de démonstration fictif (profil « Alexandre Martin ») pour présenter toutes les fonctionnalités. Les réglages permettent de repartir de cette démo ou d’effacer les données.

## Générer les applications

### Windows

```bash
npm run electron:pack
```

La commande compile l’interface, empaquette Electron pour Windows x64 et produit :

- `dist-win/Compte-Clair/` : l’application non compressée ;
- `release/Compte-Clair-<version>-Windows-portable.zip` : l’archive portable ;
- `release/Compte-Clair-<version>-Windows-Setup.exe` : l’installateur NSIS, si `makensis` est disponible (variable `MAKENSIS`, commande `makensis` dans le `PATH`, ou emplacement Linux `/tmp/nsis/usr/bin/makensis`).

### Android

Prérequis : JDK 21, Android SDK avec la plateforme API 37 et `JAVA_HOME` / `ANDROID_HOME` configurés.

```bash
npm run android:apk
```

La commande compile l’interface, synchronise le projet Capacitor puis lance `gradlew assembleDebug`. L’APK est produit dans `android/app/build/outputs/apk/debug/app-debug.apk`.

Pour régénérer les ressources graphiques :

```bash
npm run icons          # icônes web, Windows et sources
npm run android:assets # icônes adaptatives et écrans de démarrage Android
```

## Données et confidentialité

- Toutes les données restent sur l’appareil, dans le stockage local de l’application (clé `compte-clair-state-v1`). Aucun serveur, aucun compte en ligne, aucune télémétrie.
- L’application n’est connectée à aucune banque : les opérations sont saisies à la main ou importées depuis une sauvegarde.
- Les sauvegardes JSON et les exports CSV sont des fichiers en clair. Conservez-les dans un endroit sûr.
- Le code PIN protège l’accès à l’interface sur l’appareil ; il ne chiffre pas les données stockées.
- L’APK Android ne demande pas la permission Internet et exclut la sauvegarde automatique Android.

## Structure du dépôt

```text
src/                 interface React (pages, composants, store, logique métier, styles)
electron/            processus principal et preload Electron
android/             projet Android Capacitor
public/              icônes, manifeste et ressources web
build/               icônes utilisées par les builds Windows
assets/              sources des icônes
scripts/             génération des icônes, empaquetage Windows, script NSIS
capacitor.config.ts  configuration Capacitor
vite.config.ts       configuration Vite
```

Les dossiers `node_modules/`, `dist/`, `dist-win/`, `release/` et les sorties de build Android sont ignorés par Git. Les binaires distribués sont attachés aux versions GitHub.

## Limites connues

- Compte unique, sans synchronisation bancaire, sans cloud et sans multi-appareils.
- Pas de version iOS ni de publication sur le Play Store.
- Les binaires Windows ne sont pas signés et l’APK fourni est un build de debug.
- Les sauvegardes ne sont pas chiffrées et le code PIN n’est pas un chiffrement des données.
