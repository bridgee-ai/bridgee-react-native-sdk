# Publicação do candidato de política

O pacote está privado para npm. A versão 0.2.0 não é uma release deste incremento.
Os pins nativos 3.0.0 são candidatos e não devem ser anunciados como disponíveis.
Não executar npm publish com os overrides de teste como prova de integração.

Para concluir a release autorizada:

1. Publicar e verificar os SDKs nativos 3.0.0, com as fontes, artefatos e assinatura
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
