import { Inject, Injectable } from '@nestjs/common'
import type { LinSQL } from 'linsql'
import { DB } from './database.module'
import type { ResourceMeta } from './resources'

@Injectable()
export class ResourceService {
	constructor(@Inject(DB) private readonly db: LinSQL) {}

	async list(resource: ResourceMeta) {
		const query = this.db
			.name(resource.table)
			.field(resource.listFields.join(', '))
			.order(resource.orderBy)
		const preview = query.parse()
		const rows = await query.select()
		return { rows, preview }
	}

	async findOne(resource: ResourceMeta, id: number) {
		const query = this.db.name(resource.table).where('id', id).limit(1)
		const preview = query.parse()
		const row = await query.find()
		return { row, preview }
	}

	create(resource: ResourceMeta, data: Record<string, unknown>) {
		return this.db.name(resource.table).insert(data)
	}

	update(resource: ResourceMeta, id: number, data: Record<string, unknown>) {
		return this.db.name(resource.table).where('id', id).update(data)
	}

	remove(resource: ResourceMeta, id: number) {
		return this.db.name(resource.table).where('id', id).delete()
	}
}
