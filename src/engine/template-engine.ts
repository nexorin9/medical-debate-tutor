import { QualityRule, DefectRecord, DefectType } from '../types/rule';
import { RuleSeverity } from '../types/rule-severity.enum';
import { RuleCategory } from '../types/rule-category.enum';

/**
 * 模板变量
 */
export interface TemplateVariable {
  key: string;
  description: string;
  defaultValue?: string;
  type: 'string' | 'date' | 'number' | 'diagnosis' | 'doctor' | 'patient';
}

/**
 * 模板元数据
 */
export interface TemplateMetadata {
  id: string;
  name: string;
  category: RuleCategory | 'TIME_LIMIT' | 'MUTUAL_EXCLUSION' | 'COMPLETENESS';
  ruleId: string;
  variables: TemplateVariable[];
}

/**
 * 解析后的模板
 */
export interface ParsedTemplate {
  metadata: TemplateMetadata;
  content: string;
  variables: Map<string, string>;
}

/**
 * 缺陷注入结果
 */
export interface DefectInjectResult {
  defectRecord: string;
  correctRecord: string;
  explanation: string;
}

/**
 * 模板引擎
 * 用于解析模板、替换变量、注入缺陷
 */
export class TemplateEngine {
  private templates: Map<string, ParsedTemplate> = new Map();
  private variablePatterns: Map<string, (value: any) => string> = new Map();

  constructor() {
    this.initVariablePatterns();
  }

  /**
   * 初始化变量替换模式
   */
  private initVariablePatterns(): void {
    this.variablePatterns.set('patientName', () => this.randomPatientName());
    this.variablePatterns.set('patientAge', () => this.randomAge());
    this.variablePatterns.set('patientGender', () => this.randomGender());
    this.variablePatterns.set('admissionTime', () => this.randomDateTime(new Date(), -24, 0));
    this.variablePatterns.set('recordTime', () => this.randomDateTime(new Date(), -48, 0));
    this.variablePatterns.set('doctorName', () => this.randomDoctorName());
    this.variablePatterns.set('department', () => this.randomDepartment());
    this.variablePatterns.set('diagnosis', () => this.randomDiagnosis());
    this.variablePatterns.set('chiefComplaint', () => this.randomChiefComplaint());
    this.variablePatterns.set('surgeryName', () => this.randomSurgeryName());
    this.variablePatterns.set('rescueTime', () => this.randomDateTime(new Date(), -6, 0));
    this.variablePatterns.set('deathTime', () => this.randomDateTime(new Date(), -48, 0));
    this.variablePatterns.set('consultationTime', () => this.randomDateTime(new Date(), -24, 0));
  }

  /**
   * 解析模板，提取变量
   * @param templateContent 模板内容
   * @param metadata 模板元数据
   */
  parseTemplate(templateContent: string, metadata: TemplateMetadata): ParsedTemplate {
    const variables = new Map<string, string>();
    const variablePattern = /\{\{(\w+)\}\}/g;
    let match;

    while ((match = variablePattern.exec(templateContent)) !== null) {
      const varName = match[1];
      if (!variables.has(varName)) {
        variables.set(varName, this.generateVariableValue(varName));
      }
    }

    const parsed: ParsedTemplate = {
      metadata,
      content: templateContent,
      variables
    };

    this.templates.set(metadata.id, parsed);
    return parsed;
  }

  /**
   * 替换变量
   * @param templateContent 模板内容
   * @param variables 变量映射
   */
  replaceVariables(templateContent: string, variables: Map<string, string>): string {
    let result = templateContent;
    for (const [key, value] of variables) {
      result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
    }
    return result;
  }

  /**
   * 生成变量值
   */
  private generateVariableValue(varName: string): string {
    const patternFn = this.variablePatterns.get(varName);
    if (patternFn) {
      return patternFn(null);
    }
    return `{{${varName}}}`;
  }

  /**
   * 注入缺陷到模板
   * @param rule 质控规则
   * @param template 模板内容
   */
  injectDefect(rule: QualityRule, template: string): DefectInjectResult {
    const variables = new Map<string, string>();

    // 解析模板提取变量
    const variablePattern = /\{\{(\w+)\}\}/g;
    let match;
    while ((match = variablePattern.exec(template)) !== null) {
      variables.set(match[1], this.generateVariableValue(match[1]));
    }

    // 替换变量生成正确病历
    const correctRecord = this.replaceVariables(template, variables);

    // 根据规则类型注入缺陷
    let defectRecord: string;
    let explanation: string;

    switch (rule.category) {
      case 'TIME_LIMIT':
        const defectVars = this.createTimeDefectVariables(variables, rule);
        defectRecord = this.replaceVariables(template, defectVars);
        explanation = this.getTimeDefectExplanation(rule);
        break;

      case 'MUTUAL_EXCLUSION':
        defectRecord = this.injectMutualExclusionDefect(template, variables, rule);
        explanation = '发现互斥信息：' + rule.description;
        break;

      case 'COMPLETENESS':
        defectRecord = this.injectCompletenessDefect(template, variables, rule);
        explanation = '缺少必要信息：' + rule.description;
        break;

      default:
        defectRecord = correctRecord;
        explanation = rule.description;
    }

    return {
      defectRecord,
      correctRecord,
      explanation
    };
  }

  /**
   * 创建时间缺陷变量
   */
  private createTimeDefectVariables(
    variables: Map<string, string>,
    rule: QualityRule
  ): Map<string, string> {
    const defectVars = new Map(variables);

    switch (rule.id) {
      case 'TL001': // 入院记录超时
        defectVars.set('recordTime', this.addHours(variables.get('admissionTime') || '', 25));
        break;
      case 'TL002': // 抢救记录超时
        defectVars.set('recordTime', this.addHours(variables.get('rescueTime') || '', 7));
        break;
      case 'TL003': // 死亡讨论超时
        defectVars.set('recordTime', this.addHours(variables.get('deathTime') || '', 26));
        break;
      case 'TL004': // 手术记录超时
        defectVars.set('recordTime', this.addHours(variables.get('admissionTime') || '', 25));
        break;
      case 'TL005': // 首次病程超时
        defectVars.set('recordTime', this.addHours(variables.get('admissionTime') || '', 9));
        break;
      case 'TL006': // 会诊记录超时
        defectVars.set('recordTime', this.addHours(variables.get('consultationTime') || '', 25));
        break;
      default:
        defectVars.set('recordTime', this.addHours(new Date().toISOString(), 25));
    }

    return defectVars;
  }

  /**
   * 添加小时到日期字符串
   */
  private addHours(dateStr: string, hours: number): string {
    try {
      const date = new Date(dateStr);
      date.setHours(date.getHours() + hours);
      return date.toISOString();
    } catch {
      const date = new Date();
      date.setHours(date.getHours() + hours);
      return date.toISOString();
    }
  }

  /**
   * 注入互斥缺陷
   */
  private injectMutualExclusionDefect(
    template: string,
    variables: Map<string, string>,
    rule: QualityRule
  ): string {
    const defectVars = new Map(variables);

    switch (rule.id) {
      case 'ME001': // 诊断互斥
        defectVars.set('diagnosis', '怀孕（前壁胎盘）');
        defectVars.set('chiefComplaint', '因"腹痛伴阴道流血"入院');
        break;
      case 'ME002': // 药物互斥
        defectVars.set('medication1', '华法林 3mg');
        defectVars.set('medication2', '阿司匹林 100mg');
        break;
      default:
        defectVars.set('diagnosis', '前列腺癌');
        defectVars.set('chiefComplaint', '因"停经42天"入院');
    }

    return this.replaceVariables(template, defectVars);
  }

  /**
   * 注入完整性缺陷
   */
  private injectCompletenessDefect(
    template: string,
    variables: Map<string, string>,
    rule: QualityRule
  ): string {
    let defectTemplate = template;

    switch (rule.id) {
      case 'CM001': // 必填项缺失
        defectTemplate = template.replace('{{patientName}}', '【未填】');
        defectTemplate = defectTemplate.replace('{{patientAge}}', '【未填】');
        break;
      case 'CM002': // 诊断缺失
        defectTemplate = template.replace('{{diagnosis}}', '【未填写诊断】');
        break;
      case 'CM003': // 签名缺失
        defectTemplate = template.replace('{{doctorName}}', '________________（未签名）');
        break;
      case 'CM004': // 知情同意缺失
        defectTemplate = template.replace('{{consentInfo}}', '【无知情同意书】');
        break;
      default:
        defectTemplate = template.replace('{{signature}}', '________________（未签名）');
    }

    return defectTemplate;
  }

  /**
   * 获取时间缺陷说明
   */
  private getTimeDefectExplanation(rule: QualityRule): string {
    const explanations: Record<string, string> = {
      'TL001': '违反入院记录24小时内完成的规定',
      'TL002': '违反抢救记录6小时内完成的规定',
      'TL003': '违反死亡讨论24小时内完成的规定',
      'TL004': '违反手术记录24小时内完成的规定',
      'TL005': '违反首次病程8小时内完成的规定',
      'TL006': '违反会诊记录24小时内完成的规定'
    };
    return explanations[rule.id] || '违反时限规定：' + rule.description;
  }

  /**
   * 随机生成患者姓名
   */
  private randomPatientName(): string {
    const surnames = ['张', '王', '李', '刘', '陈', '杨', '赵', '黄', '周', '吴'];
    const givenNames = ['伟', '芳', '娜', '敏', '静', '丽', '强', '磊', '军', '洋'];
    return surnames[Math.floor(Math.random() * surnames.length)] +
           givenNames[Math.floor(Math.random() * givenNames.length)] +
           givenNames[Math.floor(Math.random() * givenNames.length)];
  }

  /**
   * 随机生成年龄
   */
  private randomAge(): string {
    return String(Math.floor(Math.random() * 60) + 18);
  }

  /**
   * 随机生成性别
   */
  private randomGender(): string {
    return Math.random() > 0.5 ? '男' : '女';
  }

  /**
   * 随机生成日期时间
   */
  private randomDateTime(base: Date, rangeHours: number, baselineHours: number): string {
    const date = new Date(base);
    date.setHours(date.getHours() + baselineHours + Math.floor(Math.random() * rangeHours));
    return date.toISOString();
  }

  /**
   * 随机生成医生姓名
   */
  private randomDoctorName(): string {
    const doctors = ['张明', '李华', '王强', '刘伟', '陈静', '杨洋', '赵敏', '周涛'];
    return doctors[Math.floor(Math.random() * doctors.length)];
  }

  /**
   * 随机生成科室
   */
  private randomDepartment(): string {
    const departments = ['心内科', '呼吸科', '消化科', '神经内科', '骨科', '普外科', '妇产科', '儿科'];
    return departments[Math.floor(Math.random() * departments.length)];
  }

  /**
   * 随机生成诊断
   */
  private randomDiagnosis(): string {
    const diagnoses = [
      '急性心肌梗死',
      '肺炎',
      '胃溃疡',
      '脑梗死',
      '胆囊炎',
      '阑尾炎',
      '骨折',
      '妊娠状态'
    ];
    return diagnoses[Math.floor(Math.random() * diagnoses.length)];
  }

  /**
   * 随机生成主诉
   */
  private randomChiefComplaint(): string {
    const complaints = [
      '因"胸痛伴大汗2小时"入院',
      '因"咳嗽咳痰伴发热3天"入院',
      '因"腹痛腹胀2天"入院',
      '因"言语不利伴肢体麻木1天"入院',
      '因"右上腹痛伴恶心呕吐1天"入院'
    ];
    return complaints[Math.floor(Math.random() * complaints.length)];
  }

  /**
   * 随机生成手术名称
   */
  private randomSurgeryName(): string {
    const surgeries = [
      '腹腔镜胆囊切除术',
      '阑尾切除术',
      '冠状动脉支架置入术',
      '骨折切开复位内固定术',
      '子宫肌瘤剔除术'
    ];
    return surgeries[Math.floor(Math.random() * surgeries.length)];
  }

  /**
   * 获取已解析的模板
   */
  getTemplate(id: string): ParsedTemplate | undefined {
    return this.templates.get(id);
  }

  /**
   * 获取所有模板
   */
  getAllTemplates(): ParsedTemplate[] {
    return Array.from(this.templates.values());
  }
}

export const templateEngine = new TemplateEngine();
