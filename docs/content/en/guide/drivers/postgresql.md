# PostgreSQL

Install both linsql and the PostgreSQL driver:

```sh
npm install --save linsql pg
```

## Create an instance

```ts
import linsql from 'linsql'

const db = linsql.create({
  driver: 'postgres',
  host: 'localhost',
  port: 5432,
  user: 'postgres',
  password: 'postgres',
  database: 'school',
  prefix: 'sc_',
})
```

Additional pool options: `max`, `idleTimeoutMillis`, `connectionTimeoutMillis`, `ssl`, `applicationName`, and `schema`. The `schema` option sets `search_path` for the connection pool.

## Query example

```ts
const rows = await db.name('teacher')
  .field('id, username')
  .where('status', 1)
  .order('id DESC')
  .limit('0,10')
  .select()

// SQL: SELECT id, username FROM sc_teacher WHERE "status" = $1 ORDER BY "id" DESC LIMIT 10 OFFSET 0
// values: [1]

const row = await db.name('teacher').where('id', 1).find()
// SQL: SELECT * FROM sc_teacher WHERE "id" = $1 LIMIT 1

const id = await db.name('teacher').insertGetId({ username: '李四' })
// SQL: INSERT INTO sc_teacher (username) VALUES ($1) RETURNING "id"
// values: ['李四']
// returns the returned primary key, or 0 when no row is returned
```

## Write example

```ts
const inserted = await db.name('teacher').insert([
  { username: '李四', status: 1 },
  { username: '王五', status: 1 },
])
// SQL: INSERT INTO sc_teacher (username,status) VALUES ($1,$2),($3,$4)
// values: ['李四', 1, '王五', 1]

const affected = await db.name('teacher').where('id', 1).update({ username: '张三' })
// SQL: UPDATE sc_teacher SET "username" = $1 WHERE "id" = $2

await db.name('teacher').where('id', 1).delete()
// SQL: DELETE FROM sc_teacher WHERE "id" = $1
```

## Identifier case

`field()` is passed through as-is. PostgreSQL folds unquoted identifiers to lowercase, so quote CamelCase names yourself:

```ts
db.name('teacher').field('"createTime"').select()
```

## Raw queries

```ts
// Both query() and exec() use the pg pool query API
const rows = await db.query('SELECT * FROM sc_teacher WHERE id = $1', [1])
const rows2 = await db.exec('SELECT * FROM sc_teacher WHERE id = $1', [1])
```

## Close

```ts
await db.close()
```
