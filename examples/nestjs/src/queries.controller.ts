import { Controller, Get, Render } from '@nestjs/common'
import { QueriesService } from './queries.service'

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

@Controller('queries')
export class QueriesController {
	constructor(private readonly queriesService: QueriesService) {}

	@Get('complex')
	@Render('complex')
	async complex() {
		const { rows, preview } = await this.queriesService.complex()
		return { rows, code: complexCode, preview }
	}

	@Get('stats')
	@Render('stats')
	async stats() {
		const { rows, preview } = await this.queriesService.stats()
		return { rows, code: statsCode, preview }
	}
}
