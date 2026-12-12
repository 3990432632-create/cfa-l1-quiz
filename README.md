# CFA L1 刷题 App（开源工具）

把 CFA 一级教材的课后题做成一个能装进安卓手机、完全离线的刷题 App。

> 这是一个**工具**：仓库自带 20 道示例题用于演示，完整题库需要你用自己的官方教材导入（见「生成完整题库」）。这样既不传播受版权保护的教材内容，你也能刷到全部题目。

## 下载

[Releases](https://github.com/3990432632-create/cfa-l1-quiz/releases) 里有**演示版 APK**（含 20 道示例题），装上先看效果。

完整版请按下面步骤自己生成。

## 功能

- 按卷 / 章节选题，逐题作答
- 点选项立刻判对错，显示解析（支持中英双语）
- 错题本：答错自动收录，重答对自动移出
- 正确率统计：每卷 / 全局进度
- 术语表：中英对照，可搜索
- 完全离线，不需要联网

## 生成完整题库

前提：你有 **2025 CFA Level I Curriculum** 的 EPUB（官方教材 / 学习平台可下载）。

1. 把 EPUB 放到一个目录，例如 `F:\CFA\epub`（文件名形如 `cfa-program2025L1V1.epub`）。
2. 修改 `scripts/extract.py` 里的 `EPUB_DIR` 指向该目录。
3. 运行：

```bash
python scripts/extract.py        # 生成 _data/v01.json ... v10.json
python scripts/build_data.py     # 生成 www/data.js（英文解析）
```

`build_data.py` 会优先读 `_data/zh_vNN.json`（如果你自己做了中文映射），没有就用英文版 `vNN.json`，此时解析为英文、术语表也一样。

4. 重新构建 APK（见下）。

## 构建 APK

需要：Node 18+、JDK 17、Android SDK（platforms;android-34 / build-tools;34.0.0）。

```bash
npm install                 # 安装 Capacitor
npx cap add android         # 生成 android/ 工程
npx cap sync                # 把 www/ 拷进 android assets
cd android && gradlew.bat assembleDebug   # macOS/Linux 用 ./gradlew
# 产物：android/app/build/outputs/apk/debug/app-debug.apk
```

## 目录

```
www/          前端源码（index.html / app.js / style.css / data.js 示例数据）
scripts/      extract.py（教材→JSON）、build_data.py（JSON→data.js）
package.json, capacitor.config.json
```

## 免责声明

- 本项目是**刷题工具**，仓库不包含受版权保护的教材原文。
- 题库内容版权归 **CFA Institute** 所有；使用本项目导入教材内容时，请确保你合法持有该教材，并仅用于个人学习。
- 不用于商业用途，不售卖任何课程或资料。
- 若权利方认为内容侵权，请联系删除。
