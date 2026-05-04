import { CorrectGenerator, correctGenerator } from '../../src/generator/correct-generator';
import { QualityRule } from '../../src/types/rule';
import { RuleCategory } from '../../src/types/rule-category.enum';
import { RuleSeverity } from '../../src/types/rule-severity.enum';

describe('CorrectGenerator', () => {
  let generator: CorrectGenerator;

  beforeEach(() => {
    generator = new CorrectGenerator();
  });

  describe('generateCorrectRecord', () => {
    it('should generate correct record for time limit rule', () => {
      const rule: QualityRule = {
        id: 'TL001',
        name: '入院记录24小时内完成',
        category: RuleCategory.TIME_LIMIT,
        severity: RuleSeverity.HIGH,
        description: '医师应在患者入院后24小时内完成入院记录',
        examples: [],
        checkLogic: ''
      };

      const result = generator.generateCorrectRecord(rule);

      expect(result.ruleId).toBe('TL001');
      expect(result.content).toBeTruthy();
      expect(result.content.length).toBeGreaterThan(0);
    });

    it('should generate correct record for mutual exclusion rule', () => {
      const rule: QualityRule = {
        id: 'ME001',
        name: '诊断信息矛盾',
        category: RuleCategory.MUTUAL_EXCLUSION,
        severity: RuleSeverity.CRITICAL,
        description: '诊断信息应相互一致',
        examples: [],
        checkLogic: ''
      };

      const result = generator.generateCorrectRecord(rule);

      expect(result.ruleId).toBe('ME001');
      expect(result.content).toBeTruthy();
    });

    it('should generate correct record for completeness rule', () => {
      const rule: QualityRule = {
        id: 'CO001',
        name: '基本信息完整',
        category: RuleCategory.COMPLETENESS,
        severity: RuleSeverity.HIGH,
        description: '入院记录必须包含患者基本信息',
        examples: [],
        checkLogic: ''
      };

      const result = generator.generateCorrectRecord(rule);

      expect(result.ruleId).toBe('CO001');
      expect(result.content).toBeTruthy();
    });

    it('should generate correct record with proper template content', () => {
      const rule: QualityRule = {
        id: 'TL002',
        name: '抢救记录6小时内完成',
        category: RuleCategory.TIME_LIMIT,
        severity: RuleSeverity.CRITICAL,
        description: '抢救记录应在抢救结束后6小时内完成',
        examples: [],
        checkLogic: ''
      };

      const result = generator.generateCorrectRecord(rule);

      expect(result.content).toContain('抢救记录');
      expect(result.content).toContain('符合规范');
    });
  });

  describe('generateCorrectRecords', () => {
    it('should batch generate correct records', () => {
      const rules: QualityRule[] = [
        {
          id: 'TL001',
          name: '入院记录24小时内完成',
          category: RuleCategory.TIME_LIMIT,
          severity: RuleSeverity.HIGH,
          description: '医师应在患者入院后24小时内完成入院记录',
          examples: [],
          checkLogic: ''
        },
        {
          id: 'TL002',
          name: '抢救记录6小时内完成',
          category: RuleCategory.TIME_LIMIT,
          severity: RuleSeverity.CRITICAL,
          description: '抢救记录应在抢救结束后6小时内完成',
          examples: [],
          checkLogic: ''
        }
      ];

      const results = generator.generateCorrectRecords(rules);

      expect(results).toHaveLength(2);
      expect(results[0].ruleId).toBe('TL001');
      expect(results[1].ruleId).toBe('TL002');
    });
  });

  describe('getExampleCorrectLibrary', () => {
    it('should return example correct records', () => {
      const results = generator.getExampleCorrectLibrary();

      expect(results).toBeInstanceOf(Array);
      expect(results.length).toBeGreaterThan(0);
      results.forEach(record => {
        expect(record.ruleId).toBeTruthy();
        expect(record.content).toBeTruthy();
      });
    });

    it('should include TL001 and TL002 examples', () => {
      const results = generator.getExampleCorrectLibrary();
      const ruleIds = results.map(r => r.ruleId);

      expect(ruleIds).toContain('TL001');
      expect(ruleIds).toContain('TL002');
    });
  });

  describe('correct content quality', () => {
    it('should contain signature in correct records', () => {
      const rule: QualityRule = {
        id: 'CO001',
        name: '签名完整',
        category: RuleCategory.COMPLETENESS,
        severity: RuleSeverity.HIGH,
        description: '病历必须包含医师签名',
        examples: [],
        checkLogic: ''
      };

      const result = generator.generateCorrectRecord(rule);

      expect(result.content).toMatch(/签名|医师/);
    });

    it('should not contain defect indicators in correct records', () => {
      const rule: QualityRule = {
        id: 'TL001',
        name: '入院记录24小时内完成',
        category: RuleCategory.TIME_LIMIT,
        severity: RuleSeverity.HIGH,
        description: '医师应在患者入院后24小时内完成入院记录',
        examples: [],
        checkLogic: ''
      };

      const result = generator.generateCorrectRecord(rule);

      expect(result.content).not.toMatch(/违规|缺陷|错误|超时|延迟/);
      expect(result.content).toMatch(/符合规范/);
    });
  });
});

describe('correctGenerator singleton', () => {
  it('should export working singleton instance', () => {
    expect(correctGenerator).toBeInstanceOf(CorrectGenerator);

    const rule: QualityRule = {
      id: 'TL001',
      name: '入院记录24小时内完成',
      category: RuleCategory.TIME_LIMIT,
      severity: RuleSeverity.HIGH,
      description: '医师应在患者入院后24小时内完成入院记录',
      examples: [],
      checkLogic: ''
    };

    const result = correctGenerator.generateCorrectRecord(rule);
    expect(result.ruleId).toBe('TL001');
    expect(result.content).toBeTruthy();
  });
});