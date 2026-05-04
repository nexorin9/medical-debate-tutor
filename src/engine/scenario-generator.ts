import { QualityRule } from '../types/rule';
import { RuleCategory } from '../types/rule-category.enum';
import { TemplateEngine, DefectInjectResult } from './template-engine';

/**
 * 场景元数据
 */
export interface ScenarioMetadata {
  id: string;
  title: string;
  description: string;
  category: RuleCategory | 'TIME_LIMIT' | 'MUTUAL_EXCLUSION' | 'COMPLETENESS';
  ruleId: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  tags: string[];
}

/**
 * 生成场景的结果
 */
export interface Scenario {
  metadata: ScenarioMetadata;
  defectRecord: string;
  correctRecord: string;
  explanation: string;
  options: ScenarioOption[];
}

/**
 * 场景选项
 */
export interface ScenarioOption {
  id: string;
  text: string;
  isCorrect: boolean;
  explanation: string;
}

/**
 * 场景生成器
 * 根据规则生成缺陷病历场景
 */
export class ScenarioGenerator {
  private templateEngine: TemplateEngine;

  /**
   * 预设模板
   */
  private presetTemplates: Map<string, string> = new Map([
    ['admission-record', `
患者姓名：{{patientName}}，性别：{{patientGender}}，年龄：{{patientAge}}岁
入院时间：{{admissionTime}}
科室：{{department}}

主诉：{{chiefComplaint}}

入院记录：
患者因{{chiefComplaint}}入院。入院后完善相关检查，给予抗感染、对症支持治疗。

医师签名：{{doctorName}}
    `],
    ['progress-note', `
患者姓名：{{patientName}}，性别：{{patientGender}}，年龄：{{patientAge}}岁
入院时间：{{admissionTime}}
科室：{{department}}

首次病程记录：
患者因{{chiefComplaint}}入院。入院后完善相关检查，给予抗感染、对症支持治疗。

主治医师查房记录：患者病情稳定，继续当前治疗方案。

值班医师签名：{{doctorName}}
    `],
    ['rescue-record', `
患者姓名：{{patientName}}，性别：{{patientGender}}，年龄：{{patientAge}}岁
抢救时间：{{rescueTime}}
科室：{{department}}

抢救记录：
患者于{{rescueTime}}突然出现意识丧失、心脏骤停，立即启动心肺复苏抢救流程，
持续胸外心脏按压、气管插管辅助通气、建立静脉通道。

抢救结束时间：{{recordTime}}

抢救医师签名：{{doctorName}}
    `],
    ['death-discussion', `
患者姓名：{{patientName}}，性别：{{patientGender}}，年龄：{{patientAge}}岁
死亡时间：{{deathTime}}
科室：{{department}}

死亡病例讨论记录：
患者因{{chiefComplaint}}入院，住院期间病情进展，于{{deathTime}}抢救无效死亡。

讨论内容：分析死亡原因及抢救过程中存在的问题，总结经验教训。

参与医师：{{doctorName}}等

讨论时间：{{recordTime}}

主持人签名：{{doctorName}}
    `],
    ['surgery-record', `
患者姓名：{{patientName}}，性别：{{patientGender}}，年龄：{{patientAge}}岁
手术时间：{{admissionTime}}
科室：{{department}}

手术记录：
患者在全麻下行{{surgeryName}}，手术过程顺利，术中出血约200ml。

手术结束时间：{{recordTime}}

手术医师签名：{{doctorName}}
    `],
    ['consultation-record', `
患者姓名：{{patientName}}，性别：{{patientGender}}，年龄：{{patientAge}}岁
会诊时间：{{consultationTime}}
科室：{{department}}

会诊记录：
因患者病情复杂，请{{department}}会诊。

会诊意见：继续当前治疗方案，定期复查。

会诊医师签名：{{doctorName}}

会诊结束时间：{{recordTime}}
    `]
  ]);

  constructor() {
    this.templateEngine = new TemplateEngine();
  }

  /**
   * 根据规则生成场景
   * @param rule 质控规则
   */
  generateScenario(rule: QualityRule): Scenario {
    const template = this.getTemplateForRule(rule);
    const result = this.templateEngine.injectDefect(rule, template);
    const options = this.generateOptions(result);

    return {
      metadata: {
        id: `SC_${rule.id}_${Date.now()}`,
        title: this.getScenarioTitle(rule),
        description: rule.description,
        category: rule.category,
        ruleId: rule.id,
        difficulty: this.estimateDifficulty(rule),
        tags: this.generateTags(rule)
      },
      defectRecord: result.defectRecord,
      correctRecord: result.correctRecord,
      explanation: result.explanation,
      options
    };
  }

  /**
   * 获取规则对应的模板
   */
  private getTemplateForRule(rule: QualityRule): string {
    switch (rule.category) {
      case 'TIME_LIMIT':
        switch (rule.id) {
          case 'TL001':
            return this.presetTemplates.get('admission-record') || '';
          case 'TL002':
            return this.presetTemplates.get('rescue-record') || '';
          case 'TL003':
            return this.presetTemplates.get('death-discussion') || '';
          case 'TL004':
            return this.presetTemplates.get('surgery-record') || '';
          case 'TL005':
            return this.presetTemplates.get('progress-note') || '';
          case 'TL006':
            return this.presetTemplates.get('consultation-record') || '';
          default:
            return this.presetTemplates.get('admission-record') || '';
        }

      case 'MUTUAL_EXCLUSION':
        return this.generateMutualExclusionTemplate(rule);

      case 'COMPLETENESS':
        return this.generateCompletenessTemplate(rule);

      default:
        return this.presetTemplates.get('admission-record') || '';
    }
  }

  /**
   * 生成互斥模板
   */
  private generateMutualExclusionTemplate(rule: QualityRule): string {
    return `
患者姓名：{{patientName}}，性别：{{patientGender}}，年龄：{{patientAge}}岁
入院时间：{{admissionTime}}
科室：{{department}}

诊断：{{diagnosis}}

主诉：{{chiefComplaint}}

病程记录：
患者入院后完善相关检查，明确诊断后给予对症治疗。

医师签名：{{doctorName}}
    `;
  }

  /**
   * 生成完整性模板
   */
  private generateCompletenessTemplate(rule: QualityRule): string {
    return `
患者姓名：{{patientName}}，性别：{{patientGender}}，年龄：{{patientAge}}岁
入院时间：{{admissionTime}}
科室：{{department}}

主诉：{{chiefComplaint}}

入院记录：
患者因{{chiefComplaint}}入院。

医师签名：{{doctorName}}
    `;
  }

  /**
   * 获取场景标题
   */
  private getScenarioTitle(rule: QualityRule): string {
    const titles: Record<string, string> = {
      'TL001': '入院记录超时问题',
      'TL002': '抢救记录超时问题',
      'TL003': '死亡讨论超时问题',
      'TL004': '手术记录超时问题',
      'TL005': '首次病程超时问题',
      'TL006': '会诊记录超时问题',
      'ME001': '诊断信息矛盾',
      'ME002': '药物医嘱矛盾',
      'CM001': '基本信息和签名缺失',
      'CM002': '诊断信息缺失',
      'CM003': '知情同意缺失'
    };
    return titles[rule.id] || rule.name;
  }

  /**
   * 估算难度
   */
  private estimateDifficulty(rule: QualityRule): 'EASY' | 'MEDIUM' | 'HARD' {
    if (rule.severity === 'CRITICAL') return 'HARD';
    if (rule.severity === 'HIGH') return 'MEDIUM';
    return 'EASY';
  }

  /**
   * 生成标签
   */
  private generateTags(rule: QualityRule): string[] {
    const tags: string[] = [rule.category];
    if (rule.severity) {
      tags.push(rule.severity);
    }
    return tags;
  }

  /**
   * 生成选项
   */
  private generateOptions(result: DefectInjectResult): ScenarioOption[] {
    return [
      {
        id: 'A',
        text: '该病历存在质量问题，需要整改',
        isCorrect: true,
        explanation: result.explanation
      },
      {
        id: 'B',
        text: '该病历书写规范，无问题',
        isCorrect: false,
        explanation: '实际上该病历存在质量问题，请仔细核对时限要求'
      },
      {
        id: 'C',
        text: '该病历有小瑕疵，但不影响使用',
        isCorrect: false,
        explanation: '该病历存在的问题属于严重缺陷，必须整改'
      },
      {
        id: 'D',
        text: '无法判断，需要更多信息',
        isCorrect: false,
        explanation: '根据现有信息已可明确判断存在问题'
      }
    ];
  }

  /**
   * 生成多个场景
   */
  generateScenarios(rules: QualityRule[]): Scenario[] {
    return rules.map(rule => this.generateScenario(rule));
  }

  /**
   * 获取所有预设模板
   */
  getPresetTemplates(): string[] {
    return Array.from(this.presetTemplates.keys());
  }
}

export const scenarioGenerator = new ScenarioGenerator();
