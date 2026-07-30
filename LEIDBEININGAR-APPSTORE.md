# Leiðbeiningar: iPhone-app í App Store án Mac/Xcode (með Claude Code)

Þetta skjal lýsir uppskriftinni sem Tímaverk-appið notar. Límdu það inn í
Claude Code (eða vísaðu í það) þegar nýtt app-verkefni er sett upp — þá er hægt
að byggja og senda í TestFlight/App Store beint frá Windows-vél.

---

## Tæknistafli (það sem appið er skrifað í)

- **React Native + Expo (SDK 54)** — appið er skrifað í TypeScript/React,
  engin Swift/Objective-C kóðun.
- **expo-router** — skjáir eru skrár í `app/`-möppu (eins og Next.js).
- **EAS Build** — Expo byggir iOS-appið **í skýinu á Mac-vélum Expo**.
  Þess vegna þarf hvorki Mac né Xcode.
- **EAS Submit** — sendir buildið sjálfkrafa í TestFlight/App Store Connect.
- Bakendi eftir þörfum (Tímaverk notar Supabase — Postgres + auth + storage).

## Það sem þarf að vera til (einu sinni)

1. **Apple Developer aðgangur** ($99/ár) — virkur, greiddur.
2. **Expo-aðgangur** á expo.dev + **robot access token**
   (expo.dev → Access tokens) — notað sem `EXPO_TOKEN` env-breyta svo allt
   keyri án innskráningar.
3. **App Store Connect API lykill** (App Store Connect → Users and Access →
   Integrations → Keys): `.p8`-skrá + Key ID + Issuer ID + Apple Team ID.
   Notað fyrir vottorð og sjálfvirka sendingu.
4. **Node.js** á vélinni. EAS CLI keyrt með `npx eas-cli` (engin uppsetning).

## Uppsetning nýs verkefnis — skref fyrir skref

### 1. Stofna Expo-verkefni

```bash
npx create-expo-app@latest mitt-app --template blank-typescript
```

Í `app.json` þarf:
- `expo.name`, `expo.slug`
- `expo.ios.bundleIdentifier` — t.d. `is.fyrirtaeki.appnafn` (einkvæmt!)
- `expo.owner` — Expo-reikningsheitið
- `extra.eas.projectId` — kemur við `npx eas-cli init`

### 2. Tengja við EAS

```bash
set EXPO_TOKEN=<robot-token>
npx eas-cli init
```

### 3. iOS-vottorð BEINT gegnum ASC API (án gagnvirkni)

`eas build --non-interactive` getur EKKI stofnað vottorð sjálft. Lausnin sem
virkar (sjá `scripts/make-ios-credentials.mjs` í Tímaverk-verkefninu):

1. Búa til RSA-lykil + CSR með openssl (fylgir Git Bash á Windows).
2. POST á ASC API `/v1/certificates` (DISTRIBUTION) með JWT úr `.p8`-lyklinum
   (npm-pakkinn `jsonwebtoken`, algorithm ES256, audience
   `appstoreconnect-v1`).
3. Skrá bundle ID: POST `/v1/bundleIds`.
4. Bæta við capabilities eftir þörfum (t.d. PUSH_NOTIFICATIONS ef appið notar
   expo-notifications — annars fellur byggingin!).
5. Stofna provisioning profile: POST `/v1/profiles` (IOS_APP_STORE).
6. Pakka vottorðinu í `.p12` (openssl pkcs12 **með `-legacy` flaggi**).
7. Skrifa `credentials.json`:

```json
{
  "ios": {
    "provisioningProfilePath": "credentials/profile.mobileprovision",
    "distributionCertificate": {
      "path": "credentials/dist.p12",
      "password": "<p12-lykilorð>"
    }
  }
}
```

### 4. eas.json — lykilatriðin

```json
{
  "build": {
    "production": {
      "env": { "EXPO_PUBLIC_...": "..." },
      "ios": { "credentialsSource": "local" }
    }
  },
  "submit": {
    "production": {
      "ios": {
        "ascAppId": "<ASC app id>",
        "appleTeamId": "<TEAM_ID>",
        "ascApiKeyPath": "credentials/AuthKey_XXXX.p8",
        "ascApiKeyId": "<KEY_ID>",
        "ascApiKeyIssuerId": "<ISSUER_ID>"
      }
    }
  }
}
```

- **`EXPO_PUBLIC_*` breytur VERÐA að vera í build-prófílnum** (.env er gitignored
  og fer ekki með í skýjabygginguna).
- **ascApiKey-reitirnir verða að vera í eas.json** — env-breytur duga ekki í
  `--non-interactive`.

### 5. App-færslan í App Store Connect

ASC API **getur ekki stofnað app-færsluna** (403). Eigandi gerir það EINU SINNI
handvirkt: App Store Connect → My Apps → + → New App (velja bundle ID,
SKU frjálst). `ascAppId` er talan í slóðinni á síðu appsins.

### 6. Byggja og senda í TestFlight

```bash
cd mitt-app
set EXPO_TOKEN=<token>
npx eas-cli build -p ios --profile production --non-interactive --wait
npx eas-cli submit -p ios --latest --non-interactive --wait
```

Apple vinnur buildið á ~5–10 mín og það birtist í TestFlight. Prófendur bætt
við í App Store Connect → TestFlight → Internal Testing.

**Almenn útgáfa í App Store** (þegar tilbúið): skjáskot, lýsing og verðlagning
sett inn í App Store Connect og build sent í Review þaðan.

## Gildrur sem kostuðu tíma í Tímaverk (forðast!)

| Gildra | Lausn |
|---|---|
| Expo API `ECONNRESET` flökt | `NODE_OPTIONS=--dns-result-order=ipv4first` + retry-lykkja (allt að 12 tilraunir) |
| „Submit tókst" en build birtist aldrei | Treysta ALDREI exit-kóða einum — grep-a eftir „Submitted your app" í úttakinu og/eða fletta upp submission-stöðu |
| Push virkar ekki (BadEnvironmentKeyInToken) | APNs-lykill á developer.apple.com verður að vera **Sandbox & Production** (ekki bara Sandbox); hlaðið á Expo (GraphQL createApplePushKey eða expo.dev UI) |
| Bygging fellur á „Install dependencies" | `.npmrc` með `legacy-peer-deps=true` í app-möppunni |
| Verkefni í Dropbox-möppu (Windows) | Setja `com.dropbox.ignored` ADS-stream á `node_modules` og `.expo` (annars EBUSY/EPERM) |
| expo-notifications í appi | Bæta PUSH_NOTIFICATIONS capability á bundle ID áður en byggt er |
| Ókeypis EAS-þrep | ~30 iOS build/mán og hæg biðröð — áskrift borgar sig ef byggt er ört |
| Expo Go prófanir | Expo Go í App Store styður aðeins tiltekin SDK; bakgrunnsvirkni (staðsetning, push) virkar AÐEINS í alvöru EAS-buildi |

## Setning fyrir Claude Code í nýju verkefni

> „Þetta verður React Native app með Expo SDK 54 og expo-router, byggt með EAS
> Build í skýinu (engin Mac/Xcode) og sent í TestFlight með EAS Submit
> non-interactive. Fylgdu LEIDBEININGAR-APPSTORE.md: iOS-vottorð beint gegnum
> App Store Connect API með credentials.json (credentialsSource local),
> ascApiKey-reitir í eas.json, retry-lykkjur með ipv4first á allar
> Expo-skipanir, og staðfestu sendingar með því að fletta upp build-lista hjá
> Apple — ekki treysta exit-kóðum."

Aðgangarnir sem Claude þarf frá þér: EXPO_TOKEN, ASC API `.p8` + Key ID +
Issuer ID + Team ID, og að þú stofnir app-færsluna handvirkt í ASC þegar þar
að kemur.
