# AIR SDK

Shared project contracts for AIR BASE and third-party tools. [日本語](README.ja.md)

- [Project schema](schemas/project.schema.json) and [example](schemas/robot.example.json)
- [Rust types](rust/src/lib.rs), [TypeScript API](typescript/index.ts), [GLB/STL viewer](typescript/ModelViewer.tsx)
- [Deep link fixtures](protocols/links.json) and [compatibility](doc/README.md)

Run `make test` with Docker. No account or service is required.
Use a pinned revision as a local path dependency. The SDK version and the project schema version are independent.
Original code is available under [MIT OR Apache-2.0](LICENSE).
