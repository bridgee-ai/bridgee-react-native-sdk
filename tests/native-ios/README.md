# Simulator runtime contract

The app exercises the actual RN source, native bridge, SDK 3 transport/parser and SQLite identity/delivery store. Both legacy and Fabric/Bridgeless builds use Hermes. It starts with dry run, consent denial and Google preservation, then a synthetic 404 followed by a campaign and repeated/reconfigured requests.

BridgeeCampaignTransport replaces the ephemeral URLSession factory only inside this fixture app. Its URLProtocol accepts every request and never forwards one to the network. Only the fixed synthetic tenant, exact HTTPS match endpoint, POST, consent=true and a stable UUIDv4 are accepted; unexpected requests fail closed. The first accepted request returns 404, later ones return fixed UTMs. No real tenant, credential, capture, matching or payment is used. This does not test TLS or live infrastructure.

JS asserts exact campaign events/properties, no fabricated first_open, retry after unmatched, repeated-result delivery deduplication and persistence across reconfiguration. The runner independently checks dry-run identity absence and later store creation, owns one disposable Simulator and always deletes it. Process restart/restore, Firebase delivery, actual matching and store/device DDL/UL require separate acceptance. No custom test hook is added to SDK product code, and the app fixtures are excluded from npm.
