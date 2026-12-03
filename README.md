# 晴谷农场 · 静态交互原型

用于团队体验农场场景、24 块地块点选、选择种子、种植、浇水、收获、商店和仓库。

## 预览

Pages 发布成功后访问：https://wanf12333.github.io/farm-prototype/

实际发布结果见 [Actions](https://github.com/wanf12333/farm-prototype/actions/workflows/pages.yml)。首次部署需在 [Settings → Pages](https://github.com/wanf12333/farm-prototype/settings/pages) 将 Source 设置为 GitHub Actions。

[小满农场 Cocos 界面工作台](https://wanf12333.github.io/farm-prototype/cocos/) 可切换游戏农场、真实农场和小程序页面，使用浏览器本地演示数据。

公司预览可直接打开[游戏农场](https://xiaoman-farm.com/prototype/cocos/)、[真实农场](https://xiaoman-farm.com/prototype/cocos/#real)、[认养套餐](https://xiaoman-farm.com/prototype/cocos/#mpAdopt)或[鲜蔬礼包](https://xiaoman-farm.com/prototype/cocos/#mpGifts)。游戏首屏加载期间可打开界面目录。直接访问小程序页面时只加载对应的网页预览资源。鲜蔬礼包使用本机演示库存和示例地址。

[工作台版本清单](site/cocos/release.json)记录农场主仓提交、Cocos Creator 版本、游戏脚本和小程序模板摘要。

## 文件与使用

- `site/index.html`：页面入口。
- `site/assets/`：构建后的脚本、样式和图片。
- `site/art/`：画布使用的场景和作物图片。
- `.github/workflows/pages.yml`：上传 site 并发布 Pages。

这是静态单机原型，进度保存在当前浏览器。切换浏览器或设备不会同步，不含微信登录、多人、支付和云存档。

静态构建、7 项现有玩法测试与静态资源路径检查通过；迁移版浏览器交互回归尚未完成。所有素材仅用于本项目，未授予第三方再分发许可。

后续更新替换 site 中的构建产物并提交，GitHub Actions 自动重新发布。
