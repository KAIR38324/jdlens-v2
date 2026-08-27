# ADR-M2-003：逐跳解析并固定地址的 SSRF 安全抓取

- 状态：Accepted
- 日期：2026-08-27

## 决策

API-05 不使用通用自动重定向客户端。每个初始 URL 和 30x 跳转先做 WHATWG URL 规范化，再解析全部 A/AAAA 并用结构化 IP 分类拒绝任一受限地址。验证通过后，Undici lookup 固定到已验证 IP，同时保留原 hostname 的 Host/SNI。最多 5 跳，每跳重复完整流程。

抓取只允许 HTML/XHTML/plain text，分别限制 DNS、连接、首部、正文、总时限、Header、压缩正文与解压正文；正文超限直接失败。服务端不执行 JavaScript、不使用浏览器绕过登录/验证码/付费墙，并移除脚本、样式、表单、导航、隐藏跟踪和常见 tracking query。

## 原因与后果

只在首次解析后交给普通客户端会暴露 redirect SSRF 和 DNS rebinding；只选择一个公网 DNS 结果会允许混合公私地址绕过。因此采用“任一受限即拒绝”和地址固定。代价是部分使用非常规端口、Unicode authority、混合 DNS 或需要 JS 的合法站点会被保守拒绝，并以冻结抓取/安全错误返回，符合 V2 安全优先边界。
