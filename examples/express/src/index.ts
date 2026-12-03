import 'dotenv/config'
import path from 'path'
import express, { type NextFunction, type Request, type Response } from 'express'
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

declare global {
	namespace Express {
		interface Locals {
			db: LinSQL
		}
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

const app = express()
app.set('views', path.join(__dirname, '../views'))
app.set('view engine', 'ejs')
app.use(express.urlencoded({ extended: false }))
app.use(express.json())
app.locals.db = db

app.get('/', (_req, res) => {
	res.render('home', { resources })
})

// 多表关联：join + between + 同字段 OR 条件
app.get('/queries/complex', async (_req, res, next) => {
	try {
		const query = app.locals.db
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
		res.render('complex', { rows, code: complexCode, preview })
	} catch (error) {
		next(error)
	}
})

// 分组聚合：join + COUNT/AVG/MAX + group + order
app.get('/queries/stats', async (_req, res, next) => {
	try {
		const query = app.locals.db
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
		res.render('stats', { rows, code: statsCode, preview })
	} catch (error) {
		next(error)
	}
})

// 配置驱动的通用增删改查：每个资源注册同一组路由
for (const resource of resources) {
	const base = `/${resource.key}`

	// 列表：field + order + select，并展示 parse() 生成的 SQL
	app.get(base, async (_req, res, next) => {
		try {
			const query = app.locals.db
				.name(resource.table)
				.field(resource.listFields.join(', '))
				.order(resource.orderBy)
			const preview = query.parse()
			const rows = await query.select()
			res.render('list', {
				title: `${resource.title}列表`,
				resource,
				columns: resource.listFields.map((name) => fieldLabel(resource, name)),
				rows: toTableRows(resource, rows),
				code: listCode(resource),
				preview,
			})
		} catch (error) {
			next(error)
		}
	})

	app.get(`${base}/new`, (_req, res) => {
		res.render('form', {
			title: `新增${resource.title}`,
			resource,
			mode: 'create',
			action: base,
			values: defaultValues(resource),
			errors: [],
		})
	})

	// 新增：insert 返回 affectedRows / insertId
	app.post(base, async (req, res, next) => {
		try {
			const { data, errors } = parseForm(resource.fields, req.body ?? {})
			if (errors.length > 0) {
				res.status(400).render('form', {
					title: `新增${resource.title}`,
					resource,
					mode: 'create',
					action: base,
					values: req.body ?? {},
					errors,
				})
				return
			}
			const result = await app.locals.db.name(resource.table).insert(data)
			res.status(201).render('result', {
				title: `${resource.title}新增结果`,
				action: '新增',
				resource,
				code: insertCode(resource, data),
				affectedRows: result.affectedRows,
				insertId: result.insertId,
				note: 'insertId 为新记录的自增主键。',
			})
		} catch (error) {
			next(error)
		}
	})

	// 详情：where + limit(1) + find
	app.get(`${base}/:id`, async (req, res, next) => {
		try {
			const id = parseId(req.params.id)
			if (id === null) {
				res.status(400).render('not-found', { message: 'id 必须是正整数。' })
				return
			}
			const query = app.locals.db.name(resource.table).where('id', id).limit(1)
			const preview = query.parse()
			const row = await query.find()
			if (!row) {
				res.status(404).render('not-found', { message: `没有找到该${resource.title}。` })
				return
			}
			res.render('detail', {
				title: `${resource.title}详情`,
				resource,
				id,
				row: toDetailCells(resource, row),
				code: findCode(resource),
				preview,
			})
		} catch (error) {
			next(error)
		}
	})

	app.get(`${base}/:id/edit`, async (req, res, next) => {
		try {
			const id = parseId(req.params.id)
			if (id === null) {
				res.status(400).render('not-found', { message: 'id 必须是正整数。' })
				return
			}
			const row = await app.locals.db.name(resource.table).where('id', id).find()
			if (!row) {
				res.status(404).render('not-found', { message: `没有找到该${resource.title}。` })
				return
			}
			res.render('form', {
				title: `编辑${resource.title}`,
				resource,
				mode: 'edit',
				action: `${base}/${id}`,
				values: row,
				errors: [],
			})
		} catch (error) {
			next(error)
		}
	})

	// 更新：where + update，返回 affectedRows
	app.post(`${base}/:id`, async (req, res, next) => {
		try {
			const id = parseId(req.params.id)
			if (id === null) {
				res.status(400).render('not-found', { message: 'id 必须是正整数。' })
				return
			}
			const { data, errors } = parseForm(resource.fields, req.body ?? {})
			if (errors.length > 0) {
				res.status(400).render('form', {
					title: `编辑${resource.title}`,
					resource,
					mode: 'edit',
					action: `${base}/${id}`,
					values: req.body ?? {},
					errors,
				})
				return
			}
			const affectedRows = await app.locals.db
				.name(resource.table)
				.where('id', id)
				.update(data)
			res.render('result', {
				title: `${resource.title}更新结果`,
				action: '更新',
				resource,
				code: updateCode(resource, id, data),
				affectedRows,
				note: 'affectedRows 为实际变更行数；若提交内容与库中一致，MySQL 可能返回 0。',
			})
		} catch (error) {
			next(error)
		}
	})

	// 删除：where + delete，返回 affectedRows
	app.post(`${base}/:id/delete`, async (req, res, next) => {
		try {
			const id = parseId(req.params.id)
			if (id === null) {
				res.status(400).render('not-found', { message: 'id 必须是正整数。' })
				return
			}
			const affectedRows = await app.locals.db.name(resource.table).where('id', id).delete()
			res.render('result', {
				title: `${resource.title}删除结果`,
				action: '删除',
				resource,
				code: deleteCode(resource, id),
				affectedRows,
				note: '若记录已不存在，affectedRows 为 0。',
			})
		} catch (error) {
			next(error)
		}
	})
}

app.use((_req, res) => {
	res.status(404).render('not-found')
})

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
	console.error(error)
	res.status(500).render('not-found', { message: '服务器内部错误，请查看控制台日志。' })
})

const port = Number(process.env.PORT ?? 3001)
const server = app.listen(port, () => {
	console.log(`Express example listening on http://127.0.0.1:${port}`)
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
