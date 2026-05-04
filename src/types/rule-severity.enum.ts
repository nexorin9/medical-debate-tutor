/**
 * 质控规则严重程度枚举
 */
export enum RuleSeverity {
  CRITICAL = 'CRITICAL',   // 严重（可导致医疗事故）
  HIGH = 'HIGH',           // 高（明显违规）
  MEDIUM = 'MEDIUM',       // 中等（需要注意）
  LOW = 'LOW'              // 低（提示性）
}
