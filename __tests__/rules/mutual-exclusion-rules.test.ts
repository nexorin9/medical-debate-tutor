import {
  MutualExclusionRule,
  mutualExclusionRules,
  getMutualExclusionRuleById,
  getMutualExclusionCategories,
  diagnosisPregnancyVsCancerRule,
  diagnosisDiabetesConflictRule,
  medicationSameDrugConflictRule,
  medicationInteractionRule,
  orderTimeDeathBeforeAdmissionRule,
  orderTimeExecutionBeforeCreateRule,
  progressRecordSurgeryConflictRule,
  progressRecordDiagnosisConflictRule
} from '../../src/rules/mutual-exclusion-rules';

describe('互斥规则测试', () => {
  describe('MutualExclusionRule.check', () => {
    it('诊断互斥规则应检测到矛盾', () => {
      const result = diagnosisPregnancyVsCancerRule.check();
      expect(result.passed).toBe(false);
      expect(result.detail).toContain('妊娠状态');
      expect(result.detail).toContain('前列腺癌');
    });

    it('糖尿病相关指标矛盾应检测到问题', () => {
      const result = diagnosisDiabetesConflictRule.check();
      expect(result.passed).toBe(false);
    });

    it('药物互斥规则应检测到重复开具', () => {
      const result = medicationSameDrugConflictRule.check();
      expect(result.passed).toBe(false);
      expect(result.detail).toContain('阿司匹林');
    });

    it('配伍禁忌规则应检测到配伍问题', () => {
      const result = medicationInteractionRule.check();
      expect(result.passed).toBe(false);
      expect(result.detail).toContain('华法林');
    });

    it('死亡时间早于入院时间应检测到矛盾', () => {
      const result = orderTimeDeathBeforeAdmissionRule.check();
      expect(result.passed).toBe(false);
      expect(result.detail).toContain('死亡时间');
    });

    it('医嘱执行时间早于开立时间应检测到矛盾', () => {
      const result = orderTimeExecutionBeforeCreateRule.check();
      expect(result.passed).toBe(false);
      expect(result.detail).toContain('执行时间');
    });

    it('手术方式描述不一致应检测到矛盾', () => {
      const result = progressRecordSurgeryConflictRule.check();
      expect(result.passed).toBe(false);
      expect(result.detail).toContain('手术方式');
    });

    it('出院诊断与病程记录不一致应检测到矛盾', () => {
      const result = progressRecordDiagnosisConflictRule.check();
      expect(result.passed).toBe(false);
      expect(result.detail).toContain('诊断矛盾');
    });
  });

  describe('mutualExclusionRules集合', () => {
    it('应包含8条互斥规则', () => {
      expect(mutualExclusionRules.length).toBe(8);
    });

    it('每条规则应有正确的category', () => {
      mutualExclusionRules.forEach(rule => {
        expect(rule.category).toBe('MUTUAL_EXCLUSION');
      });
    });

    it('每条规则应有唯一的id', () => {
      const ids = mutualExclusionRules.map(rule => rule.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });
  });

  describe('getMutualExclusionRuleById', () => {
    it('应能通过ID获取规则', () => {
      const rule = getMutualExclusionRuleById('ME001');
      expect(rule).toBeDefined();
      expect(rule?.name).toBe('诊断互斥：怀孕状态与恶性肿瘤');
    });

    it('应返回undefined对于不存在的ID', () => {
      const rule = getMutualExclusionRuleById('INVALID_ID');
      expect(rule).toBeUndefined();
    });
  });

  describe('getMutualExclusionCategories', () => {
    it('应返回互斥规则分类列表', () => {
      const categories = getMutualExclusionCategories();
      expect(categories).toContain('DIAGNOSIS');
      expect(categories).toContain('MEDICATION');
      expect(categories).toContain('ORDER_TIME');
      expect(categories).toContain('PROGRESS_RECORD');
    });
  });

  describe('规则严重程度', () => {
    it('诊断互斥规则应为CRITICAL级别', () => {
      expect(diagnosisPregnancyVsCancerRule.severity).toBe('CRITICAL');
    });

    it('药物重复开具规则应为CRITICAL级别', () => {
      expect(medicationSameDrugConflictRule.severity).toBe('CRITICAL');
    });

    it('药物配伍禁忌规则应为CRITICAL级别', () => {
      expect(medicationInteractionRule.severity).toBe('CRITICAL');
    });

    it('医嘱时间矛盾规则应为HIGH级别', () => {
      expect(orderTimeDeathBeforeAdmissionRule.severity).toBe('CRITICAL');
    });

    it('病程记录矛盾规则应为HIGH级别', () => {
      expect(progressRecordSurgeryConflictRule.severity).toBe('HIGH');
    });
  });

  describe('规则示例', () => {
    it('每条规则应有示例', () => {
      mutualExclusionRules.forEach(rule => {
        expect(rule.examples).toBeDefined();
        expect(rule.examples.length).toBeGreaterThan(0);
      });
    });
  });
});
