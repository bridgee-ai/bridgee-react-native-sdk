# Publicação do candidato de política

Atualização de privacidade iOS: o pin CocoaPods passa a **BridgeeAiSDK 3.0.1**, com fonte CI `bb2ccbdf3b1664ecce5272ce11989ed993d3a354`. A versão 3.0.0 contém uma categoria Apple inválida e não deve ser usada para distribuir apps. Android permanece em 3.0.0. A release SPM é independente: a publicação no CocoaPods e os testes dos consumidores continuam obrigatórios antes de liberar este pacote npm privado.

O pacote está privado para npm. A versão 0.2.0 não é uma release deste incremento.
Os pins Maven Android 3.0.0 e CocoaPods iOS 3.0.1 são candidatos e não devem ser anunciados como disponíveis.
Não executar npm publish com os overrides de teste como prova de integração.

Para concluir a release autorizada:

1. Publicar e verificar Android 3.0.0 no Maven e iOS 3.0.1 no CocoaPods, com as fontes, artefatos e assinatura
   correspondentes. Tag SPM não publica CocoaPods; Maven também é independente.
2. Compilar os consumidores RN sem Maven local/path de teste, contra os registries
   e os lockfiles reais, e confirmar o protocolo de consentimento/identidade/estado.
3. Validar a migração de elegibilidade/retry do host, app assinado, loja, DDL/UL,
   configuração de origem nativa Google e Firebase/GA4. Verificar New Architecture.
4. Validar o tarball exato: incluir runtime, declarações, plugin/autolinking e guias;
   excluir fixtures, caches, artefatos e patches exclusivos das ferramentas de dev.
5. Remover private somente depois dessas evidências e publicar a versão preparada.

npm pack é permitido para revisão local. O CI de código não publica pacotes,
ativa contratos ou verifica pagamento. A publicação depende dos acessos reais;
nenhum segredo de publicação é incluído no pacote ou nos fontes do app.
