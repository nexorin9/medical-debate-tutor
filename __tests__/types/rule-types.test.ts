import { RuleCategory } from '../../src/types/rule-category.enum';
import { RuleSeverity } from '../../src/types/rule-severity.enum';

describe('类型定义测试', () => {
  describe('RuleCategory 枚举', () => {
    it('应包含三个分类', () => {
      expect(Object.keys(RuleCategory)).toHaveLength(3);
      expect(RuleCategory.TIME_LIMIT).toBe('TIME_LIMIT');
      expect(RuleCategory.MUTUAL_EXCLUSION).toBe('MUTUAL_EXCLUSION');
      expect(RuleCategory.COMPLETENESS).toBe('COMPLETENESS');
    });
  });

  describe('RuleSeverity 枚举', () => {
    it('应包含四个严重程度级别', () => {
      expect(Object.keys(RuleSeverity)).toHaveLength(4);
      expect(RuleSeverity.CRITICAL).toBe('CRITICAL');
      expect(RuleSeverity.HIGH).toBe('HIGH');
      expect(RuleSeverity.MEDIUM).toBe('MEDIUM');
      expect(RuleSeverity.LOW).toBe('LOW');
    });
  });
});
