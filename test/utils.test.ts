import { each, empty, isArray, isBool, isInt, isObj, isPrimitive, isStr, toKeys, toLowerCase, toUpperCase, toValues } from '../src/utils'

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
