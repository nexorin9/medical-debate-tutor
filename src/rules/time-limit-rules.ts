import { QualityRule, TimeLimitConfig } from '../types/rule';

/**
 * 时限类质控规则
 * 检查医疗行为是否在规定时间内完成
 */
export class TimeLimitRule implements QualityRule {
  id: string;
  name: string;
  category: 'TIME_LIMIT';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  description: string;
  examples: string[];
  checkLogic: (...args: any[]) => boolean | { passed: boolean; detail: string };

  constructor(config: TimeLimitConfig) {
    this.id = config.id;
    this.name = config.name;
    this.category = 'TIME_LIMIT';
    this.severity = config.severity;
    this.description = config.description;
    this.examples = config.examples;
    this.checkLogic = config.checkLogic || (() => false);
  }

  /**
   * 检查是否符合时限要求
   */
  check(recordTime: Date, eventTime: Date): { passed: boolean; detail: string } {
    const limitMs = this.getLimitMs();
    const actualMs = Math.abs(eventTime.getTime() - recordTime.getTime());
    const passed = actualMs <= limitMs;

    const limitHours = limitMs / (1000 * 60 * 60);
    const actualHours = actualMs / (1000 * 60 * 60);

    return {
      passed,
      detail: passed
        ? `符合时限要求（${actualHours.toFixed(1)}小时/${limitHours}小时）`
        : `超过时限要求（${actualHours.toFixed(1)}小时/${limitHours}小时）`
    };
  }

  /**
   * 获取时限毫秒数
   */
  private getLimitMs(): number {
    const configs: Record<string, number> = {
      'TL001': 24 * 60 * 60 * 1000,   // 入院记录24h
      'TL002': 6 * 60 * 60 * 1000,    // 抢救记录6h
      'TL003': 24 * 60 * 60 * 1000,   // 死亡讨论24h
      'TL004': 24 * 60 * 60 * 1000,   // 手术记录24h
      'TL005': 8 * 60 * 60 * 1000,    // 首次病程8h
      'TL006': 24 * 60 * 60 * 1000,   // 会诊24h
    };
    return configs[this.id] || 24 * 60 * 60 * 1000;
  }
}

/**
 * 入院记录24小时内完成
 */
export const admissionRecordRule = new TimeLimitRule({
  id: 'TL001',
  name: '入院记录24小时内完成',
  severity: 'HIGH',
  description: '医师应在患者入院后24小时内完成入院记录',
  examples: [
    '患者入院时间2024-01-15 09:00，入院记录完成时间2024-01-15 20:00 - 符合',
    '患者入院时间2024-01-15 09:00，入院记录完成时间2024-01-16 12:00 - 超过24小时'
  ],
  checkLogic: (recordTime: Date, eventTime: Date) => {
    const diff = eventTime.getTime() - recordTime.getTime();
    return diff >= 0 && diff <= 24 * 60 * 60 * 1000;
  }
});

/**
 * 抢救记录6小时内完成
 */
export const rescueRecordRule = new TimeLimitRule({
  id: 'TL002',
  name: '抢救记录6小时内完成',
  severity: 'CRITICAL',
  description: '抢救记录应在抢救结束后6小时内完成',
  examples: [
    '抢救结束时间2024-01-15 14:00，记录完成时间2024-01-15 18:00 - 符合',
    '抢救结束时间2024-01-15 14:00，记录完成时间2024-01-15 22:00 - 超过6小时'
  ],
  checkLogic: (recordTime: Date, eventTime: Date) => {
    const diff = eventTime.getTime() - recordTime.getTime();
    return diff >= 0 && diff <= 6 * 60 * 60 * 1000;
  }
});

/**
 * 死亡讨论24小时内完成
 */
export const deathDiscussionRule = new TimeLimitRule({
  id: 'TL003',
  name: '死亡讨论24小时内完成',
  severity: 'HIGH',
  description: '死亡病例讨论应在患者死亡后24小时内完成',
  examples: [
    '患者死亡时间2024-01-15 08:00，讨论记录完成时间2024-01-16 08:00 - 符合',
    '患者死亡时间2024-01-15 08:00，讨论记录完成时间2024-01-17 10:00 - 超过24小时'
  ],
  checkLogic: (recordTime: Date, eventTime: Date) => {
    const diff = eventTime.getTime() - recordTime.getTime();
    return diff >= 0 && diff <= 24 * 60 * 60 * 1000;
  }
});

/**
 * 手术记录24小时内完成
 */
export const surgeryRecordRule = new TimeLimitRule({
  id: 'TL004',
  name: '手术记录24小时内完成',
  severity: 'HIGH',
  description: '手术记录应在手术结束后24小时内完成',
  examples: [
    '手术结束时间2024-01-15 15:00，记录完成时间2024-01-16 12:00 - 符合',
    '手术结束时间2024-01-15 15:00，记录完成时间2024-01-17 16:00 - 超过24小时'
  ],
  checkLogic: (recordTime: Date, eventTime: Date) => {
    const diff = eventTime.getTime() - recordTime.getTime();
    return diff >= 0 && diff <= 24 * 60 * 60 * 1000;
  }
});

/**
 * 首次病程8小时内完成
 */
export const firstProgressRule = new TimeLimitRule({
  id: 'TL005',
  name: '首次病程8小时内完成',
  severity: 'MEDIUM',
  description: '首次病程记录应在患者入院后8小时内完成',
  examples: [
    '入院时间2024-01-15 09:00，病程记录完成时间2024-01-15 15:00 - 符合',
    '入院时间2024-01-15 09:00，病程记录完成时间2024-01-15 20:00 - 超过8小时'
  ],
  checkLogic: (recordTime: Date, eventTime: Date) => {
    const diff = eventTime.getTime() - recordTime.getTime();
    return diff >= 0 && diff <= 8 * 60 * 60 * 1000;
  }
});

/**
 * 会诊记录24小时内完成
 */
export const consultationRecordRule = new TimeLimitRule({
  id: 'TL006',
  name: '会诊记录24小时内完成',
  severity: 'MEDIUM',
  description: '会诊记录应在会诊结束后24小时内完成',
  examples: [
    '会诊结束时间2024-01-15 10:00，记录完成时间2024-01-16 09:00 - 符合',
    '会诊结束时间2024-01-15 10:00，记录完成时间2024-01-17 12:00 - 超过24小时'
  ],
  checkLogic: (recordTime: Date, eventTime: Date) => {
    const diff = eventTime.getTime() - recordTime.getTime();
    return diff >= 0 && diff <= 24 * 60 * 60 * 1000;
  }
});

/**
 * 所有时限规则集合
 */
export const timeLimitRules: TimeLimitRule[] = [
  admissionRecordRule,
  rescueRecordRule,
  deathDiscussionRule,
  surgeryRecordRule,
  firstProgressRule,
  consultationRecordRule
];

/**
 * 根据ID获取时限规则
 */
export function getTimeLimitRuleById(id: string): TimeLimitRule | undefined {
  return timeLimitRules.find(rule => rule.id === id);
}
