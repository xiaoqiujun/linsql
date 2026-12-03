import { Inject, Injectable } from '@nestjs/common'
import type { LinSQL } from 'linsql'
import { DB } from './database.module'

@Injectable()
export class QueriesService {
	constructor(@Inject(DB) private readonly db: LinSQL) {}

	// 多表关联：join + between + 同字段 OR 条件
	async complex() {
		const query = this.db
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
		return { rows, preview }
	}

	// 分组聚合：join + COUNT/AVG/MAX + group + order
	async stats() {
		const query = this.db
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
		return { rows, preview }
	}
}
