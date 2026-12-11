import { uid } from "@/lib/resume"
import { ACCENTS, DEFAULT_TITLES, SECTION_KEYS, type Resume } from "@/lib/types"

export function sampleResume(): Resume {
  return {
    id: uid(),
    title: "示例 · 林知夏",
    updatedAt: Date.now(),
    template: "classic",
    accent: ACCENTS[0].hex,
    bodyPt: 10.5,
    marginMm: 12,
    sectionOrder: [...SECTION_KEYS],
    sectionTitles: { ...DEFAULT_TITLES },
    hidden: [],
    sample: true,
    basics: {
      name: "林知夏",
      headline: "产品经理 · 求职意向：B 端效率产品",
      phone: "138-0000-2468",
      email: "zhixia.lin@example.com",
      location: "杭州",
      website: "example.com/zhixia",
      photo: "",
      photoRound: false,
    },
    summary:
      "四年 B 端产品经验，做过工单中台和商家经营看板。习惯先把一线流程画清楚，再用数据和试点验证，再铺到全量。下面这份经历是虚构示例，换成你的内容即可。",
    education: [
      {
        id: uid(),
        school: "云栖大学",
        degree: "本科",
        major: "信息管理与信息系统",
        start: "2018.09",
        end: "2022.06",
        detail: "核心课程：信息系统、数据分析、交互设计。毕业论文题目为《中小商家的售后工单分流》。",
      },
    ],
    experience: [
      {
        id: uid(),
        company: "青岚科技",
        role: "产品经理",
        start: "2022.07",
        end: "至今",
        bullets:
          "负责商家售后工单中台，把电话、旺旺、表单三条入口收成一条队列，平均首次响应从 46 分钟降到 18 分钟。\n和客服主管一起重做分派规则，高峰期积压工单下降约三分之一。\n上线经营看板后，区域经理周会不再手工拼表，准备材料从半天缩短到二十分钟。",
      },
      {
        id: uid(),
        company: "南风实习计划",
        role: "产品实习生",
        start: "2021.07",
        end: "2021.12",
        bullets:
          "跟过两周客服坐席，整理 80 条真实工单，找出三类重复咨询。\n输出第一版知识库分类，试点组的重复来电下降约一成。",
      },
    ],
    projects: [
      {
        id: uid(),
        name: "工单中台",
        role: "产品负责人",
        start: "2023.03",
        end: "2024.01",
        stack: "流程梳理 · 规则引擎 · 数据看板",
        link: "",
        bullets:
          "把三个渠道的工单字段对齐，坐席不用再在系统之间复制粘贴。\n给超时工单加了升级提醒，主管能在当班内处理，而不是第二天早会才看到。",
      },
    ],
    skills: [
      { id: uid(), name: "产品", items: "需求访谈、流程画布、原型、版本规划、上线复盘" },
      { id: uid(), name: "数据", items: "漏斗、队列时长、SQL 基础查询、A/B 试点" },
      { id: uid(), name: "协作", items: "和研发、设计、客服主管一起定优先级" },
    ],
    honors: [
      { id: uid(), text: "2024 青岚科技内部「把复杂流程讲清楚」季度奖（虚构）" },
      { id: uid(), text: "云栖大学 2021 学年奖学金（虚构）" },
    ],
  }
}
