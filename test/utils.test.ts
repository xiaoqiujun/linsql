import {
	each,
	empty,
	has,
	isArray,
	isBool,
	isDate,
	isFn,
	isInt,
	isNull,
	isObj,
	isPrimitive,
	isRegExp,
	isStr,
	isSymbol,
	isUndefined,
	toKeys,
	toLowerCase,
	toUpperCase,
	toValues,
} from '../src/core/utils'

describe('utils', () => {
	it('基础类型判断', () => {
		expect(isStr('a')).toBe(true)
		expect(isStr(1)).toBe(false)
		expect(isInt(1)).toBe(true)
		expect(isInt('1')).toBe(false)
		expect(isBool(false)).toBe(true)
		expect(isObj({})).toBe(true)
		expect(isObj([])).toBe(false)
		expect(isPrimitive('a')).toBe(true)
		expect(isPrimitive({})).toBe(false)
	})

	it('isArray', () => {
		expect(isArray([])).toBe(true)
		expect(isArray({})).toBe(false)
		expect(isArray(null)).toBe(false)
		expect(isArray(undefined)).toBe(false)
	})

	it('empty 只把 undefined/null/空字符串视为空', () => {
		expect(empty(undefined)).toBe(true)
		expect(empty(null)).toBe(true)
		expect(empty('')).toBe(true)
		expect(empty(0)).toBe(false)
		expect(empty([])).toBe(false)
	})

	it('toKeys / toValues', () => {
		expect(toKeys({ a: 1, b: 2 })).toEqual(['a', 'b'])
		expect(toValues({ a: 1, b: 2 })).toEqual([1, 2])
	})

	it('each 遍历数组与对象', () => {
		const arr: number[] = []
		each([1, 2], (v: number) => arr.push(v))
		expect(arr).toEqual([1, 2])

		const obj: string[] = []
		each({ a: 1, b: 2 }, (v: number, k: string) => obj.push(`${k}${v}`))
		expect(obj).toEqual(['a1', 'b2'])
	})

	it('大小写转换（ASCII）', () => {
		expect(toUpperCase('ab')).toBe('AB')
		expect(toLowerCase('AB')).toBe('ab')
	})
})

describe('utils edge cases', () => {
	it('isNull / isUndefined / isDate / isFn / isRegExp / isSymbol', () => {
		expect(isNull(null)).toBe(true)
		expect(isNull(undefined)).toBe(false)
		expect(isUndefined(undefined)).toBe(true)
		expect(isUndefined(null)).toBe(false)
		expect(isDate(new Date())).toBe(true)
		expect(isDate('2026-01-01')).toBe(false)
		expect(isFn(() => 1)).toBe(true)
		expect(isRegExp(/a/)).toBe(true)
		expect(isSymbol(Symbol('a'))).toBe(true)
	})

	it('toKeys / toValues 对非对象返回空数组', () => {
		expect(toKeys(null)).toEqual([])
		expect(toKeys('a')).toEqual([])
		expect(toValues([])).toEqual([])
		expect(toValues(undefined)).toEqual([])
	})

	it('has 仅匹配对象自有属性', () => {
		expect(has({ a: 1 }, 'a')).toBe(true)
		expect(has({ a: 1 }, 'b')).toBe(false)
		expect(has([], '0')).toBe(false)
	})

	it('大小写转换不影响数字与符号', () => {
		expect(toUpperCase('a1-')).toBe('A1-')
		expect(toLowerCase('A1-')).toBe('a1-')
	})

	it('each 对非函数 iteratee 不抛错', () => {
		expect(() => each([1, 2], null as any)).not.toThrow()
	})
})
