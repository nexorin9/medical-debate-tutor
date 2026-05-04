/**
 * 质控规则分类枚举
 */
export enum RuleCategory {
  TIME_LIMIT = 'TIME_LIMIT',           // 时限类（入院记录24h内等）
  MUTUAL_EXCLUSION = 'MUTUAL_EXCLUSION', // 互斥类（诊断互斥、药物互斥等）
  COMPLETENESS = 'COMPLETENESS'         // 完整性类（必填项缺失等）
}
