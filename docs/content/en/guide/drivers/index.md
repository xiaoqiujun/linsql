# Drivers

linsql ships with three drivers. The driver is selected with the `driver` option; omit it to use MySQL.

| Driver | `driver` value | Extra dependency | Chainable SQL API | Native client |
| --- | --- | --- | --- | --- |
| MySQL | omitted or `'mysql'` | `mysql2` (installed with linsql) | Yes | mysql2 pool |
| PostgreSQL | `'postgres'` | `pg` | Yes | pg `Pool` |
| MongoDB | `'mongo'` | `mongodb` | No | MongoDB `Db` / `Collection` |

## Install

```sh
npm install --save linsql
npm install pg        # PostgreSQL
npm install mongodb   # MongoDB
```

## Create an instance

```ts
import linsql from 'linsql'

// MySQL (default)
const mysql = linsql.create({
  host: 'localhost',
  user: 'root',
  password: 'root',
  database: 'school',
})

// PostgreSQL
const postgres = linsql.create({
  driver: 'postgres',
  host: 'localhost',
  port: 5432,
  user: 'postgres',
  password: 'postgres',
  database: 'school',
})

// MongoDB
const mongo = linsql.create({
  driver: 'mongo',
  uri: 'mongodb://root:root@localhost:27017/school?authSource=admin',
})
```

## Shared lifecycle

All drivers expose `close()`. Call it when your application shuts down:

```ts
await Promise.all([mysql.close(), postgres.close(), mongo.close()])
```

MySQL and PostgreSQL also share the chainable query API: `name/table/field/where/whereOr/alias/limit/group/distinct/join/order/comment/select/find/insert/insertGetId/update/delete/query/exec`.

## Driver pages

- [MySQL](/guide/drivers/mysql)
- [PostgreSQL](/guide/drivers/postgresql)
- [MongoDB](/guide/drivers/mongodb)

Every configuration option is listed in [Configuration](/guide/configuration).
