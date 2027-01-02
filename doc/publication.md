# Public design index v2

Use docs/air-base-hub/design.json and board files from the same public Git commit. See schemas/publication.schema.json and the runtime checks in typescript/publication.ts. The manifest contains board id, name, sheet count, JSON filename, raw file SHA-256 and an inline BOM. Use distinct board IDs. References are unique per board, so different boards may each contain U6. A BOM can omit non-assembled parts. Each referenced part must exist in the board's schematic.

The optional AIR-Design resource is the GitHub blob URL to the manifest at a full 40-character commit with a #sha256= fragment containing the lowercase manifest digest. Both repo and pin must agree. Forks must use their own pins. The digest is outside the file it covers. Never publish internal design intent or secrets. Treat public review data as downloadable.

To inspect the synthetic example, open [the preview](https://air-base-hub.com/design-preview?repo=bolitecenv%2Fair-sdk). Use make test for Docker tests.

Optional companion files at the same pinned commit are system-bom.json (version 1, items with value, package, quantity, boards containing id and refs) and product-bom.json (version 1, items with name, quantity and unit). Group the system list by value, package and available catalog ID, retaining board identity for repeated refs. Never copy purchasing records. The viewer continues to use only the v2 manifest and its inline board BOMs.

## Virtual board previews
The loader checks a pinned simulation.json (maximum 256 KiB) before processing air-vp-board/1. The board, scenario, models and steps are data. The transaction preview resolves GPIO pin names to nets, rejects ambiguous devices, advances virtual time on wait and compares outputs with the supplied expected integers. Supported operations are wait, read, write, spi, uart and i2c. No arbitrary firmware, external models, ADC, analog simulation or remote code execution. The original register-vector format remains supported. A digest pins content but does not authenticate the publisher.
