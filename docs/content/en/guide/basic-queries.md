# Basic Queries

Terminal methods execute SQL, return a Promise, and reset the builder afterwards. The examples assume MySQL with `prefix: 'sc_'`; the SQL shown is what the driver receives.

## `select()`

Return all matching rows.

```ts
select<T = any>(): Promise<T[]>
```

```ts
const rows = await db.name('teacher')
  .field('id, username')
  .where('status', 1)
  .order('id DESC')
  .limit(10)
  .select()

// SQL: SELECT id, username FROM sc_teacher WHERE `status` = ? ORDER BY `id` DESC LIMIT 10
// values: [1]
// returns: [{ id: 1, username: '张三' }, ...]
```

The resolved value is the driver's row array (mysql2 `RowDataPacket[]` or an array of objects on PostgreSQL).

## `find()`

Return the first matching row, or `null` when nothing matches. `LIMIT 1` is added automatically.

```ts
find<T = any>(): Promise<T | null>
```

```ts
const row = await db.name('teacher').where('id', 1).find()

// SQL: SELECT * FROM sc_teacher WHERE `id` = ? LIMIT 1
// values: [1]
// returns: { id: 1, username: '张三' } or null
```

## `insert(data)`

Insert one row or an array of rows.

```ts
insert(data: Record<string, any> | Array<Record<string, any>>): Promise<{
  affectedRows: number
  insertId: number
}>
```

### Single row

```ts
const result = await db.name('teacher').insert({
  username: '李四',
  create_time: new Date('2026-01-01'),
})

// SQL: INSERT INTO sc_teacher (username,create_time) VALUES ?
// values: [[['李四', Date]]]
// returns: { affectedRows: 1, insertId: 1 }
```

MySQL uses mysql2's bulk insert syntax: the whole set of rows is passed as one parameter and expanded by the driver. `insertId` is `0` when the statement does not produce one.

### Multiple rows

```ts
const result = await db.name('teacher').insert([
  { username: '李四' },
  { username: '王五' },
])

// SQL: INSERT INTO sc_teacher (username) VALUES ?
// values: [[['李四'], ['王五']]]
// returns: { affectedRows: 2, insertId: 1 }
```

Every row must have the same fields in the same order, otherwise `insert rows must have the same fields` is thrown. An empty object or empty array throws `insert data cannot be empty`.

## `insertGetId(data, primaryKey?)`

Insert a row and return the generated primary key. `primaryKey` defaults to `id`.

```ts
insertGetId(data: Record<string, any> | Array<Record<string, any>>, primaryKey?: string): Promise<number>
```

```ts
const id = await db.name('teacher').insertGetId({ username: '李四' })

// MySQL SQL: INSERT INTO sc_teacher (username) VALUES ?
// values: [[['李四']]]
// returns: 1
```

On PostgreSQL the dialect uses `RETURNING`:

```ts
const id = await db.name('teacher').insertGetId({ username: '李四' })

// PostgreSQL SQL: INSERT INTO sc_teacher (username) VALUES ($1) RETURNING "id"
// values: ['李四']
// returns: 1
```

When an array is passed, only the first row is inserted.

## `update(data)`

Update matching rows and return the number of affected rows. A `WHERE` condition is required.

```ts
update(data: Record<string, any>): Promise<number>
```

```ts
const affected = await db.name('teacher').where('id', 1).update({ username: '张三' })

// SQL: UPDATE sc_teacher SET username = ? WHERE `id` = ?
// values: ['张三', 1]
// returns: 1
```

Multiple fields are appended in object key order:

```ts
await db.name('teacher').where('id', 1).update({ username: '张三', status: 1 })

// SQL: UPDATE sc_teacher SET username = ?,status = ? WHERE `id` = ?
// values: ['张三', 1, 1]
```

On PostgreSQL, `SET` columns are quoted:

```ts
// SQL: UPDATE sc_teacher SET "username" = $1 WHERE "id" = $2
// values: ['张三', 1]
```

Without a condition it throws:

```ts
await db.name('teacher').update({ username: '张三' })
// Error: UPDATE requires a WHERE condition
```

## `delete()`

Delete matching rows and return the number of affected rows. A `WHERE` condition is required.

```ts
delete(): Promise<number>
```

```ts
const affected = await db.name('teacher').where('id', 1).delete()

// SQL: DELETE FROM sc_teacher WHERE `id` = ?
// values: [1]
// returns: 1
```

```ts
await db.name('teacher').delete()
// Error: DELETE requires a WHERE condition
```

## `query(sql, values?)`

Run a raw SQL statement. On MySQL this uses `pool.query`; on PostgreSQL it uses `pool.query`.

```ts
query<T>(sql: string, values?: any[]): Promise<T>
```

```ts
const rows = await db.query('SELECT * FROM sc_teacher WHERE username = ?', ['张三'])
// returns the driver's row array

const result = await db.query('UPDATE sc_teacher SET status = ? WHERE id = ?', [1, 1])
// MySQL returns an OkPacket: { affectedRows: 1, ... }
```

## `exec(sql, values?)`

Run a prepared statement. On MySQL this uses `pool.execute`; on PostgreSQL both `query()` and `exec()` call `pool.query`.

```ts
exec<T>(sql: string, values?: any[]): Promise<T>
```

```ts
const rows = await db.exec('SELECT * FROM sc_teacher WHERE username = ?', ['张三'])
// returns the driver's row array
```

Prefer `exec()` over `query()` when you want MySQL server-side prepared statements.

## Complete example

Combine joins, conditions, ordering, and pagination in one query:

```ts
const rows = await db.name('teacher a')
  .join('sc_student b', 'a.id = b.teacher_id', 'LEFT')
  .field('a.id, a.username, b.score')
  .where('a.status', 1)
  .where('b.score', '>=', 60)
  .order('a.id DESC')
  .limit(0, 10)
  .select()

// SQL: SELECT a.id, a.username, b.score FROM sc_teacher AS a
//      LEFT JOIN sc_student b ON a.id = b.teacher_id
//      WHERE a.status = ? AND b.score >= ?
//      ORDER BY `a`.`id` DESC LIMIT 0,10
// values: [1, 60]
```

Notice that dotted fields in `order()` are quoted per segment (`` `a`.`id` ``), while dotted fields in `where()` are emitted as written (`a.status`).
