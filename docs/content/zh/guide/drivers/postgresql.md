# PostgreSQL

需要同时安装 linsql 与 PostgreSQL 驱动：

```sh
npm install --save linsql pg
```

## 创建实例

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

额外的连接池参数：`max`、`idleTimeoutMillis`、`connectionTimeoutMillis`、`ssl`、`applicationName`、`schema`。`schema` 会为连接池设置 `search_path`。

## 查询示例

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
// 返回 RETURNING 的主键；没有返回行时返回 0
```

## 写入示例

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

## 标识符大小写

`field()` 会原样输出。PostgreSQL 会将未加引号的标识符折叠为小写，需要保留 CamelCase 时请自行加双引号：

```ts
db.name('teacher').field('"createTime"').select()
```

## 原生查询

```ts
// query() 与 exec() 都使用 pg 连接池的查询接口
const rows = await db.query('SELECT * FROM sc_teacher WHERE id = $1', [1])
const rows2 = await db.exec('SELECT * FROM sc_teacher WHERE id = $1', [1])
```

## 关闭连接

```ts
await db.close()
```
