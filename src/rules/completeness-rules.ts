import { RuleCategory } from '../types/rule-category.enum';
import { RuleSeverity } from '../types/rule-severity.enum';
import { QualityRule, DefectType } from '../types/rule';

/**
 * 完整性配置
 */
export interface CompletenessConfig {
  id: string;
  name: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  description: string;
  examples: string[];
  checkLogic: () => { passed: boolean; detail: string };
}

/**
 * 完整性类质控规则
 * 检查病历记录中是否存在必需项缺失、签名缺失等完整性问题
 */
export class CompletenessRule implements QualityRule {
  id: string;
  name: string;
  category: 'COMPLETENESS';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  description: string;
  examples: string[];
  checkLogic: () => { passed: boolean; detail: string };

  constructor(config: CompletenessConfig) {
    this.id = config.id;
    this.name = config.name;
    this.category = 'COMPLETENESS';
    this.severity = config.severity;
    this.description = config.description;
    this.examples = config.examples;
    this.checkLogic = config.checkLogic;
  }

  /**
   * 执行完整性检查
   */
  check(): { passed: boolean; detail: string } {
    return this.checkLogic();
  }
}

/**
 * CO001: 基本信息必填 - 姓名/年龄/ID/入院时间
 */
export const basicInfoRequiredRule = new CompletenessRule({
  id: 'CO001',
  name: '完整性：基本信息必填',
  severity: 'CRITICAL',
  description: '患者基本信息（姓名、年龄、住院号、入院时间）必须完整填写',
  examples: [
    '缺陷：病历首页患者姓名处空白 - 缺失',
    '缺陷：年龄栏填写"约60岁"而非具体年龄 - 不规范',
    '正确：姓名：李明，年龄：45岁，住院号：2024001234，入院时间：2024-01-15 09:30'
  ],
  checkLogic: () => ({
    passed: false,
    detail: '检测到基本信息缺失：患者姓名/年龄/住院号/入院时间任一项为空'
  })
});

/**
 * CO002: 诊断信息必填 - 主诊断/副诊断/编码
 */
export const diagnosisInfoRequiredRule = new CompletenessRule({
  id: 'CO002',
  name: '完整性：诊断信息必填',
  severity: 'CRITICAL',
  description: '诊断信息（主诊断、副诊断、ICD编码）必须完整填写',
  examples: [
    '缺陷：仅填写"感染"而无具体诊断名称和编码 - 不规范',
    '缺陷：主诊断为空，只有副诊断 - 缺失',
    '正确：主诊断：社区获得性肺炎（J18.900），副诊断：2型糖尿病（E11.900）'
  ],
  checkLogic: () => ({
    passed: false,
    detail: '检测到诊断信息缺失：主诊断/副诊断/ICD编码任一项为空'
  })
});

/**
 * CO003: 医师签名缺失
 */
export const physicianSignatureMissingRule = new CompletenessRule({
  id: 'CO003',
  name: '完整性：医师签名缺失',
  severity: 'HIGH',
  description: '病历记录中医师签名必须完整，包括手写签名和电子签名',
  examples: [
    '缺陷：入院记录无经治医师签名 - 缺失',
    '缺陷：手术记录仅有主刀签名，无一助签名 - 不完整',
    '正确：入院记录经治医师：王主任签字，手术记录主刀：李教授、一助：张医生'
  ],
  checkLogic: () => ({
    passed: false,
    detail: '检测到医师签名缺失：入院记录/病程记录/手术记录等无经治医师签名'
  })
});

/**
 * CO004: 护士签名缺失
 */
export const nurseSignatureMissingRule = new CompletenessRule({
  id: 'CO004',
  name: '完整性：护士签名缺失',
  severity: 'HIGH',
  description: '护理记录中护士签名必须完整，包括执行签名和记录签名',
  examples: [
    '缺陷：体温单无记录护士签名 - 缺失',
    '缺陷：医嘱执行单护士签名栏空白 - 缺失',
    '正确：体温单记录护士：王护士签字，执行单执行护士：李护士签字'
  ],
  checkLogic: () => ({
    passed: false,
    detail: '检测到护士签名缺失：体温单/护理记录/医嘱执行单等无护士签名'
  })
});

/**
 * CO005: 科主任签名缺失
 */
export const directorSignatureMissingRule = new CompletenessRule({
  id: 'CO005',
  name: '完整性：科主任签名缺失',
  severity: 'MEDIUM',
  description: '重要病历记录（入院记录、出院记录等）需科主任或主任医师签名审核',
  examples: [
    '缺陷：出院记录无科主任审核签名 - 缺失',
    '缺陷：死亡病例讨论记录无科主任签名 - 缺失',
    '正确：出院记录经科主任：陈主任审核签字'
  ],
  checkLogic: () => ({
    passed: false,
    detail: '检测到科主任/主任医师签名缺失：出院记录/死亡讨论等无上级医师审核签名'
  })
});

/**
 * CO006: 手术知情同意缺失
 */
export const surgeryConsentMissingRule = new CompletenessRule({
  id: 'CO006',
  name: '完整性：手术知情同意缺失',
  severity: 'CRITICAL',
  description: '手术前必须签署手术知情同意书，内容需包含手术名称、风险等',
  examples: [
    '缺陷：手术知情同意书未签署 - 缺失',
    '缺陷：知情同意书仅签名，未填写手术名称 - 不完整',
    '正确：手术知情同意书已签署，手术名称：腹腔镜胆囊切除术，患者/家属签字'
  ],
  checkLogic: () => ({
    passed: false,
    detail: '检测到手术知情同意缺失：手术知情同意书未签署或内容不完整'
  })
});

/**
 * CO007: 麻醉知情同意缺失
 */
export const anesthesiaConsentMissingRule = new CompletenessRule({
  id: 'CO007',
  name: '完整性：麻醉知情同意缺失',
  severity: 'CRITICAL',
  description: '麻醉前必须签署麻醉知情同意书',
  examples: [
    '缺陷：麻醉知情同意书未签署 - 缺失',
    '缺陷：仅签署通用同意书，未区分麻醉类型 - 不规范',
    '正确：麻醉知情同意书已签署，麻醉方式：全身麻醉，患者/家属签字'
  ],
  checkLogic: () => ({
    passed: false,
    detail: '检测到麻醉知情同意缺失：麻醉知情同意书未签署'
  })
});

/**
 * CO008: 特殊检查知情同意缺失
 */
export const specialExaminationConsentMissingRule = new CompletenessRule({
  id: 'CO008',
  name: '完整性：特殊检查知情同意缺失',
  severity: 'HIGH',
  description: '特殊检查（如CT、MRI、穿刺等）需签署知情同意书',
  examples: [
    '缺陷：CT增强检查前未签署知情同意 - 缺失',
    '缺陷：骨髓穿刺同意书未签署 - 缺失',
    '正确：CT增强知情同意书已签署，检查目的：肺部结节性质评估，患者签字'
  ],
  checkLogic: () => ({
    passed: false,
    detail: '检测到特殊检查知情同意缺失：CT/MRI/穿刺等检查前未签署知情同意'
  })
});

/**
 * CO009: 病历页数完整性 - 入院记录要求
 */
export const medicalRecordPageCountRule = new CompletenessRule({
  id: 'CO009',
  name: '完整性：病历页数要求',
  severity: 'MEDIUM',
  description: '入院记录应有足够页数反映病情，通常不少于3页',
  examples: [
    '缺陷：入院记录仅1页，无法完整反映病情 - 不规范',
    '缺陷：病历记录过于简单，缺少必要的体格检查和病史描述 - 不完整',
    '正确：入院记录≥3页，包含主诉、现病史、既往史、家族史、体格检查等完整内容'
  ],
  checkLogic: () => ({
    passed: false,
    detail: '检测到病历页数不足：入院记录少于3页或内容过于简略'
  })
});

/**
 * 所有完整性规则集合
 */
export const completenessRules: CompletenessRule[] = [
  basicInfoRequiredRule,
  diagnosisInfoRequiredRule,
  physicianSignatureMissingRule,
  nurseSignatureMissingRule,
  directorSignatureMissingRule,
  surgeryConsentMissingRule,
  anesthesiaConsentMissingRule,
  specialExaminationConsentMissingRule,
  medicalRecordPageCountRule
];

/**
 * 根据ID获取完整性规则
 */
export function getCompletenessRuleById(id: string): CompletenessRule | undefined {
  return completenessRules.find(rule => rule.id === id);
}

/**
 * 获取所有完整性规则分类
 */
export function getCompletenessCategories(): string[] {
  return ['BASIC_INFO', 'DIAGNOSIS_INFO', 'SIGNATURE', 'CONSENT', 'PAGE_COUNT'];
}
