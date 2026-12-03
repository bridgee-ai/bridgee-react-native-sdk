# React Native 0.2.0 — candidato de política, não publicado

Esta preparação é empilhada no branch codex/sdk-release-20261111. O pacote possui
private:true e depende dos candidatos Android/iOS 3.0.0 ainda não publicados.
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
