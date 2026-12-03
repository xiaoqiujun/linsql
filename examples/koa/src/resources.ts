export type FieldType = 'text' | 'number' | 'select'

export interface FieldOption {
	value: string
	label: string
}

export interface FieldMeta {
	name: string
	label: string
	type: FieldType
	required?: boolean
	defaultValue?: string
	options?: FieldOption[]
}

export interface ResourceMeta {
	key: string
	table: string
	title: string
	description: string
	fields: FieldMeta[]
	listFields: string[]
	orderBy: string
}

/**
 * 示例资源元数据。列表、表单、增删改查路由都由这里驱动。
 * 表名不含前缀，前缀由 linsql.create({ prefix }) 统一补全。
 */
export const resources: ResourceMeta[] = [
	{
		key: 'teachers',
		table: 'teacher',
		title: '教师',
		description: '教师基础信息，包含所属班级、角色与启用状态。',
		fields: [
			{ name: 'username', label: '姓名', type: 'text', required: true },
			{ name: 'class_id', label: '班级 ID', type: 'number' },
			{
				name: 'role',
				label: '角色',
				type: 'select',
				required: true,
				defaultValue: 'teacher',
				options: [
					{ value: 'teacher', label: '教师' },
					{ value: 'admin', label: '管理员' },
				],
			},
			{
				name: 'status',
				label: '状态',
				type: 'select',
				required: true,
				defaultValue: '1',
				options: [
					{ value: '1', label: '启用' },
					{ value: '0', label: '停用' },
				],
			},
		],
		listFields: ['id', 'username', 'class_id', 'role', 'status', 'create_time'],
		orderBy: 'id DESC',
	},
	{
		key: 'students',
		table: 'student',
		title: '学生',
		description: '学生信息，包含所属教师、班级、性别与分数。',
		fields: [
			{ name: 'username', label: '姓名', type: 'text', required: true },
			{ name: 'teacher_id', label: '教师 ID', type: 'number' },
			{ name: 'class_id', label: '班级 ID', type: 'number' },
			{
				name: 'gender',
				label: '性别',
				type: 'select',
				required: true,
				defaultValue: 'male',
				options: [
					{ value: 'male', label: '男' },
					{ value: 'female', label: '女' },
				],
			},
			{ name: 'score', label: '分数', type: 'number', required: true, defaultValue: '0' },
		],
		listFields: ['id', 'username', 'teacher_id', 'class_id', 'gender', 'score', 'create_time'],
		orderBy: 'id DESC',
	},
	{
		key: 'classes',
		table: 'class',
		title: '班级',
		description: '班级名称与所属年级。',
		fields: [
			{ name: 'name', label: '班级名称', type: 'text', required: true },
			{ name: 'grade', label: '年级', type: 'text', required: true },
		],
		listFields: ['id', 'name', 'grade'],
		orderBy: 'id DESC',
	},
	{
		key: 'courses',
		table: 'course',
		title: '课程',
		description: '课程名称与学分。',
		fields: [
			{ name: 'name', label: '课程名称', type: 'text', required: true },
			{ name: 'credit', label: '学分', type: 'number', required: true, defaultValue: '0' },
		],
		listFields: ['id', 'name', 'credit'],
		orderBy: 'id DESC',
	},
]

const commonLabels: Record<string, string> = {
	id: 'ID',
	create_time: '创建时间',
}

export function findResource(key: string): ResourceMeta | undefined {
	return resources.find((resource) => resource.key === key)
}

export function fieldLabel(resource: ResourceMeta, name: string): string {
	return resource.fields.find((field) => field.name === name)?.label ?? commonLabels[name] ?? name
}

export function displayValue(resource: ResourceMeta, name: string, value: unknown): string {
	if (value === null || value === undefined || value === '') return '—'
	const field = resource.fields.find((item) => item.name === name)
	if (field?.type === 'select') {
		return field.options?.find((option) => option.value === String(value))?.label ?? String(value)
	}
	return String(value)
}

export function defaultValues(resource: ResourceMeta): Record<string, string> {
	const values: Record<string, string> = {}
	for (const field of resource.fields) {
		if (field.defaultValue !== undefined) values[field.name] = field.defaultValue
	}
	return values
}

export interface TableRow {
	id: number
	cells: string[]
}

export function toTableRows(resource: ResourceMeta, rows: Array<Record<string, any>>): TableRow[] {
	return rows.map((row) => ({
		id: Number(row.id),
		cells: resource.listFields.map((name) => displayValue(resource, name, row[name])),
	}))
}

export interface DetailCell {
	label: string
	value: string
}

export function toDetailCells(resource: ResourceMeta, row: Record<string, any>): DetailCell[] {
	return resource.listFields.map((name) => ({
		label: fieldLabel(resource, name),
		value: displayValue(resource, name, row[name]),
	}))
}

export function parseId(raw: string | undefined): number | null {
	if (raw === undefined || raw === '') return null
	const id = Number(raw)
	return Number.isInteger(id) && id > 0 ? id : null
}

export interface ParsedForm {
	data: Record<string, unknown>
	errors: string[]
}

/** 按字段元数据解析表单：必填校验、数字转换、下拉取值校验。 */
export function parseForm(fields: FieldMeta[], body: Record<string, any>): ParsedForm {
	const data: Record<string, unknown> = {}
	const errors: string[] = []
	for (const field of fields) {
		const raw = body?.[field.name]
		const value =
			typeof raw === 'string'
				? raw.trim()
				: raw === undefined || raw === null
					? ''
					: String(raw)
		if (value === '') {
			if (field.required) errors.push(`${field.label}不能为空`)
			else data[field.name] = null
			continue
		}
		if (field.type === 'number') {
			const num = Number(value)
			if (!Number.isFinite(num)) {
				errors.push(`${field.label}必须是数字`)
				continue
			}
			data[field.name] = num
		} else if (field.type === 'select') {
			if (!(field.options ?? []).some((option) => option.value === value)) {
				errors.push(`${field.label}取值不合法`)
				continue
			}
			data[field.name] = value
		} else {
			data[field.name] = value
		}
	}
	return { data, errors }
}

function formatValue(value: unknown): string {
	if (value === null || value === undefined) return 'null'
	if (typeof value === 'string') return `'${value.replace(/'/g, "\\'")}'`
	return String(value)
}

function formatObject(data: Record<string, unknown>): string {
	const entries = Object.entries(data).map(([key, value]) => `${key}: ${formatValue(value)}`)
	return `{ ${entries.join(', ')} }`
}

/** 以下函数生成页面上展示的 linsql 链式调用代码。 */
export function listCode(resource: ResourceMeta): string {
	return `db.name('${resource.table}')\n\t.field('${resource.listFields.join(', ')}')\n\t.order('${resource.orderBy}')\n\t.select()`
}

export function findCode(resource: ResourceMeta): string {
	return `db.name('${resource.table}')\n\t.where('id', ?)\n\t.limit(1)\n\t.find()`
}

export function insertCode(resource: ResourceMeta, data: Record<string, unknown>): string {
	return `db.name('${resource.table}')\n\t.insert(${formatObject(data)})`
}

export function updateCode(resource: ResourceMeta, id: number, data: Record<string, unknown>): string {
	return `db.name('${resource.table}')\n\t.where('id', ${id})\n\t.update(${formatObject(data)})`
}

export function deleteCode(resource: ResourceMeta, id: number): string {
	return `db.name('${resource.table}')\n\t.where('id', ${id})\n\t.delete()`
}
