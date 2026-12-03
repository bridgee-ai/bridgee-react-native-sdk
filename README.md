# Bridgee React Native — candidato privado 0.2.0

Atualização de privacidade iOS: o pin CocoaPods passa a **BridgeeAiSDK 3.0.1**, com fonte CI `bb2ccbdf3b1664ecce5272ce11989ed993d3a354`. A versão 3.0.0 contém uma categoria Apple inválida e não deve ser usada para distribuir apps. Android permanece em 3.0.0. A release SPM é independente: a publicação no CocoaPods e os testes dos consumidores continuam obrigatórios antes de liberar este pacote npm privado.

Este branch ainda não é uma release. Requer os artefatos Maven Android 3.0.0 e CocoaPods iOS
3.0.1, ainda não publicados, e possui `private:true` para impedir publicação npm
prematura. Ler a [política nativa](docs/NATIVE_INSTALL_POLICY.md) e os
[gates de publicação](PUBLISHING.md). Nenhuma versão npm anterior é substituída.

## Fluxo de atribuição

O host fornece seu AnalyticsProvider. Firebase é dono de `first_open` e
`purchase`; Bridgee entrega campanha e propriedades `install_*`. Não disparar
outro first_open manual. Antes da consulta, obter consentimento real e preservar
uma origem Google nativa válida.

```ts
import { BridgeeSDK, MatchBundle } from '@bridgee-ai/react-native-sdk';

await BridgeeSDK.configure({ tenantId, tenantKey, provider, dryRun: false });

// Apenas uma instalação elegível, ou retry da tentativa pendente da mesma instalação.
// Não considerar um upgrade do SDK ou usuário existente como nova instalação.
if (eligibleFirstInstallationOrPendingRetry) {
  const result = await BridgeeSDK.firstOpenWithConsent(new MatchBundle(), {
    consentGranted: analyticsConsentGranted,
    preserveNativeGoogleAttribution: hasValidNativeGoogleAttribution,
  });
  // O host pode agendar retry limitado de unmatched; não apagar a identidade.
  // Não concluir a instalação somente porque as UTMs vieram vazias.
}
```

O marcador de elegibilidade/retry é durável e pertence ao host. O UUID nativo é
persistido por tenant, mas não prova uma instalação legítima nem a data em que o
app foi instalado. Nunca embutir credenciais de produtor, Stripe ou GitHub no app.
A chave de tenant é móvel e extraível; a autorização de consumo fica no backend.

O caminho explícito chama o método nativo correspondente. Uma ponte/binário antigo
falha como `native_sdk_upgrade_required`; não há fallback sem consentimento.
`firstOpen` legado permanece disponível, mas não inventa consentimento e não
atende ao caminho medido que o exige.

| match_state | Significado |
| --- | --- |
| resolved | Consulta resolvida; pode ter UTMs vazias/orgânicas. Não confirma pagamento. |
| unmatched | Captura ainda não encontrada; permite retry com o mesmo ID. |
| native_google_preserved | Sem consulta Bridgee; manter a origem nativa. |
| dry_run | Sem rede, estado ou analytics. |

DryRun muda nos nativos 3.0.0 para não consumir produção. Para testar atribuição,
usar tenant de teste separado com dryRun falso e consentimento explícito. Não há
agendador automático de retries. Corpos HTTP não viram mensagens livres; códigos
como `match_http_error:402` indicam a resposta do serviço, sem expor seu corpo.

Reconfigurar tenant/provider invalida respostas em voo e descarta eventos da
configuração anterior. O erro é `configuration_superseded`. Não retentar sob outro
tenant nem inferir estorno/cobrança pelo JS. A campanha antiga pode perder a entrega
ao trocar configuração, porque o claim nativo é at-most-once. Não há garantia de
exatamente uma entrega.

## Instalação nativa e navegação

Autolinking é explícito em `react-native.config.js`. Expo Go não carrega esses
módulos; usar development build e configurar o plugin conforme o projeto. Não
alterar o lockfile de um cliente para um nativo que ainda não existe no registry.
O [guia de pins](docs/NATIVE_PINS_AFTER_PUBLICATION.md) descreve a preparação.

`getDeferredDestination` resolve contexto de navegação com allowlists, storage
próprio e reconhecimento após exibir o conteúdo. O host decide rotas, login e
navegação idempotente. DDL/UL não provam instalação ou pagamento. No iOS, retomar
após App Store exige continuação explícita, como reabrir o link original.

## Validar este candidato

```sh
npm ci --ignore-scripts
npm run patch:dev-tools
npm run typecheck
npm test
npm run prepare
npm pack
```

O CI usa fontes nativos fixados por SHA, Maven local no fixture Android e path
local no Podfile iOS. Isso valida compilação com os candidatos reais, sem publicar
os nativos. Os testes JS usam uma ponte simulada. Os fixtures atuais usam arquitetura
legada; New Architecture, aparelhos/loja, restore/reinstall, DDL/UL e GA4 ainda
precisam ser validados. O backend/portal de medição também não foi implantado.
