'use strict';
// Each group is one paper or official release. Re-evaluations copy only identity
// fields, never measurements, training sets or weights from another experiment.
const evaluationSources = (() => {
  const main = new Map(catalogue.models.map(m=>[m.name,m]));
  const arxiv = id=>'https://arxiv.org/html/'+id;
  const sources=[];
  const byName=name=>{
    const m=main.get(name);
    if(!m)throw Error('Unknown model: '+name);
    return m;
  };
  function original(name,patch={}){
    const {others,...m}=byName(name);
    return {...m,...patch};
  }
  function identity(name){
    const {cat,size,date,venue,venueUrl,repo,url,method}=byName(name);
    return {cat,name,size,date,venue,venueUrl,repo,url,method};
  }
  function other(name,title){
    const row=byName(name).others.find(r=>r.title.startsWith(title));
    if(!row)throw Error(name+' has no report from '+title);
    return row;
  }
  function levels(vals,keys=[3,4,5,6,7,8,16,32]){
    if(!Array.isArray(vals))return typeof vals==='number'?{overall:vals+'%'}:vals;
    return {scores:Object.fromEntries(vals.map((v,i)=>[keys[i],v]))};
  }
  function baseline(name,size,score,props={}){
    return {name,cat:4,size,date:'—',venue:'—',method:'通用模型基线',train:'未单列',...levels(score),...props};
  }
  function test(name,score,patch={}){
    return {...identity(name),train:'未单列',...levels(score),...patch};
  }
  function retest(name,title,patch={}){
    const report=other(name,title);
    return test(name,report.scores?{scores:report.scores}:{overall:report.overall},
      {scoreUrl:report.url,report,...patch});
  }
  function group(id,name,url,note,items,extra=null){
    const rows=items.map(r=>{
      const scoreUrl=r.scoreUrl||url;
      const scope=r.scope||name;
      const report=r.report||{title:name+' · 评测记录',url:scoreUrl,scores:r.scores,overall:r.overall,
        note:r.evidence||scope,detail:note,timeUrl:r.costUrl&&r.costUrl!==scoreUrl?r.costUrl:null};
      return {...r,url:r.url||url,scope,scoreUrl,sourceId:id,sourceName:name,report};
    });
    sources.push({id,name,url,note,rows,extra});
  }
  const zero={method:'零样本评测',train:'零样本'};
  const direct=(name,size,score,patch={})=>baseline(name,size,score,{...zero,...patch});
  const shared={train:'4,550 张地图',trainNote:'L8–32 偶数级',trainUrl:arxiv('2608.19669v2#A4.SS1')};
  const smURL=arxiv('2608.19669v2#S4.T1');
  const smTime=arxiv('2608.19669v2#A6.T11');
  const imageRun=(work,scores,ms)=>{
    const avg=(Object.values(scores).reduce((s,v)=>s+v,0)/4).toFixed(1)+'%';
    return {...work,...shared,scores,avg,scope:'表 1 · 图像生成',cost:'约 '+ms+' ms / 题',costNote:'A100 · BF16',costUrl:smTime,
      report:{title:'Scaffolding Minds（2026.08）· 表 1',url:smURL,scores,timeUrl:smTime,setupUrl:shared.trainUrl,
      note:'由 Scaffolding Minds 作者评测。四级均值 '+avg+'。单张 A100，BF16，100 次查询均值约 '+ms+' ms。'}};
  };
  const smMain=catalogue.scaffolding.map(x=>({...x,scope:'表 1 · 7B 全量微调'}));
  const smExtra=[
    imageRun({cat:2,name:'VPRL',size:7,venue:'—',date:'2025.05',url:arxiv('2505.11409'),repo:'https://github.com/yix8/VisualPlanning',method:'以视觉序列生成规划过程'}, {8:88,16:62,24:48,32:35},820),
    imageRun(identity('DiffThinker'),other('DiffThinker','Scaffolding Minds').scores,910)
  ];
  const smScale=[
    ['SFT',[75,60,38,14],[70,52,32,13]],
    ['SFT + GRPO',[77,62,40,16],[71,54,34,14]],
    ['LVR-7B',[78,63,41,18],[73,56,36,16]],
    ['Mirage-7B',[79,65,43,20],[74,58,38,18]],
    ['VaLR',[83,71,51,28],[80,65,44,24]],
    ['Scaffolding Encoder',[86,73,56,30],[84,64,48,32]],
    ['Scaffolding Encoder + RL',[88,76,60,32],[82,67,51,35]]
  ];
  function scaled(smSize){
    const lora=smSize===7;
    return smScale.map(([key,small,adapter])=>{
      const {cat,venue,date,url,repo,venueUrl,method}=smMain.find(r=>r.name===key);
      const points=lora?adapter:small;
      const tag=lora?'7B LoRA':'3B';
      return {cat,venue,date,url,repo,venueUrl,size:smSize,method:method.replace('Qwen2.5-VL-7B','Qwen2.5-VL-'+smSize+'B'),
        name:key.replace(/-7B$/,'')+' · '+tag,...shared,...levels(points,[8,16,24,32]),
        avg:(points.reduce((a,b)=>a+b)/4).toFixed(1)+'%',scope:'表 10 · '+(lora?'7B LoRA r=32':'3B 全量微调'),
        scoreUrl:arxiv('2608.19669v2#A6.T10'),evidence:'Scaffolding Minds 作者评测。表 10 的独立训练配置未单列延迟。'};
    });
  }
  group('scaffolding-minds','Scaffolding Minds',smURL,'FrozenLake · 表 1 为主实验，表 10 为 3B 和 LoRA。表 11 的延迟为单张 A100、BF16、100 次查询均值。',
    [...smMain,...smExtra,...scaled(3),...scaled(7)],{
      title:'表 11 另有 5 个仅报告延迟的模型',url:smTime,
      note:'Qwen2.5-VL-7B 基座 260 ms，SkiLa 269 ms，DeepEyes 约 540 ms，Thyme 约 680 ms，MVoT 约 980 ms。表 1 未列对应成功率。'
    });

  const c9=arxiv('2605.08802v4#A1.T9');
  const col=original('CoLVR-7B',{cost:'K=8',costNote:'固定 · 未报耗时',scope:'表 1 · 固定 K'});
  const colTrain={train:'Mirage 训练集',trainNote:'L3–6',scope:'表 1 · L7–8 扩展'};
  group('colvr','CoLVR',col.url,'表 1 · L7–8 来自扩展地图。附录表 9 另列动态预算及 Mirage 的不同记录，未报告单题延迟。',[
    col,retest('Mirage-7B','CoLVR',colTrain),
    original('Qwen2.5-VL Vanilla SFT'),original('Qwen2.5-VL SFT + GRPO'),
    direct('GPT-4o',null,[67,46,24,17,11,6]),direct('Gemini 2.5 Flash',null,[95,86,62,30,32,18]),
    direct('InternVL3.5-8B',8,[20,13,3,2,2,0]),direct('Qwen2.5-VL-7B',7,[11,7,7,1,1,0]),
    direct('Qwen2.5-VL-7B · CoT',7,[20,8,5,3,3,2],{method:'显式 CoT 提示'}),
    {...col,name:'CoLVR · 动态 K',cost:'动态 K',costNote:'未报耗时',scoreUrl:c9,scope:'表 9 · 动态 K'},
    test('Mirage-7B',[93,83,76,51,39,25],{...colTrain,name:'Mirage-7B · 附录',scoreUrl:c9,scope:'表 9 · 与表 1 有差异'})
  ]);
  const s7=arxiv('2611.20278v1#S3.T7');
  const b200=seconds=>({cost:seconds+' s / 题',costNote:'B200 · batch 1',costUrl:s7});
  const sftMark={train:'多任务训练',trainNote:'含 1K VSP 地图',method:'LoRA 微调对照'};
  const cited={train:'规划专项训练',scope:'表 3 · 论文对比项',evidence:'SelfMark 表 3 收录的专项模型成绩，未提供对应的表 S7 耗时。'};
  group('selfmark','SelfMark',byName('SelfMark-7B').url,'表 3、4 · L3–6。表 S7 单张 B200 测时。专项模型列为论文对比项，未单列延迟。',[
    original('SelfMark-7B',{costUrl:s7}),original('SelfMark-9B',{scoreUrl:byName('SelfMark-9B').url}),
    baseline('LoRA · Qwen2.5-VL-7B',7,[95,82,79,56],{...sftMark,...b200(0.39)}),
    baseline('LoRA · Qwen3.5-9B',9,90.5,{...sftMark,scope:'表 4 · L3–6 均值',scoreUrl:byName('SelfMark-9B').url}),
    test('Mirage-7B',[90,84,67,55],cited),test('CoLVR-7B',[94,92,80,57],cited),
    direct('Qwen2.5-VL-7B',7,[13,8,7,2],b200(6.93)),direct('Qwen2.5-VL-32B',32,[28,23,14,11]),
    direct('InternVL3.5-8B',8,[37,26,11,2]),direct('LLaVA-OV-7B',7,[6,6,3,0]),
    direct('Qwen3-VL-8B-Thinking',8,[46,30,32,23],b200(189.11))
  ]);

  const mir=original('Mirage-7B',{cost:null,costNote:'直接回答',scope:'表 1 · Direct'});
  const mirTrain={train:mir.train,trainNote:mir.trainNote,trainUrl:mir.trainUrl};
  const mvot=()=>[
    baseline('Anole',7,[2,1,0,0],{cat:2,method:'多模态生成基线'}),
    baseline('MVoT',7,[21,11,8,3],{cat:2,method:'生成中间视觉推理状态'})
  ];
  group('mirage','Mirage',mir.url,'表 1 · 取 Spatial Planning 四列。论文未单列 VSP 推理延迟，排除本地测时。',[
    mir,test('Mirage-7B',[75,63,53,39],{...mirTrain,name:'Mirage · CoT',method:'潜变量与显式 CoT',scope:'表 1 · CoT'}),
    test('Mirage-7B',[78,65,52,43],{...mirTrain,name:'Mirage · CoT + GRPO',method:'潜变量与 CoT，再用 GRPO 优化'}),
    original('Qwen2.5-VL Direct SFT'),original('Qwen2.5-VL CoT SFT'),original('Qwen2.5-VL CoT + GRPO'),
    direct('Qwen2.5-VL-7B',7,[10,8,5,1]),baseline('Qwen2.5-VL GRPO',7,[42,35,26,8],{...mirTrain,method:'GRPO 训练'}),
    ...mvot()
  ]);

  const diffURL=arxiv('2512.24165v1#S3.T1');
  const commonQwen=()=>[
    direct('Qwen3-VL-8B',8,[64,46,33,21,12,21,1,0]),
    direct('Qwen-Image-Edit-2511',20,[50,55,44,16,23,23,0,0],{cat:3,method:'图像编辑基线'}),
    baseline('Qwen3-VL-8B GRPO',8,[91,70,70,31,34,24,0,0],{method:'GRPO 训练',train:'规划专项训练'})
  ];
  group('diffthinker','DiffThinker',diffURL,'表 1 · L7–8 为扩展地图，L16/32 为 VSP-Super。图 5 的时间仅对应 H200、L16。',[
    original('DiffThinker'),original('DiffThinker++'),original('Qwen3-VL-8B SFT'),original('Qwen3-VL-32B SFT'),
    ...commonQwen(),direct('Qwen3-VL-32B',32,[75,51,47,25,23,26,0,0]),
    baseline('Qwen3-VL-32B GRPO',32,[99,90,95,69,73,58,1,0],{method:'GRPO 训练',train:'规划专项训练'}),
    direct('Qwen-Image-Edit-2509',20,[33,36,22,12,11,7,0,0],{cat:3,method:'图像编辑基线'}),
    direct('Gemini-3-Flash',null,[100,100,100,99,83,98,52,3]),direct('GPT-5',null,[99,70,67,43,36,29,3,0])
  ]);
  const wmURL=arxiv('2609.34826v3#A3.T8');
  const sn={train:'ThinkMorph-SN',trainNote:'空间导航 · 6K',trainUrl:wmURL,scope:'表 8 · ThinkMorph-SN'};
  group('wm-vlm','WM-VLM',wmURL,'表 8 · 按训练集和地图尺寸报告。ThinkMorph 的预训练数据含专有交错数据，不能视为完全相同的训练条件。',[
    original('WM-VLM',sn),retest('Mirage-7B','WM-VLM',{...sn,scoreUrl:wmURL}),
    retest('ThinkMorph-7B','WM-VLM',{...sn,scoreUrl:wmURL,trainNote:'另有专有交错数据',scope:'表 8 · 独立评测'}),
    baseline('LatentUM',4,[90,75,59,42,24,22],{...sn,cat:1,method:'在 LatentUM-Base 上继续训练'}),
    direct('Qwen2.5-VL-7B',7,[23,4,5,3,2,2]),baseline('Qwen2.5-VL-7B SFT',7,[79,65,50,34,17,14],{...sn,method:'监督微调'})
  ]);
  const latURL=byName('LatentUM-Coarse').url;
  group('latentum','LatentUM',latURL,'表 4 为主对比，表 5 为匹配数据的重训。Fine 另列附录新增 L7。仅总分的记录不拆分至各 L。',[
    original('LatentUM-Coarse'),original('LatentUM-Fine'),...mvot(),
    test('Mirage-7B',[93,83,76,51],{scope:'表 4 · 引用对比项'}),
    test('ThinkMorph-7B',76,{scope:'表 4 · 原表取整'}),
    retest('ThinkMorph-7B','LatentUM',{name:'ThinkMorph · 重训',train:'18K 细粒度样本',scope:'表 5 · 数据匹配重训',scoreUrl:arxiv('2604.02097v2#A7.T5')}),
    baseline('Chameleon',7,1,{cat:2}),baseline('InternVL3.5-8B',8,8),baseline('InternVL3.5-38B',38,20)
  ]);
  const joint={train:'多任务联合训练',scope:'联合训练'};
  const task={train:'任务专项训练',scope:'专项训练'};
  group('endocot','EndoCoT',arxiv('2603.12252v4#S5.T1'),'表 1 · 专项训练和联合训练分列。基线按原表命名，文中的 Maze 时间不用于 VSP。',[
    original('EndoCoT'),test('EndoCoT',[100,98,98,100,100,100,100,80],{...joint,name:'EndoCoT · 联合'}),
    test('DiffThinker',[100,100,100,98,100,100,99,80],{...task,scope:'专项 · 依原表命名'}),
    test('DiffThinker',[100,99,99,99,100,97,97,84],{...joint,name:'DiffThinker · 联合'}),
    test('Qwen3-VL-8B SFT',[99,96,98,96,92,86,61,8],task),
    ...commonQwen(),direct('ThinkGen',null,[44,4,11,13,9,10,0,0],{cat:3}),direct('ChronoEdit',null,[60,20,12,7,16,13,1,1],{cat:3})
  ]);
  const condURL=arxiv('2610.19628#S4.T2');
  const superScore=(a,b)=>levels([a,b],[16,32]);
  group('selfcondfm','SelfCondFM',condURL,'表 1 报 4B 均值。表 2 报 20B 及对照模型的 L16/32，基线成绩引自 EndoCoT，非独立复测。',[
    original('SelfCondFM-4B',{scoreUrl:arxiv('2610.19628#S4.T1')}),
    baseline('VanillaFM-4B',4,89,{cat:3,train:'EndoCoT 数据',method:'标准流匹配对照',cost:'50 NFE',scope:'表 1 · L16/32 均值',scoreUrl:arxiv('2610.19628#S4.T1')}),
    original('SelfCondFM-20B',{scope:'表 2 · 专项训练'}),
    test('SelfCondFM-20B',superScore(100,86),{...joint,name:'SelfCondFM-20B · 联合'}),
    retest('DiffThinker','SelfCondFM',{...task,scoreUrl:condURL}),test('DiffThinker',superScore(97,84),{...joint,name:'DiffThinker · 联合'}),
    test('EndoCoT',superScore(99,85),task),retest('EndoCoT','SelfCondFM',{...joint,name:'EndoCoT · 联合',scoreUrl:condURL}),
    test('Qwen3-VL-8B SFT',superScore(61,8),task),baseline('Qwen3-VL-8B GRPO',8,superScore(0,0),{...task,method:'GRPO 训练'})
  ]);
  const generic=rows=>rows.map(([name,size,v,cat=4])=>baseline(name,size,v,{cat,method:'论文所列对比模型'}));
  const tmTable2=arxiv('2510.27492v3#S3.T2');
  const tmModes=['文本','视觉','图文交错'].map((mode,i)=>test('ThinkMorph-7B',[49.17,85.50,86.67][i],
    {name:'ThinkMorph · '+mode,scope:'表 2 · 推理模式',scoreUrl:tmTable2,train:'模式对比实验',method:mode+'推理'}));
  group('thinkmorph','ThinkMorph',arxiv('2510.27492v3#S5.T3'),'表 3 为多任务模型，表 2 为推理模式对比。未引入其他论文的 4090 测时。',[
    original('ThinkMorph-7B',{cost:null,costUrl:null,costNote:null,scope:'表 3 · 多任务'}),...tmModes,
    ...generic([['GPT-4o',null,33.50],['GPT-5',null,57.33],['Gemini 2.5 Flash',null,59.33],['InternVL3.5-8B',8,8.17],['InternVL3.5-38B',38,20.16],
      ['Qwen2.5-VL-7B',7,2.16],['Qwen2.5-VL-72B',72,41.83],['Janus-Pro-7B',7,0,2],['Chameleon-7B',7,0.83,2],['BAGEL-7B',7,0.83,2]])
  ]);
  const h800=sec=>({cost:sec+' s / 题',costNote:'H800 · 跨任务均值'});
  group('visual-opsd','Visual-OPSD','https://arxiv.org/pdf/2606.18974v6#page=8','论文主表 · 采用原表报告值，耗时是 H800 跨任务平均值，并非 VSP 单项耗时。',[
    original('Visual-OPSD'),test('ThinkMorph-7B',75.83,{...h800(142.8),scope:'教师 · 原表对比'}),
    test('ThinkMorph-7B',73.27,{name:'ThinkMorph · 仅文本',method:'文本推理'}),
    baseline('Text-only SFT',7,49.17,{...h800(28.5),method:'仅文本监督微调'}),
    baseline('Visual-OPSD-Noise',7,50.83,{...h800(14.9),cat:2,method:'噪声对照'}),
    ...generic([['InternVL3.5-8B',8,8.17],['InternVL3.5-38B',38,20.16],['Qwen3-VL-8B',8,22],['Qwen3-VL-32B',32,43.5],
      ['GPT-4o',null,33.5],['GPT-5',null,57.33],['Janus-Pro-7B',7,0,2],['Chameleon-7B',7,0.83,2],['BAGEL-7B',7,0.83,2]])
  ]);
  group('miha','ThinkMorph-MiHa',arxiv('2612.27115#S4.T4'),'表 4 · 取 Frozen Lake 一列。含引用结果和无训练智能体，未提供统一的单题耗时。',[
    original('ThinkMorph-MiHa'),retest('ThinkMorph-MiHa','同文',{name:'ThinkMorph-MiHa · SFT',scope:'SFT 阶段',train:'四任务 SFT',method:'图文推理与工具调用的监督微调'}),
    test('ThinkMorph-7B',75.8),test('Visual-OPSD',85.8),test('AdaReasoner-VSP',63,{name:'AdaReasoner',scope:'按表 4 命名'}),
    ...generic([['GPT-5',null,57.3],['Gemini 2.5 Flash',null,59.3],['Qwen2.5-VL-7B',7,2.2],['Qwen2.5-VL-72B',72,41.8],
      ['BAGEL-7B',7,0.8,2],['DeepEyes',null,9],['Pixel-Reasoner',null,12.7],['Mini-o3',null,2],['BAGEL + BAGEL',7,3.7,2],
      ['Qwen3.5-9B + QIE',9,56.8],['Qwen3.8-27B + QIE',27,94],['Qwen3.8-27B · 仅工具',27,95.5]])
  ]);

  const ablations=[['原状态',76.25],['重复首步',75.75],['Oracle',75],['Oracle · 数量匹配',76.25],['随机',74.75],['随机 · GT 分布',74.75],['随机 · 模型分布',76.25],['置零',51.5]];
  group('ablate-to-validate','Ablate-to-Validate',arxiv('2605.21642#S4.T5'),'表 5 · Mirage 在同一组 400 题上替换连续状态。各行是干预配置。',ablations.map(([kind,n])=>
    test('Mirage-7B',n,{name:'Mirage · '+kind,scope:'400 题 · '+kind,method:'潜变量干预 · '+kind,train:'原模型检查点'})));
  const votes=[['完整生成',71.7,49],['双次投票',71.8,98],['完整 stop@1',71.8,49],['单次草图',68.4,8],['草图 stop@1',68.5,8],['草图 stop@2',78.7,25.8],['草图 stop@3',80.3,39.1],['十次投票',80.8,80]];
  group('sketch','Sketch, Don’t Paint',arxiv('2611.21812v1#S4.T3'),'表 3 · ThinkMorph 的生成预算对比。步数为每题平均去噪步数。',votes.map(([mode,acc,steps],i)=>
    test('ThinkMorph-7B',acc,{name:'ThinkMorph · '+mode,method:mode,scope:'表 3 · VSP',train:'原模型检查点',
      cost:i?steps+' 步 / 题':'39.4 s / 题',costNote:i?'平均去噪步数':'4090 · 49 步'})));
  const adaURL=arxiv('2601.18631v2#A3.T10');
  group('adareasoner','AdaReasoner',adaURL,'表 10 · VSP 仅取 Navigation 列。排除 Verification 与 VSPO。',[
    original('AdaReasoner-VSP'),...['原模型','Direct SFT','Direct GRPO','TC','TG'].map((stage,i)=>
      baseline('Qwen2.5-VL · '+stage,7,[12.33,42.67,12.50,41,88.17][i],{method:stage,train:'表 10 · '+stage,scope:'Navigation'}))
  ]);
  group('juice','JUICE',byName('JUICE-2.1B').scoreUrl,'官方 PLANNING.md · SigLIP2，首次到达判定。',[original('JUICE-2.1B')]);
  group('bagel-points','BAGEL Navigation Points',byName('BAGEL Navigation Points').url,'项目模型卡 · 仅报告 600 题合计结果。',[original('BAGEL Navigation Points')]);
  return sources;
})();
