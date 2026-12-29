import { AnnaAppRuntime } from "/static/anna-apps/_sdk/latest/index.js";

import { generatePresentation } from "./llm.js";


// ==========================================
// 1. 全局状态管理
// ==========================================

// Anna SDK 实例
let anna = null;

// 当前演示文稿数据
let currentPresentation = null;

// 当前幻灯片索引
let currentPage = 0;

// 是否正在执行任务
let isBusy = false;

// 是否存在未保存的修改
let hasUnsavedChanges = false;


// ==========================================
// 2. 获取 HTML 页面元素
// ==========================================

// 用户输入区域
const promptInput =
    document.getElementById("prompt-input");

const generateBtn =
    document.getElementById("generate-btn");

const exportBtn =
    document.getElementById("export-btn");

const demoBtn =
    document.getElementById("demo-btn");

const status =
    document.getElementById("status");

const charCount =
    document.getElementById("char-count");


// PPT 预览区域
const previewSection =
    document.getElementById("preview-section");

const slidePreview =
    document.getElementById("slide-preview");

const presentationTitle =
    document.getElementById("presentation-title");

const pageCount =
    document.getElementById("page-count");

const pageIndicator =
    document.getElementById("page-indicator");


// 翻页按钮
const prevBtn =
    document.getElementById("prev-btn");

const nextBtn =
    document.getElementById("next-btn");


// 编辑区域
const editTitle =
    document.getElementById("edit-title");

const editContent =
    document.getElementById("edit-content");

const editLabel =
    document.getElementById("edit-label");

const saveEditBtn =
    document.getElementById("save-edit-btn");

const editStatus =
    document.getElementById("edit-status");


// ==========================================
// 3. PPT 主题配置
// ==========================================

const themes = {

    // 商务蓝
    business: {
        primary: "1E3A8A",
        background: "FFFFFF",
        text: "334155"
    },

    // 科技深色
    technology: {
        primary: "0F172A",
        background: "F1F5F9",
        text: "1E293B"
    },

    // 极简风格
    minimal: {
        primary: "27272A",
        background: "FFFFFF",
        text: "3F3F46"
    },

    // 清新绿色
    green: {
        primary: "065F46",
        background: "F0FDF4",
        text: "14532D"
    }

};


// ==========================================
// 4. 离线示例数据
// ==========================================

const demoPresentation = {

    title: "人工智能的发展",

    theme: "technology",

    slides: [

        {
            layout: "cover",
            title: "人工智能的发展",
            subtitle: "技术演进、行业应用与未来趋势"
        },

        {
            layout: "content",
            title: "人工智能的核心技术",
            points: [
                "机器学习通过数据训练模型",
                "深度学习能够提取复杂特征",
                "自然语言处理帮助机器理解人类语言",
                "计算机视觉让机器识别图像与视频"
            ]
        },

        {
            layout: "content",
            title: "AI Agent 的应用场景",
            points: [
                "自动检索和整理企业资料",
                "辅助开发人员编写与检查代码",
                "理解客户需求并调用业务工具",
                "根据用户要求自动制作演示文稿"
            ]
        },

        {
            layout: "ending",
            title: "总结与展望",
            subtitle: "让人工智能成为解决实际问题的工具"
        }

    ]

};


// ==========================================
// 5. 更新应用状态信息
// ==========================================

function setStatus(message, type = "") {

    status.textContent = message;

    status.className = type;

}


// ==========================================
// 6. 更新编辑状态信息
// ==========================================

function setEditStatus(message, type = "") {

    editStatus.textContent = message;

    editStatus.className = type;

}


// ==========================================
// 7. 统一管理按钮状态
// ==========================================

function updateButtons() {

    const hasPresentation =
        currentPresentation !== null;

    // AI 生成按钮
    generateBtn.disabled =
        isBusy ||
        !anna ||
        hasUnsavedChanges;

    // 示例按钮
    demoBtn.disabled =
        isBusy ||
        hasUnsavedChanges;

    // 下载按钮
    exportBtn.disabled =
        isBusy ||
        !hasPresentation ||
        hasUnsavedChanges;

    // 保存修改按钮
    saveEditBtn.disabled =
        isBusy ||
        !hasPresentation ||
        !hasUnsavedChanges;

    // 上一页按钮
    prevBtn.disabled =
        isBusy ||
        hasUnsavedChanges ||
        !hasPresentation ||
        currentPage === 0;

    // 下一页按钮
    nextBtn.disabled =
        isBusy ||
        hasUnsavedChanges ||
        !hasPresentation ||
        currentPage >= currentPresentation.slides.length - 1;

    // 编辑框
    editTitle.disabled = isBusy;

    editContent.disabled = isBusy;

    promptInput.disabled = isBusy;

}


// ==========================================
// 8. 设置任务执行状态
// ==========================================

function setBusy(busy) {

    isBusy = busy;

    updateButtons();

}


// ==========================================
// 9. 加载当前页面到编辑区域
// ==========================================

function loadEditor() {

    if (!currentPresentation) {
        return;
    }

    const page =
        currentPresentation.slides[currentPage];

    // 加载标题
    editTitle.value = page.title;

    // 正文页
    if (page.layout === "content") {

        editLabel.textContent =
            "正文内容（每行一个要点，2～4个）";

        editContent.value =
            page.points.join("\n");

    } else {

        // 封面页或者结束页
        editLabel.textContent = "副标题";

        editContent.value =
            page.subtitle;

    }

    hasUnsavedChanges = false;

    setEditStatus("");

    updateButtons();

}


// ==========================================
// 10. 渲染 PPT 页面
// ==========================================

function renderSlide() {

    if (!currentPresentation) {
        return;
    }

    const slides = currentPresentation.slides;

    const page = slides[currentPage];

    const theme =
        themes[currentPresentation.theme] ||
        themes.business;


    // 清空之前的 PPT 页面
    slidePreview.replaceChildren();


    // 创建幻灯片容器
    const container =
        document.createElement("div");

    const title =
        document.createElement("h2");

    title.textContent = page.title;


    // ------------------------------
    // 封面页和结束页
    // ------------------------------

    if (
        page.layout === "cover" ||
        page.layout === "ending"
    ) {

        container.className = "slide-cover";

        container.style.backgroundColor =
            "#" + theme.primary;

        const subtitle =
            document.createElement("p");

        subtitle.textContent = page.subtitle;

        container.append(title, subtitle);

    }


    // ------------------------------
    // 正文页
    // ------------------------------

    if (page.layout === "content") {

        container.className = "slide-content";

        container.style.backgroundColor =
            "#" + theme.background;

        title.style.color =
            "#" + theme.primary;

        const list =
            document.createElement("ul");

        page.points.forEach((point) => {

            const item =
                document.createElement("li");

            item.textContent = point;

            item.style.color =
                "#" + theme.text;

            list.appendChild(item);

        });

        container.append(title, list);

    }


    // 添加到页面
    slidePreview.appendChild(container);


    // 更新 PPT 标题
    presentationTitle.textContent =
        currentPresentation.title;

    // 更新总页数
    pageCount.textContent =
        `共 ${slides.length} 页`;

    // 更新当前页码
    pageIndicator.textContent =
        `${currentPage + 1} / ${slides.length}`;

    // 显示预览区域
    previewSection.hidden = false;

    // 加载编辑数据
    loadEditor();

}


// ==========================================
// 11. 加载完整演示文稿
// ==========================================

function loadPresentation(data) {

    currentPresentation = data;

    currentPage = 0;

    hasUnsavedChanges = false;

    renderSlide();

    previewSection.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });

}


// ==========================================
// 12. 导出 PPTX 文件
// ==========================================

async function exportPPT(data) {

    // 创建 PowerPoint 对象
    const pptx = new PptxGenJS();

    // 设置宽屏比例
    pptx.layout = "LAYOUT_WIDE";

    // 设置文档属性
    pptx.author = "SlideFlow";

    pptx.title = data.title;

    pptx.subject = "AI Generated Presentation";

    const theme =
        themes[data.theme] ||
        themes.business;


    // 遍历所有幻灯片
    data.slides.forEach((page, pageIndex) => {

        const slide = pptx.addSlide();


        // ------------------------------
        // 封面和结束页
        // ------------------------------

        if (
            page.layout === "cover" ||
            page.layout === "ending"
        ) {

            slide.background = {
                color: theme.primary
            };


            // 主标题
            slide.addText(page.title, {

                x: 1,
                y: 2,
                w: 11.33,
                h: 1.5,

                fontSize: 42,
                fontFace: "Microsoft YaHei",

                bold: true,

                color: "FFFFFF",

                align: "center",
                valign: "middle",

                fit: "shrink"

            });


            // 副标题
            slide.addText(page.subtitle, {

                x: 1,
                y: 3.8,
                w: 11.33,
                h: 1,

                fontSize: 22,
                fontFace: "Microsoft YaHei",

                color: "E2E8F0",

                align: "center",
                valign: "middle",

                fit: "shrink"

            });

        }


        // ------------------------------
        // 正文页
        // ------------------------------

        if (page.layout === "content") {

            slide.background = {
                color: theme.background
            };


            // 页面标题
            slide.addText(page.title, {

                x: 0.8,
                y: 0.5,
                w: 11.7,
                h: 1,

                fontSize: 32,
                fontFace: "Microsoft YaHei",

                bold: true,

                color: theme.primary,

                fit: "shrink"

            });


            // 标题下方装饰线
            slide.addShape(pptx.ShapeType.line, {

                x: 0.8,
                y: 1.55,
                w: 11.7,
                h: 0,

                line: {
                    color: theme.primary,
                    width: 1.5
                }

            });


            // 添加正文要点
            page.points.forEach((point, index) => {

                slide.addText(point, {

                    x: 1.2,
                    y: 1.9 + index * 1.2,
                    w: 10.8,
                    h: 1,

                    fontSize: 20,
                    fontFace: "Microsoft YaHei",

                    color: theme.text,

                    bullet: true,

                    fit: "shrink"

                });

            });


            // 添加页码
            slide.addText(
                `${pageIndex + 1} / ${data.slides.length}`,
                {

                    x: 11.3,
                    y: 6.9,
                    w: 1.2,
                    h: 0.3,

                    fontSize: 11,

                    color: "94A3B8",

                    align: "right"

                }
            );

        }

    });


    // 清理文件名中的非法字符
    const fileName = data.title
        .replace(/[\\/:*?"<>|]/g, "")
        .trim()
        .slice(0, 80);


    // 下载文件
    await pptx.writeFile({

        fileName: `${fileName || "SlideFlow"}.pptx`

    });

}


// ==========================================
// 13. 监听用户输入
// ==========================================

promptInput.addEventListener("input", () => {

    charCount.textContent =
        `${promptInput.value.length} / 2000`;

});


// ==========================================
// 14. 查看示例
// ==========================================

demoBtn.addEventListener("click", () => {

    if (isBusy || hasUnsavedChanges) {
        return;
    }

    // 深拷贝，防止修改原始示例数据
    const demoData =
        structuredClone(demoPresentation);

    loadPresentation(demoData);

    setStatus(
        "已加载示例，未消耗 AI 额度",
        "success"
    );

});


// ==========================================
// 15. 上一页
// ==========================================

prevBtn.addEventListener("click", () => {

    if (
        !currentPresentation ||
        isBusy ||
        hasUnsavedChanges
    ) {
        return;
    }

    if (currentPage > 0) {

        currentPage--;

        renderSlide();

    }

});


// ==========================================
// 16. 下一页
// ==========================================

nextBtn.addEventListener("click", () => {

    if (
        !currentPresentation ||
        isBusy ||
        hasUnsavedChanges
    ) {
        return;
    }

    if (
        currentPage <
        currentPresentation.slides.length - 1
    ) {

        currentPage++;

        renderSlide();

    }

});


// ==========================================
// 17. 监听编辑内容变化
// ==========================================

function markAsEdited() {

    hasUnsavedChanges = true;

    setEditStatus(
        "当前页面有未保存的修改",
        "pending"
    );

    updateButtons();

}


editTitle.addEventListener(
    "input",
    markAsEdited
);

editContent.addEventListener(
    "input",
    markAsEdited
);


// ==========================================
// 18. 保存当前页面修改
// ==========================================

saveEditBtn.addEventListener("click", () => {

    if (!currentPresentation || isBusy) {
        return;
    }

    const page =
        currentPresentation.slides[currentPage];

    const newTitle =
        editTitle.value.trim();

    const newContent =
        editContent.value.trim();


    // 检查标题
    if (!newTitle) {

        setEditStatus(
            "页面标题不能为空",
            "error"
        );

        return;

    }


    // 检查正文
    if (!newContent) {

        setEditStatus(
            "页面内容不能为空",
            "error"
        );

        return;

    }


    // ------------------------------
    // 修改正文页
    // ------------------------------

    if (page.layout === "content") {

        const points = newContent
            .split("\n")
            .map(item => item.trim())
            .filter(item => item.length > 0);


        // 校验正文数量
        if (
            points.length < 2 ||
            points.length > 4
        ) {

            setEditStatus(
                "正文需要包含2～4个要点，每行一个",
                "error"
            );

            return;

        }

        page.points = points;

    } else {

        // 修改封面或者结束页
        page.subtitle = newContent;

    }


    // 修改标题
    page.title = newTitle;


    // 如果是封面，同步修改整个 PPT 标题
    if (page.layout === "cover") {

        currentPresentation.title = newTitle;

    }


    // 清除未保存状态
    hasUnsavedChanges = false;


    // 重新渲染页面
    renderSlide();


    setEditStatus(
        "修改已保存"
    );

});


// ==========================================
// 19. AI 生成 PPT
// ==========================================

generateBtn.addEventListener("click", async () => {

    const userInput =
        promptInput.value.trim();


    // 检查用户输入
    if (!userInput) {

        setStatus(
            "请输入 PPT 制作需求",
            "error"
        );

        return;

    }


    // 检查 Anna SDK
    if (!anna) {

        setStatus(
            "Anna 平台尚未连接",
            "error"
        );

        return;

    }


    // 防止重复调用
    if (isBusy || hasUnsavedChanges) {
        return;
    }


    try {

        setBusy(true);

        generateBtn.textContent = "生成中...";

        setStatus(
            "AI 正在规划内容并生成演示文稿..."
        );


        // 调用 llm.js 中的大模型函数
        const data = await generatePresentation(
            anna,
            userInput
        );


        // 加载 AI 生成的内容
        loadPresentation(data);


        setStatus(
            `生成成功，共 ${data.slides.length} 页`,
            "success"
        );

    } catch (error) {

        console.error("AI 生成失败：", error);

        setStatus(
            "生成失败：" + error.message,
            "error"
        );

    } finally {

        generateBtn.textContent = "✦ 生成 PPT";

        setBusy(false);

    }

});


// ==========================================
// 20. 下载 PPT
// ==========================================

exportBtn.addEventListener("click", async () => {

    if (
        !currentPresentation ||
        isBusy ||
        hasUnsavedChanges
    ) {
        return;
    }


    try {

        setBusy(true);

        exportBtn.textContent = "导出中...";

        setStatus(
            "正在生成 PPTX 文件..."
        );


        // 导出当前演示文稿
        await exportPPT(currentPresentation);


        setStatus(
            "已发起下载，请检查浏览器下载列表",
            "success"
        );

    } catch (error) {

        console.error("PPT 导出失败：", error);

        setStatus(
            "导出失败：" + error.message,
            "error"
        );

    } finally {

        exportBtn.textContent = "↓ 下载 PPTX";

        setBusy(false);

    }

});


// ==========================================
// 21. 初始化 Anna 平台
// ==========================================

async function main() {

    updateButtons();

    try {

        // 建立与 Anna 平台的连接
        anna = await AnnaAppRuntime.connect();

        updateButtons();

        setStatus(
            "Anna 平台连接成功",
            "success"
        );

    } catch (error) {

        console.error(
            "Anna 初始化失败：",
            error
        );

        setStatus(
            "Anna 连接失败，可先查看离线示例",
            "error"
        );

    }

}


// ==========================================
// 22. 启动应用
// ==========================================

main();