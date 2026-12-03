import 'dotenv/config'
import path from 'path'
import Koa from 'koa'
import Router from '@koa/router'
import bodyParser from 'koa-bodyparser'
import views from 'koa-views'
import linsql, { type LinSQL } from 'linsql'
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

declare module 'koa' {
	interface DefaultContext {
		db: LinSQL
	}
}

const db = linsql.create({
	host: process.env.DB_HOST ?? '127.0.0.1',
	port: Number(process.env.DB_PORT ?? 3306),
	user: process.env.DB_USER ?? 'root',
	password: process.env.DB_PASSWORD ?? '',
	database: process.env.DB_NAME ?? 'linsql_demo',
	prefix: process.env.DB_PREFIX ?? 'sc_',
})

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

const app = new Koa()
const router = new Router()

app.context.db = db

router.get('/', async (ctx) => {
	await ctx.render('home.ejs', { resources })
})

// 多表关联：join + between + 同字段 OR 条件
router.get('/queries/complex', async (ctx) => {
	const query = ctx.db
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
	await ctx.render('complex.ejs', { rows, code: complexCode, preview })
})

// 分组聚合：join + COUNT/AVG/MAX + group + order
router.get('/queries/stats', async (ctx) => {
	const query = ctx.db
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
	await ctx.render('stats.ejs', { rows, code: statsCode, preview })
})

// 配置驱动的通用增删改查：每个资源注册同一组路由
for (const resource of resources) {
	const base = `/${resource.key}`

	router.get(base, async (ctx) => {
		const query = ctx.db
			.name(resource.table)
			.field(resource.listFields.join(', '))
			.order(resource.orderBy)
		const preview = query.parse()
		const rows = await query.select()
		await ctx.render('list.ejs', {
			title: `${resource.title}列表`,
			resource,
			columns: resource.listFields.map((name) => fieldLabel(resource, name)),
			rows: toTableRows(resource, rows),
			code: listCode(resource),
			preview,
		})
	})

	router.get(`${base}/new`, async (ctx) => {
		await ctx.render('form.ejs', {
			title: `新增${resource.title}`,
			resource,
			mode: 'create',
			action: base,
			values: defaultValues(resource),
			errors: [],
		})
	})

	// 新增：insert 返回 affectedRows / insertId
	router.post(base, async (ctx) => {
		const body = (ctx.request.body ?? {}) as Record<string, string | undefined>
		const { data, errors } = parseForm(resource.fields, body)
		if (errors.length > 0) {
			ctx.status = 400
			await ctx.render('form.ejs', {
				title: `新增${resource.title}`,
				resource,
				mode: 'create',
				action: base,
				values: body,
				errors,
			})
			return
		}
		const result = await ctx.db.name(resource.table).insert(data)
		ctx.status = 201
		await ctx.render('result.ejs', {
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
	router.get(`${base}/:id`, async (ctx) => {
		const id = parseId(ctx.params.id)
		if (id === null) {
			ctx.status = 400
			await ctx.render('not-found.ejs', { message: 'id 必须是正整数。' })
			return
		}
		const query = ctx.db.name(resource.table).where('id', id).limit(1)
		const preview = query.parse()
		const row = await query.find()
		if (!row) {
			ctx.status = 404
			await ctx.render('not-found.ejs', { message: `没有找到该${resource.title}。` })
			return
		}
		await ctx.render('detail.ejs', {
			title: `${resource.title}详情`,
			resource,
			id,
			row: toDetailCells(resource, row),
			code: findCode(resource),
			preview,
		})
	})

	router.get(`${base}/:id/edit`, async (ctx) => {
		const id = parseId(ctx.params.id)
		if (id === null) {
			ctx.status = 400
			await ctx.render('not-found.ejs', { message: 'id 必须是正整数。' })
			return
		}
		const row = await ctx.db.name(resource.table).where('id', id).find()
		if (!row) {
			ctx.status = 404
			await ctx.render('not-found.ejs', { message: `没有找到该${resource.title}。` })
			return
		}
		await ctx.render('form.ejs', {
			title: `编辑${resource.title}`,
			resource,
			mode: 'edit',
			action: `${base}/${id}`,
			values: row,
			errors: [],
		})
	})

	// 更新：where + update，返回 affectedRows
	router.post(`${base}/:id`, async (ctx) => {
		const id = parseId(ctx.params.id)
		if (id === null) {
			ctx.status = 400
			await ctx.render('not-found.ejs', { message: 'id 必须是正整数。' })
			return
		}
		const body = (ctx.request.body ?? {}) as Record<string, string | undefined>
		const { data, errors } = parseForm(resource.fields, body)
		if (errors.length > 0) {
			ctx.status = 400
			await ctx.render('form.ejs', {
				title: `编辑${resource.title}`,
				resource,
				mode: 'edit',
				action: `${base}/${id}`,
				values: body,
				errors,
			})
			return
		}
		const affectedRows = await ctx.db.name(resource.table).where('id', id).update(data)
		await ctx.render('result.ejs', {
			title: `${resource.title}更新结果`,
			action: '更新',
			resource,
			code: updateCode(resource, id, data),
			affectedRows,
			note: 'affectedRows 为实际变更行数；若提交内容与库中一致，MySQL 可能返回 0。',
		})
	})

	// 删除：where + delete，返回 affectedRows
	router.post(`${base}/:id/delete`, async (ctx) => {
		const id = parseId(ctx.params.id)
		if (id === null) {
			ctx.status = 400
			await ctx.render('not-found.ejs', { message: 'id 必须是正整数。' })
			return
		}
		const affectedRows = await ctx.db.name(resource.table).where('id', id).delete()
		await ctx.render('result.ejs', {
			title: `${resource.title}删除结果`,
			action: '删除',
			resource,
			code: deleteCode(resource, id),
			affectedRows,
			note: '若记录已不存在，affectedRows 为 0。',
		})
	})
}

app.use(bodyParser())
app.use(views(path.join(__dirname, '../views'), { extension: 'ejs' }))
app.use(async (ctx, next) => {
	await next()
	if (ctx.status === 404 && !ctx.body) {
		ctx.status = 404
		await ctx.render('not-found.ejs', { message: '没有找到对应的页面或数据。' })
	}
})
app.use(router.routes())
app.use(router.allowedMethods())

app.on('error', (error) => {
	console.error(error)
})

const port = Number(process.env.PORT ?? 3003)
const server = app.listen(port, () => {
	console.log(`Koa example listening on http://127.0.0.1:${port}`)
})

let closing = false
const shutdown = async (signal: string) => {
	if (closing) return
	closing = true
	console.log(`收到 ${signal}，正在关闭连接池...`)
	server.close()
	await db.close()
	process.exit(0)
}

process.on('SIGINT', () => void shutdown('SIGINT'))
process.on('SIGTERM', () => void shutdown('SIGTERM'))
