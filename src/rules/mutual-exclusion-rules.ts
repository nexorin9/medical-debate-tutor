import { RuleCategory } from '../types/rule-category.enum';
import { RuleSeverity } from '../types/rule-severity.enum';
import { QualityRule, DefectType } from '../types/rule';

/**
 * 互斥配置
 */
export interface MutualExclusionConfig {
  id: string;
  name: string;
  severity: RuleSeverity | 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  description: string;
  examples: string[];
  checkLogic: () => { passed: boolean; detail: string };
}

/**
 * 互斥类质控规则
 * 检查医疗行为中是否存在相互排斥的矛盾
 */
export class MutualExclusionRule implements QualityRule {
  id: string;
  name: string;
  category: 'MUTUAL_EXCLUSION';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  description: string;
  examples: string[];
  checkLogic: () => { passed: boolean; detail: string };

  constructor(config: MutualExclusionConfig) {
    this.id = config.id;
    this.name = config.name;
    this.category = 'MUTUAL_EXCLUSION';
    this.severity = config.severity;
    this.description = config.description;
    this.examples = config.examples;
    this.checkLogic = config.checkLogic;
  }

  /**
   * 执行互斥检查
   */
  check(): { passed: boolean; detail: string } {
    return this.checkLogic();
  }
}

/**
 * ME001: 诊断互斥 - 怀孕状态 vs 前列腺癌诊断
 */
export const diagnosisPregnancyVsCancerRule = new MutualExclusionRule({
  id: 'ME001',
  name: '诊断互斥：怀孕状态与恶性肿瘤',
  severity: 'CRITICAL',
  description: '怀孕状态与某些恶性肿瘤诊断互斥（如前列腺癌、睾丸癌等男性特有肿瘤）',
  examples: [
    '患者诊断：妊娠状态（O80.000）+ 前列腺癌（C61.900）- 互斥',
    '患者诊断：妊娠状态（O80.000）+ 睾丸癌（C62.900）- 互斥',
    '患者诊断：妊娠状态（O80.000）+ 肺癌（C34.900）- 可能合理但需核查'
  ],
  checkLogic: () => ({
    passed: false,
    detail: '检测到互斥诊断：妊娠状态（O80.000）与前列腺癌（C61.900）'
  })
});

/**
 * ME002: 诊断互斥 - 糖尿病与胰岛素分泌正常
 */
export const diagnosisDiabetesConflictRule = new MutualExclusionRule({
  id: 'ME002',
  name: '诊断互斥：糖尿病相关指标矛盾',
  severity: 'HIGH',
  description: '糖尿病诊断与相关检验指标存在矛盾',
  examples: [
    '诊断：2型糖尿病（E11.900），但糖化血红蛋白正常 - 需核查',
    '诊断：1型糖尿病（E10.900），但C肽水平正常 - 需核查'
  ],
  checkLogic: () => ({
    passed: false,
    detail: '检测到糖尿病诊断与检验指标矛盾'
  })
});

/**
 * ME003: 药物互斥 - 同一药物不同剂量同时开具
 */
export const medicationSameDrugConflictRule = new MutualExclusionRule({
  id: 'ME003',
  name: '药物互斥：同一药物重复开具',
  severity: 'CRITICAL',
  description: '同时开具同一药物的不同剂量或规格，可能导致用药错误',
  examples: [
    '同时开具：阿司匹林肠溶片 100mg qd + 阿司匹林肠溶片 50mg qd - 剂量重复',
    '同时开具：二甲双胍片 500mg tid + 二甲双胍片 850mg bid - 剂量累加超量'
  ],
  checkLogic: () => ({
    passed: false,
    detail: '检测到同一药物重复开具：阿司匹林 100mg + 50mg'
  })
});

/**
 * ME004: 药物互斥 - 药物配伍禁忌
 */
export const medicationInteractionRule = new MutualExclusionRule({
  id: 'ME004',
  name: '药物互斥：配伍禁忌',
  severity: 'CRITICAL',
  description: '某些药物同时使用会产生严重配伍禁忌',
  examples: [
    '同时开具：华法林 + 阿司匹林 - 增加出血风险',
    '同时开具：地高辛 + 胺碘酮 - 增加洋地黄中毒风险',
    '同时开具：ACEI + ARB - 双重RAAS阻断增加肾损伤风险'
  ],
  checkLogic: () => ({
    passed: false,
    detail: '检测到配伍禁忌：华法林与阿司匹林联用增加出血风险'
  })
});

/**
 * ME005: 医嘱时间矛盾 - 死亡时间早于入院时间
 */
export const orderTimeDeathBeforeAdmissionRule = new MutualExclusionRule({
  id: 'ME005',
  name: '医嘱时间矛盾：死亡时间与入院时间冲突',
  severity: 'CRITICAL',
  description: '患者死亡时间早于入院时间，时间逻辑矛盾',
  examples: [
    '入院时间：2024-01-15 09:00，死亡时间：2024-01-14 20:00 - 时间矛盾',
    '入院时间：2024-01-15 09:00，手术开始时间：2024-01-14 15:00 - 时间矛盾'
  ],
  checkLogic: () => ({
    passed: false,
    detail: '检测到时间矛盾：死亡时间（2024-01-14）早于入院时间（2024-01-15）'
  })
});

/**
 * ME006: 医嘱时间矛盾 - 医嘱执行时间早于开立时间
 */
export const orderTimeExecutionBeforeCreateRule = new MutualExclusionRule({
  id: 'ME006',
  name: '医嘱时间矛盾：执行时间早于开立时间',
  severity: 'HIGH',
  description: '医嘱执行时间早于开立时间，违反操作流程',
  examples: [
    '医嘱开立时间：2024-01-15 10:00，执行时间：2024-01-15 09:00 - 时间矛盾',
    '长期医嘱开始时间早于住院开始时间'
  ],
  checkLogic: () => ({
    passed: false,
    detail: '检测到时间矛盾：医嘱执行时间（09:00）早于开立时间（10:00）'
  })
});

/**
 * ME007: 病程记录矛盾 - 手术方式描述不一致
 */
export const progressRecordSurgeryConflictRule = new MutualExclusionRule({
  id: 'ME007',
  name: '病程记录矛盾：手术方式描述不一致',
  severity: 'HIGH',
  description: '手术知情同意书、手术记录、麻醉记录中手术方式描述不一致',
  examples: [
    '知情同意书：腹腔镜胆囊切除术，手术记录：开腹胆囊切除术 - 矛盾',
    '术前讨论：腹腔镜手术，术中改为开腹手术，但无变更说明'
  ],
  checkLogic: () => ({
    passed: false,
    detail: '检测到手术方式矛盾：知情同意（腹腔镜）与手术记录（开腹）不一致'
  })
});

/**
 * ME008: 病程记录矛盾 - 出院诊断与病程记录不一致
 */
export const progressRecordDiagnosisConflictRule = new MutualExclusionRule({
  id: 'ME008',
  name: '病程记录矛盾：出院诊断与病程记录不一致',
  severity: 'MEDIUM',
  description: '出院诊断与病程记录中的诊断信息不一致',
  examples: [
    '出院诊断：急性心肌梗死，病程记录中无心肌酶升高记录 - 矛盾',
    '出院诊断：肺炎，体温记录单持续正常 - 矛盾'
  ],
  checkLogic: () => ({
    passed: false,
    detail: '检测到诊断矛盾：出院诊断（急性心肌梗死）与病程记录不符'
  })
});

/**
 * 所有互斥规则集合
 */
export const mutualExclusionRules: MutualExclusionRule[] = [
  diagnosisPregnancyVsCancerRule,
  diagnosisDiabetesConflictRule,
  medicationSameDrugConflictRule,
  medicationInteractionRule,
  orderTimeDeathBeforeAdmissionRule,
  orderTimeExecutionBeforeCreateRule,
  progressRecordSurgeryConflictRule,
  progressRecordDiagnosisConflictRule
];

/**
 * 根据ID获取互斥规则
 */
export function getMutualExclusionRuleById(id: string): MutualExclusionRule | undefined {
  return mutualExclusionRules.find(rule => rule.id === id);
}

/**
 * 获取所有互斥规则分类
 */
export function getMutualExclusionCategories(): string[] {
  return ['DIAGNOSIS', 'MEDICATION', 'ORDER_TIME', 'PROGRESS_RECORD'];
}
