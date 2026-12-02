# MySQL

MySQL 是默认驱动。`mysql2` 随 linsql 一起安装，无需额外依赖。

## 创建实例

```ts
import linsql from 'linsql'

const db = linsql.create({
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: 'root',
  database: 'school',
  prefix: 'sc_', // name('teacher') -> sc_teacher
  connectionLimit: 10, // 可选，连接池大小
})
```

MySQL 8 默认使用 `caching_sha2_password`。通过非 TLS 连接时，需要开启公钥获取：

```ts
const db = linsql.create({
  host: 'localhost',
  user: 'root',
  password: 'root',
  database: 'school',
  allowPublicKeyRetrieval: true,
})
```

## 查询示例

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
// 返回 MySQL 的 insertId
```

## 写入示例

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

## 原生查询

```ts
// pool.query
const rows = await db.query('SELECT * FROM sc_teacher WHERE username = ?', ['张三'])

// pool.execute（预编译语句）
const rows2 = await db.exec('SELECT * FROM sc_teacher WHERE username = ?', ['张三'])
```

## 关闭连接

```ts
await db.close()
```
