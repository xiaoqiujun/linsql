# 基础查询

终结方法会执行 SQL、返回 Promise，并在执行后重置查询器。示例使用 MySQL 与 `prefix: 'sc_'`，展示的是驱动实际接收到的 SQL。

## `select()`

返回所有匹配的行。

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
// 返回: [{ id: 1, username: '张三' }, ...]
```

返回值是驱动的行数组（MySQL 为 mysql2 的 `RowDataPacket[]`，PostgreSQL 为对象数组）。

## `find()`

返回第一条匹配的行，无匹配结果时返回 `null`。会自动追加 `LIMIT 1`。

```ts
find<T = any>(): Promise<T | null>
```

```ts
const row = await db.name('teacher').where('id', 1).find()

// SQL: SELECT * FROM sc_teacher WHERE `id` = ? LIMIT 1
// values: [1]
// 返回: { id: 1, username: '张三' } 或 null
```

## `insert(data)`

插入一行或多行数据。

```ts
insert(data: Record<string, any> | Array<Record<string, any>>): Promise<{
  affectedRows: number
  insertId: number
}>
```

### 单行插入

```ts
const result = await db.name('teacher').insert({
  username: '李四',
  create_time: new Date('2026-01-01'),
})

// SQL: INSERT INTO sc_teacher (username,create_time) VALUES ?
// values: [[['李四', Date]]]
// 返回: { affectedRows: 1, insertId: 1 }
```

MySQL 使用 mysql2 的批量插入语法：整组数据作为一个参数传入，再由驱动展开。语句不产生自增 ID 时，`insertId` 为 `0`。

### 多行插入

```ts
const result = await db.name('teacher').insert([
  { username: '李四' },
  { username: '王五' },
])

// SQL: INSERT INTO sc_teacher (username) VALUES ?
// values: [[['李四'], ['王五']]]
// 返回: { affectedRows: 2, insertId: 1 }
```

每一行的字段必须完全一致且顺序相同，否则会抛出 `insert rows must have the same fields`。空对象或空数组会抛出 `insert data cannot be empty`。

## `insertGetId(data, primaryKey?)`

插入一行并返回生成的主键。`primaryKey` 默认为 `id`。

```ts
insertGetId(data: Record<string, any> | Array<Record<string, any>>, primaryKey?: string): Promise<number>
```

```ts
const id = await db.name('teacher').insertGetId({ username: '李四' })

// MySQL SQL: INSERT INTO sc_teacher (username) VALUES ?
// values: [[['李四']]]
// 返回: 1
```

PostgreSQL 通过 `RETURNING` 获取主键：

```ts
const id = await db.name('teacher').insertGetId({ username: '李四' })

// PostgreSQL SQL: INSERT INTO sc_teacher (username) VALUES ($1) RETURNING "id"
// values: ['李四']
// 返回: 1
```

传入数组时，只会插入第一行。

## `update(data)`

更新匹配的行并返回受影响的行数。必须提供 `WHERE` 条件。

```ts
update(data: Record<string, any>): Promise<number>
```

```ts
const affected = await db.name('teacher').where('id', 1).update({ username: '张三' })

// SQL: UPDATE sc_teacher SET username = ? WHERE `id` = ?
// values: ['张三', 1]
// 返回: 1
```

多个字段会按对象键顺序追加：

```ts
await db.name('teacher').where('id', 1).update({ username: '张三', status: 1 })

// SQL: UPDATE sc_teacher SET username = ?,status = ? WHERE `id` = ?
// values: ['张三', 1, 1]
```

PostgreSQL 下 `SET` 的字段会加双引号：

```ts
// SQL: UPDATE sc_teacher SET "username" = $1 WHERE "id" = $2
// values: ['张三', 1]
```

缺少条件时直接抛错：

```ts
await db.name('teacher').update({ username: '张三' })
// Error: UPDATE requires a WHERE condition
```

## `delete()`

删除匹配的行并返回受影响的行数。必须提供 `WHERE` 条件。

```ts
delete(): Promise<number>
```

```ts
const affected = await db.name('teacher').where('id', 1).delete()

// SQL: DELETE FROM sc_teacher WHERE `id` = ?
// values: [1]
// 返回: 1
```

```ts
await db.name('teacher').delete()
// Error: DELETE requires a WHERE condition
```

## `query(sql, values?)`

执行原生 SQL。MySQL 下使用 `pool.query`，PostgreSQL 下同样使用 `pool.query`。

```ts
query<T>(sql: string, values?: any[]): Promise<T>
```

```ts
const rows = await db.query('SELECT * FROM sc_teacher WHERE username = ?', ['张三'])
// 返回驱动的行数组

const result = await db.query('UPDATE sc_teacher SET status = ? WHERE id = ?', [1, 1])
// MySQL 返回 OkPacket: { affectedRows: 1, ... }
```

## `exec(sql, values?)`

执行预编译语句。MySQL 下使用 `pool.execute`；PostgreSQL 下 `query()` 与 `exec()` 都调用 `pool.query`。

```ts
exec<T>(sql: string, values?: any[]): Promise<T>
```

```ts
const rows = await db.exec('SELECT * FROM sc_teacher WHERE username = ?', ['张三'])
// 返回驱动的行数组
```

需要 MySQL 服务端预编译语句时，优先使用 `exec()` 而不是 `query()`。

## 完整示例

将关联、条件、排序与分页组合到一次查询中：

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

注意：`order()` 中的点号字段会按段加引号（`` `a`.`id` ``），而 `where()` 中的点号字段会原样输出（`a.status`）。
