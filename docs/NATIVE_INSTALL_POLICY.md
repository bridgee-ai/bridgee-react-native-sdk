# Política nativa e isolamento de configuração

O candidato mantém o formato público de configure e acrescenta o encaminhamento
real de firstOpenWithConsent. JS valida consentimento e preservação de Google;
o módulo também valida esses caminhos e chama a variante explícita do SDK 3.
Não há fallback para firstOpen legado se o método não existir. Binário antigo,
sem ID de configuração ou estado de resposta, falha como native_sdk_upgrade_required.

UTMData inclui match_state: resolved, unmatched, native_google_preserved ou dry_run.
O estado é de resolução, não prova financeira. Unmatched permite retry limitado
com o mesmo ID nativo; não marcar instalação concluída somente por UTMs vazias.
Firebase continua dono de first_open/purchase. O SDK não agenda retries.

Android usa BridgeeSDK.create para uma instância independente por configuração;
iOS usa uma instância própria do módulo. Pedidos nativos retêm a configuração
original. Cada provider nativo emite um ID interno aleatório junto dos eventos;
JS aceita somente o ID atual. Esse ID não é credencial nem é enviado ao analytics.

Ao trocar tenant/provider, respostas antigas são rejeitadas como
configuration_superseded e eventos antigos/sem escopo são descartados. Uma
configuração lenta anterior não pode remover listeners da configuração atual.
Uma atribuição já autorizada pelo backend antigo não é desfeita pelo JS; não
retentar automaticamente sob outro tenant. Troca de configuração pode perder a
entrega de campanha antiga, que tem claim at-most-once no SDK nativo. Nenhuma
garantia de exatamente uma entrega é anunciada.

As credenciais móveis são extraíveis e não provam instalação legítima. O host
precisa preservar elegibilidade/estado da primeira instalação e distinguir
usuário existente ou upgrade do SDK. Nunca incluir produtor de consumo, Stripe
ou GitHub no app. Backend/portal live continuam desativados e não implantados.

## Preparação e release

O pacote é private:true para impedir publicação npm prematura. Seus pins são
3.0.0 exatos para os dois nativos, ainda não disponíveis como releases deste
incremento. O CI compila fontes públicos fixados em SHA: Android é publicado
somente em Maven local do fixture; iOS é referenciado por path no Podfile de
teste. Não há upload para registries ou uso de chaves de publicação.

Os SDKs nativos precisam ser publicados/verificados antes de compilar os fixtures
sem esses overrides e remover o bloqueio npm. Os testes JS usam bridge simulada;
os jobs nativos compilam código real, na arquitetura legada. Não comprovam
New Architecture, execução do app, servidor real, pagamento, aparelho/loja,
restore/reinstall, DDL/UL ou Firebase/GA4.
