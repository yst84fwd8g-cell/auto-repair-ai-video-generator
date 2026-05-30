import { NextResponse } from "next/server";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { getSessionUser } from "@/app/lib/auth";
import { canGenerateToday, getUserQuota, recordGeneration } from "@/app/lib/usage-store";

type GenerateRequest = {
  carModel?: string;
  symptom?: string;
  faultCode?: string;
  style?: string;
};

type DeepSeekResponse = {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  error?: {
    message?: string;
  };
};

type InfluencerStyle = {
  name: string;
  openingHooks: string[];
  commonPhrases: string[];
  sentenceStyle: string;
  emotionLevel: string;
  structure: string[];
  endingPatterns: string[];
};

type RepairCaseLibrary = {
  name: string;
  sourceNote: string;
  cases: RepairCase[];
};

type RepairCase = {
  category: string;
  keywords: string[];
  wrongRepairs: string[];
  diagnosisFlow: string[];
  talkTrack: string;
  ownerAngle: string;
  score?: number;
  tieBreaker?: number;
};

type KnowledgeReference = {
  fileName: string;
  content: string;
  score: number;
  tieBreaker: number;
};

type VariationPlan = {
  scriptType: string;
  hookAngle: string;
  mistakeAngle: string;
  diagnosisAngle: string;
  structureMode: string;
  endingMode: string;
  rhythm: string;
  seed: string;
};

const DEEPSEEK_API_URL = "https://api.deepseek.com/chat/completions";
const INFLUENCER_KNOWLEDGE_DIR = path.join(
  process.cwd(),
  "knowledge",
  "权哥风格",
);
const REPAIR_CASE_LIBRARY_PATH = path.join(
  process.cwd(),
  "styles",
  "repair-case-library.json",
);
const RELEVANCE_KEYWORDS = [
  "发动机",
  "变速箱",
  "抖动",
  "漏油",
  "异响",
  "报码",
];
const SCRIPT_TYPES = [
  "避坑提醒型：先指出车主容易踩的坑，再讲为什么不能这么修",
  "故障真相型：开头先反转常识，再拆真正判断逻辑",
  "老板劝阻型：像汽修老板拦住车主别乱花钱一样说",
  "案例复盘型：模拟店里刚来一台车，从接车现象讲到检查思路",
  "费用风险型：先讲修错会多花哪些钱，再讲如何缩小范围",
  "故障码误导型：围绕故障码不能直接等于换某个件来展开",
  "车主场景型：从车主日常用车感受切入，讲到维修判断",
  "检测顺序型：重点讲先查什么、再查什么、最后才考虑什么",
  "同行吐槽型：吐槽乱换件套路，再给车主正确判断方向",
  "强情绪警示型：开头压迫感更强，提醒继续开或乱修的风险",
];
const HOOK_ANGLES = [
  "从车主最容易花冤枉钱的误区切入",
  "从故障码看着简单但实际容易误判切入",
  "从同样现象不同车型原因可能不同切入",
  "从维修店最怕客户盲目指定换件切入",
  "从小问题拖成大维修的风险切入",
  "从一句反常识提醒切入",
  "从车主最常说的一句话切入",
  "从维修报价差异很大的原因切入",
  "从看似同一个故障但不同车完全不同修法切入",
  "从一个不要再被忽悠的提醒切入",
];
const MISTAKE_ANGLES = [
  "别上来就换传感器",
  "别只看故障码表面意思",
  "别把通病直接套到每一台车上",
  "别先洗节气门、换火花塞碰运气",
  "别忽略数据流和路试复现",
  "别把发动机和变速箱问题混着判断",
  "别拿别人的维修案例套自己的车",
  "别只听一句通病就决定换大件",
  "别把偶发故障当成必坏件",
  "别让维修顺序反过来",
];
const DIAGNOSIS_ANGLES = [
  "先看故障出现工况，再看数据流，最后验证部件",
  "先分清机械问题、电控问题还是油气混合问题",
  "先查低成本高概率项目，再考虑大件",
  "先判断是偶发、持续还是特定工况触发",
  "先用检测结果缩小范围，再决定是否拆修",
  "先排除外部条件，再看核心部件",
  "先把故障按油、电、气、机械四个方向分开",
  "先用低成本检查排除误判，再进入深度检测",
  "先看数据是不是跟现象对得上，再判断故障码准不准",
  "先区分发动机本体、附件和控制系统",
];
const STRUCTURE_MODES = [
  "结构A：强钩子 -> 错误修法 -> 正确检测顺序 -> 留言引导",
  "结构B：真实接车场景 -> 车主误区 -> 老板判断 -> 避坑总结",
  "结构C：先抛结论 -> 解释为什么 -> 分三步判断 -> 强提醒结尾",
  "结构D：故障码误读 -> 常见乱修 -> 关键数据 -> 正确方向",
  "结构E：费用风险 -> 误判原因 -> 检查路径 -> 不要盲换",
  "结构F：同症状不同车 -> 车型差异 -> 判断逻辑 -> 建议检测",
  "结构G：一句狠话开场 -> 拆穿套路 -> 给车主听得懂的判断",
  "结构H：先说不要做什么 -> 再说应该看什么 -> 最后给行动建议",
];
const ENDING_MODES = [
  "结尾用留言诊断引导：让车主留下车型、现象、报码",
  "结尾用关注避坑引导：强调修车少走弯路",
  "结尾用到店检测引导：提醒别靠猜，先检测再决定",
  "结尾用反问收住：问车主是不是也遇到类似情况",
  "结尾用老板提醒：不怕车坏，就怕方向一开始就错",
  "结尾用省钱提醒：先判断清楚，少花冤枉钱",
];
const RHYTHMS = [
  "句子更短，三五句连续推进，像老板站在车旁直接说",
  "开头情绪强一点，中段放慢解释，结尾给明确行动建议",
  "多用反问和提醒，少用书面连接词",
  "每段都先说结论，再补一句原因",
  "口语化更重，避免像维修手册",
  "多用“先别急”“真正要看的是”“这个时候”这类转折",
  "多用短促停顿感，一句话不要承担太多信息",
  "像刷短视频一样快节奏推进，少铺垫，直接给判断",
  "每段控制在两到四句，听起来像现场口播",
  "多用车主能听懂的比喻，但不要夸张玄乎",
];
const DEFAULT_INFLUENCER_STYLE: InfluencerStyle = {
  name: "对标博主风格",
  openingHooks: [],
  commonPhrases: [],
  sentenceStyle: "",
  emotionLevel: "",
  structure: [],
  endingPatterns: [],
};

export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await getSessionUser();

  if (!user) {
    return NextResponse.json(
      { error: "请先使用手机号登录后再生成文案。" },
      { status: 401 },
    );
  }

  if (!(await canGenerateToday(user.phone))) {
    const quota = await getUserQuota(user.phone);

    return NextResponse.json(
      {
        error: "今天的免费生成次数已经用完，明天会自动恢复 20 次。",
        quota,
      },
      { status: 429 },
    );
  }

  const apiKey = process.env.DEEPSEEK_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "DeepSeek API Key 还没有配置。请在 .env.local 中添加 DEEPSEEK_API_KEY 后重新启动开发服务。",
      },
      { status: 500 },
    );
  }

  const body = (await request.json()) as GenerateRequest;
  const carModel = body.carModel?.trim();
  const symptom = body.symptom?.trim();
  const faultCode = body.faultCode?.trim() || "暂无明确故障码";
  const style = body.style?.trim() || "专业讲解";

  if (!carModel || !symptom) {
    return NextResponse.json(
      { error: "请先填写车型和故障现象。" },
      { status: 400 },
    );
  }

  const influencerStyle = await readInfluencerStyle();
  const references = await readRelevantKnowledge({
    carModel,
    symptom,
    faultCode,
    style,
  });
  const repairCases = await readRelevantRepairCases({
    carModel,
    symptom,
    faultCode,
    style,
  });
  const variationPlan = createVariationPlan();

  const prompt = `你是一名懂汽修门店短视频运营的资深汽车维修技师。

请根据以下信息生成一条适合汽修门店发布的中文短视频文案：

车型：${carModel}
故障现象：${symptom}
故障码：${faultCode}
视频风格：${style}
本次生成变体编号：${variationPlan.seed}

对标风格要求：
${formatInfluencerStyle(influencerStyle)}

【对标博主参考文案】
${formatKnowledgeReferences(references)}

【维修故障案例知识库】
${formatRepairCases(repairCases)}

【风格要求】
- 当前风格库来自“权哥风格”的大众奥迪专修短视频文案，重点学习专修店老板口吻、避坑逻辑、配件取舍、真实案例感。
- 学习参考文案的表达方式
- 学习开头钩子
- 学习短句节奏
- 学习口语化表达
- 学习避坑提醒结构
- 学习“能修不换、该换不省、先检查再判断、钱花在刀刃上”的表达逻辑
- 不要复制原文
- 不要提到博主名字
- 不要逐句改写
- 必须生成原创内容
- 整体更接近：避坑、强钩子、短句口播、汽修老板讲人话
- 内容推进顺序：先制造问题，再讲误区，再给判断思路
- 最终输出必须是一段能直接拍视频照着念的口播文案，不要像分析报告。

【本次差异化创作指令】
- 文案类型：${variationPlan.scriptType}
- 开头角度：${variationPlan.hookAngle}
- 误区角度：${variationPlan.mistakeAngle}
- 判断思路角度：${variationPlan.diagnosisAngle}
- 叙事结构：${variationPlan.structureMode}
- 结尾方式：${variationPlan.endingMode}
- 口播节奏：${variationPlan.rhythm}
- 即使故障现象相同，只要车型不同，也必须结合车型名称重写开头、误区、判断顺序和话术表达。
- 不要复用上一轮可能出现过的句式，不要每次都用同一个模板。
- 同一个故障可以换不同切入点：维修费用、误诊风险、检测顺序、车型特性、车主使用场景。
- 禁止总是用“这台车千万别急着换件”作为开头，除非本次开头角度特别适合。
- 每次生成必须换一种开头句式、换一种误区表达、换一种结尾引导。
- 维修和诊断内容必须从【维修故障案例知识库】中选择不同角度展开，不要每次都只写“读故障码、看数据流、检查传感器”。
- 如果是底盘/异响/抖动/漏油/报码类问题，要明确写出至少 2 条可能分支和 1 条错误维修方式。
- 诊断顺序要具体到部件或系统，比如胶套、球头、顶胶、机脚胶、油压、进气漏气、阀体、电脑板、线束、蒸发箱等。

【最终输出格式】
1. 只输出视频口播文案正文，用户要能直接复制去拍视频。
2. 不要输出 Markdown 标题，不要输出“##”，不要分点列表，不要编号，不要表格。
3. 不要写“问题拆解、专业判断、结尾引导、检查顺序、诊断流程、分析如下”等分析过程标题。
4. 允许自然分成 3 到 5 个短段落，但每段都必须像人在说话，不像报告。
5. 维修判断、误区和检查方向要自然揉进话术里，例如“这种情况我一般不会先换总成，我会先看胶套和球头有没有旷量，再看顶胶和方向机有没有间隙”。
6. 开头必须有强钩子，中间讲误区和判断思路，结尾自然引导留言或到店检测。
7. 语言适合短视频口播，专业但不要堆术语，要像汽修老板给车主讲人话。
8. 不要承诺一定能远程诊断准确。
9. 控制在 260 到 420 字。
10. 输出前先在脑中重新规划结构，不要沿用上一次生成的段落顺序。`;

  try {
    const response = await fetch(DEEPSEEK_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [
          {
            role: "system",
            content:
              "你擅长为汽修门店生成高转化、可信任、适合短视频口播的中文文案。",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 1.08,
        top_p: 0.95,
        presence_penalty: 0.8,
        frequency_penalty: 0.8,
      }),
    });

    const data = (await response.json()) as DeepSeekResponse;

    if (!response.ok) {
      return NextResponse.json(
        {
          error:
            data.error?.message ||
            "DeepSeek 接口暂时没有返回成功结果，请稍后再试。",
        },
        { status: response.status },
      );
    }

    const script = data.choices?.[0]?.message?.content?.trim();

    if (!script) {
      return NextResponse.json(
        { error: "DeepSeek 返回内容为空，请稍后重试。" },
        { status: 502 },
      );
    }

    const quota = await recordGeneration(user.phone);

    return NextResponse.json({ script, quota });
  } catch {
    return NextResponse.json(
      { error: "生成失败，请检查网络或 DeepSeek API 配置后重试。" },
      { status: 500 },
    );
  }
}

async function readInfluencerStyle(): Promise<InfluencerStyle> {
  try {
    const filePath = path.join(process.cwd(), "styles", "influencer.json");
    const content = await readFile(filePath, "utf8");
    return {
      ...DEFAULT_INFLUENCER_STYLE,
      ...(JSON.parse(content) as Partial<InfluencerStyle>),
    };
  } catch {
    return DEFAULT_INFLUENCER_STYLE;
  }
}

async function readRelevantRepairCases({
  carModel,
  symptom,
  faultCode,
  style,
}: {
  carModel: string;
  symptom: string;
  faultCode: string;
  style: string;
}): Promise<RepairCase[]> {
  try {
    const content = await readFile(REPAIR_CASE_LIBRARY_PATH, "utf8");
    const library = JSON.parse(content) as RepairCaseLibrary;
    const query = buildRelevanceQuery({ carModel, symptom, faultCode, style });

    return library.cases
      .map((repairCase) => ({
        ...repairCase,
        score: scoreRepairCase(repairCase, query),
        tieBreaker: Math.random(),
      }))
      .sort((a, b) => {
        return (b.score || 0) - (a.score || 0) || (b.tieBreaker || 0) - (a.tieBreaker || 0);
      })
      .slice(0, 4);
  } catch {
    return [];
  }
}

async function readRelevantKnowledge({
  carModel,
  symptom,
  faultCode,
  style,
}: {
  carModel: string;
  symptom: string;
  faultCode: string;
  style: string;
}): Promise<KnowledgeReference[]> {
  const files = await findTxtFiles(INFLUENCER_KNOWLEDGE_DIR);
  const query = buildRelevanceQuery({ carModel, symptom, faultCode, style });

  const references = await Promise.all(
    files.map(async (filePath) => {
      const content = await readFile(filePath, "utf8");
      return {
        fileName: path.relative(INFLUENCER_KNOWLEDGE_DIR, filePath),
        content: content.trim(),
        score: scoreText(content, query),
        tieBreaker: Math.random(),
      };
    }),
  );

  return references
    .filter((reference) => reference.content)
    .sort((a, b) => b.score - a.score || b.tieBreaker - a.tieBreaker)
    .slice(0, 3);
}

async function findTxtFiles(directory: string): Promise<string[]> {
  try {
    const entries = await readdir(directory, { withFileTypes: true });
    const nestedFiles = await Promise.all(
      entries.map(async (entry) => {
        const entryPath = path.join(directory, entry.name);

        if (entry.isDirectory()) {
          return findTxtFiles(entryPath);
        }

        if (entry.isFile() && entry.name.toLowerCase().endsWith(".txt")) {
          return [entryPath];
        }

        return [];
      }),
    );

    return nestedFiles.flat();
  } catch {
    return [];
  }
}

function scoreText(text: string, query: string) {
  const normalizedText = normalizeText(text);
  const tokens = getSearchTokens(query);

  return tokens.reduce((score, token) => {
    if (!token) {
      return score;
    }

    if (normalizedText.includes(token)) {
      return score + token.length;
    }

    return score;
  }, 0);
}

function scoreRepairCase(repairCase: RepairCase, query: string) {
  const searchable = [
    repairCase.category,
    repairCase.keywords.join(" "),
    repairCase.wrongRepairs.join(" "),
    repairCase.diagnosisFlow.join(" "),
    repairCase.talkTrack,
    repairCase.ownerAngle,
  ].join(" ");

  return scoreText(searchable, query);
}

function buildRelevanceQuery({
  carModel,
  symptom,
  faultCode,
  style,
}: {
  carModel: string;
  symptom: string;
  faultCode: string;
  style: string;
}) {
  return [
    carModel,
    symptom,
    faultCode,
    style,
    ...RELEVANCE_KEYWORDS,
  ].join(" ");
}

function getSearchTokens(query: string) {
  const normalizedQuery = normalizeText(query);
  const wordTokens = normalizedQuery.match(/[a-z0-9]+|[\u4e00-\u9fa5]{2,}/g) || [];
  const phraseTokens = wordTokens.flatMap((token) => {
    if (!/[\u4e00-\u9fa5]/.test(token) || token.length <= 3) {
      return [token];
    }

    const windows: string[] = [token];
    for (let index = 0; index <= token.length - 2; index += 1) {
      windows.push(token.slice(index, index + 2));
    }

    return windows;
  });

  return Array.from(new Set(phraseTokens));
}

function normalizeText(text: string) {
  return text.toLowerCase().replace(/\s+/g, "");
}

function formatInfluencerStyle(style: InfluencerStyle) {
  return [
    `风格名称：${style.name}`,
    `常见开头钩子：${formatList(style.openingHooks)}`,
    `高频表达：${formatList(style.commonPhrases)}`,
    `句式特点：${style.sentenceStyle || "自然口语化，短视频口播感强。"}`,
    `情绪强度：${style.emotionLevel || "中等偏强。"}`,
    `常用结构：${formatList(style.structure)}`,
    `结尾模式：${formatList(style.endingPatterns)}`,
  ].join("\n");
}

function formatKnowledgeReferences(references: KnowledgeReference[]) {
  if (references.length === 0) {
    return "暂无可用 txt 参考文案，请只根据风格配置生成。";
  }

  return references
    .map((reference, index) => {
      return `参考${index + 1}（${reference.fileName}）：\n${truncateText(reference.content, 1200)}`;
    })
    .join("\n\n");
}

function formatRepairCases(repairCases: RepairCase[]) {
  if (repairCases.length === 0) {
    return "暂无匹配案例，请根据车型、故障现象和专业维修逻辑自行变化诊断路径。";
  }

  return repairCases
    .map((repairCase, index) => {
      return [
        `案例${index + 1}：${repairCase.category}`,
        `常见误修：${repairCase.wrongRepairs.join("；")}`,
        `检查顺序：${repairCase.diagnosisFlow.join(" -> ")}`,
        `老板话术：${repairCase.talkTrack}`,
        `车主角度：${repairCase.ownerAngle}`,
      ].join("\n");
    })
    .join("\n\n");
}

function formatList(items: string[]) {
  if (items.length === 0) {
    return "暂无配置";
  }

  return items.map((item) => `- ${item}`).join("\n");
}

function truncateText(text: string, maxLength: number) {
  if (text.length <= maxLength) {
    return text;
  }

  return `${text.slice(0, maxLength)}...`;
}

function createVariationPlan(): VariationPlan {
  return {
    scriptType: pickRandom(SCRIPT_TYPES),
    hookAngle: pickRandom(HOOK_ANGLES),
    mistakeAngle: pickRandom(MISTAKE_ANGLES),
    diagnosisAngle: pickRandom(DIAGNOSIS_ANGLES),
    structureMode: pickRandom(STRUCTURE_MODES),
    endingMode: pickRandom(ENDING_MODES),
    rhythm: pickRandom(RHYTHMS),
    seed: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  };
}

function pickRandom(items: string[]) {
  return items[Math.floor(Math.random() * items.length)];
}
