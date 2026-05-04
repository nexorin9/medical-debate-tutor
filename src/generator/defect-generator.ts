import { QualityRule, DefectRecord, DefectType } from '../types/rule';
import { RuleSeverity } from '../types/rule-severity.enum';

/**
 * 缺陷生成器配置
 */
export interface DefectGeneratorConfig {
  includeTimestamp?: boolean;
  customTemplates?: Map<string, string>;
}

/**
 * 缺陷记录生成结果
 */
export interface GeneratedDefectRecord {
  record: DefectRecord;
  template: string;
}

/**
 * 缺陷病历生成器
 * 根据质控规则生成对应的缺陷病历样本
 */
export class DefectGenerator {
  private config: DefectGeneratorConfig;

  constructor(config: DefectGeneratorConfig = {}) {
    this.config = config;
  }

  /**
   * 根据规则生成缺陷记录
   * @param rule 质控规则
   */
  generateDefectRecord(rule: QualityRule): DefectRecord {
    const defectType = this.classifyDefectType(rule);
    const severity = this.mapSeverity(rule);
    const content = this.generateDefectContent(rule, defectType);
    const timeInfo = this.generateTimeInfo(rule, defectType);

    return {
      ruleId: rule.id,
      defectType,
      severity,
      content,
      timeInfo
    };
  }

  /**
   * 分类缺陷类型
   */
  private classifyDefectType(rule: QualityRule): DefectType {
    switch (rule.category) {
      case 'TIME_LIMIT':
        return 'TIME_ERROR';
      case 'MUTUAL_EXCLUSION':
        return 'CONTENT_CONFLICT';
      case 'COMPLETENESS':
        return 'CONTENT_MISSING';
      default:
        return 'CONTENT_MISSING';
    }
  }

  /**
   * 映射严重程度
   * 复用规则中的 severity
   */
  private mapSeverity(rule: QualityRule): RuleSeverity {
    const severityMap: Record<string, RuleSeverity> = {
      'CRITICAL': RuleSeverity.CRITICAL,
      'HIGH': RuleSeverity.HIGH,
      'MEDIUM': RuleSeverity.MEDIUM,
      'LOW': RuleSeverity.LOW
    };
    return severityMap[rule.severity] || RuleSeverity.MEDIUM;
  }

  /**
   * 生成缺陷内容
   */
  private generateDefectContent(rule: QualityRule, defectType: DefectType): string {
    const templates = this.getDefectTemplates();
    const baseTemplate = templates[defectType] || templates.CONTENT_MISSING;

    return this.applyRuleSpecificContent(baseTemplate, rule);
  }

  /**
   * 应用规则特定内容
   */
  private applyRuleSpecificContent(template: string, rule: QualityRule): string {
    const replacements: Record<string, string> = {
      '{{ruleName}}': rule.name,
      '{{ruleDescription}}': rule.description,
      '{{examples}}': Array.isArray(rule.examples) ? rule.examples.join('；') : String(rule.examples)
    };

    let result = template;
    for (const [key, value] of Object.entries(replacements)) {
      result = result.replace(new RegExp(key.replace(/[{}]/g, '\\$&'), 'g'), value);
    }
    return result;
  }

  /**
   * 生成时间信息（针对时限类规则）
   */
  private generateTimeInfo(rule: QualityRule, defectType: DefectType): DefectRecord['timeInfo'] | undefined {
    if (defectType !== 'TIME_ERROR') {
      return undefined;
    }

    const now = new Date();
    const expectedHours = this.getExpectedHours(rule.id);
    const actualHours = expectedHours + this.getOvertimeHours(rule.id);

    const baseTime = new Date(now.getTime() - actualHours * 60 * 60 * 1000);

    return {
      expected: baseTime,
      actual: new Date(baseTime.getTime() + actualHours * 60 * 60 * 1000)
    };
  }

  /**
   * 获取规定时限（小时）
   */
  private getExpectedHours(ruleId: string): number {
    const hours: Record<string, number> = {
      'TL001': 24, // 入院记录24h
      'TL002': 6,  // 抢救记录6h
      'TL003': 24, // 死亡讨论24h
      'TL004': 24, // 手术记录24h
      'TL005': 8,  // 首次病程8h
      'TL006': 24  // 会诊24h
    };
    return hours[ruleId] || 24;
  }

  /**
   * 获取超时小时数
   */
  private getOvertimeHours(ruleId: string): number {
    const overtime: Record<string, number> = {
      'TL001': 2,  // 超2小时
      'TL002': 1,  // 超1小时
      'TL003': 4,  // 超4小时
      'TL004': 3,  // 超3小时
      'TL005': 2,  // 超2小时
      'TL006': 6   // 超6小时
    };
    return overtime[ruleId] || 2;
  }

  /**
   * 获取缺陷模板
   */
  private getDefectTemplates(): Record<DefectType, string> {
    return {
      'TIME_ERROR': `
【时限违规病历示例】
规则：{{ruleName}}
描述：{{ruleDescription}}

该病历违反时限规定，未在规定时间内完成病历书写。
示例情况：{{examples}}

缺陷类型：时间错误
严重程度：{{severity}}
      `,
      'CONTENT_MISSING': `
【内容缺失病历示例】
规则：{{ruleName}}
描述：{{ruleDescription}}

该病历缺少必要信息，不符合病历书写规范。
示例情况：{{examples}}

缺陷类型：内容缺失
严重程度：{{severity}}
      `,
      'CONTENT_CONFLICT': `
【内容矛盾病历示例】
规则：{{ruleName}}
描述：{{ruleDescription}}

该病历存在信息矛盾，前后描述不一致。
示例情况：{{examples}}

缺陷类型：内容矛盾
严重程度：{{severity}}
      `,
      'SIGNATURE_MISSING': `
【签名缺失病历示例】
规则：{{ruleName}}
描述：{{ruleDescription}}

该病历缺少医师签名，不符合病历书写规范。
示例情况：{{examples}}

缺陷类型：签名缺失
严重程度：{{severity}}
      `
    };
  }

  /**
   * 批量生成缺陷记录
   */
  generateDefectRecords(rules: QualityRule[]): DefectRecord[] {
    return rules.map(rule => this.generateDefectRecord(rule));
  }

  /**
   * 生成示例缺陷库
   */
  getExampleDefectLibrary(): DefectRecord[] {
    const exampleRules: QualityRule[] = [
      {
        id: 'TL001',
        name: '入院记录24小时内完成',
        category: 'TIME_LIMIT',
        severity: 'HIGH',
        description: '医师应在患者入院后24小时内完成入院记录',
        examples: ['患者入院时间2024-01-15 09:00，入院记录完成时间2024-01-16 12:00 - 超过24小时'],
        checkLogic: ''
      },
      {
        id: 'TL002',
        name: '抢救记录6小时内完成',
        category: 'TIME_LIMIT',
        severity: 'CRITICAL',
        description: '抢救记录应在抢救结束后6小时内完成',
        examples: ['抢救结束时间2024-01-15 14:00，记录完成时间2024-01-15 22:00 - 超过6小时'],
        checkLogic: ''
      },
      {
        id: 'CM001',
        name: '基本信息和签名缺失',
        category: 'COMPLETENESS',
        severity: 'HIGH',
        description: '入院记录必须包含患者基本信息和医师签名',
        examples: ['患者姓名、年龄、入院时间未填写', '医师签名栏为空'],
        checkLogic: ''
      },
      {
        id: 'CM003',
        name: '知情同意缺失',
        category: 'COMPLETENESS',
        severity: 'HIGH',
        description: '手术、麻醉、特殊检查前必须签署知情同意书',
        examples: ['手术知情同意书未签署', '麻醉知情同意书缺失'],
        checkLogic: ''
      },
      {
        id: 'ME001',
        name: '诊断信息矛盾',
        category: 'MUTUAL_EXCLUSION',
        severity: 'CRITICAL',
        description: '诊断信息应相互一致，不得出现逻辑矛盾',
        examples: ['怀孕状态 vs 前列腺癌诊断', '死亡时间早于入院时间'],
        checkLogic: ''
      }
    ];

    return this.generateDefectRecords(exampleRules);
  }
}

export const defectGenerator = new DefectGenerator();
