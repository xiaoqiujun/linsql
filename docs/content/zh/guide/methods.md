# 查询方法

所有构建方法都会返回查询实例，因此可以链式调用。除特别说明外，示例均使用 MySQL 与 `prefix: 'sc_'`，并展示 `parse()` 生成的 SQL。

> `parse()` 只编译查询，不执行语句，也不会重置查询器。需要连续编译多个独立查询时，请创建新的实例。

## `name(names)`

按表名选择一张或多张数据表，不包含配置的前缀。字符串中包含两个以空白分隔的部分时，第二部分会作为表别名。

```ts
name(names: string | string[]): Query
```

```ts
db.name('teacher').where('id', 1).parse()
// SQL: SELECT * FROM sc_teacher WHERE `id` = ?
// values: [1]

db.name(['teacher', 'student']).where('id', 1).parse()
// SQL: SELECT * FROM sc_teacher,sc_student WHERE `id` = ?
// values: [1]

db.name(['teacher t', 'student s']).where('id', 1).parse()
// SQL: SELECT * FROM sc_teacher AS t,sc_student AS s WHERE t.id = ?
// values: [1]
```

设置表别名后，`WHERE` 中未限定表名的字段会自动加上第一张表的别名（如上例的 `t.id`）。

## `table(names)`

按完整表名选择数据表，包含前缀。别名规则与 `name()` 相同。

```ts
table(names: string | string[]): Query
```

```ts
db.table('sc_teacher').where('username', '').parse()
// SQL: SELECT * FROM sc_teacher WHERE `username` = ?
// values: ['']

db.table('sc_teacher a').where('id', 1).parse()
// SQL: SELECT * FROM sc_teacher AS a WHERE `id` = ?
// values: [1]
```

如果希望 `WHERE` 中未限定表名的字段自动加上别名，请使用 `alias()`。

## `field(fields)`

指定返回的字段。字段串会原样输出，因此可以写表达式和别名。

```ts
field(fields: string): Query
```

```ts
db.table('sc_teacher').field('id,username,create_time').where('id', 1).parse()
// SQL: SELECT id,username,create_time FROM sc_teacher WHERE `id` = ?
// values: [1]

db.table('sc_teacher').field('id, username AS name').where('id', 1).parse()
// SQL: SELECT id, username AS name FROM sc_teacher WHERE `id` = ?
// values: [1]
```

重复调用 `field()` 会覆盖之前的值。

## `where(field, operator?, condition?)`

追加 `AND` 条件。支持原生表达式、字段加条件、字段加表达式加条件，以及对象形式。

```ts
where(fields: string): Query
where(fields: string, condition: string | string[] | number | number[]): Query
where(fields: string, operator: string, condition: string | string[] | number | number[]): Query
where(fields: Record<string, WhereQuery>): Query
```

### 等价写法

以下写法生成的 SQL 相同：

```ts
db.name('teacher').where("username = ''").parse()
// SQL: SELECT * FROM sc_teacher WHERE username = ''
// values: []

db.name('teacher').where('username', '').parse()
// SQL: SELECT * FROM sc_teacher WHERE `username` = ?
// values: ['']

db.name('teacher').where('username', '=', '').parse()
// SQL: SELECT * FROM sc_teacher WHERE `username` = ?
// values: ['']

db.name('teacher').where({ username: '' }).parse()
// SQL: SELECT * FROM sc_teacher WHERE `username` = ?
// values: ['']

db.name('teacher').where({ username: ['=', ''] }).parse()
// SQL: SELECT * FROM sc_teacher WHERE `username` = ?
// values: ['']
```

### 表达式

表达式不区分大小写。

| 表达式 | 别名 | 说明 | 示例输出 |
| --- | --- | --- | --- |
| `=` | `eq` | 等于 | `` `id` = ? `` |
| `>` | `gt` | 大于 | `` `id` > ? `` |
| `<` | `lt` | 小于 | `` `id` < ? `` |
| `>=` | `egt` | 大于等于 | `` `id` >= ? `` |
| `<=` | `elt` | 小于等于 | `` `id` <= ? `` |
| `<>` | `neq` | 不等于 | `` `id` <> ? `` |
| `like` | — | 模糊查询 | `` `username` LIKE ? `` |
| `between` | — | 区间查询 | `` `id` BETWEEN ? AND ? `` |
| `not between` | — | 不在区间 | `` `id` NOT BETWEEN ? AND ? `` |
| `in` | — | in 查询 | `` `id` IN (?) `` |
| `not in` | — | 不在 in 查询 | `` `id` NOT IN (?) `` |
| `null` | — | 为 null | `` `id` IS NULL `` |
| `not null` | — | 不为 null | `` `id` IS NOT NULL `` |

时间相关表达式暂不支持。

### 常用表达式示例

```ts
db.name('teacher').where('id', '>', 1).parse()
// SQL: SELECT * FROM sc_teacher WHERE `id` > ?
// values: [1]

db.name('teacher').where('username', 'like', '%张').parse()
// SQL: SELECT * FROM sc_teacher WHERE `username` LIKE ?
// values: ['%张']

db.name('teacher').where('id', 'between', [1, 4]).parse()
// SQL: SELECT * FROM sc_teacher WHERE `id` BETWEEN ? AND ?
// values: [1, 4]

db.name('teacher').where('id', 'in', [1, 2, 3]).parse()
// SQL: SELECT * FROM sc_teacher WHERE `id` IN (?)
// values: [[1, 2, 3]]

db.name('teacher').where('id', 'not in', [1, 2, 3]).parse()
// SQL: SELECT * FROM sc_teacher WHERE `id` NOT IN (?)
// values: [[1, 2, 3]]

db.name('teacher').where('id', 'null').parse()
// SQL: SELECT * FROM sc_teacher WHERE `id` IS NULL
// values: []

db.name('teacher').where('id', 'not null').parse()
// SQL: SELECT * FROM sc_teacher WHERE `id` IS NOT NULL
// values: []
```

MySQL 会把整个数组作为一个参数传给 `IN (?)`，由 mysql2 展开为列表；PostgreSQL 则为每个元素生成一个占位符（`IN ($1, $2, $3)`）。

### 同一字段的多个条件

使用 `[表达式, 值]` 数组。多个条件默认用 `AND` 连接，也可以插入 `or` / `and`。

```ts
db.name('teacher').where({ id: [['>', 1], ['<', 10]] }).parse()
// SQL: SELECT * FROM sc_teacher WHERE (`id` > ? AND `id` < ?)
// values: [1, 10]

db.name('teacher').where({ id: [['>', 1], 'or', ['<', 10]] }).parse()
// SQL: SELECT * FROM sc_teacher WHERE (`id` > ? OR `id` < ?)
// values: [1, 10]

db.name('teacher')
  .where({ username: [['like', '%张'], 'or', ['like', '张%']] })
  .parse()
// SQL: SELECT * FROM sc_teacher WHERE (`username` LIKE ? OR `username` LIKE ?)
// values: ['%张', '张%']
```

### 字段之间的比较

带点号的值会被识别为另一个字段引用，而不是参数。

```ts
db.name('teacher').where({ 'a.id': ['=', 'b.id'] }).parse()
// SQL: SELECT * FROM sc_teacher WHERE a.id = b.id
// values: []
```

## `whereOr(field, operator?, condition?)`

参数形式与 `where()` 相同，但新条件使用 `OR` 连接。

```ts
db.name('teacher').where('status', 1).whereOr('status', 2).parse()
// SQL: SELECT * FROM sc_teacher WHERE `status` = ? OR `status` = ?
// values: [1, 2]

db.name('teacher')
  .where('status', 1)
  .whereOr({ username: ['like', '%张'] })
  .parse()
// SQL: SELECT * FROM sc_teacher WHERE `status` = ? OR `username` LIKE ?
// values: [1, '%张']
```

## `alias(names)`

设置表别名，可以传字符串或表名到别名的映射。

```ts
alias(names: string | Record<string, string>): Query
```

```ts
db.table('sc_teacher').alias('a').where('username', '').parse()
// SQL: SELECT * FROM sc_teacher AS a WHERE a.username = ?
// values: ['']

db.table(['sc_teacher', 'sc_student'])
  .alias({ sc_teacher: 'a', sc_student: 'b' })
  .where('id', 1)
  .parse()
// SQL: SELECT * FROM sc_teacher AS a,sc_student AS b WHERE a.id = ?
// values: [1]
```

`alias()` 通过表名到别名的映射，影响 `WHERE`、`ORDER BY` 和 `GROUP BY` 中的字段引用。

## `limit(start, end?)`

设置分页。`'1,5'` 与 `limit(1, 5)` 两种写法都支持。

```ts
limit(start: string | number, end?: number): Query
```

```ts
db.table('sc_teacher').where('id', 1).limit('1,5').parse()
// SQL: SELECT * FROM sc_teacher WHERE `id` = ? LIMIT 1,5
// values: [1]

db.table('sc_teacher').where('id', 1).limit(1, 5).parse()
// SQL: SELECT * FROM sc_teacher WHERE `id` = ? LIMIT 1,5
// values: [1]
```

PostgreSQL 会把 `1,5` 编译为 `LIMIT 5 OFFSET 1`。

## `group(fields)`

追加 `GROUP BY` 子句。多个字段用逗号分隔。

```ts
group(fields: string): Query
```

```ts
db.table('sc_teacher').where('status', 1).group('id').parse()
// SQL: SELECT * FROM sc_teacher WHERE `status` = ? GROUP BY `id`
// values: [1]

db.table('sc_teacher').group('id, username').parse()
// SQL: SELECT * FROM sc_teacher GROUP BY `id`,`username`
// values: []
```

## `distinct(isDistinct)`

在查询字段前追加 `DISTINCT`。

```ts
distinct(isDistinct: boolean): Query
```

```ts
db.table('sc_teacher').field('username').distinct(true).parse()
// SQL: SELECT DISTINCT username FROM sc_teacher
// values: []

db.table('sc_teacher').field('username').distinct(false).parse()
// SQL: SELECT username FROM sc_teacher
// values: []
```

## `join(table, condition, joinType?)`

追加关联查询。`joinType` 默认 `INNER`，可选 `INNER`、`LEFT`、`RIGHT`、`FULL`。

```ts
join(table: string, condition: string, joinType?: 'INNER' | 'LEFT' | 'RIGHT' | 'FULL'): Query
```

```ts
db.table('sc_teacher')
  .alias('a')
  .join('sc_student b', 'a.username = b.teacher_name')
  .where('id', 1)
  .parse()
// SQL: SELECT * FROM sc_teacher AS a INNER JOIN sc_student b ON a.username = b.teacher_name WHERE a.id = ?
// values: [1]

db.table('sc_teacher')
  .alias('a')
  .join('sc_student b', 'a.username = b.teacher_name', 'LEFT')
  .where('id', 1)
  .parse()
// SQL: SELECT * FROM sc_teacher AS a LEFT JOIN sc_student b ON a.username = b.teacher_name WHERE a.id = ?
// values: [1]

db.table('sc_teacher')
  .join('sc_student b', 'sc_teacher.id = b.teacher_id', 'RIGHT')
  .parse()
// SQL: SELECT * FROM sc_teacher RIGHT JOIN sc_student b ON sc_teacher.id = b.teacher_id
// values: []
```

表名字符串可以携带别名（如 `sc_student b`）。生成的 JOIN 使用 `表名 别名` 形式，不添加 `AS`。

## `order(order)`

追加 `ORDER BY` 子句。字符串可以包含多个逗号分隔的字段；对象形式将字段名映射到排序方向。省略方向时默认使用 `ASC`。

```ts
order(order: string | Record<string, 'ASC' | 'DESC'>): Query
```

```ts
db.table('sc_teacher').where('id', 1).order('id DESC').parse()
// SQL: SELECT * FROM sc_teacher WHERE `id` = ? ORDER BY `id` DESC
// values: [1]

db.table('sc_teacher').where('id', 1).order('id DESC, username ASC').parse()
// SQL: SELECT * FROM sc_teacher WHERE `id` = ? ORDER BY `id` DESC,`username` ASC
// values: [1]

db.table('sc_teacher').order('id').parse()
// SQL: SELECT * FROM sc_teacher ORDER BY `id` ASC
// values: []

db.table('sc_teacher').order({ id: 'DESC', username: 'ASC' }).parse()
// SQL: SELECT * FROM sc_teacher ORDER BY `id` DESC,`username` ASC
// values: []
```

方向不合法时会抛出 `Invalid order direction: '...'`。

## `comment(desc)`

在生成的 SQL 中追加注释，便于调试与维护。

```ts
comment(desc: string): Query
```

```ts
// MySQL
db.table('sc_teacher').comment('Query sc_teacher').where('id', 1).parse()
// SQL: SELECT * FROM sc_teacher WHERE `id` = ? ##Query sc_teacher
// values: [1]

// PostgreSQL
db.table('sc_teacher').comment('Query sc_teacher').where('id', 1).parse()
// SQL: SELECT * FROM sc_teacher WHERE "id" = $1 -- Query sc_teacher
// values: [1]
```

注释中的换行会被替换为空格。

## `transform(sql, values)`

使用参数转义格式化 SQL 语句，但不执行。具体格式化方式由当前驱动决定。

```ts
transform(sql: string, values: any[]): string
```

```ts
// MySQL
db.transform('SELECT * FROM sc_teacher WHERE username = ?', ['张三'])
// SELECT * FROM sc_teacher WHERE username = '张三'

// PostgreSQL
db.transform('SELECT * FROM sc_teacher WHERE username = $1', ['张三'])
// SELECT * FROM sc_teacher WHERE username = '张三'
```

## `parse()`

编译当前查询并返回 `{ sql, values }`，不执行语句。

```ts
parse(): { sql: string; values: any[] }
```

```ts
const query = db.name('teacher').where('username', '').where('id', 'in', [1, 2]).parse()
// {
//   sql: 'SELECT * FROM sc_teacher WHERE `username` = ? AND `id` IN (?)',
//   values: ['', [1, 2]]
// }
```

`parse()` 不执行语句，也不会重置查询器。

## `getCollection()`

返回内部查询收集器对象，便于在编译前查看当前累积的状态。

```ts
db.name('teacher').field('id').where('id', 1).getCollection()
// {
//   table: ['sc_teacher'],
//   alias: {},
//   join: {},
//   field: 'id',
//   where: [ ... ],
//   ...
// }
```

## `close()`

关闭当前实例的连接池。

```ts
db.close(): Promise<void>
```

```ts
await db.close()
```

## 方言差异

| 特性 | MySQL | PostgreSQL |
| --- | --- | --- |
| 标识符引用 | 反引号：`` `id` `` | 双引号：`"id"` |
| 占位符 | `?` | `$1`、`$2`…… |
| `IN` 条件 | `IN (?)`，值为数组 | `IN ($1, $2, ...)` |
| 分页 | `LIMIT 1,5` | `LIMIT 5 OFFSET 1` |
| SQL 注释 | `##comment` | `-- comment` |
| 返回插入 ID | `insertId` | `RETURNING "id"` |

`FROM`、`JOIN`、`INSERT`、`UPDATE`、`DELETE` 中的表名会原样输出，请只使用合法的标识符。
