# 驱动

linsql 内置三种驱动，通过 `driver` 选项选择；不传该选项时默认使用 MySQL。

| 驱动 | `driver` 取值 | 额外依赖 | 链式 SQL API | 原生客户端 |
| --- | --- | --- | --- | --- |
| MySQL | 省略或 `'mysql'` | `mysql2`（随 linsql 安装） | 支持 | mysql2 连接池 |
| PostgreSQL | `'postgres'` | `pg` | 支持 | pg `Pool` |
| MongoDB | `'mongo'` | `mongodb` | 不支持 | MongoDB `Db` / `Collection` |

## 安装

```sh
npm install --save linsql
npm install pg        # PostgreSQL
npm install mongodb   # MongoDB
```

## 创建实例

```ts
import linsql from 'linsql'

// MySQL（默认）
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

## 统一生命周期

所有驱动都提供 `close()`，在应用退出时调用：

```ts
await Promise.all([mysql.close(), postgres.close(), mongo.close()])
```

MySQL 与 PostgreSQL 共享同一套链式查询 API：`name/table/field/where/whereOr/alias/limit/group/distinct/join/order/comment/select/find/insert/insertGetId/update/delete/query/exec`。

## 驱动页面

- [MySQL](/zh/guide/drivers/mysql)
- [PostgreSQL](/zh/guide/drivers/postgresql)
- [MongoDB](/zh/guide/drivers/mongodb)

完整配置项见 [配置](/zh/guide/configuration)。
