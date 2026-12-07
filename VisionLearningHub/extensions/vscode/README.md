# Vision Learning Hub · 视觉学习

**0.23.0：没有 Python 也能一键开始。** Windows x64 用户安装插件后，可自动准备独立 Python、OpenCV、NumPy 和学习服务依赖；显示四阶段进度，支持取消、重试与环境复用，成功后进入平台。保留已有解释器与学习记录，新增学习环境终端。首次配置需要联网。[首次使用指南](https://github.com/CaoYujie-code/VisionLearningHub/blob/main/VisionLearningHub/docs/首次自动配置环境指南-0.23.0.md)。

**0.22.0：记录下一步与卡点，建立自己的复习清单。** 学习台新增“下一步学 / 暂时卡住 / 待复习”三种个人安排，支持备注、筛选、搜索、局部清除及随笔记导出；保存失败保留输入，未保存编辑有离开保护。安排与正式成绩独立，并纳入完整备份。[使用指南](https://github.com/CaoYujie-code/VisionLearningHub/blob/main/VisionLearningHub/docs/学习安排与卡点复习指南-0.22.0.md)。

**0.21.0：把学习记录集中到“我的学习台”。** 首页可检索题目与观察笔记，筛选继续学习、结果待检查和待正式验收的题；一键恢复图解位置或回原题练习，并导出全部图解笔记。自查、导入状态与正式成绩分别显示，覆盖现有 **44 道基础题**。[使用指南](https://github.com/CaoYujie-code/VisionLearningHub/blob/main/VisionLearningHub/docs/学习台与笔记复习指南-0.21.0.md)。

**0.20.0：看清试放、失败和撤销，基础图解全部覆盖。** A06 新增六步回溯图解与四种场景，展示真实搜索事件、棋盘时间线以及 None 与合法空解 [] 的区别。累计 **44 / 44 道基础图解、137 步、137 组参数配置**，支持 VS Code 手敲、结果导入和进度记忆。[学习指南](https://github.com/CaoYujie-code/VisionLearningHub/blob/main/VisionLearningHub/docs/回溯拼图分步学习指南-0.20.0.md)。

**0.19.0：把处理步骤接成碎片检测器。** T14 新增七步图解、四组场景，连接背景分割、开闭运算、轮廓、几何描述与字典交付。展示相邻纸片误连的失败过程，区分“复现演示”与“场景成功”；累计 **43 / 44 道图解、131 步、133 组参数配置**。[学习指南](https://github.com/CaoYujie-code/VisionLearningHub/blob/main/VisionLearningHub/docs/碎片检测器分步联调指南-0.19.0.md)。

**0.18.0：从评价布局到选择候选。** T10 新增五步图解、四种场景：逐候选计数、覆盖与重叠、双约束筛选、原下标返回和无解展示。通过重排、目标外重叠与多个合法布局理解选择规则；累计 **42 / 44 道图解、124 步、129 组参数配置**。[学习指南](https://github.com/CaoYujie-code/VisionLearningHub/blob/main/VisionLearningHub/docs/候选筛选与无解处理指南-0.18.0.md)。

**0.17.0：看懂结果，再定位下一步。** 全部 41 道图解增加数组与预览读法，解释 shape、dtype、原值范围和非零元素；新增分步检查清单，区分漏保存、无法比较、数值差异与本次一致，支持跳转和键盘定位。小数值不再被固定两位小数显示成零。[学习指南](https://github.com/CaoYujie-code/VisionLearningHub/blob/main/VisionLearningHub/docs/结果阅读与分步排查指南-0.17.0.md)。

**0.16.0：从原文定位标签与日志错误。** Y01、L01 新增 7 步：标签解析与边界检查、坏行定位、日志级别与累计状态，以及 None/空正文的区别。新增原始文本下标表，累计 **41 / 44 道基础题、119 步、125 组参数配置**。[学习指南](https://github.com/CaoYujie-code/VisionLearningHub/blob/main/VisionLearningHub/docs/标签与日志排错图解指南-0.16.0.md)。

**0.15.0：图案怎样匹配、坐标怎样标定。** T11、T13 新增 9 个步骤：旋转对照、误差表、差异图、仿射设计矩阵、拟合系数与独立检查误差。累计 **39 / 44 道基础题、112 步、119 组参数配置**，支持原生手敲、真实结果导入和差异定位。[学习指南](https://github.com/CaoYujie-code/VisionLearningHub/blob/main/VisionLearningHub/docs/图案匹配与坐标标定图解指南-0.15.0.md)。

**0.14.0：首轮之后，围绕一个目标继续学。** 新增碎片检测、拼图几何、YOLO 数据与后处理、嵌入式数据准备四条路线，记住目标并按当前代码验收进度推荐下一题。T07–T14 补齐起步卡，累计 16 张；术语解释增至 24 个。练习支持路线内前后题跳转与保存保护。[目标路线指南](https://github.com/CaoYujie-code/VisionLearningHub/blob/main/VisionLearningHub/docs/目标路线与进阶起步指南-0.14.0.md)。

**0.13.0：更容易迈出第一步。** 首页增加首轮八题推荐；P01、P02、T01–T06 增加“拿到什么 / 交出什么 / 先试哪一步”起步卡。基础练习提供 18 个术语小例子与 4 类排查指引，图解页聚焦分步实验，返回原题再验收。修复快速切标签时草稿尚未保存的问题，T01 示例改用原生 NumPy/OpenCV 读图。[新手使用指南](https://github.com/CaoYujie-code/VisionLearningHub/blob/main/VisionLearningHub/docs/新手起步与排查指南-0.13.0.md)。

**0.12.0：图解覆盖 37 / 44 道基础题，累计 103 步、113 组参数配置。** 新增 Y02–Y05、L02–L03 六题：检测框坐标还原、Precision/Recall、分组泄漏、检测框匹配、图像行步幅与延迟统计。新题原始数值表带中文列名，支持独立手敲、真实结果导入和差异定位；Y02 随包提供原图素材。[学习指南](https://github.com/CaoYujie-code/VisionLearningHub/blob/main/VisionLearningHub/docs/检测评价与部署图解指南-0.12.0.md)。

**0.11.0：图解覆盖 31 / 44 道基础题，累计 84 步、95 组参数配置。** 新增数组筛选与统计、轮廓中心与角点、旋转平移、拼图覆盖、多帧稳定、IoU 和 NMS 共 8 题。导入自己的中间结果后，可查看数值差异并跳到首个有差异的步骤；支持空结果表格与可记忆的图解题筛选。[学习与操作指南](https://github.com/CaoYujie-code/VisionLearningHub/blob/main/VisionLearningHub/docs/几何与数组图解指南-0.11.0.md)。

**0.10.0：逐步图解覆盖 23 / 44 道基础题。** 新增 15 题，累计 58 个步骤、71 组可选参数配置，覆盖 T01–T06、A01–A03 和全部 V01–V14。直方图、Gamma 曲线、透视矩阵、连通域标签和距离 / 响应热力图按数据含义展示，支持手敲、真实结果导入与进度记忆。[扩展学习指南](https://github.com/CaoYujie-code/VisionLearningHub/blob/main/VisionLearningHub/docs/逐步图解扩展指南-0.10.0.md)。

**0.9.0：每一步都看清楚。** 首批 8 道基础题增加 18 个逐步图解：场景、处理前后图、代码与逐行解释、观察方向、错误排查和预测问题。支持同图缩放对照、27 组参数配置、默认参数比较、分步手敲与真实结果导入。观察笔记和学习位置本地记忆，正式题目成绩独立。详见[逐步图解指南](https://github.com/CaoYujie-code/VisionLearningHub/blob/main/VisionLearningHub/docs/逐步图解学习指南-0.9.0.md)。

**0.8.1：把会读函数变成会选方法。** 新增40道场景/参数理解自测，每个选项都有解释；本机保存提交次数和答错次数，支持跨题共享、待巩固筛选、备份恢复和题目更新后的重新判断。自测与代码验收进度分开。详见[使用指南](https://github.com/CaoYujie-code/VisionLearningHub/blob/main/VisionLearningHub/docs/函数理解自测-0.8.1.md)。

0.8.0 为现有 **44 道基础题**增加“函数与场景”：**40 组函数/算法组件讲解**，包含关键参数、输入输出类型、适用与不适用场景、常见错误、可独立运行的断言示例、改参实验和相关题目跳转。可按函数名或场景搜索，下载本题 Python 示例与离线讲义；VS Code 可直接打开独立示例，已有修改保留。阅读与示例运行不计通关。

E07 新增 ORB 特征、Hamming 筛选、RANSAC 定位、拟合对比、匹配器维修五个可自动检查的细分块，现有工程共 **50 个任务块**。匹配与定位可用标准或自己的上游结果；两类记录分开，完整工程仍需正式验收。

[函数学习指南与推荐顺序](https://github.com/CaoYujie-code/VisionLearningHub/blob/main/VisionLearningHub/docs/函数学习指南-0.8.0.md)

可选安装的本地学习扩展：33 章课程、44 道 Python 练习与9个多文件工程、12 种 OpenCV 图像实验、35 份官方资料、资料收藏与 SQLite 学习记录。

安装 VSIX 后，在 VS Code 打开学习文件夹，点击“视觉学习”。Windows x64 用户执行 **Vision: 一键配置学习环境**，即可联网自动准备 Python 和项目依赖；其他系统或已有环境可通过 **Vision: Python 环境设置与检查** 选择。Python / Pylance / Python Debugger 由用户自行选择安装，不会自动强制安装。

课程、图像和报告在学习面板中查看；代码位于 `.vision-learning/exercises/`，直接在原生编辑器编写。支持终端运行、断点调试、面板验收和测试资源管理器。

“记录与设置”支持备份恢复和三种清除范围，需要输入 `CLEAR`；清除记录保留源码。单题重置需另外确认，并先备份原代码。

禁用或卸载使用扩展面板标准操作，按提示重载窗口。学习记录和源码保留，需要时在卸载前主动导出或清除。后台服务随扩展停用关闭。

当前未上架扩展市场。完整安装、依赖、数据路径及功能边界见 [项目 README](https://github.com/CaoYujie-code/VisionLearningHub#readme)。YOLO 训练推理与板端联调尚未接入；Python 代码按当前用户权限执行。

0.3.1 支持 GitHub Releases 更新：执行 **Vision: 检查插件更新**；也可开启每 24 小时检查，新版本由用户点击后安装，无需手动导入。设置 `visionLearning.checkUpdates` 可关闭自动检查。私有仓库需通过 VS Code 登录有权限的 GitHub 账号。

0.4.0 新增缩放与增强、连通域、距离图、模板定位、HSV 环绕、帧差、数据划分审计、检测匹配、行步幅与延迟统计练习。学习路线可搜索知识点与题号；保留旧代码、笔记和通关记录。相机标定、特征匹配、光流与量化部署提供分步骤扩展任务，实机能力另行验收。

0.6.0 新增工程项目入口：批量计数、表面缺陷、单据校正和过线跟踪。你可以创建自己的函数与模块，读取内置公开图片、输出JSON/标注图，导出后在VS Code/PyCharm独立运行。每个项目5个实施阶段、5批验收输入，保存源码、阶段记录与复盘。

支持9个工程、50个可验证任务块与独立/引导双模式。切换模式保留代码，标准输入练习与完整工程成绩分开记录。

0.7.0 新增相机标定工程、37个专属小任务、9组对比实验与9道维修练习。基础练习入口始终回到基础题；复习前置题后可返回原工程任务。面板关闭后保留基础/工程位置和代码标签，页面切换前保存草稿；自查不计自动验收。
