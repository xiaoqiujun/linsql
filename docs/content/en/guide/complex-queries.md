# Complex Queries

Combine joins, aliases, grouped conditions, aggregation, ordering, and pagination in a single chain. The examples assume MySQL with `prefix: 'sc_'`.

## Multi-table join with grouped conditions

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

Joins are emitted in the order they are added. Dotted fields in `order()` and `group()` are quoted per segment (`` `a`.`id` ``), while dotted fields in `where()` are emitted as written (`a.status`).

## Precautions with `whereOr`

`whereOr()` appends `OR` directly without wrapping the preceding conditions in parentheses. The example above is evaluated as `(status AND score AND username) OR class`. Add `whereOr` as the last condition, or use same-field arrays for a localized `OR` group.

## Mixed conditions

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

The object shorthand supports primitive operator/value pairs. For `between` and `in` with array values, use the three-argument form, for example `where('a.id', 'in', [1, 2])`; `['between', [1, 4]]` inside an object is not recognized.

## Aggregation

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

`field()` is passed through as-is, so expressions and aliases work. Avoid interpolating untrusted input into `field()`.

## Complex updates and deletes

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

`update()` and `delete()` still require a `WHERE` condition.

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

## Reusing a builder

Terminal methods reset the builder after execution, so the same instance can be reused. `parse()` does not reset; call it before a terminal method and avoid mixing it into a chain that will execute later.
