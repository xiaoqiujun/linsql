import { nodeResolve } from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import typescript from "@rollup/plugin-typescript";
import json from "@rollup/plugin-json";
import { babel } from "@rollup/plugin-babel";
import copy from "rollup-plugin-copy";
import { readFileSync } from "node:fs";

// Rollup 4 的配置在 ESM 下运行，直接 import JSON 需要 import attributes，
// 这里用 fs 读取，兼容 Node 18。
const pkg = JSON.parse(
	readFileSync(new URL("./package.json", import.meta.url), "utf8")
);
const { name, version, dependencies, peerDependencies } = pkg;

const banner =
	"/*\n" +
	` * linsql v${version}\n` +
	` * (c) 2022-${new Date().getFullYear()} xiaoqiujun\n` +
	" * Released under the MIT License.\n" +
	" */";

const externalDeps = [
	...Object.keys(dependencies || {}),
	...Object.keys(peerDependencies || {}),
];

export default {
	input: "./src/index.ts",
	output: {
		// 打包出口
		file: "./dist/index.js",
		name: name,
		format: "cjs",
		exports: "named",
		banner,
	},
	// 依赖及其子路径（如 mysql2/promise）都保持 external
	external: (id) => externalDeps.some((dep) => id === dep || id.startsWith(`${dep}/`)),
	plugins: [
		// 打包插件
		nodeResolve(),
		commonjs(),
		json(),
		typescript({
			compilerOptions: {
				module: "ES2015",
				// 类型声明由 build:types (tsc --emitDeclarationOnly) 生成
				declaration: false,
				declarationMap: false,
			},
		}),
		babel({
			babelHelpers: "bundled",
			exclude: "node_modules/**",
		}),
		copy({
			targets: [
				{ src: "package.json", dest: "dist" },
				{ src: "LICENSE", dest: "dist" },
				{ src: "README.md", dest: "dist" },
			],
		}),
	],
};
