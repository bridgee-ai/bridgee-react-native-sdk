# Pins nativos do candidato de política

Atualização de privacidade iOS: o pin CocoaPods passa a **BridgeeAiSDK 3.0.1**, com fonte CI `bb2ccbdf3b1664ecce5272ce11989ed993d3a354`. A versão 3.0.0 contém uma categoria Apple inválida e não deve ser usada para distribuir apps. Android permanece em 3.0.0. A release SPM é independente: a publicação no CocoaPods e os testes dos consumidores continuam obrigatórios antes de liberar este pacote npm privado.

Este worktree privado para npm prepara o protocolo com Android 3.0.0 e iOS 3.0.1 exatos.
Não aplicar o patch antigo de pins: foi removido porque apontava para iOS 2.0.0 e
já não corresponde ao contrato. A preparação anterior permanece em seu branch.

Os artefatos Maven Android 3.0.0 e CocoaPods iOS 3.0.1 ainda precisam ser publicados. O CI usa fontes fixados por SHA,
Maven local no fixture Android e path local no Podfile de teste. Esses overrides
não são recursos de publicação nem tornam as versões disponíveis em registries.

Antes de distribuir: publicar/verificar os nativos autorizados, compilar os
consumidores sem overrides contra os registries, validar o tarball e os lockfiles
reais, consentimento, elegibilidade/retry, aparelho/loja/DDL/UL e GA4. Somente então
remover private do package.json. O campo privado impede publicação npm acidental;
não há fallback para um nativo antigo que omite o consentimento.
