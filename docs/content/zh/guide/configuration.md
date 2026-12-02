# 配置

配置对象会传给 `linsql.create()`，具体字段取决于所使用的驱动。

## MySQL（默认）

```ts
import linsql from 'linsql'

const db = linsql.create({
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: 'root',
  database: 'school',
  prefix: 'sc_',
})
```

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `host` | 数据库主机名 | `string` | 必填 |
| `port` | 连接端口 | `number` | `3306` |
| `user` | MySQL 用户 | `string` | 必填 |
| `password` | MySQL 用户密码 | `string` | 必填 |
| `database` | 数据库名称 | `string` | 必填 |
| `prefix` | `name()` 使用的表前缀 | `string` | `''` |
| `charset` | 连接字符集 | `string` | mysql2 默认值 |
| `connectTimeout` | 初次连接超时时间（毫秒） | `number` | `10000` |
| `allowPublicKeyRetrieval` | 非 TLS 连接下允许获取 `caching_sha2_password` 公钥 | `boolean` | `false` |

其他 [mysql2 连接参数](https://sidorares.github.io/node-mysql2/docs) 会原样透传，例如 `timezone`、`dateStrings`、`multipleStatements`、`ssl` 和 `debug`。

### 连接池

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `waitForConnections` | 连接池已满时是否排队等待 | `boolean` | `true` |
| `connectionLimit` | 最大连接数 | `number` | `10` |
| `queueLimit` | 最大排队请求数 | `number` | `0`（不限制） |

## PostgreSQL

```ts
const db = linsql.create({
  driver: 'postgres',
  host: 'localhost',
  port: 5432,
  user: 'root',
  password: 'root',
  database: 'school',
})
```

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `driver` | 驱动名称 | `'postgres'` | 必填 |
| `host` | 数据库主机名 | `string` | 必填 |
| `port` | 连接端口 | `number` | `5432` |
| `user` | PostgreSQL 用户 | `string` | 必填 |
| `password` | PostgreSQL 用户密码 | `string` | 必填 |
| `database` | 数据库名称 | `string` | 必填 |
| `prefix` | `name()` 使用的表前缀 | `string` | `''` |
| `ssl` | SSL 配置 | `boolean \| object` | `false` |
| `max` | 连接池最大连接数 | `number` | `10` |
| `idleTimeoutMillis` | 空闲连接超时时间（毫秒） | `number` | `10000` |
| `connectionTimeoutMillis` | 连接超时时间（毫秒） | `number` | `0` |
| `applicationName` | 上报给 PostgreSQL 的应用名称 | `string` | — |
| `schema` | `search_path` 模式 | `string` | — |

## MongoDB

```ts
const db = linsql.create({
  driver: 'mongo',
  uri: 'mongodb://root:root@localhost:27017/school?authSource=admin',
  database: 'school',
})
```

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `driver` | 驱动名称 | `'mongo'` | 必填 |
| `uri` | 完整连接串，优先级高于分离字段 | `string` | — |
| `host` | 数据库主机名 | `string` | `127.0.0.1` |
| `port` | 连接端口 | `number` | `27017` |
| `user` | MongoDB 用户 | `string` | — |
| `password` | MongoDB 用户密码 | `string` | — |
| `database` | 数据库名称 | `string` | 必填 |
| `authSource` | 认证数据库 | `string` | `admin` |
| `options` | 透传给 `MongoClient` 的额外参数 | `object` | — |
