# CFA L1 刷题 App

把 **2025 CFA Program Curriculum Level I** 十卷教材的 1063 道课后题，做成一个可以装在安卓手机上、完全离线的刷题 App。

> 不是网页、不是 Anki 卡片，是真正的选择题刷题：点选项 → 立刻判对错 → 看解析。

## 下载

到 [Releases](https://github.com/3990432632-create/cfa-l1-quiz/releases) 下载 `CFA_L1_刷题_v1.0.apk`，传到安卓手机安装即可（Android 5.1+，首次安装需允许「未知来源」）。

## 功能

- **题库**：10 卷全覆盖（数量方法 / 经济学 / 公司发行人 / 财报 / 权益 / 固收 / 衍生品 / 另类 / 组合 / 道德），1063 道课后题，1305 个术语。
- **做题**：逐题作答，点选项立即判对错，显示中英双语解析。
- **错题本**：答错自动收录，重刷答对自动移出。
- **进度**：每卷 / 每章正确率、总进度，本地保存。
- **术语表**：1305 个英文术语，中英对照，可搜索。
- **离线**：所有数据打包在 App 内，不需要联网。

## 技术栈

- 纯前端单页（HTML + 原生 JS + CSS），无框架、无构建步骤。
- 题库数据：`www/data.js`（由 `scripts/generate_web_data.py` 从结构化 JSON 合并生成）。
- 打包：Capacitor 6 + Android WebView。

## 构建

需要：Node 18+、JDK 17、Android SDK（platforms;android-34 / build-tools;34.0.0）。

```bash
npm install                 # 安装 Capacitor
npx cap add android         # 生成 android/ 工程
npx cap sync                # 把 www/ 拷进 android assets
cd android
gradlew.bat assembleDebug   # Windows；macOS/Linux 用 ./gradlew
# 产物：android/app/build/outputs/apk/debug/app-debug.apk
```

## 目录

```
www/         前端源码（index.html / app.js / style.css / data.js）
scripts/     题库生成脚本
package.json, capacitor.config.json
```

## 免责声明

- 本题库内容来自 CFA Institute 公开出版的 **2025 Level I Curriculum** 课后题，版权归 CFA Institute 所有。
- 本项目仅用于**个人学习**，不用于商业用途，不售卖任何课程或资料。
- 中文解析由项目作者翻译，仅供参考；以官方英文原版为准。
- 若权利方认为内容侵权，请联系删除。
