# NestJS + linsql

示例覆盖教师、学生、班级、课程四类资源的完整增删改查。

## 运行

```sh
npm install
cp .env.example .env   # Windows: Copy-Item .env.example .env
npm run dev
```

启动前请先执行 `examples/sql/schema.sql` 初始化数据库。

> 这里用 `ts-node` 运行，因为 NestJS 的依赖注入依赖 `emitDecoratorMetadata`，而 tsx/esbuild 不提供该能力。

## 页面

使用 EJS 模板渲染，通过 `setBaseViewsDir` / `setViewEngine` 加载 `views/` 目录。`<resource>` 取值为 `teachers`、`students`、`classes`、`courses`：

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/` | 首页导航 |
| GET | `/<resource>` | 列表：`field` + `order` + `select`，展示链式代码、`parse()` 生成的 SQL、绑定参数与结果 |
| GET | `/<resource>/new` | 新增表单 |
| POST | `/<resource>` | 新增：`insert`，结果页展示 `affectedRows` / `insertId` |
| GET | `/<resource>/:id` | 详情：`where('id', ?).limit(1).find()` |
| GET | `/<resource>/:id/edit` | 编辑表单 |
| POST | `/<resource>/:id` | 更新：`where('id', ?).update(...)` |
| POST | `/<resource>/:id/delete` | 删除：`where('id', ?).delete()` |
| GET | `/queries/complex` | 多表关联 + 条件组合 |
| GET | `/queries/stats` | 分组聚合 |

## 要点

- `DatabaseModule` 是全局动态模块，通过 `forRoot(config)` 创建唯一实例并以 `DB` token 导出。
- `DatabaseLifecycle` 实现 `OnApplicationShutdown`，在应用关闭时调用 `db.close()`。
- 在 `main.ts` 中调用 `app.enableShutdownHooks()`，确保关闭钩子被执行。
- `src/resources.ts` 集中定义资源与字段元数据，列表、表单和路由都由它驱动。
- `ResourceController` 用 `:resource` 参数承载四类资源的通用增删改查；`QueriesController` 必须先于它注册，保证 `/queries/*` 不被通用路由拦截。
- Service 通过构造函数注入 `@Inject(DB) private readonly db: LinSQL`。
- 控制器使用 `@Render('页面名')` 渲染 EJS 模板，模板文件不带扩展名；需要控制状态码时改用 `@Res()` + `res.render()`。
