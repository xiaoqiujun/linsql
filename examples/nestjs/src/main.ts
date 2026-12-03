import 'reflect-metadata'
import 'dotenv/config'
import { join } from 'path'
import { NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { AppModule } from './app.module'

async function bootstrap() {
	const app = await NestFactory.create<NestExpressApplication>(AppModule)
	app.enableShutdownHooks()
	app.setBaseViewsDir(join(__dirname, '..', 'views'))
	app.setViewEngine('ejs')

	const port = Number(process.env.PORT ?? 3004)
	await app.listen(port)
	console.log(`NestJS example listening on http://127.0.0.1:${port}`)
}

void bootstrap()
