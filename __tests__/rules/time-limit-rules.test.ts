import {
  TimeLimitRule,
  timeLimitRules,
  getTimeLimitRuleById,
  admissionRecordRule,
  rescueRecordRule,
  deathDiscussionRule,
  surgeryRecordRule,
  firstProgressRule,
  consultationRecordRule
} from '../../src/rules/time-limit-rules';

describe('时限规则测试', () => {
  describe('TimeLimitRule.check', () => {
    it('应在规定时间内返回true', () => {
      // 入院时间 09:00，记录完成时间 20:00（11小时后）
      const admissionTime = new Date('2024-01-15T09:00:00');
      const recordTime = new Date('2024-01-15T20:00:00');
      const result = admissionRecordRule.check(admissionTime, recordTime);
      expect(result.passed).toBe(true);
    });

    it('应检测超过时限的情况', () => {
      // 入院时间 09:00，记录完成时间 次日 12:00（27小时后）
      const admissionTime = new Date('2024-01-15T09:00:00');
      const recordTime = new Date('2024-01-16T12:00:00');
      const result = admissionRecordRule.check(admissionTime, recordTime);
      expect(result.passed).toBe(false);
    });
  });

  describe('时间计算逻辑', () => {
    it('抢救记录6小时内应通过', () => {
      const rescueEndTime = new Date('2024-01-15T14:00:00');
      const recordTime = new Date('2024-01-15T18:00:00');
      const result = rescueRecordRule.check(rescueEndTime, recordTime);
      expect(result.passed).toBe(true);
    });

    it('抢救记录超过6小时应失败', () => {
      const rescueEndTime = new Date('2024-01-15T14:00:00');
      const recordTime = new Date('2024-01-15T22:00:00');
      const result = rescueRecordRule.check(rescueEndTime, recordTime);
      expect(result.passed).toBe(false);
    });

    it('死亡讨论24小时内应通过', () => {
      const deathTime = new Date('2024-01-15T08:00:00');
      const recordTime = new Date('2024-01-16T08:00:00');
      const result = deathDiscussionRule.check(deathTime, recordTime);
      expect(result.passed).toBe(true);
    });

    it('首次病程8小时内应通过', () => {
      const admissionTime = new Date('2024-01-15T09:00:00');
      const recordTime = new Date('2024-01-15T15:00:00');
      const result = firstProgressRule.check(admissionTime, recordTime);
      expect(result.passed).toBe(true);
    });

    it('手术记录24小时内应通过', () => {
      const surgeryEndTime = new Date('2024-01-15T15:00:00');
      const recordTime = new Date('2024-01-16T12:00:00');
      const result = surgeryRecordRule.check(surgeryEndTime, recordTime);
      expect(result.passed).toBe(true);
    });

    it('会诊记录24小时内应通过', () => {
      const consultationEndTime = new Date('2024-01-15T10:00:00');
      const recordTime = new Date('2024-01-16T09:00:00');
      const result = consultationRecordRule.check(consultationEndTime, recordTime);
      expect(result.passed).toBe(true);
    });
  });

  describe('timeLimitRules集合', () => {
    it('应包含6条时限规则', () => {
      expect(timeLimitRules.length).toBe(6);
    });

    it('每条规则应有正确的category', () => {
      timeLimitRules.forEach(rule => {
        expect(rule.category).toBe('TIME_LIMIT');
      });
    });

    it('每条规则应有唯一的id', () => {
      const ids = timeLimitRules.map(rule => rule.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });
  });

  describe('getTimeLimitRuleById', () => {
    it('应能通过ID获取规则', () => {
      const rule = getTimeLimitRuleById('TL001');
      expect(rule).toBeDefined();
      expect(rule?.name).toBe('入院记录24小时内完成');
    });

    it('应返回undefined对于不存在的ID', () => {
      const rule = getTimeLimitRuleById('INVALID_ID');
      expect(rule).toBeUndefined();
    });
  });

  describe('规则严重程度', () => {
    it('抢救记录规则应为CRITICAL级别', () => {
      expect(rescueRecordRule.severity).toBe('CRITICAL');
    });

    it('入院记录规则应为HIGH级别', () => {
      expect(admissionRecordRule.severity).toBe('HIGH');
    });

    it('首次病程规则应为MEDIUM级别', () => {
      expect(firstProgressRule.severity).toBe('MEDIUM');
    });
  });
});
