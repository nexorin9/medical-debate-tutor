import { RuleCategory } from './rule-category.enum';
import { RuleSeverity } from './rule-severity.enum';

/**
 * 质控规则接口
 */
export interface QualityRule {
  id: string;
  name: string;
  category: RuleCategory | 'TIME_LIMIT' | 'MUTUAL_EXCLUSION' | 'COMPLETENESS';
  severity: RuleSeverity | 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  description: string;
  examples: RuleExample[] | string[];
  checkLogic: string | ((...args: any[]) => boolean | { passed: boolean; detail: string });
}

/**
 * 时限规则配置
 */
export interface TimeLimitConfig {
  id: string;
  name: string;
  severity: RuleSeverity | 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  description: string;
  examples: string[];
  limitHours?: number;
  checkLogic?: (...args: any[]) => boolean | { passed: boolean; detail: string };
}

/**
 * 规则示例
 */
export interface RuleExample {
  defectRecord: string;   // 缺陷病历描述
  correctRecord: string;  // 正确写法
  explanation: string;   // 解释说明
}

/**
 * 缺陷类型
 */
export type DefectType = 'TIME_ERROR' | 'CONTENT_MISSING' | 'CONTENT_CONFLICT' | 'SIGNATURE_MISSING';

/**
 * 缺陷记录
 */
export interface DefectRecord {
  ruleId: string;
  defectType: DefectType;
  severity: RuleSeverity;
  content: string;
  timeInfo?: {
    expected: Date;
    actual: Date;
  };
}

/**
 * 正确记录
 */
export interface CorrectRecord {
  ruleId: string;
  content: string;
}
