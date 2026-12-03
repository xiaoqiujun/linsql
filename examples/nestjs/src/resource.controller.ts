import { Body, Controller, Get, HttpCode, Param, Post, Res } from '@nestjs/common'
import type { Response } from 'express'
import { ResourceService } from './resource.service'
import {
	defaultValues,
	deleteCode,
	fieldLabel,
	findCode,
	findResource,
	insertCode,
	listCode,
	parseForm,
	parseId,
	toDetailCells,
	toTableRows,
	updateCode,
} from './resources'

type FormBody = Record<string, string | undefined>

@Controller()
export class ResourceController {
	constructor(private readonly resourceService: ResourceService) {}

	private notFound(res: Response): undefined {
		res.status(404).render('not-found', { message: '没有找到对应的资源。' })
		return undefined
	}

	@Get(':resource')
	async list(@Param('resource') key: string, @Res() res: Response) {
		const resource = findResource(key)
		if (!resource) return this.notFound(res)
		const { rows, preview } = await this.resourceService.list(resource)
		res.render('list', {
			title: `${resource.title}列表`,
			resource,
			columns: resource.listFields.map((name) => fieldLabel(resource, name)),
			rows: toTableRows(resource, rows),
			code: listCode(resource),
			preview,
		})
	}

	@Get(':resource/new')
	async newForm(@Param('resource') key: string, @Res() res: Response) {
		const resource = findResource(key)
		if (!resource) return this.notFound(res)
		res.render('form', {
			title: `新增${resource.title}`,
			resource,
			mode: 'create',
			action: `/${resource.key}`,
			values: defaultValues(resource),
			errors: [],
		})
	}

	// 新增：insert 返回 affectedRows / insertId
	@Post(':resource')
	async create(
		@Param('resource') key: string,
		@Body() body: FormBody,
		@Res() res: Response,
	) {
		const resource = findResource(key)
		if (!resource) return this.notFound(res)
		const { data, errors } = parseForm(resource.fields, body ?? {})
		if (errors.length > 0) {
			res.status(400).render('form', {
				title: `新增${resource.title}`,
				resource,
				mode: 'create',
				action: `/${resource.key}`,
				values: body ?? {},
				errors,
			})
			return
		}
		const result = await this.resourceService.create(resource, data)
		res.status(201).render('result', {
			title: `${resource.title}新增结果`,
			action: '新增',
			resource,
			code: insertCode(resource, data),
			affectedRows: result.affectedRows,
			insertId: result.insertId,
			note: 'insertId 为新记录的自增主键。',
		})
	}

	// 详情：where + limit(1) + find
	@Get(':resource/:id')
	async detail(
		@Param('resource') key: string,
		@Param('id') rawId: string,
		@Res() res: Response,
	) {
		const resource = findResource(key)
		if (!resource) return this.notFound(res)
		const id = parseId(rawId)
		if (id === null) {
			res.status(400).render('not-found', { message: 'id 必须是正整数。' })
			return
		}
		const { row, preview } = await this.resourceService.findOne(resource, id)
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
	}

	@Get(':resource/:id/edit')
	async editForm(
		@Param('resource') key: string,
		@Param('id') rawId: string,
		@Res() res: Response,
	) {
		const resource = findResource(key)
		if (!resource) return this.notFound(res)
		const id = parseId(rawId)
		if (id === null) {
			res.status(400).render('not-found', { message: 'id 必须是正整数。' })
			return
		}
		const { row } = await this.resourceService.findOne(resource, id)
		if (!row) {
			res.status(404).render('not-found', { message: `没有找到该${resource.title}。` })
			return
		}
		res.render('form', {
			title: `编辑${resource.title}`,
			resource,
			mode: 'edit',
			action: `/${resource.key}/${id}`,
			values: row,
			errors: [],
		})
	}

	// 更新：where + update，返回 affectedRows
	@Post(':resource/:id')
	@HttpCode(200)
	async update(
		@Param('resource') key: string,
		@Param('id') rawId: string,
		@Body() body: FormBody,
		@Res() res: Response,
	) {
		const resource = findResource(key)
		if (!resource) return this.notFound(res)
		const id = parseId(rawId)
		if (id === null) {
			res.status(400).render('not-found', { message: 'id 必须是正整数。' })
			return
		}
		const { data, errors } = parseForm(resource.fields, body ?? {})
		if (errors.length > 0) {
			res.status(400).render('form', {
				title: `编辑${resource.title}`,
				resource,
				mode: 'edit',
				action: `/${resource.key}/${id}`,
				values: body ?? {},
				errors,
			})
			return
		}
		const affectedRows = await this.resourceService.update(resource, id, data)
		res.render('result', {
			title: `${resource.title}更新结果`,
			action: '更新',
			resource,
			code: updateCode(resource, id, data),
			affectedRows,
			note: 'affectedRows 为实际变更行数；若提交内容与库中一致，MySQL 可能返回 0。',
		})
	}

	// 删除：where + delete，返回 affectedRows
	@Post(':resource/:id/delete')
	@HttpCode(200)
	async remove(
		@Param('resource') key: string,
		@Param('id') rawId: string,
		@Res() res: Response,
	) {
		const resource = findResource(key)
		if (!resource) return this.notFound(res)
		const id = parseId(rawId)
		if (id === null) {
			res.status(400).render('not-found', { message: 'id 必须是正整数。' })
			return
		}
		const affectedRows = await this.resourceService.remove(resource, id)
		res.render('result', {
			title: `${resource.title}删除结果`,
			action: '删除',
			resource,
			code: deleteCode(resource, id),
			affectedRows,
			note: '若记录已不存在，affectedRows 为 0。',
		})
	}
}
