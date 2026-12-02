# MongoDB

Install both linsql and the native driver:

```sh
npm install --save linsql mongodb
```

MongoDB exposes the native driver only. The chainable SQL API (`name()`, `select()`, and so on) is not available; use `collection()` and `native()` instead.

## Create with a connection string

```ts
import linsql from 'linsql'

const db = linsql.create({
  driver: 'mongo',
  uri: 'mongodb://root:root@localhost:27017/school?authSource=admin',
})
```

`uri` takes precedence over all separate connection fields.

## Create with separate fields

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

`database` is required. When `user` is provided, `authSource` defaults to `admin`.

## Use a collection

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

`collection()` returns a native MongoDB `Collection`.

## Access the native Db

```ts
const native = await db.native()
const stats = await native.command({ ping: 1 })
```

## Close

```ts
await db.close()
```

`close()` is a no-op when no connection has been opened yet.
