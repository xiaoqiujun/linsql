# linsql

[![npm version](https://img.shields.io/npm/v/linsql.svg)](https://www.npmjs.com/package/linsql)
[![license](https://img.shields.io/npm/l/linsql.svg)](LICENSE)
[![node](https://img.shields.io/node/v/linsql.svg)](https://nodejs.org)
[![docs](https://img.shields.io/badge/docs-online-blue)](https://xiaoqiujun.github.io/linsql/)

English | [简体中文](./README.zh-CN.md)

A TypeScript wrapper for common `node-mysql` operations, providing a chainable SQL query builder with complete type definitions.

## Table of Contents

- [Features](#features)
- [Requirements](#requirements)
- [Installation](#installation)
- [Quick Start](#quick-start)
- [Configuration](#configuration)
- [Examples](#examples)
- [Documentation](#documentation)
- [Drivers](#drivers)
- [API Reference](#api-reference)
- [Testing](#testing)
- [Upgrading to 0.2.0](#upgrading-to-020)
- [Contributing](#contributing)
- [License](#license)

## Features

- Chainable API for building SQL: `name` / `field` / `where` / `join` / `group` / `order` / `limit`
- MySQL by default, with PostgreSQL support and MongoDB native passthrough
- TypeScript-first, with complete type definitions and both ESM and CJS builds
- Prepared statement execution and `parse()` for previewing SQL and bound values
- Framework examples for Express, Fastify, Koa and NestJS

## Requirements

- Node.js 18 or higher
- MySQL 5.7 / 8.0 (default driver)
- Optional: `pg` for PostgreSQL, `mongodb` for MongoDB

## Installation

```sh
npm install --save linsql
```

Install the optional driver only when you need it:

```sh
npm install pg        # PostgreSQL
npm install mongodb   # MongoDB
```

## Quick Start

```js
import linsql from 'linsql'

const db = linsql.create({
	host: '127.0.0.1',
	port: 3306,
	user: 'root',
	password: 'root',
	database: 'school',
	prefix: 'sc_',
})

// Query
const teachers = await db
	.name('teacher')
	.field('id, username, role, status')
	.where('status', 1)
	.order('id DESC')
	.limit(10)
	.select()

// Insert / update / delete
const { affectedRows, insertId } = await db
	.name('teacher')
	.insert({ username: 'Li Si', role: 'teacher', status: 1 })

await db.name('teacher').where('id', insertId).update({ status: 0 })
await db.name('teacher').where('id', insertId).delete()

// Release the connection pool on shutdown
await db.close()
```

`create()` returns an independent instance with its own connection pool. Call `db.close()` when shutting down.

## Configuration

| Parameter | Description | Type | Default |
| --- | --- | --- | --- |
| `host` | Database hostname | `string` | Required |
| `port` | Port to connect to | `number` | `3306` |
| `user` | MySQL user | `string` | Required |
| `password` | Password of the MySQL user | `string` | Required |
| `database` | Database name | `string` | Required |
| `prefix` | Table prefix | `string` | Optional |

For other options, see [mysqljs/mysql connection options](https://github.com/mysqljs/mysql#connection-options).

## Examples

The [`examples`](./examples/README.md) directory contains runnable projects for four Node.js frameworks. Every page displays the linsql chain used, the generated SQL and bound parameters, plus the query result or write result.

| Framework | Directory | Port |
| --- | --- | --- |
| Express | [`examples/express`](./examples/express) | 3001 |
| Fastify | [`examples/fastify`](./examples/fastify) | 3002 |
| Koa | [`examples/koa`](./examples/koa) | 3003 |
| NestJS | [`examples/nestjs`](./examples/nestjs) | 3004 |

Initialize the demo database first:

```sh
mysql -u root -p < examples/sql/schema.sql
```

Then run any example:

```sh
cd examples/express
npm install
cp .env.example .env   # Windows: Copy-Item .env.example .env
npm run dev
```

Each example covers full CRUD for teachers, students, classes and courses:

- `/<resource>` — list, with the chain code, generated SQL, bound values and rows
- `/<resource>/new` — create form
- `/<resource>/:id` — detail via `where('id', ?).limit(1).find()`
- `/<resource>/:id/edit` — edit form and update
- `/queries/complex` — multi-table join with `between` and OR conditions
- `/queries/stats` — aggregation with `COUNT` / `AVG` / `MAX` and `group`

See [examples/README.md](./examples/README.md) for details.

## Documentation

- Online (English): <https://xiaoqiujun.github.io/linsql/>
- Online (简体中文): <https://xiaoqiujun.github.io/linsql/zh/>
- Getting started: <https://xiaoqiujun.github.io/linsql/guide/getting-started>
- Configuration: <https://xiaoqiujun.github.io/linsql/guide/configuration>
- Methods: <https://xiaoqiujun.github.io/linsql/guide/methods>
- Framework integration: <https://xiaoqiujun.github.io/linsql/guide/frameworks>
- Testing: <https://xiaoqiujun.github.io/linsql/guide/testing>

Run the documentation locally:

```sh
npm run docs:dev      # development server
npm run docs:build    # production build
npm run docs:preview  # preview the build
```

## Drivers

### MySQL 5.7 / 8.0

MySQL is the default driver. For MySQL 8.0 accounts using `caching_sha2_password` over a non-TLS connection, enable public key retrieval explicitly:

```js
const db = linsql.create({
	host: 'localhost',
	user: 'root',
	password: 'root',
	database: 'school',
	allowPublicKeyRetrieval: true,
})
```

### PostgreSQL

```js
const db = linsql.create({
	driver: 'postgres',
	host: 'localhost',
	port: 5432,
	user: 'root',
	password: 'root',
	database: 'school',
})
```

Identifiers in generated SQL are quoted with double quotes. The `field()` string is passed through as-is, so unquoted CamelCase column names are folded to lowercase by PostgreSQL.

### MongoDB

MongoDB exposes the native driver only; the chainable SQL API is not available:

```js
const db = linsql.create({
	driver: 'mongo',
	uri: 'mongodb://root:root@localhost:27017/school?authSource=admin',
	database: 'school',
})

const users = await db.collection('users')
await users.insertOne({ name: 'lin' })
await db.close()
```

## API Reference

### name

Specifies the table to operate on (without the table prefix).

```js
db.name('teacher').where('username', '').select()
// SELECT * FROM `sc_teacher` WHERE `username` = ''

// Multiple tables
db.name(['teacher', 'student'])
// SELECT * FROM sc_teacher, sc_student

// Table aliases
db.name(['teacher t', 'student s'])
// SELECT * FROM sc_teacher AS t, sc_student AS s
```

### table

Specifies the table to operate on, including the table prefix.

```js
db.table('sc_teacher').where('username', '').select()
// SELECT * FROM `sc_teacher` WHERE `username` = ''
```

### where

```js
where(field: string | object, operator?: string | number, condition?: string | string[] | number | number[])
```

The following operators are supported:

| Operator | Description |
| --- | --- |
| `=` or `eq` | Equal to |
| `>` or `gt` | Greater than |
| `<` or `lt` | Less than |
| `>=` or `egt` | Greater than or equal to |
| `<=` or `elt` | Less than or equal to |
| `<>` or `neq` | Not equal to |
| `like` | Fuzzy match |
| `between` | Range query |
| `not between` | Not in range |
| `in` | In query |
| `not in` | Not in query |
| `null` | Is null |
| `not null` | Is not null |

```js
// The following queries are equivalent
db.name('teacher').where('username = \'\'')
db.name('teacher').where('username', '')
db.name('teacher').where('username', '=', '')
db.name('teacher').where({ username: [''] })
db.name('teacher').where({ username: ['=', ''] })

// Multiple conditions on the same field
db.name('teacher').where('username', 'like', '%Zhang')
db.name('teacher').where({
	username: [
		['like', '%Zhang'],
		'or', // 'and'
		['like', 'Zhang%'],
	],
})
db.name('teacher').where({
	id: [
		['>', 1],
		['<', 10],
	],
})

// between / in / null
db.name('teacher').where('id', 'between', [1, 4])
db.name('teacher').where('id', 'not between', [1, 4])
db.name('teacher').where('id', 'in', [1, 2, 3])
db.name('teacher').where('id', 'not in', [1, 2, 3])
db.name('teacher').where('id', 'null')
db.name('teacher').where('id', 'not null')
```

Date/time expressions are not supported yet; planned for a future release.

### field / limit / group / distinct

```js
db.table('sc_teacher').field('id,username,create_time').where('username', '').select()
// SELECT id,username,create_time FROM `sc_teacher` WHERE `username` = ''

db.table('sc_teacher').where('username', '').limit('1,5').select()
db.table('sc_teacher').where('username', '').limit(1, 5).select()
// SELECT * FROM `sc_teacher` WHERE `username` = '' LIMIT 1,5

db.table('sc_teacher').where('username', '').group('id').select()
// SELECT * FROM `sc_teacher` WHERE `username` = '' GROUP BY id

db.table('sc_teacher').field('username').distinct(true).select()
// SELECT DISTINCT username FROM `sc_teacher`
```

### join

```js
// type JoinType = 'INNER' | 'LEFT' | 'RIGHT' | 'FULL'
db.table('sc_teacher')
	.alias('a')
	.join('sc_student b', 'a.username = b.teacher_name')
	.select()
// SELECT * FROM sc_teacher a INNER JOIN sc_student b ON a.username = b.teacher_name
```

### order / comment

```js
db.table('sc_teacher').where('username', '').order('id DESC, username ASC').select()
// SELECT * FROM `sc_teacher` WHERE `username` = '' ORDER BY `id` DESC, `username` ASC

db.table('sc_teacher').comment('Query sc_teacher').where('username', '').select()
// SELECT * FROM sc_teacher WHERE `username` = '' ##Query sc_teacher
```

### Promise API

- `select()` returns an array of rows.
- `find()` returns a single row, or `null` when nothing matches.
- `insert()` returns `{ affectedRows, insertId }`.
- `insertGetId()` returns the auto-increment id.
- `update()` / `delete()` return the number of affected rows and throw without a `WHERE` condition.
- `query()` / `exec()` run raw SQL; `exec()` uses prepared statements.

```js
await db.name('teacher').where('username', '').select()
await db.name('teacher').where('username', '').find()
await db.name('teacher').where('username', '').update({ username: 'Zhang San' })
await db.name('teacher').where('username', '').delete()
await db.name('teacher').insert([{ username: 'Li Si', create_time: new Date() }])
await db.name('teacher').insertGetId([{ username: 'Li Si', create_time: new Date() }])

await db.query('SELECT * FROM `sc_teacher` WHERE `username` = \'\'')
await db.exec('SELECT * FROM `sc_teacher` WHERE `username` = ?', [''])
```

### parse / transform

```js
db.name('teacher').where('username', '').parse()
// {
//   sql: 'SELECT * FROM `sc_teacher` WHERE `username` = ?',
//   values: ['']
// }

db.transform('SELECT * FROM sc_teacher a WHERE a.username = ?', [''])
// SELECT * FROM sc_teacher a WHERE a.username = ''
```

## Testing

```sh
npm run test
```

Example test:

```js
const config = {
	host: '127.0.0.1',
	database: 'ormtype',
	user: 'root',
	password: 'root',
	prefix: 'sc_',
}
const db = linsql.create(config)

describe('where query => table:teacher, condition:id = 1', () => {
	it('case 1:', () => {
		const data = {
			sql: 'SELECT * FROM `sc_teacher` WHERE `id` = ?',
			values: [1],
		}
		db.name('teacher').where('id', 1)
		expect(db.parse()).toEqual(data)
	})
})
```

See the [testing guide](https://xiaoqiujun.github.io/linsql/guide/testing) for the full setup.

## Upgrading to 0.2.0

Version 0.2.0 contains breaking changes. See [CHANGELOG.en.md](CHANGELOG.en.md) for the full list.

- Use `linsql.create(config)` for an independent instance, and call `db.close()` on shutdown
- `find()` returns `null` when no row matches
- `update()` / `delete()` throw without a `WHERE` condition
- Node.js 18+ and `mysql2` 3.x are required

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening an issue or pull request.

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Open a pull request

CI runs `npm test` and `npm run build` on every pull request.

## License

Distributed under the MIT License. See [LICENSE](LICENSE) for more information.

## Contact

- Repository: <https://github.com/xiaoqiujun/linsql>
- Issues: <https://github.com/xiaoqiujun/linsql/issues>
