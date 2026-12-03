# Changelog

English | [简体中文](./CHANGELOG.md)

## 0.2.1

### Documentation and Examples

- Added examples for Express, Fastify, Koa and NestJS, covering full CRUD for teachers, students, classes and courses
- Example pages display the linsql chain, generated SQL, bound parameters and execution results
- Rewrote the README using a standard template and added example entry points and online documentation links
- Added an English changelog (`CHANGELOG.en.md`)

## 0.2.0

### Breaking Changes

- `linsql.connect()` now creates an independent instance and connection pool on every call; prefer the new `linsql.create()`
- Added the instance method `close()`; call it explicitly on shutdown to release the connection pool
- Removed the internal `Db` class; connection-related types are now exported from `src/types.ts` (`dist/types.d.ts` after build)
- `find()` returns `null` instead of `undefined` when no row matches
- `update()` / `delete()` throw without a `WHERE` condition instead of sending an empty SQL statement
- `name()` / `table()` now only reset table-related state and no longer clear previously set query conditions
- Requires Node.js 18+; upgraded the dependency to `mysql2` 3.x

### Fixed

- `where({ id: ['>', 1] })` and multiple conditions on the same field were incorrectly downgraded to `=`
- `whereOr()` chaining lost the `OR` operator
- Operator aliases `eq/gt/lt/neq/elt/egt` produced invalid SQL
- `join()` generated an empty table name when passed a table name that already included the prefix
- `where('id', 'null')` relied on condition string detection
- `BETWEEN` arguments were wrapped as nested arrays
- Query state was not cleared and connections were not returned correctly after a failed query
- `isArray(null)` threw a `TypeError`

### Tooling

- Added GitHub Actions CI and a tag-triggered release workflow
- Emit both CommonJS and ESM, and fixed `main` / `types` / `exports` / `files`
- Clean `dist` before building to avoid leftover stale declaration files
