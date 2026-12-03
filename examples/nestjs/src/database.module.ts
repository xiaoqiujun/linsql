import { DynamicModule, Global, Inject, Injectable, Module, OnApplicationShutdown } from '@nestjs/common'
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
			providers: [{ provide: DB, useValue: linsql.create(config) }, DatabaseLifecycle],
			exports: [DB],
		}
	}
}
