# Framework Integration

linsql is framework-agnostic. Create one instance per process, reuse its connection pool, and close it during shutdown. Do not call `linsql.create()` per request.

- SQL drivers (`mysql`, `postgres`) return a `LinSQL` instance with the chainable query API.
- MongoDB returns a `MongoDatabase` instance with `collection()` and `native()`.

## Express

Mount the instance on `app.locals` and reuse it in routes:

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

Mount the instance on `app.context`:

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

Wrap the instance in a plugin so `onClose` closes the pool:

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

Create a global dynamic module that provides the instance and closes it during application shutdown:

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

Register it once and inject the instance into services:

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

Enable shutdown hooks so `onApplicationShutdown` runs:

```ts
// main.ts
const app = await NestFactory.create(AppModule)
app.enableShutdownHooks()
await app.listen(3000)
```

## Graceful shutdown

Every driver exposes `close()`. Close the pool once when the process stops:

```ts
const shutdown = async () => {
  await db.close()
  process.exit(0)
}

process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
```

Fastify (`onClose`) and NestJS (`OnApplicationShutdown` + `enableShutdownHooks`) can manage this for you.

## Serverless and edge runtimes

- Keep the instance in module scope so warm invocations reuse the pool.
- Never create an instance per invocation.
- PostgreSQL serverless deployments usually need a pooler such as PgBouncer, Neon, or Supabase.
- Edge runtimes without TCP sockets (for example Cloudflare Workers) cannot use `mysql2`/`pg` pools directly; they need an HTTP-based database driver instead.
