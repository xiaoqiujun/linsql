export interface BasePoolOptions {
	waitForConnections?: boolean // 连接池没有可用连接、连接数达到上限时的行为
	connectionLimit?: number // 一次允许创建的最大连接数
	queueLimit?: number // 连接池允许排队的最大请求数
}

export interface BaseDbOptions {
	host: string
	database: string
	user: string
	password: string
	port?: number
}

export interface ConnectionOptions extends BaseDbOptions, BasePoolOptions {
	charset?: string // 连接字符集
	prefix?: string // 数据表前缀
	connectTimeout?: number // 初次连接的超时时间
	localAddress?: string
	socketPath?: string
	timezone?: string
	stringifyObjects?: boolean
	insecureAuth?: boolean
	typeCast?: boolean
	queryFormat?: (query: string, values: Record<string, any>) => string
	supportBigNumbers?: boolean
	bigNumberStrings?: boolean
	dateStrings?: boolean
	debug?: boolean | object
	trace?: boolean
	multipleStatements?: boolean
	flags?: Array<string>
	ssl?: string | object
}

export type ParseCondition = {
	sql: string
	values: any[]
}

export type JoinType = 'INNER' | 'LEFT' | 'RIGHT' | 'FULL'
export type OrderType = 'DESC' | 'ASC'
export type Logic = 'AND' | 'OR'
export type Table = string
export type Alias = Record<string, string>
export type Connection = string
export type Join = Record<Table, [Connection, JoinType]>
export type Field = string
export type Limit = string | number
export type Group = string
export type Direction = boolean
export type Comment = string
export type Order = Record<Field, OrderType>
export type Update = Record<string, any>
export type Insert = Record<string, any>
export type WhereQuery = string | number | Array<any> | Array<Array<any>>

export type WhereOption = {
	field: string[] //查询的字段
	operator: Record<string, string[]> //表达式
	condition: Record<string, any> //查询条件
	link: Record<string, string[]> //连接符 AND OR
	query: string[] //同个字段多条件查询
	table?: string //选择的表
}

export type QueryCollection = {
	table: Array<Table>
	alias: Alias
	where: Array<WhereOption>
	field: Field
	limit: Limit
	group: Group
	distinct: Direction
	join: Join
	order: Order | string
	select: boolean
	delete: boolean
	comment: Comment
	update: Update
	insert: Insert | Array<Insert>
	link: string[]
}
