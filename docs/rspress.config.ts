import { defineConfig } from 'rspress/config'

const repo = 'https://github.com/xiaoqiujun/linsql'

// GitHub Pages 项目站点部署在 /linsql/ 子路径下，构建时通过 DOCS_BASE 注入
const base = process.env.DOCS_BASE || '/'

export default defineConfig({
	root: 'content',
	base,
	title: 'linsql',
	description: 'A TypeScript wrapper for common node-mysql operations with a chainable API.',
	lang: 'en',
	logo: '/logo.svg',
	logoText: 'linsql',
	locales: [
		{
			lang: 'en',
			label: 'English',
			title: 'linsql',
			description: 'A TypeScript wrapper for common node-mysql operations with a chainable API.',
		},
		{
			lang: 'zh',
			label: '简体中文',
			title: 'linsql',
			description: '使用 TypeScript 封装 node-mysql 常用操作，支持链式调用。',
		},
	],
	themeConfig: {
		socialLinks: [{ icon: 'github', mode: 'link', content: repo }],
	},
})
