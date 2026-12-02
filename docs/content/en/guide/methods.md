# Query Methods

All builder methods return the query instance, so calls can be chained. Unless stated otherwise, the examples assume MySQL with `prefix: 'sc_'` and show the SQL produced by `parse()`.

> `parse()` compiles a query without executing it and does not reset the builder. Create a fresh instance when you need to compile several independent queries.

## `name(names)`

Select one or more tables by name without the prefix. A string containing two whitespace-separated parts sets a table alias.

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

When a table has an alias, unqualified fields in `WHERE` are automatically prefixed with the first table alias (`t.id` above).

## `table(names)`

Select a table by its full name, including the prefix. Alias rules are the same as `name()`.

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

Use `alias()` when you want unqualified `WHERE` fields to be prefixed with the alias automatically.

## `field(fields)`

Specify the columns to return. The string is passed through as-is, so expressions and aliases are allowed.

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

Calling `field()` again replaces the previous value.

## `where(field, operator?, condition?)`

Append an `AND` condition. The method accepts a raw expression, a field plus condition, a field plus operator plus condition, or an object.

```ts
where(fields: string): Query
where(fields: string, condition: string | string[] | number | number[]): Query
where(fields: string, operator: string, condition: string | string[] | number | number[]): Query
where(fields: Record<string, WhereQuery>): Query
```

### Equivalent forms

All of the following produce the same SQL:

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

### Operators

Operators are case-insensitive.

| Operator | Alias | Description | Example output |
| --- | --- | --- | --- |
| `=` | `eq` | Equal to | `` `id` = ? `` |
| `>` | `gt` | Greater than | `` `id` > ? `` |
| `<` | `lt` | Less than | `` `id` < ? `` |
| `>=` | `egt` | Greater than or equal to | `` `id` >= ? `` |
| `<=` | `elt` | Less than or equal to | `` `id` <= ? `` |
| `<>` | `neq` | Not equal to | `` `id` <> ? `` |
| `like` | — | Pattern match | `` `username` LIKE ? `` |
| `between` | — | In range | `` `id` BETWEEN ? AND ? `` |
| `not between` | — | Not in range | `` `id` NOT BETWEEN ? AND ? `` |
| `in` | — | In a set | `` `id` IN (?) `` |
| `not in` | — | Not in a set | `` `id` NOT IN (?) `` |
| `null` | — | Is null | `` `id` IS NULL `` |
| `not null` | — | Is not null | `` `id` IS NOT NULL `` |

Date and time expressions are not supported yet.

### Basic operators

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

MySQL passes the whole array as one value for `IN (?)`, which mysql2 expands into a list. PostgreSQL uses one placeholder per item (`IN ($1, $2, $3)`).

### Multiple conditions on one field

Use an array of `[operator, value]` pairs. The pairs are joined with `AND` unless a logic keyword is provided.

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

### Field-to-field comparison

A dotted value is treated as another field reference instead of a bound parameter.

```ts
db.name('teacher').where({ 'a.id': ['=', 'b.id'] }).parse()
// SQL: SELECT * FROM sc_teacher WHERE a.id = b.id
// values: []
```

## `whereOr(field, operator?, condition?)`

The signatures match `where()`, but the new condition is joined with `OR`.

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

Set a table alias, either as a string or as a map of table name to alias.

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

`alias()` affects field references in `WHERE`, `ORDER BY`, and `GROUP BY` through the table-to-alias map.

## `limit(start, end?)`

Add pagination. Both `'1,5'` and `limit(1, 5)` are accepted.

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

PostgreSQL compiles `1,5` as `LIMIT 5 OFFSET 1`.

## `group(fields)`

Add a `GROUP BY` clause. Multiple fields are separated by commas.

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

Add `DISTINCT` to the select list.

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

Add a join. `joinType` defaults to `INNER` and accepts `INNER`, `LEFT`, `RIGHT`, or `FULL`.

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

The table string may contain an alias (`sc_student b`). The emitted join uses `table alias` without `AS`.

## `order(order)`

Add an `ORDER BY` clause. A string may contain several comma-separated fields; an object maps field names to directions. When the direction is omitted, `ASC` is used.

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

An invalid direction throws `Invalid order direction: '...'`.

## `comment(desc)`

Append a comment to the generated SQL for debugging and maintenance.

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

Line breaks in the comment are replaced with spaces.

## `transform(sql, values)`

Format a SQL statement with escaped values without executing it. This uses the active driver's formatter.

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

Compile the current query and return `{ sql, values }` without executing it.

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

`parse()` does not execute the statement and does not reset the builder.

## `getCollection()`

Return the internal collection object so you can inspect the accumulated state before compiling.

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

Close the connection pool of the current instance.

```ts
db.close(): Promise<void>
```

```ts
await db.close()
```

## Dialect differences

| Feature | MySQL | PostgreSQL |
| --- | --- | --- |
| Identifier quoting | Backticks: `` `id` `` | Double quotes: `"id"` |
| Placeholders | `?` | `$1`, `$2`, ... |
| `IN` condition | `IN (?)` with an array value | `IN ($1, $2, ...)` |
| Pagination | `LIMIT 1,5` | `LIMIT 5 OFFSET 1` |
| SQL comment | `##comment` | `-- comment` |
| Returning insert id | `insertId` | `RETURNING "id"` |

Table names in `FROM`, `JOIN`, `INSERT`, `UPDATE`, and `DELETE` are emitted as written, so only use valid identifiers.
