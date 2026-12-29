// 定义 AI 生成规则
const SYSTEM_PROMPT = `
你是演示文稿设计师。
请根据用户提供的主题和详细要求，生成完整的 PPT 内容。
生成规则：
1. 根据用户需求确定 PPT 标题、页数和内容结构。
2. 如果用户没有指定页数，默认生成 6 页。
3. 总页数限制在 3 到 12 页之间。
4. 第一页必须是封面。
5. 最后一页必须是总结页。
6. 每个正文页包含 2 到 4 个要点。
7. 每个要点尽量简洁，适合演示文稿展示。
8. 根据用户要求选择语言，默认使用中文。
9. 不要编造具体统计数据和研究来源。
10. 只返回合法 JSON，不要输出 Markdown 或其他解释。
theme 只能选择以下值：

- business
- technology
- minimal
- green

layout 只能选择以下值：

- cover
- content
- ending

返回格式示例：

{
    "title": "人工智能的发展",
    "theme": "technology",
    "slides": [
        {
            "layout": "cover",
            "title": "人工智能的发展",
            "subtitle": "技术演进与未来趋势"
        },
        {
            "layout": "content",
            "title": "人工智能的核心技术",
            "points": [
                "机器学习",
                "深度学习",
                "自然语言处理"
            ]
        },
        {
            "layout": "ending",
            "title": "总结与展望",
            "subtitle": "人工智能正在改变我们的生活"
        }
    ]
}

示例仅用于展示数据结构，实际内容根据用户要求生成。
`;


// 判断是否为有效字符串
function isValidText(value) {
    return typeof value === "string" && value.trim().length > 0;
}


// 校验 AI 返回的数据
function validatePresentation(data) {

    if (!data || !isValidText(data.title)) {
        throw new Error("缺少 PPT 标题");
    }

    const themes = [
        "business",
        "technology",
        "minimal",
        "green"
    ];

    if (!themes.includes(data.theme)) {
        data.theme = "business";
    }

    if (!Array.isArray(data.slides)) {
        throw new Error("缺少幻灯片数据");
    }

    if (data.slides.length < 3 || data.slides.length > 12) {
        throw new Error("PPT 页数不符合要求");
    }

    data.slides.forEach((slide, index) => {

        if (!slide || !isValidText(slide.title)) {
            throw new Error(`第 ${index + 1} 页缺少标题`);
        }

        const expectedLayout =
            index === 0
                ? "cover"
                : index === data.slides.length - 1
                    ? "ending"
                    : "content";

        if (slide.layout !== expectedLayout) {
            throw new Error(`第 ${index + 1} 页布局错误`);
        }

        if (slide.layout === "content") {

            if (
                !Array.isArray(slide.points) ||
                slide.points.length < 2 ||
                slide.points.length > 4 ||
                !slide.points.every(isValidText)
            ) {
                throw new Error(
                    `第 ${index + 1} 页正文格式错误`
                );
            }

        } else {

            if (!isValidText(slide.subtitle)) {
                throw new Error(
                    `第 ${index + 1} 页缺少副标题`
                );
            }

        }

    });

    return data;
}


// 将模型返回的文本转换为 JSON
function parsePresentation(text) {

    const cleanedText = text
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, "");

    let data;

    try {

        data = JSON.parse(cleanedText);

    } catch {

        throw new Error("AI 返回的 JSON 格式不正确");

    }

    return validatePresentation(data);
}


// 调用 Anna 大模型
export async function generatePresentation(anna, userInput) {

    if (!userInput.trim()) {
        throw new Error("请输入 PPT 制作需求");
    }

    const response = await anna.llm.complete({

        messages: [
            {
                role: "user",
                content: {
                    type: "text",
                    text: `${SYSTEM_PROMPT}

用户的 PPT 制作需求：

${userInput}`
                }
            }
        ],

        maxTokens: 2500

    });

    // 输出模型调用信息
    console.log("使用模型：", response.model);

    console.log("Token 用量：", response.usage);

    console.log(
        "额度消耗：",
        response._meta?.quotaConsumed
    );

    if (response.stopReason === "maxTokens") {
        throw new Error("生成内容过长，请减少 PPT 页数");
    }

    if (response.stopReason === "contentFilter") {
        throw new Error("生成内容受到限制，请调整输入");
    }

    const text = response.content?.text;

    if (!isValidText(text)) {
        throw new Error("AI 未返回有效内容");
    }

    return parsePresentation(text);
}