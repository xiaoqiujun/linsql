# MongoDB

需要同时安装 linsql 与原生驱动：

```sh
npm install --save linsql mongodb
```

MongoDB 仅提供原生驱动能力，不支持链式 SQL API（`name()`、`select()` 等），请使用 `collection()` 与 `native()`。

## 使用连接串创建

```ts
import linsql from 'linsql'

const db = linsql.create({
  driver: 'mongo',
  uri: 'mongodb://root:root@localhost:27017/school?authSource=admin',
})
```

`uri` 的优先级高于所有分离的连接字段。

## 使用分离字段创建

```ts
const db = linsql.create({
  driver: 'mongo',
  host: 'localhost',
  port: 27017,
  user: 'root',
  password: 'root',
  database: 'school',
  authSource: 'admin',
  options: { maxPoolSize: 10 },
})
```

`database` 为必填项。提供 `user` 时，`authSource` 默认使用 `admin`。

## 使用集合

```ts
const users = await db.collection('users')

await users.insertMany([
  { name: 'lin', status: 1 },
  { name: 'zhang', status: 1 },
])

const list = await users.find({ status: 1 }).sort({ _id: -1 }).limit(10).toArray()

await users.updateOne({ name: 'lin' }, { $set: { status: 0 } })
await users.deleteOne({ name: 'zhang' })
```

`collection()` 返回 MongoDB 原生的 `Collection` 对象。

## 访问原生 Db

```ts
const native = await db.native()
const stats = await native.command({ ping: 1 })
```

## 关闭连接

```ts
await db.close()
```

尚未建立连接时，`close()` 为空操作。
