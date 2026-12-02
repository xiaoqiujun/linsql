#!/usr/bin/env node
const fs = require('fs')
const path = require('path')
const inquirer = require('inquirer')
const shell = require('shelljs')
const util = require('util')
const ora = require('ora')
const chalk = require('chalk')

const loading = ora()

const start = function (msg) {
	loading.text = chalk.blue(msg)
	loading.start()
}

const success = function (msg) {
	loading.stopAndPersist({
		symbol: chalk.green('✔'),
		text: chalk.green(msg),
	})
}
const stop = function () {
	loading.stop()
}
const fail = function (msg) {
	loading.fail(chalk.red(msg))
}

function resolve(dir) {
	return path.join(__dirname, '..', dir)
}

const readFile = util.promisify(fs.readFile)

/**
 * 执行命令并在失败时 reject，避免错误被静默吞掉。
 */
const exec = function (cmd) {
	return new Promise((resolve, reject) => {
		shell.exec(cmd, { silent: true }, (code, stdout, stderr) => {
			if (code === 0) {
				resolve(String(stdout || '').trim())
			} else {
				reject(new Error(String(stderr || stdout || `Command failed: ${cmd}`).trim()))
			}
		})
	})
}

const hasRegistry = process.argv.find((argv) => argv.startsWith('--registry'))
const registry = hasRegistry ? hasRegistry.split('=')[1] : 'https://registry.npmjs.org/'

const versionShell = {
	prerelease: 'npm version prerelease', //1.0.0 => 1.0.1-0
	prepatch: 'npm version prepatch', //v1.0.1-1 => v1.0.2-0
	preminor: 'npm version preminor', //v1.0.2-0 => v1.1.0-0
	premajor: 'npm version premajor', //v1.0.2-0 => v2.0.0-0
	patch: 'npm version patch', //v2.0.0-0 => v2.0.0
	minor: 'npm version minor', //v2.0.1 => v2.1.0
	major: 'npm version major', //v2.1.1 => v3.0.0
}
function compareVersion(v1, v2) {
	const version = []
	const state1 = v1.indexOf('-') > -1 ? v1.split('-') : (v1 + '-0').split('-')
	const state2 = v2.indexOf('-') > -1 ? v2.split('-') : (v2 + '-0').split('-')
	let version1 = state1[0].split('.')
	let version2 = state2[0].split('.')
	if (version1.length < 3) version1 = version1.concat('0')
	if (version2.length < 3) version2 = version2.concat('0')

	for (let i = 0; i < version1.length; i++) {
		let str = version2[i]
		if (version1[i] !== version2[i]) {
			str = chalk.green(version2[i])
		}
		version.push(str)
		if (i < 2) {
			version.push('.')
		}
	}
	if (state1[1] !== state2[1]) {
		version.push('-' + chalk.green(state2[1]))
	}

	return version.join('')
}
const versionPrompt = [
	{
		type: 'list',
		name: 'version',
		message: '请选择需要更新的版本号？（Please choose version number?）',
		choices: Object.keys(versionShell).map((version) => version),
	},
]

const publishingPrompt = [
	{
		type: 'list',
		name: 'publish',
		message: '是否现在发布？（Publish now?）',
		choices: [
			{ name: '是（Yes）', value: 'y' },
			{ name: '否（No）', value: 'n' },
		],
	},
]

const confirmPrompt = [
	{
		type: 'confirm',
		name: 'confirm',
		message: '是否需要自定义Registry?（Custom registry?）',
	},
]
const registryPrompt = [
	{
		type: 'input',
		name: 'registry',
		message: '输入自定义Registry：(Input custom registry:)',
		validate: (val) => {
			if (/^((https|http|ftp|rtsp|mms)?:\/\/)[^\s]+/g.test(val)) {
				return true
			}
			return 'Invalid registry url'
		},
	},
]

const bootstrap = async () => {
	const packageInfo = JSON.parse(await readFile(resolve('package.json'), 'utf8'))
	const currentVersion = 'v' + packageInfo.version

	const startPrompt = [
		{
			type: 'list',
			name: 'start',
			message: `是否开始发布代码？（Start publishing code?） Current version: ${currentVersion}`,
			choices: [
				{ name: '继续（continue）', value: 'continue' },
				{ name: '退出（exit）', value: 'exit' },
			],
		},
	]
	const startStep = await inquirer.prompt(startPrompt)
	if (startStep.start === 'exit') {
		return process.exit(0)
	}

	// 1. 发布前必须有干净的 working tree
	const status = await exec('git status --porcelain')
	if (status) {
		throw new Error('Working tree is not clean. Commit or stash changes before publishing.')
	}

	// 2. 确认当前分支，正式版本只允许 main
	const branch = await exec('git rev-parse --abbrev-ref HEAD')
	shell.echo('Current branch: ' + chalk.green(branch))

	const versionStep = await inquirer.prompt(versionPrompt)
	const isPrerelease = versionStep.version.startsWith('pre')
	if (!isPrerelease && branch !== 'main') {
		throw new Error(`Stable releases must be published from main, current branch: ${branch}`)
	}
	if (isPrerelease && !['main', 'next'].includes(branch)) {
		throw new Error(`Pre-releases must be published from main or next, current branch: ${branch}`)
	}

	// 3. 先同步远端，再做版本提交
	start(`Pull current branch\n`)
	const pull = await exec(`git pull --ff-only origin ${branch}`)
	if (pull) shell.echo(pull)

	// 4. 版本提交会同时创建 tag
	start('Start Publish\n')
	const updatedVersion = await exec(`${versionShell[versionStep.version]} -m "chore(release): %s"`)
	shell.echo(`${currentVersion} => ${compareVersion(currentVersion, updatedVersion)}`)

	const nextVersion = updatedVersion.replace(/^v/, '')
	const distTag = nextVersion.includes('-') ? 'next' : 'latest'

	// 5. 发布前必须通过测试与构建
	start('Run tests and build\n')
	await exec('npm test')
	await exec('npm run build')
	success('Tests and build passed')

	start(`Push branch and tags\n`)
	await exec(`git push origin ${branch} --follow-tags`)
	success('Branch and tags pushed')

	const publishStep = await inquirer.prompt(publishingPrompt)
	if (publishStep.publish !== 'y') {
		stop()
		return
	}

	let targetRegistry = registry
	const confirmStep = await inquirer.prompt(confirmPrompt)
	if (confirmStep.confirm) {
		const inputStep = await inquirer.prompt(registryPrompt)
		targetRegistry = inputStep.registry
	}

	start('Publishing\n')
	await exec('npm whoami')
	await exec(`npm publish --tag ${distTag} --registry=${targetRegistry}`)
	success(`Publishing success! ${nextVersion} (dist-tag: ${distTag})`)
}

bootstrap().catch((err) => {
	fail(err && err.message ? err.message : String(err))
	shell.echo(chalk.yellow('If the version commit was created but publishing failed, run:'))
	shell.echo(chalk.yellow('  git reset --hard HEAD~1 && git tag -d <version>'))
	process.exit(1)
})
