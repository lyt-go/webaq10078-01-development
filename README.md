# 河道巡查记录台

记录河道巡查的水质数据、排污口状况与岸线变化，按河段追踪治理进展。

界面使用 Vue 3 + Vite + TypeScript。业务数据由
`frontend/src/data/` 下的本地数据层提供：首次打开用示例数据播种，之后的登记、筛选与状态流转
结果都持久化在浏览器 `localStorage` 里，刷新或重开浏览器都还在。dev server 已关掉自动打开页面，
启动后按终端打印的地址手工打开。

## 目录结构

```text
.
├── frontend/                 Vue 3 + Vite + TypeScript 前端（唯一运行单元）
│   ├── src/views/WorkbenchView.vue|tsx  全部模块共享工作台
│   ├── src/domain/           每个模块独立数据计算与状态逻辑
│   ├── src/api/local-service.ts   本地数据服务：列表、筛选、动作流转、导出
│   ├── src/data/             模块元数据 / 示例数据 / localStorage 持久化
│   └── vite.config.ts        dev server 配置（open: false，无 /api 代理）
├── .gitignore
└── docker-compose.yml
```

## 启动

```bash
cd frontend
npm ci
npm run dev
```

前端默认监听 `http://127.0.0.1:5173/`，dev server 不会自动打开浏览器，需要自己访问。

生产构建：

```bash
cd frontend
npm run build
```

## 业务模块

| 模块 | 目录 | 业务对象 | 主要字段 |
| --- | --- | --- | --- |
| 巡查河段 | `river_section` | 巡查河段 | 河段编号、河流名称、起止桩号 |
| 水质检测 | `water_quality` | 水质检测 | 检测断面、溶解氧、氨氮含量 |
| 排污口登记 | `outfall_log` | 排污口登记 | 排污口编号、排放类型、排放状态 |
| 岸线冲刷 | `bank_erosion` | 岸线冲刷 | 坍塌位置、坍塌长度、严重程度 |
| 水位记录 | `water_level` | 水位记录 | 观测时刻、水位高程、流量数值 |
| 垃圾漂浮 | `trash_log` | 垃圾漂浮 | 漂浮物类型、覆盖面积、发现位置 |
| 藻华监测 | `algae_bloom` | 藻华监测 | 藻类密度、水华面积、监测日期 |
| 鱼类调查 | `fish_survey` | 鱼类调查 | 鱼种名称、捕获数量、调查方法 |
| 堤防病害 | `embank_damage` | 堤防病害 | 病害类型、病害位置、严重等级 |
| 采砂监控 | `sand_mining` | 采砂监控 | 采砂位置、采砂规模、许可编号 |
| 现场照片 | `photo_log` | 现场照片 | 拍摄位置、拍摄方向、拍摄日期 |
| 雨量观测 | `rainfall` | 雨量观测 | 观测时段、降雨量、降雨强度 |
| 交班记录 | `shift_log` | 交班记录 | 交班时刻、交班人员、接班人员 |
| 设备维护 | `equip_maint` | 设备维护 | 设备名称、维护类型、维护日期 |
| 月度报告 | `monthly_report` | 月度报告 | 报告月份、水质达标率、排污口状态 |
| 治理工程 | `restoration` | 治理工程 | 工程名称、治理河段、工程进度 |
| 应急预案 | `emergency_plan` | 应急预案 | 预案名称、适用范围、激活条件 |
| 执法记录 | `punishment_log` | 执法记录 | 违法类型、处罚金额、下达日期 |

## 专项工作台

- 断面观测对照读取青石桥、南汊闸和西洲渡口的示例手簿。选中观测后可按原站点与观测号抄入水位记录，在水位记录中登记或通知。
- 现场交接册读取随项目提供的班次示例，也可打开同格式的本地 JSON。勾选单据后送入对应工作台，登记号保留交接册编号和原单号。每条签收结果单独显示。
- 公示月报按月份读取已经发布的摘要和明细。从已发版本发起的复核进入月度报告，保留版本号供之后查询。

## 约定

- 所有模块共享 `frontend/src/views/WorkbenchView.vue|tsx`，读写统一走
  `frontend/src/api/local-service.ts`。
- 字段、状态、动作与流转目标集中在 `frontend/src/data/modules.ts`；示例数据在
  `frontend/src/data/seed.ts`。
- 状态流转由 `local-service.ts` 统一落盘，模块级字段校验和动作规则在
  `frontend/src/domain/<模块>.ts`，共享页面不写业务判断。
- 想回到初始数据：清掉浏览器里 `river-patrol-webaq10078:entries` 这一项，或调用 `resetModule(模块)`。
