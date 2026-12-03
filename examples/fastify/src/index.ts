import 'dotenv/config'
import path from 'path'
import formbody from '@fastify/formbody'
import view from '@fastify/view'
import Fastify from 'fastify'
import fp from 'fastify-plugin'
import ejs from 'ejs'
import linsql, { type LinSQL, type SqlConnectionOptions } from 'linsql'
import {
	defaultValues,
	deleteCode,
	fieldLabel,
	findCode,
	insertCode,
	listCode,
	parseForm,
	parseId,
	resources,
	toDetailCells,
	toTableRows,
	updateCode,
} from './resources'

declare module 'fastify' {
	interface FastifyInstance {
		db: LinSQL
	}
}

// 数据库插件：实例只创建一次，应用关闭时释放连接池
const databasePlugin = fp<{ config: SqlConnectionOptions }>(async (app, options) => {
	const db = linsql.create(options.config)
	app.decorate('db', db)
	app.addHook('onClose', async () => {
		await db.close()
	})
})

const config: SqlConnectionOptions = {
	host: process.env.DB_HOST ?? '127.0.0.1',
	port: Number(process.env.DB_PORT ?? 3306),
	user: process.env.DB_USER ?? 'root',
	password: process.env.DB_PASSWORD ?? '',
	database: process.env.DB_NAME ?? 'linsql_demo',
	prefix: process.env.DB_PREFIX ?? 'sc_',
}

const complexCode = `db.name('teacher a')
	.join('student b', 'a.id = b.teacher_id', 'LEFT')
	.join('class c', 'c.id = a.class_id')
	.field('a.id, a.username, b.username AS student_name, b.score, c.name AS class_name')
	.where('a.status', 1)
	.where('b.score', 'between', [60, 100])
	.where({ 'a.username': [['like', '%张%'], 'or', ['like', '%李%']] })
	.order('b.score DESC, a.id ASC')
	.limit('0,10')
	.select()`

const statsCode = `db.name('student a')
	.join('class b', 'b.id = a.class_id')
	.field(
		'a.class_id, b.name AS class_name, COUNT(*) AS total, ROUND(AVG(a.score), 2) AS avg_score, MAX(a.score) AS max_score',
	)
	.where('a.score', '>=', 60)
	.group('a.class_id, b.name')
	.order('avg_score DESC')
	.limit(10)
	.select()`

interface IdParams {
	id: string
}

type FormBody = Record<string, string | undefined>

async function main() {
	const app = Fastify({ logger: true })
	await app.register(view, { engine: { ejs }, root: path.join(__dirname, '../views') })
	await app.register(formbody)
	await app.register(databasePlugin, { config })

	app.get('/', async (_request, reply) => {
		return reply.view('home.ejs', { resources })
	})

	// 多表关联：join + between + 同字段 OR 条件
	app.get('/queries/complex', async (_request, reply) => {
		const query = app.db
			.name('teacher a')
			.join('student b', 'a.id = b.teacher_id', 'LEFT')
			.join('class c', 'c.id = a.class_id')
			.field('a.id, a.username, b.username AS student_name, b.score, c.name AS class_name')
			.where('a.status', 1)
			.where('b.score', 'between', [60, 100])
			.where({ 'a.username': [['like', '%张%'], 'or', ['like', '%李%']] })
			.order('b.score DESC, a.id ASC')
			.limit('0,10')
		const preview = query.parse()
		const rows = await query.select()
		return reply.view('complex.ejs', { rows, code: complexCode, preview })
	})

	// 分组聚合：join + COUNT/AVG/MAX + group + order
	app.get('/queries/stats', async (_request, reply) => {
		const query = app.db
			.name('student a')
			.join('class b', 'b.id = a.class_id')
			.field(
				'a.class_id, b.name AS class_name, COUNT(*) AS total, ROUND(AVG(a.score), 2) AS avg_score, MAX(a.score) AS max_score',
			)
			.where('a.score', '>=', 60)
			.group('a.class_id, b.name')
			.order('avg_score DESC')
			.limit(10)
		const preview = query.parse()
		const rows = await query.select()
		return reply.view('stats.ejs', { rows, code: statsCode, preview })
	})

	// 配置驱动的通用增删改查：每个资源注册同一组路由
	for (const resource of resources) {
		const base = `/${resource.key}`

		app.get(base, async (_request, reply) => {
			const query = app.db
				.name(resource.table)
				.field(resource.listFields.join(', '))
				.order(resource.orderBy)
			const preview = query.parse()
			const rows = await query.select()
			return reply.view('list.ejs', {
				title: `${resource.title}列表`,
				resource,
				columns: resource.listFields.map((name) => fieldLabel(resource, name)),
				rows: toTableRows(resource, rows),
				code: listCode(resource),
				preview,
			})
		})

		app.get(`${base}/new`, async (_request, reply) => {
			return reply.view('form.ejs', {
				title: `新增${resource.title}`,
				resource,
				mode: 'create',
				action: base,
				values: defaultValues(resource),
				errors: [],
			})
		})

		// 新增：insert 返回 affectedRows / insertId
		app.post<{ Body: FormBody }>(base, async (request, reply) => {
			const { data, errors } = parseForm(resource.fields, request.body ?? {})
			if (errors.length > 0) {
				reply.code(400)
				return reply.view('form.ejs', {
					title: `新增${resource.title}`,
					resource,
					mode: 'create',
					action: base,
					values: request.body ?? {},
					errors,
				})
			}
			const result = await app.db.name(resource.table).insert(data)
			reply.code(201)
			return reply.view('result.ejs', {
				title: `${resource.title}新增结果`,
				action: '新增',
				resource,
				code: insertCode(resource, data),
				affectedRows: result.affectedRows,
				insertId: result.insertId,
				note: 'insertId 为新记录的自增主键。',
			})
		})

		// 详情：where + limit(1) + find
		app.get<{ Params: IdParams }>(`${base}/:id`, async (request, reply) => {
			const id = parseId(request.params.id)
			if (id === null) {
				return reply.code(400).view('not-found.ejs', { message: 'id 必须是正整数。' })
			}
			const query = app.db.name(resource.table).where('id', id).limit(1)
			const preview = query.parse()
			const row = await query.find()
			if (!row) {
				return reply.code(404).view('not-found.ejs', { message: `没有找到该${resource.title}。` })
			}
			return reply.view('detail.ejs', {
				title: `${resource.title}详情`,
				resource,
				id,
				row: toDetailCells(resource, row),
				code: findCode(resource),
				preview,
			})
		})

		app.get<{ Params: IdParams }>(`${base}/:id/edit`, async (request, reply) => {
			const id = parseId(request.params.id)
			if (id === null) {
				return reply.code(400).view('not-found.ejs', { message: 'id 必须是正整数。' })
			}
			const row = await app.db.name(resource.table).where('id', id).find()
			if (!row) {
				return reply.code(404).view('not-found.ejs', { message: `没有找到该${resource.title}。` })
			}
			return reply.view('form.ejs', {
				title: `编辑${resource.title}`,
				resource,
				mode: 'edit',
				action: `${base}/${id}`,
				values: row,
				errors: [],
			})
		})

		// 更新：where + update，返回 affectedRows
		app.post<{ Params: IdParams; Body: FormBody }>(`${base}/:id`, async (request, reply) => {
			const id = parseId(request.params.id)
			if (id === null) {
				return reply.code(400).view('not-found.ejs', { message: 'id 必须是正整数。' })
			}
			const { data, errors } = parseForm(resource.fields, request.body ?? {})
			if (errors.length > 0) {
				reply.code(400)
				return reply.view('form.ejs', {
					title: `编辑${resource.title}`,
					resource,
					mode: 'edit',
					action: `${base}/${id}`,
					values: request.body ?? {},
					errors,
				})
			}
			const affectedRows = await app.db.name(resource.table).where('id', id).update(data)
			return reply.view('result.ejs', {
				title: `${resource.title}更新结果`,
				action: '更新',
				resource,
				code: updateCode(resource, id, data),
				affectedRows,
				note: 'affectedRows 为实际变更行数；若提交内容与库中一致，MySQL 可能返回 0。',
			})
		})

		// 删除：where + delete，返回 affectedRows
		app.post<{ Params: IdParams }>(`${base}/:id/delete`, async (request, reply) => {
			const id = parseId(request.params.id)
			if (id === null) {
				return reply.code(400).view('not-found.ejs', { message: 'id 必须是正整数。' })
			}
			const affectedRows = await app.db.name(resource.table).where('id', id).delete()
			return reply.view('result.ejs', {
				title: `${resource.title}删除结果`,
				action: '删除',
				resource,
				code: deleteCode(resource, id),
				affectedRows,
				note: '若记录已不存在，affectedRows 为 0。',
			})
		})
	}

	app.setNotFoundHandler((_request, reply) => {
		return reply.code(404).view('not-found.ejs', { message: '没有找到对应的页面或数据。' })
	})

	app.setErrorHandler((error, _request, reply) => {
		console.error(error)
		return reply.code(500).view('not-found.ejs', { message: '服务器内部错误，请查看控制台日志。' })
	})

	const port = Number(process.env.PORT ?? 3002)
	await app.listen({ port, host: '127.0.0.1' })
	console.log(`Fastify example listening on http://127.0.0.1:${port}`)

	let closing = false
	const shutdown = async (signal: string) => {
		if (closing) return
		closing = true
		console.log(`收到 ${signal}，正在关闭连接池...`)
		await app.close()
		process.exit(0)
	}

	process.on('SIGINT', () => void shutdown('SIGINT'))
	process.on('SIGTERM', () => void shutdown('SIGTERM'))
}

main().catch((error) => {
	console.error(error)
	process.exit(1)
})
