# dsh-connect-deepseek-account

把本机 agent platform 已登录的 DeepSeek 账户接入为独立 LLM provider。插件只读取宿主的登录凭据，不自建 OAuth、不额外保存 token。

## 安装

在 agent platform 的插件管理中添加 Git 仓库地址：

```bash
dsh plugin add https://github.com/zp-innovation/dsh-connect-deepseek-account.git
```

发布到 npm 后也可以：

```bash
dsh plugin add dsh-connect-deepseek-account
```

安装后重启 agent platform，在设置中的 “DeepSeek 账户” 卡片查看登录状态与模型目录。

## 功能

- 通过 `ctx.credentials` 读取宿主 `deepseek-account-platform/default` 登录凭据。
- 注册独立 provider `deepseek-account-plugin`，避免与宿主内置 `deepseek-account` 冲突。
- 调用 `https://api.deepseek.com/models` 拉取模型目录，并在设置页展示登录状态与模型数。
- 使用 pi-ai OpenAI-compatible API，通过 `x-dsh-auth-token` 复用宿主登录态。

## 隐私

本仓库公开并发布到 npm，不得写入任何可反查到具体账号、机器或人的信息；示例统一使用占位符。

## 开发

```bash
npm install
npm run typecheck
npm run test
npm run build
npm run check
```
