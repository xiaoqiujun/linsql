# Changelog

[English](./CHANGELOG.en.md) | 简体中文

## 0.2.1

### 文档与示例

- 新增 Express、Fastify、Koa、NestJS 四个框架示例，覆盖教师、学生、班级、课程的完整增删改查
- 示例页面展示 linsql 链式调用、生成的 SQL、绑定参数与执行结果
- README 按标准模板重写，补充示例入口与在线文档地址
- 新增英文版变更日志 `CHANGELOG.en.md`

## 0.2.0

### 破坏性变更

- `linsql.connect()` 现在每次调用都会创建独立实例和连接池；推荐使用新增的 `linsql.create()`
- 新增实例方法 `close()`，服务关闭时需显式调用以释放连接池
- 移除内部 `Db` 类，连接相关类型改由 `src/types.ts`（构建后为 `dist/types.d.ts`）导出
- `find()` 空结果返回 `null`，不再是 `undefined`
- 无 `where` 条件的 `update()` / `delete()` 会直接抛错，不再发送空 SQL
- `name()` / `table()` 只重置表相关状态，不再清空已设置的查询条件
- 要求 Node.js 18+，依赖升级至 `mysql2` 3.x

### 修复

- `where({ id: ['>', 1] })` 及同字段多条件被错误降级为 `=`
- `whereOr()` 串联丢失 `OR`
- 运算符别名 `eq/gt/lt/neq/elt/egt` 输出非法 SQL
- `join()` 传入已带前缀的表名时生成空表名
- `where('id', 'null')` 依赖条件字符串判断
- `BETWEEN` 参数被包裹为嵌套数组
- 查询失败时状态未清理、连接未正确归还
- `isArray(null)` 抛出 `TypeError`

### 工程化

- 新增 GitHub Actions CI 与 tag 触发的发布工作流
- 同时输出 CommonJS 与 ESM，修正 `main` / `types` / `exports` / `files`
- 构建前清理 `dist`，避免残留旧声明文件
