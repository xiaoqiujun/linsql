# MySQL

MySQL is the default driver. `mysql2` is installed together with linsql, so no extra dependency is required.

## Create an instance

```ts
import linsql from 'linsql'

const db = linsql.create({
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: 'root',
  database: 'school',
  prefix: 'sc_', // name('teacher') -> sc_teacher
  connectionLimit: 10, // optional pool size
})
```

MySQL 8 uses `caching_sha2_password` by default. When connecting over a non-TLS connection, enable public key retrieval:

```ts
const db = linsql.create({
  host: 'localhost',
  user: 'root',
  password: 'root',
  database: 'school',
  allowPublicKeyRetrieval: true,
})
```

## Query example

```ts
const rows = await db.name('teacher')
  .field('id, username')
  .where('status', 1)
  .order('id DESC')
  .limit('0,10')
  .select()

// SQL: SELECT id, username FROM sc_teacher WHERE `status` = ? ORDER BY `id` DESC LIMIT 0,10
// values: [1]

const row = await db.name('teacher').where('id', 1).find()
// SQL: SELECT * FROM sc_teacher WHERE `id` = ? LIMIT 1

const id = await db.name('teacher').insertGetId({ username: '李四' })
// SQL: INSERT INTO sc_teacher (username) VALUES ?
// values: [[['李四']]]
// returns the MySQL insertId
```

## Write example

```ts
const inserted = await db.name('teacher').insert([
  { username: '李四', status: 1 },
  { username: '王五', status: 1 },
])
// SQL: INSERT INTO sc_teacher (username,status) VALUES ?
// values: [[['李四', 1], ['王五', 1]]]

const affected = await db.name('teacher').where('id', 1).update({ username: '张三' })
// SQL: UPDATE sc_teacher SET username = ? WHERE `id` = ?

await db.name('teacher').where('id', 1).delete()
// SQL: DELETE FROM sc_teacher WHERE `id` = ?
```

## Raw queries

```ts
// pool.query
const rows = await db.query('SELECT * FROM sc_teacher WHERE username = ?', ['张三'])

// pool.execute (prepared statement)
const rows2 = await db.exec('SELECT * FROM sc_teacher WHERE username = ?', ['张三'])
```

## Close

```ts
await db.close()
```
