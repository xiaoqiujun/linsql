# 复杂查询

在一次链式调用中组合关联、别名、分组条件、聚合、排序与分页。示例使用 MySQL 与 `prefix: 'sc_'`。

## 多表关联与分组条件

```ts
const rows = await db.name('teacher a')
  .join('student b', 'a.id = b.teacher_id', 'LEFT')
  .join('class c', 'c.id = a.class_id')
  .field('a.id, a.username, b.score, c.name')
  .where('a.status', 1)
  .where('b.score', 'between', [60, 100])
  .where('a.username', 'like', '张%')
  .whereOr('c.name', 'like', '%一班')
  .group('a.id')
  .order('b.score DESC, a.id ASC')
  .limit('0,10')
  .comment('复杂查询')
  .select()

// SQL: SELECT a.id, a.username, b.score, c.name
//      FROM sc_teacher AS a
//      LEFT JOIN sc_student b ON a.id = b.teacher_id
//      INNER JOIN sc_class c ON c.id = a.class_id
//      WHERE a.status = ? AND b.score BETWEEN ? AND ? AND a.username LIKE ? OR c.name LIKE ?
//      GROUP BY `a`.`id`
//      ORDER BY `b`.`score` DESC,`a`.`id` ASC
//      LIMIT 0,10 ##复杂查询
// values: [1, 60, 100, '张%', '%一班']
```

JOIN 按添加顺序输出。`order()` 与 `group()` 中的点号字段会逐段加引号（`` `a`.`id` ``），而 `where()` 中的点号字段会原样输出（`a.status`）。

## `whereOr` 的注意事项

`whereOr()` 会直接追加 `OR`，不会为前面的条件自动加括号。上例等价于 `(status AND score AND username) OR class`。建议把 `whereOr` 放在最后一个条件，或使用同字段数组构造局部的 `OR` 条件组。

## 混合条件

```ts
const rows = await db.name('teacher a')
  .where('a.status', 1)
  .where({
    'a.id': [['>=', 10], ['<=', 20]],
    'a.username': [['like', '张%'], 'or', ['like', '%三']],
  })
  .where('a.id', 'not in', [3, 4])
  .where('a.deleted_at', 'null')
  .whereOr('a.role', 'admin')
  .select()

// SQL: SELECT * FROM sc_teacher AS a
//      WHERE a.status = ? AND (a.id >= ? AND a.id <= ?) AND (a.username LIKE ? OR a.username LIKE ?)
//      AND a.id NOT IN (?) AND a.deleted_at IS NULL OR a.role = ?
// values: [1, 10, 20, '张%', '%三', [3, 4], 'admin']
```

对象简写只支持“表达式 + 基础值”的配对。`between`、`in` 等需要数组值的条件请使用三参数形式，例如 `where('a.id', 'in', [1, 2])`；对象中的 `['between', [1, 4]]` 不会被识别。

## 聚合查询

```ts
const rows = await db.name('teacher')
  .field('status, COUNT(*) AS total')
  .where('create_time', '>=', '2026-01-01')
  .group('status')
  .order('total DESC')
  .limit(10)
  .select()

// SQL: SELECT status, COUNT(*) AS total FROM sc_teacher
//      WHERE `create_time` >= ? GROUP BY `status` ORDER BY `total` DESC LIMIT 10
// values: ['2026-01-01']
```

`field()` 会原样输出，因此可以使用表达式与别名。请避免把不受信任的输入拼接到 `field()` 中。

## 复杂更新与删除

```ts
const affected = await db.name('teacher a')
  .where('a.status', 0)
  .where('a.id', 'in', [1, 2])
  .update({ username: 'x', status: 1 })

// SQL: UPDATE sc_teacher SET username = ?,status = ? WHERE a.status = ? AND a.id IN (?)
// values: ['x', 1, 0, [1, 2]]
```

```ts
const affected = await db.name('teacher a')
  .where('a.status', 0)
  .where('a.id', 'between', [10, 20])
  .delete()

// SQL: DELETE FROM sc_teacher WHERE a.status = ? AND a.id BETWEEN ? AND ?
// values: [0, 10, 20]
```

`update()` 与 `delete()` 仍然必须提供 `WHERE` 条件。

## PostgreSQL

```ts
const pg = linsql.create({
  driver: 'postgres',
  host: 'localhost',
  port: 5432,
  user: 'root',
  password: 'root',
  database: 'school',
  prefix: 'sc_',
})

const rows = await pg.name('teacher a')
  .join('student b', 'a.id = b.teacher_id', 'LEFT')
  .field('a.id, a.username, b.score')
  .where('a.status', 1)
  .where('a.id', 'in', [1, 2])
  .order('a.id DESC')
  .limit('10,5')
  .comment('复杂查询')
  .select()

// SQL: SELECT a.id, a.username, b.score FROM sc_teacher AS a
//      LEFT JOIN sc_student b ON a.id = b.teacher_id
//      WHERE a.status = $1 AND a.id IN ($2, $3)
//      ORDER BY "a"."id" DESC LIMIT 5 OFFSET 10 -- 复杂查询
// values: [1, 1, 2]
```

## 复用查询器

终结方法执行后会重置查询器，因此同一个实例可以继续复用。`parse()` 不会重置；请在终结方法之前调用，避免把它混入后续还要执行的链式调用中。
