import { Module } from '@nestjs/common'
import type { SqlConnectionOptions } from 'linsql'
import { DatabaseModule } from './database.module'
import { HomeController } from './home.controller'
import { QueriesController } from './queries.controller'
import { QueriesService } from './queries.service'
import { ResourceController } from './resource.controller'
import { ResourceService } from './resource.service'

const config: SqlConnectionOptions = {
	host: process.env.DB_HOST ?? '127.0.0.1',
	port: Number(process.env.DB_PORT ?? 3306),
	user: process.env.DB_USER ?? 'root',
	password: process.env.DB_PASSWORD ?? '',
	database: process.env.DB_NAME ?? 'linsql_demo',
	prefix: process.env.DB_PREFIX ?? 'sc_',
}

// 注意控制器注册顺序：/queries/* 必须排在通用 :resource 路由之前
@Module({
	imports: [DatabaseModule.forRoot(config)],
	controllers: [HomeController, QueriesController, ResourceController],
	providers: [QueriesService, ResourceService],
})
export class AppModule {}
