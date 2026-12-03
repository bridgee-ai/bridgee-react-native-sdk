# React Native 0.2.0 — candidato de política, não publicado

Atualização de privacidade iOS: o pin CocoaPods passa a **BridgeeAiSDK 3.0.1**, com fonte CI `bb2ccbdf3b1664ecce5272ce11989ed993d3a354`. A versão 3.0.0 contém uma categoria Apple inválida e não deve ser usada para distribuir apps. Android permanece em 3.0.0. A release SPM é independente: a publicação no CocoaPods e os testes dos consumidores continuam obrigatórios antes de liberar este pacote npm privado.

Esta preparação é empilhada no branch codex/sdk-release-20261111. O pacote possui
private:true e depende dos candidatos Maven Android 3.0.0 e CocoaPods iOS 3.0.1 ainda não publicados.
Não distribui upgrade pronto para produção. Ver docs/NATIVE_INSTALL_POLICY.md.

O caminho explícito encaminha consentimento ao método nativo correspondente.
Resultado inclui match_state. Configuração recebe ID interno e eventos de outra
configuração são descartados. Pedidos em voo falham como superseded após trocar
tenant/provider; não retentar automaticamente sob outro tenant. Nenhuma devolução
ou cobrança adicional é decidida pelo JS.

CI compila fontes nativos públicos fixados por SHA e fixtures locais. Isso não
prova publicação, integração com backend/portal, aparelho assinado ou a jornada
real. Configuração de Expo Go não suporta esses módulos: usar development build.
O cenário CI atual usa a arquitetura legada; New Architecture e apps reais ainda
precisam ser validados antes de release.
