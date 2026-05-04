import {
  CompletenessRule,
  completenessRules,
  getCompletenessRuleById,
  getCompletenessCategories,
  basicInfoRequiredRule,
  diagnosisInfoRequiredRule,
  physicianSignatureMissingRule,
  nurseSignatureMissingRule,
  directorSignatureMissingRule,
  surgeryConsentMissingRule,
  anesthesiaConsentMissingRule,
  specialExaminationConsentMissingRule,
  medicalRecordPageCountRule
} from '../../src/rules/completeness-rules';

describe('CompletenessRules', () => {
  describe('CompletenessRule class', () => {
    it('should create a completeness rule with correct properties', () => {
      const rule = basicInfoRequiredRule;
      expect(rule.id).toBe('CO001');
      expect(rule.category).toBe('COMPLETENESS');
      expect(rule.severity).toBe('CRITICAL');
      expect(typeof rule.checkLogic).toBe('function');
    });

    it('should execute checkLogic and return passed: false with detail', () => {
      const rule = basicInfoRequiredRule;
      const result = rule.check();
      expect(result.passed).toBe(false);
      expect(typeof result.detail).toBe('string');
      expect(result.detail.length).toBeGreaterThan(0);
    });
  });

  describe('completenessRules array', () => {
    it('should contain exactly 9 rules', () => {
      expect(completenessRules).toHaveLength(9);
    });

    it('should have unique rule IDs', () => {
      const ids = completenessRules.map(r => r.id);
      const uniqueIds = [...new Set(ids)];
      expect(uniqueIds).toHaveLength(ids.length);
    });

    it('should have all rules with COMPLETENESS category', () => {
      completenessRules.forEach(rule => {
        expect(rule.category).toBe('COMPLETENESS');
      });
    });

    it('should have valid severity levels', () => {
      const validSeverities = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
      completenessRules.forEach(rule => {
        expect(validSeverities).toContain(rule.severity);
      });
    });
  });

  describe('CO001: basicInfoRequiredRule', () => {
    it('should have correct id and name', () => {
      expect(basicInfoRequiredRule.id).toBe('CO001');
      expect(basicInfoRequiredRule.name).toBe('完整性：基本信息必填');
    });

    it('should have CRITICAL severity', () => {
      expect(basicInfoRequiredRule.severity).toBe('CRITICAL');
    });

    it('should have non-empty description', () => {
      expect(basicInfoRequiredRule.description.length).toBeGreaterThan(0);
    });

    it('should have examples array', () => {
      expect(Array.isArray(basicInfoRequiredRule.examples)).toBe(true);
      expect(basicInfoRequiredRule.examples.length).toBeGreaterThan(0);
    });

    it('should detect missing basic info', () => {
      const result = basicInfoRequiredRule.check();
      expect(result.passed).toBe(false);
      expect(result.detail).toContain('基本信息缺失');
    });
  });

  describe('CO002: diagnosisInfoRequiredRule', () => {
    it('should have correct id and name', () => {
      expect(diagnosisInfoRequiredRule.id).toBe('CO002');
      expect(diagnosisInfoRequiredRule.name).toBe('完整性：诊断信息必填');
    });

    it('should have CRITICAL severity', () => {
      expect(diagnosisInfoRequiredRule.severity).toBe('CRITICAL');
    });

    it('should detect missing diagnosis info', () => {
      const result = diagnosisInfoRequiredRule.check();
      expect(result.passed).toBe(false);
      expect(result.detail).toContain('诊断信息缺失');
    });
  });

  describe('CO003: physicianSignatureMissingRule', () => {
    it('should have correct id', () => {
      expect(physicianSignatureMissingRule.id).toBe('CO003');
    });

    it('should have HIGH severity', () => {
      expect(physicianSignatureMissingRule.severity).toBe('HIGH');
    });

    it('should detect missing physician signature', () => {
      const result = physicianSignatureMissingRule.check();
      expect(result.passed).toBe(false);
      expect(result.detail).toContain('医师签名缺失');
    });
  });

  describe('CO004: nurseSignatureMissingRule', () => {
    it('should have correct id', () => {
      expect(nurseSignatureMissingRule.id).toBe('CO004');
    });

    it('should have HIGH severity', () => {
      expect(nurseSignatureMissingRule.severity).toBe('HIGH');
    });

    it('should detect missing nurse signature', () => {
      const result = nurseSignatureMissingRule.check();
      expect(result.passed).toBe(false);
      expect(result.detail).toContain('护士签名缺失');
    });
  });

  describe('CO005: directorSignatureMissingRule', () => {
    it('should have correct id', () => {
      expect(directorSignatureMissingRule.id).toBe('CO005');
    });

    it('should have MEDIUM severity', () => {
      expect(directorSignatureMissingRule.severity).toBe('MEDIUM');
    });

    it('should detect missing director signature', () => {
      const result = directorSignatureMissingRule.check();
      expect(result.passed).toBe(false);
      expect(result.detail).toContain('科主任');
    });
  });

  describe('CO006: surgeryConsentMissingRule', () => {
    it('should have correct id', () => {
      expect(surgeryConsentMissingRule.id).toBe('CO006');
    });

    it('should have CRITICAL severity', () => {
      expect(surgeryConsentMissingRule.severity).toBe('CRITICAL');
    });

    it('should detect missing surgery consent', () => {
      const result = surgeryConsentMissingRule.check();
      expect(result.passed).toBe(false);
      expect(result.detail).toContain('手术知情同意缺失');
    });
  });

  describe('CO007: anesthesiaConsentMissingRule', () => {
    it('should have correct id', () => {
      expect(anesthesiaConsentMissingRule.id).toBe('CO007');
    });

    it('should have CRITICAL severity', () => {
      expect(anesthesiaConsentMissingRule.severity).toBe('CRITICAL');
    });

    it('should detect missing anesthesia consent', () => {
      const result = anesthesiaConsentMissingRule.check();
      expect(result.passed).toBe(false);
      expect(result.detail).toContain('麻醉知情同意缺失');
    });
  });

  describe('CO008: specialExaminationConsentMissingRule', () => {
    it('should have correct id', () => {
      expect(specialExaminationConsentMissingRule.id).toBe('CO008');
    });

    it('should have HIGH severity', () => {
      expect(specialExaminationConsentMissingRule.severity).toBe('HIGH');
    });

    it('should detect missing special examination consent', () => {
      const result = specialExaminationConsentMissingRule.check();
      expect(result.passed).toBe(false);
      expect(result.detail).toContain('特殊检查知情同意缺失');
    });
  });

  describe('CO009: medicalRecordPageCountRule', () => {
    it('should have correct id', () => {
      expect(medicalRecordPageCountRule.id).toBe('CO009');
    });

    it('should have MEDIUM severity', () => {
      expect(medicalRecordPageCountRule.severity).toBe('MEDIUM');
    });

    it('should detect insufficient page count', () => {
      const result = medicalRecordPageCountRule.check();
      expect(result.passed).toBe(false);
      expect(result.detail).toContain('病历页数不足');
    });
  });

  describe('getCompletenessRuleById', () => {
    it('should return correct rule for valid ID', () => {
      const rule = getCompletenessRuleById('CO001');
      expect(rule).toBeDefined();
      expect(rule?.id).toBe('CO001');
    });

    it('should return undefined for invalid ID', () => {
      const rule = getCompletenessRuleById('INVALID');
      expect(rule).toBeUndefined();
    });

    it('should return correct rule for each valid ID', () => {
      const ruleIds = ['CO001', 'CO002', 'CO003', 'CO004', 'CO005', 'CO006', 'CO007', 'CO008', 'CO009'];
      ruleIds.forEach(id => {
        const rule = getCompletenessRuleById(id);
        expect(rule).toBeDefined();
        expect(rule?.id).toBe(id);
      });
    });
  });

  describe('getCompletenessCategories', () => {
    it('should return array of categories', () => {
      const categories = getCompletenessCategories();
      expect(Array.isArray(categories)).toBe(true);
      expect(categories.length).toBeGreaterThan(0);
    });

    it('should contain expected category types', () => {
      const categories = getCompletenessCategories();
      expect(categories).toContain('BASIC_INFO');
      expect(categories).toContain('DIAGNOSIS_INFO');
      expect(categories).toContain('SIGNATURE');
      expect(categories).toContain('CONSENT');
      expect(categories).toContain('PAGE_COUNT');
    });
  });
});
