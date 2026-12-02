# 框架接入

linsql 与框架无关。每个进程只创建一个实例、复用连接池，并在退出时关闭。不要在每次请求中调用 `linsql.create()`。

- SQL 驱动（`mysql`、`postgres`）返回带链式查询 API 的 `LinSQL` 实例。
- MongoDB 返回带 `collection()` 与 `native()` 的 `MongoDatabase` 实例。

## Express

把实例挂到 `app.locals`，在路由中复用：

```ts
import express from 'express'
import linsql, { type LinSQL } from 'linsql'

declare global {
  namespace Express {
    interface Locals {
      db: LinSQL
    }
  }
}

const db = linsql.create({
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: 'root',
  database: 'school',
  prefix: 'sc_',
})

const app = express()
app.locals.db = db

app.get('/teachers', async (req, res, next) => {
  try {
    const rows = await app.locals.db
      .name('teacher')
      .where('status', 1)
      .order('id DESC')
      .limit(20)
      .select()
    res.json(rows)
  } catch (error) {
    next(error)
  }
})
```

## Koa

把实例挂到 `app.context`：

```ts
import Koa from 'koa'
import linsql, { type LinSQL } from 'linsql'

declare module 'koa' {
  interface DefaultContext {
    db: LinSQL
  }
}

const db = linsql.create({
  host: 'localhost',
  user: 'root',
  password: 'root',
  database: 'school',
  prefix: 'sc_',
})

const app = new Koa()
app.context.db = db

app.use(async (ctx) => {
  ctx.body = await ctx.db.name('teacher').where('status', 1).select()
})
```

## Fastify

用插件封装实例，并在 `onClose` 中关闭连接池：

```ts
import Fastify from 'fastify'
import fp from 'fastify-plugin'
import linsql, { type LinSQL, type SqlConnectionOptions } from 'linsql'

declare module 'fastify' {
  interface FastifyInstance {
    db: LinSQL
  }
}

export const databasePlugin = fp(async (app, options: { config: SqlConnectionOptions }) => {
  const db = linsql.create(options.config)
  app.decorate('db', db)
  app.addHook('onClose', async () => {
    await db.close()
  })
})

const app = Fastify()

await app.register(databasePlugin, {
  config: {
    host: 'localhost',
    user: 'root',
    password: 'root',
    database: 'school',
    prefix: 'sc_',
  },
})

app.get('/teachers', async () => {
  return app.db.name('teacher').where('status', 1).select()
})
```

## NestJS

创建全局动态模块，提供实例并在应用关闭时释放：

```ts
// database.module.ts
import {
  DynamicModule,
  Global,
  Inject,
  Injectable,
  Module,
  OnApplicationShutdown,
} from '@nestjs/common'
import linsql, { type LinSQL, type SqlConnectionOptions } from 'linsql'

export const DB = Symbol('LIN_SQL')

@Injectable()
class DatabaseLifecycle implements OnApplicationShutdown {
  constructor(@Inject(DB) private readonly db: LinSQL) {}

  async onApplicationShutdown() {
    await this.db.close()
  }
}

@Global()
@Module({})
export class DatabaseModule {
  static forRoot(config: SqlConnectionOptions): DynamicModule {
    return {
      module: DatabaseModule,
      providers: [
        { provide: DB, useValue: linsql.create(config) },
        DatabaseLifecycle,
      ],
      exports: [DB],
    }
  }
}
```

注册一次，并在服务中注入实例：

```ts
// app.module.ts
@Module({
  imports: [
    DatabaseModule.forRoot({
      host: 'localhost',
      user: 'root',
      password: 'root',
      database: 'school',
      prefix: 'sc_',
    }),
  ],
  providers: [TeacherService],
})
export class AppModule {}

// teacher.service.ts
@Injectable()
export class TeacherService {
  constructor(@Inject(DB) private readonly db: LinSQL) {}

  findAll() {
    return this.db.name('teacher').where('status', 1).select()
  }
}
```

开启关闭钩子，确保 `onApplicationShutdown` 被执行：

```ts
// main.ts
const app = await NestFactory.create(AppModule)
app.enableShutdownHooks()
await app.listen(3000)
```

## 优雅关闭

所有驱动都提供 `close()`，进程退出时关闭一次连接池：

```ts
const shutdown = async () => {
  await db.close()
  process.exit(0)
}

process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
```

Fastify 的 `onClose` 与 NestJS 的 `OnApplicationShutdown` + `enableShutdownHooks` 可以自动完成这一步。

## Serverless 与边缘运行时

- 把实例放在模块作用域，让热启动的调用复用连接池。
- 不要在每次调用中创建实例。
- PostgreSQL 的 Serverless 部署通常需要 PgBouncer、Neon、Supabase 等连接池代理。
- 没有 TCP 能力的边缘运行时（例如 Cloudflare Workers）无法直接使用 `mysql2`/`pg` 连接池，需要改用基于 HTTP 的数据库驱动。
