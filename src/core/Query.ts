import Builder, {
	Alias,
	Field,
	Insert,
	Join,
	JoinType,
	Logic,
	Order,
	OrderType,
	QueryCollection,
	Table,
	Update,
	WhereOption,
	WhereQuery,
} from "./Builder";
import type { ParseCondition, SqlConnectionOptions } from "../types";
import { createDriver } from "../driver";
import type { Driver } from "../driver/types";
import { empty, isArray, isBool, isInt, isObj, isPrimitive, isStr, toKeys, toUpperCase } from "./utils";

export type RowRecord = {
	affectedRows:number
	insertId:number
}

export default class Query extends Builder {
	// 数据库驱动实例
	private driver: Driver;
	// 当前数据表前缀
	private prefix: string = "";

	private tables: Table | Array<Table> = "";

	// 当前数据表名称（不含前缀）
	private names: Table | Array<Table> = "";

	// 查询参数
	private collection: Partial<QueryCollection> = {};

	constructor(config: SqlConnectionOptions) {
		super();
		const { prefix } = config;
		this.prefix = prefix || ""; //保存前缀
		this.driver = createDriver(config);
		this.dialect = this.driver.dialect;
	}

	/**
	 * 选择表 不含好表前缀
	 * @param names 数据表名称  不含前缀  ("table1") (["table1 a", "table2 b"])
	 */
	public name(names: Table | Array<Table>): Query {
		const table: Table[] = [];
		const alias: Alias = {};
		this.collection.table = table;
		this.collection.alias = alias;
		this.collection.join = {};
		this.names = names;
		if (isStr(names)) {
			//只选择一张表查询
			let name: Table = `${this.prefix}${names}`;		//t_table1
			let split: string[] = (names as Table).split(/\s+/); //是否设置了别名	table1 t1
			if (split.length === 2) {	//强制条件 只有table1 t1格式才配置别名
				name = `${this.prefix}${split[0]}`;
				alias[split[1]] = name;		//填充表别名 {t1:t_table1}保存起来
			}
			this.tables = name;	//	把表名保存下来
			if (!table.includes(name)) table.push(name);	//读取收集器里的表名集合 追加
		} else if (isArray(names)) {
			//选择多张表
			(names as Array<Table>).forEach((item) => {
				//['table1 a', 'table2 b'] ['table1', 'table2']
				let name: Table = `${this.prefix}${item}`;	//表名
				let split: string[] = (item as string).split(/\s+/);	//是否设置了别名
				if (split.length === 2) {	//强制条件
					name = `${this.prefix}${split[0]}`;
					if (this.prefix && split[0].split(this.prefix).length !== 2) {
						//name('table') 不包含表前缀的
						//没有表前缀
						alias[split[1]] = this.prefix + split[0];
					}
				}
				if (!table.includes(name)) table.push(name);
			});
			this.tables = table[0]
		}
		this.collection.table = table;
		this.collection.alias = alias;
		return this;
	}

	/**
	 * 选择表
	 * @param names 数据表名称 含前缀
	 */
	public table(names: Table | Array<Table>): Query {
		const table: Table[] = [];
		const alias: Alias = {};
		this.collection.table = table;
		this.collection.alias = alias;
		this.collection.join = {};
		this.tables = names;

		if (isStr(names)) {
			let split: string[] = (names as Table).split(/\s+/); //是否设置了别名
			let name = names + "";
			if (split.length === 2) {
				name = split[0];
				alias[split[1]] = name;
			}
			if (!table.includes(name)) table.push(name);
		} else if (isArray(names)) {
			(names as Array<Table>).forEach((item) => {
				//['t_table1 a', 't_table2 b'] ['t_table1', 't_table2']
				let name: Table = item;
				let split: string[] = item.split(/\s+/);
				if (split.length === 2) {
					name = split[0];
					alias[split[1]] = split[0];
				}
				if (!table.includes(name)) table.push(name);
			});
		}
		this.collection.table = table;
		this.collection.alias = alias;
		return this;
	}

	/**
	 *
	 * @param fields 操作的字段
	 * @returns 返回要操作的字段
	 * 'id, name, description as desc'
	 */
	public field(fields: Field): Query {
		this.collection.field = fields;
		return this;
	}

	/**
	 * 查询和操作的数量
	 * @param star 开始
	 * @param end 结尾
	 * 1,10
	 */
	public limit(star: string | number, end?: number | undefined): Query {
		if (empty(end)) {
			let split: string[] = ("" + star).split(/\,\s*/);
			this.collection.limit = split.length === 1 ? split[0] : star + "";
		} else {
			this.collection.limit = `${star},${end}`;
		}
		return this;
	}

	/**
	 *
	 * @param fields 操作的字段 id,title
	 */
	public group(fields: string): Query {
		this.collection.group = fields;
		return this;
	}

	/**
	 * 设置表别名
	 * @param name 设置数据表别名 可以多个数据表
	 * 'a'  or {a:'table1'}
	 */
	public alias(names: string | Alias): Query {
		let alias: Alias = this.collection.alias || {};
		if (isStr(names) && isStr(this.tables) && isStr(this.names)) {
			//选择一个表的时候
			let table: Table = (this.tables ? (this.tables as string) : this.prefix + this.names) || "NOT TABLE";
			alias[names as string] = table;
		} else if (isObj(names)) {
			alias = names as Alias;
			const tables: Array<Table> = toKeys(names);
			tables.forEach((table) => {
				if (this.prefix && table.split(this.prefix).length !== 2) {
					//没有表前缀
					alias[names[table]] = this.prefix + table;
				} else {
					alias[names[table]] = table;
				}
			});
		}
		this.collection.alias = alias;
		return this;
	}

	/**
	 *
	 * @description DISTINCT 方法用于返回唯一不同的值
	 * @param {boolean} isDistinct
	 * @return {*}  {Query}
	 * @memberof Query
	 */
	public distinct(isDistinct: boolean): Query {
		this.collection.distinct = isDistinct;
		return this;
	}

	/**
	 *
	 * @param table 选择的表
	 * @param condition 表达式 a.name = b.name
	 * @param joinType 关联类型
	 * join("table1 a", "a.name = table2.name", "LEFT")
	 */
	public join(table: Table, condition: string, joinType: JoinType = "INNER"): Query {
		const split: string[] = table.split(/\s+/);
		const [name, aliasName] = split;
		const hasPrefix = this.prefix ? name.startsWith(this.prefix) : false;
		const tableName = hasPrefix ? name : `${this.prefix}${name}`;
		const alias: Alias = this.collection.alias || {};
		const join: Join = this.collection.join || {};
		if (aliasName) {
			//有别名才分配	之前别名配置会被后续调用的覆盖
			alias[aliasName] = tableName;
		}
		join[tableName] = [condition, joinType];
		this.collection.alias = alias;
		this.collection.join = join;
		return this;
	}

	/**
	 *
	 * @param orders 对操作的字段结果排序
	 * order({'username':'ASC'})
	 */
	public order(order: Order | string): Query {
		this.collection.order = order;
		return this;
	}
	/**
	 *
	 * @param desc SQL语句中添加注释内容
	 * comment("说明")
	 */
	public comment(desc: string): Query {
		this.collection.comment = desc;
		return this;
	}

	/**
	 * @returns 返回只有一条结果的查询
	 */
	public async find<T = any>(): Promise<T | null> {
		this.collection.select = true;
		this.collection.limit = 1;
		try {
			const query: ParseCondition = this.buildQuery(this.collection);
			const rows = await this.driver.query<Array<T>>(query.sql, query.values);
			return rows[0] ?? null;
		} finally {
			this.clear();
		}
	}
	/**
	 * @returns 返回多条结果的查询
	 */
	public async select<T = any>(): Promise<T[]> {
		this.collection.select = true;
		try {
			const query: ParseCondition = this.buildQuery(this.collection);
			return await this.driver.query<T[]>(query.sql, query.values);
		} finally {
			this.clear();
		}
	}
	/**
	 *
	 * @param field Update 传一个对象
	 * {
	 *    'name':"张三",
	 *    'age': 25,
	 *    'status':0
	 * }
	 * 更新数据
	 * @returns {number} 返回更新的id
	 */
	public async update(field: Update): Promise<number> {
		this.collection.update = field;
		try {
			const query: ParseCondition = this.buildUpdate(this.collection, this.collection.table || this.tables);
			const result = await this.driver.write(query.sql, query.values);
			return result.affectedRows || 0;
		} finally {
			this.clear();
		}
	}
	/**
	 * 删除数据
	 * @returns {number} 返回删除的id
	 */
	public async delete(): Promise<number> {
		this.collection.delete = true;
		try {
			const query: ParseCondition = this.buildDelete(this.collection, this.collection.table || this.tables);
			const result = await this.driver.write(query.sql, query.values);
			return result.affectedRows || 0;
		} finally {
			this.clear();
		}
	}
	/**
	 * 插入数据
	 * @returns {RowRecord} 
	 */
	public async insert(data: Insert | Array<Insert>): Promise<RowRecord> {
		this.collection.insert = data;
		try {
			const query: ParseCondition = this.buildInsert(this.collection, this.tables);
			const result = await this.driver.write(query.sql, query.values);
			return { affectedRows: result.affectedRows || 0, insertId: (result.insertId as number) || 0 };
		} finally {
			this.clear();
		}
	}
	/**
	 * 插入并返回自增 ID。
	 * PostgreSQL 通过 RETURNING 获取，MySQL 使用 insertId。
	 * @param data 插入数据
	 * @param primaryKey 主键字段，默认 id
	 */
	public async insertGetId(data: Insert | Array<Insert>, primaryKey: string = "id"): Promise<number> {
		if (isArray(data)) data = data[0]; //insertGetId 只取一个
		this.collection.insert = data;
		try {
			if (this.dialect.supportsReturning) {
				const query: ParseCondition = this.dialect.compileInsert(this.collection, this.tables, primaryKey);
				const result = await this.driver.write(query.sql, query.values);
				const row = result.rows?.[0];
				return row ? row[primaryKey] : 0;
			}
			const res: RowRecord = await this.insert(data);
			return res.insertId;
		} finally {
			this.clear();
		}
	}
	/**
	 *
	 * @param logic AND OR
	 * @param fields 查询的字段
	 * @param condition 条件
	 * ('id', 1) 等价于 id = 1
	 */
	private parseWhere(logic: Logic, fields: Field, condition: string | number): void;
	/**
	 *
	 * @param logic AND OR
	 * @param fields 查询的字段
	 * @param operator 表达式
	 * @param condition 条件
	 * ('id', '<>' 1) 等价于 id <> 1
	 */
	private parseWhere(logic: Logic, fields: Field, operator: string, condition: string | number): void;
	/**
	 *
	 * @param logic AND OR
	 * @param fields 查询的字段
	 * ({'id',1}) 等价于 id = 1  ({'id':['<>',1]}) 等价于 id <> 1
	 */
	private parseWhere(logic: Logic, fields: Record<string, WhereQuery>): void;
	/**
	 * @param logic 查询逻辑 AND | OR
	 * @param fields 查询的字段			'id'  id  {id:['=', 1]}
	 * @param operator 查询的表达式	1	<>
	 * @param condition 查询的条件	 ''   1 选填
	 */
	private parseWhere(
		logic: Logic,
		fields: Field | Record<string, WhereQuery>,
		operator?: string | number,
		condition?: string | string[] | number | number[]
	) {
		logic = logic || "AND";
		const wheres: WhereOption = {
			field: [],
			operator: {},
			condition: {},
			link: {},
			query: [],
			table: isStr(this.tables)
				? (this.tables as string)
				: isArray(this.tables)
				? (this.tables[0] as string)
				: "",
		};
		if (typeof fields === "string") {
			//字符串形式  where("id","<>", 1) where("id",1) where("table.id = table.id")
			if (operator === undefined && condition === undefined) {
				const query: string[] = wheres.query || [];
				if (query.length) query.push(logic, fields);
				else query.push(fields);
				wheres.query = query;
			} else {
				wheres.field.push(fields); //把字段保存起来
				const unary = condition === undefined && ["null", "not null"].includes(String(operator).toLowerCase());
				const _operator: string = unary ? String(operator) : condition === undefined ? "=" : (operator as string);
				if (!wheres.operator[fields]) wheres.operator[fields] = [];
				wheres.operator[fields].push(_operator);
				if (!unary) {
					const _connection = condition === undefined ? operator : condition;
					if (!wheres.condition[fields]) wheres.condition[fields] = [];
					wheres.condition[fields].push(_connection);
				}
			}
		} else if (isObj(fields)) {
			//复杂形式 where({id:['>', 1]})
			// where({
			//     'name.id': ['<', 'config.id'],
			//     'name.key': 'config.key',
			// })
			// where({
			//     'name.id': [
			//         ['>', 'config.id'],
			//         ['=', 'config.key'],
			//     ],
			//     'name.key': [['>', 'config.id'], 'or', ['=', 'config.key']],
			// })
			const allFields: Field[] = toKeys(fields); //获取查询的所有字段
			allFields.forEach((field: Field) => {
				let value: WhereQuery = fields[field];
				wheres.field.push(field);
				if (isStr(value) || isInt(value) || isBool(value)) value = [value]; //如果是基础类型 就把字符串转化成[]
				if (isArray(value)) {
					const valueArray = value as Array<any>;
					if (!valueArray.length) return;
					//值为数组
					if (empty(wheres.operator[field]) || !isArray(wheres.operator[field])) wheres.operator[field] = [];
					if (empty(wheres.condition[field]) || !isArray(wheres.condition[field])) wheres.condition[field] = [];
					if (empty(wheres.link[field]) || !isArray(wheres.link[field])) wheres.link[field] = [];
					switch (valueArray.length) {
						case 1: //如果长度为1的数组 ['标题']
							wheres.operator[field].push("="); //表达式默认 =
							wheres.condition[field].push(valueArray[0]);
							break;
						case 2: //长度为2的情况有两种
							if (isArray(valueArray[0]) && isArray(valueArray[1])) {
								//二维数组情况下 即是多个查询条件 [['like', 'JS%'], ['like', '%JS']]
								valueArray.forEach((v) => {
									wheres.operator[field].push(toUpperCase(v[0])); //追加表达式
									wheres.condition[field].push(v[1]);
								});
								wheres.link[field].push("AND"); //追加一个 AND 语句  因为有多个查询条件
							} else if (isPrimitive(valueArray[0]) && isPrimitive(valueArray[1])) {
								//如果两个不是数组      ['>', 1]
								wheres.operator[field].push(toUpperCase(valueArray[0])); //追加表达式
								wheres.condition[field].push(valueArray[1]);
							}
							break;
						case 3: //长度为3的情况下 [['like', 'JS%'], 'and', ['like', '%JS']]
							if (isArray(valueArray[0]) && isArray(valueArray[2]) && isStr(valueArray[1])) {
								//中间一个是and或者or运算
								valueArray.forEach((v) => {
									if (!isStr(v)) {
										wheres.operator[field].push(toUpperCase(v[0])); //追加表达式
										wheres.condition[field].push(v[1]);
									} else {
										wheres.link[field].push(toUpperCase(v)); //追加 OR AND
									}
								});
							}
							break;
						default:
							break;
					}
				}
			});
		}
		let allQuery: Array<WhereOption> = this.collection.where || []; //所有的where查询
		if (allQuery.length) {
			if (!isArray(this.collection.link)) this.collection.link = [];
			this.collection.link?.push(logic);
		}
		allQuery.push(wheres);
		this.collection.where = allQuery;
	}

	/**
	 *
	 * @param fields 查询的字段
	 * @param condition 条件
	 * ('id', 1) 等价于 id = 1
	 */
	public whereOr(fields: Field): Query;
	/**
	 *
	 * @param fields 查询的字段
	 * @param condition 条件
	 * ('id', 1) 等价于 id = 1
	 */
	public whereOr(fields: Field, condition: string | string[] | number | number[]): Query;
	/**
	 *
	 * @param fields 查询的字段
	 * @param operator 表达式
	 * @param condition 条件
	 * ('id', '<>' 1) 等价于 id <> 1
	 */
	public whereOr(fields: Field, operator: string, condition: string | string[] | number | number[]): Query;
	/**
	 *
	 * @param fields 查询的字段
	 * ({'id',1}) 等价于 id = 1  ({'id':['<>',1]}) 等价于 id <> 1
	 */
	public whereOr(fields: Record<string, WhereQuery>): Query;
	/**
	 * @param fields 查询的字段			'id'  id  {id:['=', 1]}
	 * @param operator 查询的表达式	1	<>
	 * @param condition 查询的条件	 ''   1 选填
	 */
	public whereOr(
		field: string | Record<string, WhereQuery>,
		operator?: string | string[] | number | number[] | undefined,
		condition?: string | string[] | number | number[] | undefined
	): Query {
		if (operator === undefined && condition === undefined) {
			this.parseWhere("OR", <Record<string, WhereQuery>>field);
		} else if (condition === undefined && operator !== undefined) {
			this.parseWhere("OR", <string>field, operator as any);
		} else {
			this.parseWhere("OR", <string>field, <string>operator, condition as any);
		}
		return this;
	}
	/**
	 *
	 * @param fields 查询的字段
	 * @param condition 条件
	 * ('id', 1) 等价于 id = 1
	 */
	public where(fields: Field): Query;
	/**
	 *
	 * @param fields 查询的字段
	 * @param condition 条件
	 * ('id', 1) 等价于 id = 1
	 */
	public where(fields: Field, condition: string | string[] | number | number[]): Query;
	/**
	 *
	 * @param fields 查询的字段
	 * @param operator 表达式
	 * @param condition 条件
	 * ('id', '<>' 1) 等价于 id <> 1
	 */
	public where(fields: Field, operator: string, condition: string | string[] | number | number[]): Query;
	/**
	 *
	 * @param fields 查询的字段
	 * ({'id',1}) 等价于 id = 1  ({'id':['<>',1]}) 等价于 id <> 1
	 */
	public where(fields: Record<string, WhereQuery>): Query;
	/**
	 * @param fields 查询的字段			'id'  id  {id:['=', 1]}
	 * @param operator 查询的表达式	1	<>
	 * @param condition 查询的条件	 ''   1 选填
	 */
	public where(
		field: string | Record<string, WhereQuery>,
		operator?: string | string[] | number | number[] | undefined,
		condition?: string | string[] | number | number[] | undefined
	): Query {
		if (operator === undefined && condition === undefined) {
			this.parseWhere("AND", <Record<string, WhereQuery>>field);
		} else if (condition === undefined && operator !== undefined) {
			this.parseWhere("AND", <string>field, operator as any);
		} else {
			this.parseWhere("AND", <string>field, <string>operator, condition as any);
		}
		return this;
	}

	/**
	 * 原生查询
	 * @param sql SQL 语句
	 * @param values 参数化
	 * @returns Promise<rows>
	 */
	public async query<T>(sql: string, values?:any[]): Promise<T> {
		if(values === undefined) {
			return await this.driver.query<T>(sql);
		}else {
			return await this.driver.query<T>(sql,values);
		}
	}

	/**
	 * 原生预编译执行
	 * @param sql SQL 语句
	 * @param values 参数化
	 * @returns
	 */
	public async exec<T>(sql: string, values?: any[]): Promise<T> {
		if (values !== undefined) {
			return await this.driver.execute<T>(sql, values);
		}
		return await this.driver.execute<T>(sql);
	}
	/**
	 * @description 转换成转义后的语句
	 * @param sql 查询语句
	 * @param values 参数化转义
	 * @returns 
	 */
	public transform(sql: string, values: any[]): string {
		return this.driver.format(sql, values);
	}
	/**
	 * 关闭当前实例的连接池
	 */
	public async close(): Promise<void> {
		await this.driver.close();
	}
	private clear() {
		this.collection = {};
		this.names = "";
		this.tables = "";
	}
	/**
	 * 
	 * @returns {QueryCollection} 返回收集器数据
	 */
	public getCollection(): Partial<QueryCollection> {
		return this.collection;
	}
	/**
	 * @description 解析收集器
	 * @returns {ParseCondition}
	 */
	public parse(): ParseCondition {
		const query: ParseCondition = this.buildQuery(this.collection);
		return query
	}
}
