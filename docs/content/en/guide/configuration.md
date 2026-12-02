# Configuration

The configuration object is passed to `linsql.create()`. Its shape depends on the selected driver.

## MySQL (default)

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

| Option | Description | Type | Default |
| --- | --- | --- | --- |
| `host` | Database hostname | `string` | Required |
| `port` | Port to connect to | `number` | `3306` |
| `user` | MySQL user | `string` | Required |
| `password` | Password of the MySQL user | `string` | Required |
| `database` | Database name | `string` | Required |
| `prefix` | Table prefix used by `name()` | `string` | `''` |
| `charset` | Connection charset | `string` | mysql2 default |
| `connectTimeout` | Initial connection timeout in milliseconds | `number` | `10000` |
| `allowPublicKeyRetrieval` | Allow public key retrieval for `caching_sha2_password` over non-TLS connections | `boolean` | `false` |

Other [mysql2 connection options](https://sidorares.github.io/node-mysql2/docs) are passed through, such as `timezone`, `dateStrings`, `multipleStatements`, `ssl`, and `debug`.

### Connection pool

| Option | Description | Type | Default |
| --- | --- | --- | --- |
| `waitForConnections` | Queue requests when the pool is full | `boolean` | `true` |
| `connectionLimit` | Maximum number of connections | `number` | `10` |
| `queueLimit` | Maximum number of queued requests | `number` | `0` (unlimited) |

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

| Option | Description | Type | Default |
| --- | --- | --- | --- |
| `driver` | Driver name | `'postgres'` | Required |
| `host` | Database hostname | `string` | Required |
| `port` | Port to connect to | `number` | `5432` |
| `user` | PostgreSQL user | `string` | Required |
| `password` | Password of the PostgreSQL user | `string` | Required |
| `database` | Database name | `string` | Required |
| `prefix` | Table prefix used by `name()` | `string` | `''` |
| `ssl` | SSL options | `boolean \| object` | `false` |
| `max` | Maximum number of pool connections | `number` | `10` |
| `idleTimeoutMillis` | Idle timeout in milliseconds | `number` | `10000` |
| `connectionTimeoutMillis` | Connection timeout in milliseconds | `number` | `0` |
| `applicationName` | Application name reported to PostgreSQL | `string` | — |
| `schema` | `search_path` schema | `string` | — |

## MongoDB

```ts
const db = linsql.create({
  driver: 'mongo',
  uri: 'mongodb://root:root@localhost:27017/school?authSource=admin',
  database: 'school',
})
```

| Option | Description | Type | Default |
| --- | --- | --- | --- |
| `driver` | Driver name | `'mongo'` | Required |
| `uri` | Full connection string; takes precedence over separate fields | `string` | — |
| `host` | Database hostname | `string` | `127.0.0.1` |
| `port` | Port to connect to | `number` | `27017` |
| `user` | MongoDB user | `string` | — |
| `password` | Password of the MongoDB user | `string` | — |
| `database` | Database name | `string` | Required |
| `authSource` | Authentication database | `string` | `admin` |
| `options` | Extra options passed to `MongoClient` | `object` | — |
