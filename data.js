// 日期为论文首次公开时间。scores 使用百分数，键为地图边长。仅有总分时只填写 overall 和 scope。
const catalogue = (() => {
  const paper = id => 'https://arxiv.org/html/' + id;
  const hf = name => 'https://huggingface.co/' + name;
  const git = name => 'https://github.com/' + name;
  const mirage = {date:'2025.06',venue:'CVPR 2026',url:paper('2506.17218v1#S4.T1'),size:7,repo:git('UMass-Embodied-AGI/Mirage')};
  const colvr = {date:'2026.05',venue:'NeurIPS 2026',url:paper('2605.08802v4#S4.T1'),size:7,repo:git('Oscar-dzy/CoLVR')};
  const latent = {date:'2026.04',venue:'NeurIPS 2026',format:'Oral',url:paper('2604.02097v2#S3.T4'),size:4,repo:git('SJTU-DENG-Lab/LatentUM')};
  const selfmark = {date:'2026.11',venue:'预印本',url:paper('2611.20278v1#S4.T3'),train:'多任务训练',trainNote:'含 1K VSP 地图'};
  const diff = {date:'2025.12',venue:'ICML 2026',url:paper('2512.24165v1'),size:20,repo:git('lcqysl/DiffThinker'),train:'30K 地图',trainNote:'L3–6 / 16 / 32',trainUrl:'https://raw.githubusercontent.com/lcqysl/DiffThinker/main/FrozenLake/gen.txt',scope:'L7–8 扩展 · L16/32 Super'};
  const selfcond = {date:'2026.10',venue:'ICLR 2027',url:paper('2610.19628v1'),repo:git('imzzy1201/self-conditioning-deep-reasoning'),train:'EndoCoT 数据',trainNote:'VSP-Super',trainUrl:hf('datasets/internlm/EndoCoT-Data/tree/main/VSP')};
  const sm = paper('2608.19669v2#S4.T1');
  const smSetup = paper('2608.19669v2#A4.SS1');
  const smTime = paper('2608.19669v2#A6.T11');
  const smPaper = {date:'2026.08',venue:'ICLR 2027',venueUrl:'https://mk322.github.io/publications/',url:sm};
  // A row belongs to a particular evaluation. Keep the original method and the evaluation source separate.
  function smRun(work, [l8,l16,l24,l32], k, ms) {
    const scores={8:l8,16:l16,24:l24,32:l32};
    const avg=((l8+l16+l24+l32)/4).toFixed(1)+'%';
    const timing=ms?'单张 A100 · BF16 · 100 次查询均值 '+ms+' ms。':'表 11 未单列此配置的延迟。';
    const report={title:'Scaffolding Minds（2026.08）· 表 1',url:sm,scores,
      note:'由 Scaffolding Minds 作者训练并评测。四级均值 '+avg+'。'+(k?'每个潜变量块 K='+k+'。':'')+timing,
      detail:'Qwen2.5-VL-7B · FrozenLake · 4,550 张训练地图，L8–32 偶数级，每级测试 100 题。输入统一填充到 32×32。',setupUrl:smSetup,timeUrl:ms?smTime:null};
    return {cat:1,size:7,...work,scores,avg,scope:'Scaffolding Minds · 表 1',scoreUrl:sm,report,
      train:'4,550 张地图',trainNote:'L8–32 偶数级',trainUrl:smSetup,
      cost:ms?ms+' ms / 题':'未单列',costNote:ms?'A100 · K='+k:k?'K='+k:'无潜变量',costUrl:ms?smTime:null,
      weightNote:'未确认'};
  }
  const smMirage=smRun({...mirage,name:'Mirage-7B',method:'用路径辅助图监督连续潜变量'},[87,71,47,24],4,266);
  const smSft=[
    smRun({...smPaper,cat:4,name:'SFT',format:'Scaffolding Minds 基线',method:'监督微调 Qwen2.5-VL-7B，输出完整路径'},[84,65,41,18]),
    smRun({...smPaper,cat:4,name:'SFT + GRPO',format:'Scaffolding Minds 基线',method:'在监督微调后使用 GRPO 优化路径预测'},[85,67,43,20])
  ];
  const smLvr=smRun({name:'LVR-7B',date:'2025.09',venue:'ICLR 2026',url:paper('2509.24251'),repo:git('VincentLeebang/lvr'),method:'通过重建关键视觉区域特征监督潜变量'},[86,69,45,22],4,267);
  const smLatent=[
    smRun({name:'CoVT',date:'2025.11',venue:'ECCV 2026',url:paper('2511.19418'),repo:git('Wakals/CoVT'),method:'以多种视觉专家特征监督连续视觉 token'},[88,73,50,27],8,274),
    smRun({name:'MONET',date:'2025.11',venue:'CVPR 2026',url:paper('2511.21395'),repo:git('NOVAglow646/Monet'),method:'将视觉特征蒸馏为可与文本交替的潜变量'},[89,75,53,31],8,276),
    smRun({name:'VaLR',date:'2026.02',venue:'ICML 2026',url:paper('2602.04476'),repo:git('rootyJeon/Vision-aligned-Latent-Reasoning'),method:'生成与视觉特征对齐的连续推理状态'},[91,78,57,36],4,268),
    smRun({...smPaper,name:'Scaffolding Encoder',method:'阶段一，学习压缩辅助图的编码器并监督潜变量'},[94,79,63,52],4),
    smRun({...smPaper,name:'Scaffolding Encoder + RL',method:'阶段二，用高斯残差策略优化潜变量'},[96,82,67,55],4,272)
  ];
  const scaffolding=[...smSft,smLvr,smMirage,...smLatent];
  const wm = paper('2609.34826v3');
  const tm = paper('2510.27492v3');
  const en = paper('2603.12252v4');
  const trainMirage = {train:'1K 地图',trainNote:'VSP · L3–6',trainUrl:git('UMass-Embodied-AGI/Mirage/tree/main/data/vsp_spatial_planning')};
  const trainCo = {train:'1K SFT + 500 RL',trainNote:'Mirage 训练集',trainUrl:hf('datasets/Oscar-dzy/CoLVR-datasets')};
  const models = [
    {cat:1,...mirage,...trainMirage,name:'Mirage-7B',method:'两阶段 SFT，用路径辅助图监督连续潜变量',scores:{3:93,4:83,5:76,6:51},cost:'0.598 s / 题',costNote:'4090 实测 · K=3',weight:hf('Miiche/vsp_spatial_planning_direct_sft'),
     others:[
       {title:'CoLVR · 表 1',url:colvr.url,scores:{3:90,4:84,5:67,6:55,7:39,8:25},note:'L7–8 采用 DiffThinker 扩展地图。'},
       smMirage.report,
       {title:'WM-VLM · 表 8',url:wm,scores:{3:79,4:58,5:56,6:29,7:21,8:12},note:'训练集为 ThinkMorph-SN。'},
       {title:'Ablate-to-Validate · 表 5',url:paper('2605.21642'),overall:'76.25%',note:'400 题，未替换潜变量。'}
     ]},
    {cat:1,...colvr,...trainCo,name:'CoLVR-7B',format:'Poster',method:'潜变量对比学习，结合轨迹对比奖励与 GRPO',scores:{3:94,4:92,5:80,6:57,7:43,8:29},scope:'L7–8 来自 DiffThinker 扩展',cost:'0.626 s / 题',costNote:'4090 实测 · K=8',weight:hf('Oscar-dzy/CoLVR-VSP')},
    {cat:1,...latent,name:'LatentUM-Coarse',method:'生成完整视觉计划，再预测动作序列',scores:{3:100,4:85,5:83,6:71},train:'6K 样本',trainNote:'整条路径监督',cost:'256 视觉位置',costNote:'1 次视觉计划',weightNote:'未见独立权重'},
    {cat:1,...latent,name:'LatentUM-Fine',method:'交替生成动作和更新后的视觉状态',scores:{3:100,4:100,5:100,6:97,7:41},scope:'L7 新建 100 题 · 附录 G.2',scoreUrl:paper('2604.02097v2#A7'),train:'18K 样本',trainNote:'逐步状态监督',cost:'256 位置 / 步',costNote:'每位置 8 个码本',weight:hf('SJTU-DENG-Lab/LatentUM-Vis-Plan')},
    smLvr,...smLatent,
    {cat:1,name:'WM-VLM',date:'2026.09',venue:'WACV 2027',format:'LVR Workshop · Oral',venueUrl:'https://yuh-zha.github.io/',size:7,url:wm,method:'用流匹配训练内部世界模型，预测连续视觉状态',scores:{3:98,4:83,5:63,6:31,7:18,8:7},train:'ThinkMorph-SN',trainNote:'空间导航 · 6K',trainUrl:tm,cost:'多步 Euler 积分',costNote:'耗时未单列',repo:git('yuh-zha/WM-VLM')},
    {cat:2,name:'ThinkMorph-7B',date:'2025.10',venue:'ICLR 2026',size:7,url:tm,method:'BAGEL 多任务 SFT，交替生成文本和中间图像',overall:'75.83%',scope:'L3–8 · 600 题',train:'24K 多任务',trainNote:'含 6K 导航样本',cost:'39.4 s / 题',costNote:'4090 · 49 步 · 第三方',costUrl:paper('2611.21812v1'),weight:hf('ThinkMorph/ThinkMorph-7B'),weightNote:'多任务',repo:git('ThinkMorph/ThinkMorph'),
      others:[{title:'WM-VLM · 表 8',url:wm,scores:{3:93,4:95,5:94,6:78,7:74,8:61},note:'独立评测均分 82.50%，与原文总分分开。'},
      {title:'LatentUM · 表 5',url:paper('2604.02097v2#A7'),scores:{3:92,4:83,5:67,6:43},note:'用 LatentUM 的细粒度数据重新训练。'},
      {title:'Sketch, Don’t Paint',url:paper('2611.21812v1'),overall:'71.7%',note:'完整 49 步图像生成的基线。'}]},
    {cat:2,name:'Visual-OPSD',size:7,date:'2026.06',venue:'ICLR 2027',venueUrl:'https://tiezmind.github.io/lipengyu/',url:'https://arxiv.org/pdf/2606.18974v6#page=7',method:'将视觉生成教师在线蒸馏为文本推理学生',overall:'85.83%',scope:'120 题 · 分级未披露',train:'ThinkMorph',trainNote:'在线自蒸馏',cost:'10.0 s / 题',costNote:'H800 · 跨任务均值',repo:git('TiezMind/Visual-OPSD'),weightNote:'学生权重待核'},
    {cat:2,name:'BAGEL Navigation Points',size:7,date:'2026.09',venue:'研究项目',url:hf('Gigglingface/BAGEL-7B-MoT-navigation-points'),method:'直接监督归一化的路径坐标序列',overall:'75.5%',scope:'453 / 600 · L3–8',train:'6K 导航样本',trainNote:'L3–6',cost:'自回归坐标',costNote:'无中间图像',weight:hf('Gigglingface/BAGEL-7B-MoT-navigation-points'),weightNote:'增量权重',repo:git('oshapio/primitive-imagination-lab')},
    {cat:2,...selfmark,name:'SelfMark-7B',size:7,method:'在视觉特征中定位、标记并读取规划路径',scores:{3:99,4:96,5:96.7,6:80},scope:'三个种子 · 均值 92.9 ± 0.5%',cost:'2.11 s / 题',costNote:'B200 · 约 58 token'},
    {cat:2,...selfmark,name:'SelfMark-9B',size:9,url:paper('2611.20278v1#S4.T4'),method:'换用 Qwen3.5-9B，在视觉特征网格上标记路径',overall:'98.8%',scope:'L3–6 · 400 题'},
    {cat:2,name:'ThinkMorph-MiHa',size:7,date:'2026.12',venue:'预印本',url:paper('2612.27115'),method:'SFT 后用 RL 选择视觉想象、工具或文本推理',overall:'64.2%',scope:'RL · 600 题',train:'四任务混合',trainNote:'SFT + RL',cost:'最多 12 轮',costNote:'工具交互',weightNote:'待发布',others:[{title:'同文 SFT 阶段',url:paper('2612.27115'),overall:'63.5%',note:'强化学习之前的检查点。'}]},
    {cat:3,...diff,name:'DiffThinker',method:'Qwen-Image-Edit 2509，流匹配生成路径图',scores:{3:99,4:100,5:98,6:99,7:100,8:100,16:96,32:83},cost:'1.1 s / 题',costNote:'H200 · L16 · 20 步',weight:hf('yhx12/DiffThinker/tree/main/DiffThinker/FrozenLake'),
      others:[{title:'Scaffolding Minds（2026.08）· 表 1',url:sm,scores:{8:92,16:68,24:53,32:44},note:'由 Scaffolding Minds 作者评测。四级均值 64.3%，A100 单题约 910 ms。',timeUrl:smTime,setupUrl:smSetup},
      {title:'SelfCondFM · 表 2',url:selfcond.url,scores:{16:99,32:80},note:'论文将该行标为 DiffThinker，数值与原文 ++ 版一致。'}]},
    {cat:3,...diff,name:'DiffThinker++',method:'换用 Qwen-Image-Edit 2511 生成路径图',scores:{3:100,4:100,5:100,6:98,7:100,8:100,16:99,32:80},cost:'20 步',costNote:'耗时未单列',weight:hf('yhx12/DiffThinker/tree/main/DiffThinker%2B%2B/FrozenLake')},
    {cat:3,name:'EndoCoT',date:'2026.03',venue:'ECCV 2026',size:20,url:en,method:'MLLM 迭代更新潜变量，逐步引导扩散生成',scores:{3:100,4:100,5:100,6:99,7:100,8:99,16:99,32:85},scope:'专项训练 · L16/32 Super',train:'37.4K VSP',trainNote:'多步推理数据',trainUrl:hf('datasets/internlm/EndoCoT-Data/tree/main/VSP'),cost:'可调预算 τ',costNote:'VSP 耗时未单列',weight:hf('internlm/EndoCoT/tree/main/VSP'),repo:git('InternLM/EndoCoT'),others:[{title:'SelfCondFM · 表 2',url:selfcond.url,scores:{16:100,32:80},note:'多任务联合训练。主表使用 VSP 专项训练。'}]},
    {cat:3,...selfcond,name:'SelfCondFM-4B',size:4,method:'FLUX.2-klein 上将预测反馈给下一步流匹配',overall:'92%',scope:'VSP-Super · L16 / 32 均值',cost:'50 NFE',costNote:'等训练算量对照',weight:hf('alfalfa-w/self-conditioning-deep-reasoning'),weightNote:'LoRA'},
    {cat:3,...selfcond,name:'SelfCondFM-20B',size:20,method:'自条件流匹配，使用 Qwen-Image-Edit 骨干',scores:{16:100,32:86},scope:'VSP-Super',weight:hf('alfalfa-w/self-conditioning-deep-reasoning'),weightNote:'LoRA'},
    {cat:3,name:'JUICE-2.1B',size:2.1,date:'2026.10',venue:'预印本',url:paper('2610.28801v1'),method:'联合生成路径图与文本动作，并行读取动作',scores:{3:100,4:100,5:100,6:99,7:94,8:69},scope:'原版 VSP，首次到达判定',train:'55.9K 地图',trainNote:'含 ThinkMorph',trainUrl:git('Ced3-han/JUICE-Code/blob/main/docs/PLANNING.md'),cost:'16 步 Euler',costNote:'联合采样',weightNote:'明确不发布',repo:git('Ced3-han/JUICE-Code'),scoreUrl:git('Ced3-han/JUICE-Code/blob/main/docs/PLANNING.md')},
    ...smSft,
    {cat:4,...mirage,...trainMirage,name:'Qwen2.5-VL Direct SFT',format:'Mirage 基线',method:'直接监督最终动作序列',scores:{3:88,4:81,5:73,6:47},cost:'直接解码',costNote:'无潜变量'},
    {cat:4,...mirage,...trainMirage,name:'Qwen2.5-VL CoT SFT',format:'Mirage 基线',method:'以显式文本推理轨迹监督动作生成',scores:{3:68,4:53,5:35,6:31},cost:'文本 CoT'},
    {cat:4,...mirage,...trainMirage,name:'Qwen2.5-VL CoT + GRPO',format:'Mirage 基线',method:'从显式 CoT 模型继续进行 GRPO 训练',scores:{3:65,4:58,5:43,6:38},cost:'文本 CoT'},
    {cat:4,...colvr,...trainMirage,name:'Qwen2.5-VL Vanilla SFT',format:'CoLVR 基线',method:'监督学习直接预测路径',scores:{3:91,4:85,5:71,6:50,7:36,8:29},scope:'CoLVR 划分 · L7–8 扩展题',cost:'直接解码'},
    {cat:4,...colvr,...trainCo,name:'Qwen2.5-VL SFT + GRPO',format:'CoLVR 基线',method:'直接预测路径，追加奖励优化',scores:{3:89,4:80,5:66,6:49,7:34,8:14},scope:'CoLVR 划分 · L7–8 扩展题',cost:'直接解码'},
    {cat:4,...diff,name:'Qwen3-VL-8B SFT',format:'DiffThinker 基线',size:8,method:'用 DiffThinker 同批地图监督动作序列',scores:{3:99,4:96,5:98,6:96,7:92,8:86,16:61,32:8},cost:'1.0 s / 题',costNote:'H200 · L16'},
    {cat:4,...diff,name:'Qwen3-VL-32B SFT',format:'DiffThinker 基线',size:32,method:'放大骨干，在相同地图上监督动作序列',scores:{3:96,4:99,5:98,6:100,7:99,8:90,16:85,32:21},cost:'1.4 s / 题',costNote:'H200 · L16'},
    {cat:4,name:'AdaReasoner-VSP',date:'2026.01',venue:'ICLR 2026',size:7,url:paper('2601.18631v2'),method:'工具冷启动与 GRPO，学习调用 A* 等工具',overall:'96.33%',scope:'Navigation',train:'750 条冷启动',trainNote:'另有工具 GRPO',trainUrl:hf('datasets/AdaReasoner/AdaReasoner-TC-VSP'),cost:'多轮工具调用',weight:hf('AdaReasoner/AdaReasoner-VSP-7B'),repo:git('ssmisya/AdaReasoner')}
  ];
  return {updated:'2026.12.29',models,scaffolding,types:['潜变量推理','视觉中间状态','扩散与生成式规划','SFT、RL 与工具调用']};
})();
