/**
 * 已确认的缺陷，重构阶段逐个修复后再启用。
 * 这里只记录期望行为，不锁定当前的错误输出。
 */
describe('已知问题（重构阶段修复）', () => {
	it.todo('name()/table() 不应清空已设置的 where 条件')
	it.todo('无 where 的 update/delete 应直接抛错，而不是执行空 SQL')
	it.todo('update/delete 多表场景不应只取第一张表')
	it.todo('find() 空结果应返回 null，而不是 undefined')
})
