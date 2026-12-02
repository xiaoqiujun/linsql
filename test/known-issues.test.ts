/**
 * 已确认的缺陷，重构阶段逐个修复后再启用。
 * 这里只记录期望行为，不锁定当前的错误输出。
 */
describe('已知问题（重构阶段修复）', () => {
	it.todo('运算符别名 eq/gt/lt 应转换为符号，而不是输出 EQ/GT/LT')
	it.todo('whereOr 连续调用应正确生成 A OR B')
	it.todo('order("id DESC") 字符串形式应生效，或从文档中移除')
	it.todo('join("t_student b") 带前缀时不应生成空表名')
	it.todo('name()/table() 不应清空已设置的 where 条件')
	it.todo('无 where 的 update/delete 应直接抛错，而不是执行空 SQL')
	it.todo('update/delete 多表场景不应只取第一张表')
	it.todo('isArray(null) 应返回 false 而不是抛 TypeError')
	it.todo('find() 空结果应返回 null，而不是 undefined')
	it.todo('where({ id: [">", 1] }) 应生成 `id` > ?，当前被 Array(value) 降级为 =')
	it.todo('where({ id: [[">", 1], ["<", 10]] }) 应生成括号内的 AND 条件')
	it.todo('where({ id: [[">", 1], "or", ["<", 10]] }) 应生成括号内的 OR 条件')
})
