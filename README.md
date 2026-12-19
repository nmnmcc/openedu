# openedu

Run authenticated **Educoder** and **Chaoxing (超星学习通)** workflows from a single local CLI.

Both platforms are first-class providers backed by symmetrical service clients under `src/services/providers/{educoder,chaoxing}/`, typed Effect schemas, and unified domain commands that automatically dispatch based on the active account's `provider` (or `--provider` / `-P`).

## Install And Launch

```bash
pnpm install
pnpm cli --help
pnpm build
```

The package binary is `openedu` (alias `-o`). Inside this repository, `pnpm cli` runs directly from TypeScript source.

```bash
openedu accounts add --provider educoder --username "$USERNAME" --password "$PASSWORD" edu
openedu accounts add --provider chaoxing --username "$PHONE" --password "$PASSWORD" cx
openedu accounts list
openedu --account cx accounts whoami
```

Use `openedu <command> --help` at any point for exact arguments, aliases, flags, and examples.

## Unified Commands

| Command                                            | Alias      | Educoder                        | Chaoxing                                |
| -------------------------------------------------- | ---------- | ------------------------------- | --------------------------------------- |
| `openedu accounts list \| add \| remove \| whoami` | `u`        | Full support                    | Full support                            |
| `openedu courses list`                             | `c l`      | Full support                    | Full support (with pending flags)       |
| `openedu courses info <course-id>`                 | `c i`      | Full support                    | Full support                            |
| `openedu courses modules <course-id>`              | `c m`      | Modules & categories            | Chapters & unfinished counts            |
| `openedu assignments list <course-id>`             | `a l`      | Common & lab assignments        | Course assignments                      |
| `openedu assignments info <url>`                   | `a i`      | Use `common info` / `labs task` | Assignment task detail & questions      |
| `openedu assignments common \| labs ...`           | `a c \| b` | Full support                    | —                                       |
| `openedu exams list <course-id>`                   | `e l`      | Full support                    | Full support                            |
| `openedu exams info \| start \| show \| ...`       | `e ...`    | Full support                    | —                                       |
| `openedu notices list`                             | `n l`      | —                               | Full support (inbox notifications)      |
| `openedu materials list \| download`               | `m l \| d` | —                               | Full support (via `ananas/status`)      |
| `openedu activities list \| info`                  | `v l \| i` | —                               | Full support (incl. AI-evaluate detail) |
| `openedu chapters list \| tasks`                   | `k l \| t` | —                               | Full support (chapter task points)      |
| `openedu problems ...`                             | `p`        | Full support                    | —                                       |
| `openedu chaoxing ...`                             | `x`        | —                               | Convenience shortcuts                   |

Many commands support `--json` for raw API-shaped output.

## Global Flags

- `--provider`, `-P` — Target platform (`educoder` | `chaoxing`). Defaults to the saved account's provider or infers from `--url`.
- `--url` — Platform base URL override.
- `--account` — Saved local account name (defaults to `"default"`).
- `--config` — Local config directory (defaults to `~/.config/openedu`, auto-migrating `v1 -> v2 -> v3`).
- `--otel` — Print OpenTelemetry spans to the console.

## Development

```bash
pnpm fmt
pnpm check
pnpm build
```

See [AGENTS.md](./AGENTS.md) for architecture boundaries, API schema rules, and Effect v4 service conventions.

## License

AGPL-3.0-only
