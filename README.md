> Release preparation: React Native 0.2.0 is not published yet. Analytics delivery changes require migration; read [FIRST_OPEN_MIGRATION](docs/FIRST_OPEN_MIGRATION.md) and [release gates](RELEASE_CANDIDATE.md).

# Bridgee React Native SDK

[![npm](https://img.shields.io/npm/v/@bridgee-ai/react-native-sdk)](https://www.npmjs.com/package/@bridgee-ai/react-native-sdk)
[![React Native](https://img.shields.io/badge/React%20Native-0.70%2B-blue.svg)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo-SDK%2049%2B-black.svg)](https://expo.dev/)
[![iOS](https://img.shields.io/badge/iOS-14.0%2B-blue.svg)](https://developer.apple.com/ios/)
[![Android](https://img.shields.io/badge/API-21%2B-brightgreen.svg?style=flat)](https://android-arsenal.com/api?level=21)

## 📖 Visão Geral

O **Bridgee React Native SDK** é uma solução completa de atribuição que conecta suas campanhas de marketing aos eventos de instalação e primeira abertura do seu aplicativo React Native. Ele resolve o problema de atribuição precisa em campanhas de aquisição de usuários, integrando-se perfeitamente com provedores de analytics como Firebase Analytics.

Por baixo dos panos, o SDK empacota nossos SDKs nativos [iOS](https://github.com/bridgee-ai/bridgee-ios-sdk) e [Android](https://github.com/bridgee-ai/bridgee-android-sdk), garantindo paridade de comportamento com apps nativos.

### 🎯 Principais Funcionalidades

- **Atribuição Precisa**: Conecta cliques em campanhas com instalações reais
- **Cross-Platform**: Uma única API JavaScript funcionando em iOS e Android
- **Compatível com Expo**: Config plugin incluído para projetos Expo (prebuild)
- **Integração Flexível**: Funciona com qualquer provedor de analytics
- **Helper Firebase Pronto**: `FirebaseAnalyticsProvider` plug-and-play para `@react-native-firebase/analytics`
- **API Promise-Based**: `async/await` idiomático em TypeScript
- **Atribuição de Sessão Automática**: O SDK cuida da comunicação com seu provedor de analytics para associar a sessão do usuário ao canal de aquisição
- **Nova Arquitetura**: Suporte a TurboModules e ao bridge legado

---

## 🚀 Instalação

### Com npm

```sh
npm install @bridgee-ai/react-native-sdk
```

### Com Yarn

```sh
yarn add @bridgee-ai/react-native-sdk
```

### Dependências opcionais (Firebase)

Se você for usar o `FirebaseAnalyticsProvider` (recomendado), instale também:

```sh
npm install @react-native-firebase/app @react-native-firebase/analytics
```

### Passos adicionais por plataforma

#### React Native CLI

```sh
cd ios && pod install && cd ..
```

Depois, rebuild o app (`npx react-native run-ios` / `npx react-native run-android`).

#### Expo

Adicione o config plugin ao seu `app.json`:

```json
{
  "expo": {
    "plugins": ["@bridgee-ai/react-native-sdk"]
  }
}
```

Depois execute:

```sh
npx expo prebuild
npx expo run:ios   # ou run:android
```

> ⚠️ **Expo Go não é suportado** — o SDK inclui código nativo. Use um [development build](https://docs.expo.dev/develop/development-builds/introduction/).

---

## 📱 Projeto de Exemplo

> 🚧 **Em breve**: o projeto de exemplo React Native estará disponível em `bridgee-react-native-example`.
>
> 🔗 **[bridgee-react-native-example](https://github.com/bridgee-ai/bridgee-react-native-example)** *(placeholder)*

O projeto de exemplo incluirá:
- Configuração completa do SDK com Firebase Analytics
- Interface de usuário para testar diferentes cenários
- Suporte a Expo (prebuild) e React Native CLI
- Casos de uso reais de atribuição

Enquanto isso, consulte os exemplos nativos:
- 📱 [bridgee-ios-example](https://github.com/bridgee-ai/bridgee-ios-example)
- 🤖 [bridgee-android-example](https://github.com/bridgee-ai/bridgee-android-example)

---

## 🔧 Configuração Rápida

### 1. Implementar AnalyticsProvider (ou usar o helper Firebase)

A forma mais simples é usar o helper pronto, que integra com `@react-native-firebase/analytics`:

```ts
import { FirebaseAnalyticsProvider } from '@bridgee-ai/react-native-sdk';
```

Prefere outro provedor de analytics (Amplitude, Mixpanel, etc.)? Implemente a interface:

```ts
import type { AnalyticsProvider } from '@bridgee-ai/react-native-sdk';

const myAnalyticsProvider: AnalyticsProvider = {
  logEvent: (name, params) => {
    // Ex.: Amplitude.logEvent(name, params)
  },
  setUserProperty: (name, value) => {
    // Ex.: Amplitude.setUserProperties({ [name]: value })
  },
};
```

### 2. Inicializar o SDK

Chame `configure` cedo no ciclo de vida do app (no componente raiz, em um `useEffect`, ou em um inicializador):

```tsx
import React, { useEffect } from 'react';
import {
  BridgeeSDK,
  FirebaseAnalyticsProvider,
} from '@bridgee-ai/react-native-sdk';

export default function App() {
  useEffect(() => {
    BridgeeSDK.configure({
      provider: FirebaseAnalyticsProvider,
      tenantId: 'seu_tenant_id',      // Tenant ID fornecido pela Bridgee
      tenantKey: 'sua_tenant_key',     // Tenant Key fornecida pela Bridgee
      dryRun: false,                   // false para produção
    }).catch((err) => {
      console.warn('[Bridgee] falha ao configurar:', err);
    });
  }, []);

  return <YourRootComponent />;
}
```

### 3. Registrar Primeira Abertura

No evento de primeira abertura do app:

```ts
import { BridgeeSDK, MatchBundle } from '@bridgee-ai/react-native-sdk';

async function trackFirstOpen() {
  const bundle = new MatchBundle();

  try {
    const utm = await BridgeeSDK.firstOpen(bundle);
    console.log('✅ Atribuição resolvida:');
    console.log('📊 Source:', utm.utm_source);
    console.log('📱 Medium:', utm.utm_medium);
    console.log('🎯 Campaign:', utm.utm_campaign);
  } catch (e) {
    console.error('❌ Erro na atribuição:', e);
  }
}
```

> 💡 **Projeto de Exemplo Completo**: Confira o [bridgee-react-native-example](https://github.com/bridgee-ai/bridgee-react-native-example) *(em breve)* para ver uma implementação completa com interface de usuário e tratamento de callbacks.

---

## 📚 Guia Detalhado

### MatchBundle — Opcional, mas recomendado

**Todos os campos do `MatchBundle` são opcionais.** O SDK consegue resolver a atribuição mesmo com um bundle vazio, usando sinais de dispositivo e rede (fingerprint) para reconciliar com o clique original. No entanto, **quanto mais dados você fornecer, maior a confiança do match** — especialmente em cenários de alto volume ou com múltiplos usuários compartilhando a mesma rede (Wi-Fi corporativo, NAT, etc.).

```ts
import { MatchBundle } from '@bridgee-ai/react-native-sdk';

// Bundle vazio — funciona, mas com confiança menor
const utm = await BridgeeSDK.firstOpen(new MatchBundle());

// Bundle enriquecido — maior confiança no match
const bundle = new MatchBundle()
  .withEmail('usuario@email.com')       // Email do usuário
  .withPhone('+5511999999999')          // Telefone do usuário
  .withName('João Silva')               // Nome do usuário
  .withGclid('gclid_value')             // Google Click ID
  .withCustomParam('user_id', '123');   // Parâmetros customizados

const utm2 = await BridgeeSDK.firstOpen(bundle);
```

> 🔗 **Propague os mesmos sinais nos blinks.** Para que a reconciliação seja máxima, os parâmetros enviados ao `firstOpen()` devem também estar presentes nas URLs de captura (os **blinks**, ex.: `https://ios.seuapp.com.br/?email=...&phone=...&utm_source=...`). O servidor Bridgee compara os sinais dos dois lados (clique vs. instalação) — quanto maior a interseção, mais eficiente e preciso o match.

### Atribuição Automática da Sessão

Quando a atribuição é resolvida, o SDK se encarrega de comunicar os dados de aquisição ao seu provedor de analytics (Firebase, Amplitude, etc.), garantindo que toda a sessão do usuário fique associada ao canal de origem — sem necessidade de tratamento manual no código do app.

### Fire-and-forget

Se não quiser esperar o resultado da atribuição, basta ignorar a Promise:

```ts
BridgeeSDK.firstOpen(new MatchBundle().withEmail(email)).catch(() => {});
```

---

## 🔍 Exemplo Completo

```tsx
import React, { useEffect } from 'react';
import { View, Button } from 'react-native';
import {
  BridgeeSDK,
  MatchBundle,
  FirebaseAnalyticsProvider,
  type UTMData,
} from '@bridgee-ai/react-native-sdk';

class BridgeeManager {
  private static initialized = false;

  static async initialize() {
    if (BridgeeManager.initialized) return;

    await BridgeeSDK.configure({
      provider: FirebaseAnalyticsProvider,
      tenantId: 'seu_tenant_id',
      tenantKey: 'sua_tenant_key',
      dryRun: false,
    });

    BridgeeManager.initialized = true;
  }

  static async trackFirstOpen(opts: {
    name?: string;
    email?: string;
    phone?: string;
  }): Promise<UTMData | null> {
    const bundle = new MatchBundle();
    if (opts.name)  bundle.withName(opts.name);
    if (opts.email) bundle.withEmail(opts.email);
    if (opts.phone) bundle.withPhone(opts.phone);

    // Versão do app como parâmetro customizado
    bundle.withCustomParam('app_version', '1.0.0');

    try {
      const utm = await BridgeeSDK.firstOpen(bundle);
      console.log('✅ Atribuição bem-sucedida!', utm);
      BridgeeManager.handleAttributionSuccess(utm);
      return utm;
    } catch (e) {
      console.error('❌ Erro na atribuição:', e);
      BridgeeManager.handleAttributionError(e);
      return null;
    }
  }

  private static handleAttributionSuccess(_utm: UTMData) {
    // Implementar lógica específica do app
  }

  private static handleAttributionError(_err: unknown) {
    // Implementar tratamento de erro
  }
}

export default function App() {
  useEffect(() => {
    BridgeeManager.initialize().catch(console.warn);
  }, []);

  return (
    <View>
      <Button
        title="Simular First Open"
        onPress={() =>
          BridgeeManager.trackFirstOpen({
            name: 'João',
            email: 'joao@email.com',
          })
        }
      />
    </View>
  );
}
```

---

## ⚙️ Configuração Avançada

### Modo Dry Run

Para testes, você pode habilitar o modo dry run:

```ts
await BridgeeSDK.configure({
  provider: FirebaseAnalyticsProvider,
  tenantId: 'test_tenant',
  tenantKey: 'test_key',
  dryRun: true,
});
```

No modo dry run, o SDK:
- ✅ Executa toda a lógica de atribuição
- ✅ Gera logs detalhados
- ✅ Faz chamadas à API
- ❌ **NÃO** envia eventos para o analytics provider

### Configuração via variáveis de ambiente

Usando [`react-native-config`](https://github.com/luggit/react-native-config) ou [`expo-constants`](https://docs.expo.dev/versions/latest/sdk/constants/):

```ts
// Com react-native-config
import Config from 'react-native-config';

await BridgeeSDK.configure({
  provider: FirebaseAnalyticsProvider,
  tenantId: Config.BRIDGEE_TENANT_ID!,
  tenantKey: Config.BRIDGEE_TENANT_KEY!,
  dryRun: Config.BRIDGEE_DRY_RUN === 'true',
});
```

```ts
// Com Expo
import Constants from 'expo-constants';

const { bridgeeTenantId, bridgeeTenantKey, bridgeeDryRun } =
  Constants.expoConfig?.extra ?? {};

await BridgeeSDK.configure({
  provider: FirebaseAnalyticsProvider,
  tenantId: bridgeeTenantId,
  tenantKey: bridgeeTenantKey,
  dryRun: !!bridgeeDryRun,
});
```

---

## 📋 Requisitos

- **React Native**: 0.70+
- **Node**: 18+
- **iOS**: 14.0+
- **Android API Level**: 21+ (Android 5.0)
- **Android Target SDK**: 34
- **Dependências nativas (automáticas)**:
  - iOS: [`BridgeeAiSDK`](https://cocoapods.org/pods/BridgeeAiSDK) (CocoaPods)
  - Android: [`ai.bridgee:bridgee-android-sdk:2.3.0`](https://central.sonatype.com/artifact/ai.bridgee/bridgee-android-sdk) (Maven Central)
- **Peer dependency opcional**: `@react-native-firebase/analytics` (apenas se usar `FirebaseAnalyticsProvider`)

---

## 🐛 Troubleshooting

### Problemas Comuns

**1. `BridgeeSDK.firstOpen called before configure()`**
```
Solução: Garanta que configure() foi chamado (e sua Promise resolvida) antes de firstOpen().
```

**2. `The package '@bridgee-ai/react-native-sdk' doesn't seem to be linked`**
```
Solução:
- React Native CLI: rode `cd ios && pod install` e rebuild.
- Expo: rode `npx expo prebuild` e use um development build (Expo Go não suporta).
```

**3. `FirebaseAnalyticsProvider requires '@react-native-firebase/analytics'`**
```
Solução: instale o peer dep opcional:
npm install @react-native-firebase/app @react-native-firebase/analytics
```

**4. Eventos não aparecem no Firebase**
```
Solução: Verifique se o modo dry run está desabilitado em produção.
```

**5. Callback não é executado / Promise não resolve**
```
Solução: Verifique a conectividade de rede e as credenciais do tenant.
```

### Logs de Debug

Use os mesmos filtros dos SDKs nativos:

```bash
# Android
adb logcat -s BRIDGEE-SDK

# iOS (Console.app ou Xcode console)
# Filtrar por: [BridgeeSDK]
```

---

## 🔗 Links Úteis

- 📱 [Projeto de Exemplo (em breve)](https://github.com/bridgee-ai/bridgee-react-native-example) — implementação completa com UI *(placeholder)*
- 📦 [npm Package](https://www.npmjs.com/package/@bridgee-ai/react-native-sdk)
- 🤖 [Bridgee Android SDK](https://github.com/bridgee-ai/bridgee-android-sdk)
- 🍎 [Bridgee iOS SDK](https://github.com/bridgee-ai/bridgee-ios-sdk)
- 🐛 [Reportar Issues](https://github.com/bridgee-ai/bridgee-react-native-sdk/issues)
- 💬 [Suporte Técnico](mailto:support@bridgee.ai)

---

**Desenvolvido com ❤️ pela equipe Bridgee.ai**

## Measurement Lab: migração incremental

Veja [delta implementado, dependências e critérios de aceite](docs/measurement-lab-migration.md).

## Continuação Android após instalação via Blinklink

Se o link publicado no dashboard usar fallback Google Play e tiver um Android App Link configurado, o dashboard coloca a URL pública canônica em `bridgee_link` no Play Install Referrer. Após instalar, o app pode obter o App Link já configurado naquele Blinklink:

```ts
const destination = await BridgeeSDK.getDeferredDestination({
  blinklinkPrefixes: ['https://go.bridgee.app/tenda/'],
  appLinkOrigins: ['https://app.example.com'],
});
if (destination) {
  // destination.appLink é o destino configurado no dashboard.
  // destination.blinklink identifica o conteúdo/slug para o roteador do app.
  // Navegue uma vez, após inicializar o roteador.
}
```

Os prefixos devem incluir a organização no domínio compartilhado e terminar em `/`; em domínio exclusivo, use a raiz `https://seu-dominio/`. As origens dos App Links devem ser exatas e sob controle do app. O retorno inclui a identidade do Blinklink para o roteador distinguir conteúdos que compartilham o mesmo App Link de template. O app precisa definir esse mapeamento de slug para tela; o SDK não deduz uma tela a partir de um URL web. O método retorna `null` quando o referrer, o link publicado ou o App Link não estão disponíveis ou não passam na validação. Ele não registra instalação nem muda `firstOpen()`, que continua retornando apenas UTMs. Use `storage` e confirme com `acknowledgeDeferredDestination` apenas depois de navegar. iOS sem `blinklink` explícito retorna `null`: não há transporte automático pós-instalação nesta versão. O fluxo depende de Google Play Install Referrer, associação Android App Links e teste físico de instalação; os testes locais validam apenas o contrato e a seleção segura.

## Entrada com política explícita

`BridgeeSDK.firstOpenWithConsent(bundle, { consentGranted, preserveNativeGoogleAttribution })` exige política explícita. Consentimento negado rejeita com `attribution_consent_required`; preservação Google resolve UTMs vazias sem chamada nativa. O método legado continua disponível. A guarda JS funciona com os pins nativos existentes, mas não substitui a gestão de consentimento do app nem garante idempotência persistente por instalação. Nenhum pacote novo foi publicado.


### Deferred destination via Bridgee API (candidate, unpublished)

The resolver now uses `GET https://api.bridgee.ai/deferred?platform=android|ios&link=...`.
Deploy the updated Dashboard and API to a test environment first, setting
`BRIDGEE_DEFERRED_ENABLED=true` and `BRIDGEE_DASHBOARD_URL` there. Production remains
unchanged. `resolverOrigin` now refers to a staging **API**, using `/deferred`.
The timeout covers the native read, storage, HTTP and body. Redirects and changed
response origins are rejected. Resolution never calls `/match` or emits analytics.

```ts
import AsyncStorage from '@react-native-async-storage/async-storage'; // app-owned dependency

// Invoke once after app navigation is ready; serialize calls in the host app.
const destination = await BridgeeSDK.getDeferredDestination({
  blinklinkPrefixes: ['https://go.bridgee.app/tenda/'], // replace with the actual published prefix
  appLinkOrigins: ['https://app.example.com'], // replace with the app's verified origin
  storage: AsyncStorage,
});
if (destination) {
  // Map only supported paths to screens; validate IDs and require login when needed.
  await routeToSupportedContent(destination.appLink); // app-provided function
  await BridgeeSDK.acknowledgeDeferredDestination(destination, AsyncStorage);
}
```

Keep the same durable storage in both calls. Failed lookups or failed navigation
remain retriable. Without storage this is a repeatable lookup; it cannot guarantee
once-per-install navigation. An OS backup may restore app-owned storage, so reinstall
semantics must be tested by the host app. Do not acknowledge before login/content
routing succeeds. A process crash between routing and acknowledgement can repeat it;
the host router must handle that idempotently.

On iOS an app-owned continuation may pass `blinklink` explicitly. The resolver selects
the stored iOS Universal Link. This does **not** recover a first-launch destination
from the App Store: that transport remains a separate implementation. Native Google
campaign reporting is independent of this navigation feature.

## Source development

After `npm ci --ignore-scripts`, run `npm run patch:dev-tools` before tests or
native fixture preparation. See [development dependency security](docs/DEV_TOOLCHAIN_SECURITY.md)
for the scoped overrides, Metro compatibility adaptation and audit commands.
