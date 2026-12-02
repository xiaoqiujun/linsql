# Getting Started

linsql wraps common [node-mysql](https://github.com/mysqljs/mysql) operations in TypeScript. It provides a chainable query builder similar to the ThinkPHP query builder.

## Requirements

- Node.js 18 or later
- `mysql2` 3.x (installed automatically as a dependency)

## Installation

```sh
npm install --save linsql
```

## Create a connection

```ts
import linsql from 'linsql'

const db = linsql.create({
  host: 'localhost',
  user: 'root',
  password: 'root',
  database: 'school',
  prefix: 'sc_',
})
```

`create()` returns an independent instance with its own connection pool. Call `db.close()` when your service shuts down so that connections are released:

```ts
await db.close()
```

## Run your first query

```ts
const teachers = await db.name('teacher').where('username', 'Zhang San').select()
```

`name()` takes the table name without the configured prefix. With `prefix: 'sc_'`, `name('teacher')` targets the `sc_teacher` table.

## Upgrading to 0.2.0

Version 0.2.0 contains breaking changes. See [CHANGELOG.md](https://github.com/xiaoqiujun/linsql/blob/main/CHANGELOG.md) for the full list.

- Use `linsql.create(config)` to create an independent instance, and call `db.close()` on shutdown.
- `find()` returns `null` when no row matches.
- `update()` / `delete()` throw an error when no `WHERE` condition is provided.
- Node.js 18+ and `mysql2` 3.x are required.

## Next steps

- [Configuration](/guide/configuration)
- [Drivers](/guide/drivers/index)
- [Basic Queries](/guide/basic-queries)
