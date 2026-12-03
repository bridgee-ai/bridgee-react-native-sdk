# Pins nativos do candidato de política

Este worktree privado para npm prepara o protocolo com Android/iOS 3.0.0 exatos.
Não aplicar o patch antigo de pins: foi removido porque apontava para iOS 2.0.0 e
já não corresponde ao contrato. A preparação anterior permanece em seu branch.

Os SDKs nativos 3.0.0 ainda não foram publicados. O CI usa fontes fixados por SHA,
Maven local no fixture Android e path local no Podfile de teste. Esses overrides
não são recursos de publicação nem tornam as versões disponíveis em registries.

Antes de distribuir: publicar/verificar os nativos autorizados, compilar os
consumidores sem overrides contra os registries, validar o tarball e os lockfiles
reais, consentimento, elegibilidade/retry, aparelho/loja/DDL/UL e GA4. Somente então
remover private do package.json. O campo privado impede publicação npm acidental;
não há fallback para um nativo antigo que omite o consentimento.
