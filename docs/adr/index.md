# Architecture Decision Records (IR)

Accepted decisions for the canonical IR and compatibility boundaries. Cross-cutting architecture
and machine contracts live under [Architecture docs](/architecture/).

| ADR | File | Summary |
|:--|:--|:--|
| Identity | [ir-identity.md](./ir-identity) | Path tuple is canonical token identity |
| References | [ir-references.md](./ir-references) | Alias graph and resolution policy |
| Metadata | [ir-metadata.md](./ir-metadata) | `$description`, `$deprecated`, extensions |
| Immutability | [ir-immutability.md](./ir-immutability) | Frozen IR documents and outputs |
| Compatibility | [ir-compatibility.md](./ir-compatibility) | Additive public evolution rules |

**Drift:** `pnpm check:docs-architecture` ensures this index lists every `ir-*.md` file.
