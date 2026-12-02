# 参与贡献

[English](./CONTRIBUTING.md) | 简体中文

感谢你对 linsql 的关注。本文说明分支模型、提交规范以及 `main` 分支的保护要求。

## 分支模型

采用轻量的 trunk-based 模式，`main` 是唯一长期分支：

| 分支 | 用途 | 说明 |
|---|---|---|
| `main` | 唯一长期分支 | 始终可构建、可发布，受保护，不允许直接推送 |
| `feat/<简述>` | 新功能 | 从 `main` 切出，合并后删除 |
| `fix/<简述>` | 缺陷修复 | 从 `main` 切出，合并后删除 |
| `docs/<简述>` | 文档 | 从 `main` 切出，合并后删除 |
| `refactor/<简述>` | 重构 | 从 `main` 切出，合并后删除 |
| `chore/<简述>` | 构建、依赖、杂项 | 从 `main` 切出，合并后删除 |

- 分支名使用小写英文和连字符，例如 `feat/subquery-support`、`fix/between-array-parse`。
- 不设长期 `develop` 分支；常规开发中 `main` 是唯一集成分支。
- 同时维护多个大版本时（如 1.0 之后的 0.x），再按需增加 `release/<major>.x` 分支。

## 大型重构

如果是一次周期较长的大型重构（架构重写或破坏性 API 调整），从 `main` 切出一个长期分支 `next`，不要把改动堆在短期分支里：

```sh
git switch main
git pull
git switch -c next
git push -u origin next
```

- 从 `next` 切短期分支开发（如 `refactor/query-core`），PR 目标分支为 `next`。
- CI 同样会在 `next` 上运行；预发布版本从 `next` 发布，使用 npm 的 `next` 标签（如 `1.0.0-alpha.1`）。
- 重构完成后将 `next` 合并回 `main`，使用 **Merge commit 或 Rebase merge**（不要 Squash），随后打大版本 tag 并删除 `next`。
- 如果重构期间当前版本线仍需发补丁，从 `main` 切出 `release/<major>.x`，仅接收修复。

## 开发流程

1. Fork 仓库（维护者可直接在仓库内建分支）。
2. 从最新 `main` 切出短期分支：
   ```sh
   git switch main
   git pull
   git switch -c feat/your-feature
   ```
3. 完成改动，补充或更新 `test/` 下的用例。
4. 本地自测通过后推送并创建 Pull Request，目标分支为 `main`。
5. PR 合并采用 **Squash merge**，保证 `main` 历史线性；合并后删除源分支。

## 提交信息规范

遵循 [Conventional Commits](https://www.conventionalcommits.org/zh-hans/)：

```
<type>(<scope>): <subject>

[optional body]

[optional footer]
```

常用 `type`：

| type | 说明 |
|---|---|
| `feat` | 新功能 |
| `fix` | 缺陷修复 |
| `docs` | 文档变更 |
| `refactor` | 重构（不改变行为） |
| `test` | 测试相关 |
| `chore` | 构建、依赖、工具等 |
| `perf` | 性能优化 |

示例：

```
feat(query): 支持子查询
fix(where): 修复 between 参数为数组时的解析错误
docs: 补充 join 用法
chore(release): 0.1.16
```

存在破坏性变更时，在 footer 中写明：

```
BREAKING CHANGE: 移除 xxx 方法
```

## CI 与合并要求

每个 PR 以及推送至 `main` 或 `next` 的提交都会运行 [CI 工作流](.github/workflows/ci.yml)，包含：

1. `npm ci` 安装依赖
2. `npm test` 运行 Jest 测试
3. `npm run build` 执行 Rollup 构建

PR 必须满足以下条件才能合并：

- CI 全部通过
- 至少 1 名维护者批准（Approving review）
- 与 `main` 无冲突

## 维护者：main 分支保护配置

在 GitHub 仓库 **Settings → Branches → Add branch protection rule** 中为 `main` 配置：

- **Branch name pattern**：`main`
- 勾选 **Require a pull request before merging**
  - Require approvals：`1`
  - Dismiss stale pull request approvals when new commits are pushed
- 勾选 **Require status checks to pass before merging**
  - 添加状态检查：`build-test`
  - 勾选 Require branches to be up to date before merging
- 勾选 **Require linear history**（配合 Squash merge）
- 勾选 **Do not allow bypassing the above settings**（按团队情况选择是否包含管理员）
- 禁止 **Allow force pushes** 与 **Allow deletions**

为 `next` 分支配置同样的 `build-test` 状态检查；是否强制 1 个 approval 可选。`next` → `main` 的合并是线性历史规则的例外，需使用 Merge commit 或 Rebase merge，详见[大型重构](#大型重构)。

维护者本人也不直接向 `main` 推送功能代码；紧急修复同样通过 `fix/*` 分支和 PR 完成，以保证 CI 覆盖和变更可追溯。

## 版本与标签

- 版本号遵循 [SemVer](https://semver.org/lang/zh-CN/)：修复 → patch，新功能 → minor，破坏性变更 → major。
- 每次发布在 `main` 上打标签 `v<version>`（例如 `v0.1.16`），并推送标签：
  ```sh
  git push origin main --follow-tags
  ```
- 预发布版本使用 `-0`、`-beta.1` 等后缀，并发布到 npm 的 `next` 标签，避免影响 `latest`。
