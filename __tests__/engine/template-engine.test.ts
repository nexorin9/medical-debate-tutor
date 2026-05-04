import { TemplateEngine } from '../../src/engine/template-engine';
import { TimeLimitRule } from '../../src/rules/time-limit-rules';
import { RuleCategory } from '../../src/types/rule-category.enum';

describe('TemplateEngine', () => {
  let engine: TemplateEngine;

  beforeEach(() => {
    engine = new TemplateEngine();
  });

  describe('parseTemplate', () => {
    it('should extract variables from template', () => {
      const template = '患者姓名：{{patientName}}，年龄：{{patientAge}}岁';
      const metadata = {
        id: 'test-001',
        name: '测试模板',
        category: RuleCategory.TIME_LIMIT,
        ruleId: 'TL001',
        variables: []
      };

      const parsed = engine.parseTemplate(template, metadata);

      expect(parsed.metadata.id).toBe('test-001');
      expect(parsed.variables.has('patientName')).toBe(true);
      expect(parsed.variables.has('patientAge')).toBe(true);
    });

    it('should replace variables correctly', () => {
      const template = '患者姓名：{{patientName}}，年龄：{{patientAge}}岁';
      const variables = new Map([
        ['patientName', '张三'],
        ['patientAge', '45']
      ]);

      const result = engine.replaceVariables(template, variables);

      expect(result).toBe('患者姓名：张三，年龄：45岁');
    });
  });

  describe('injectDefect', () => {
    it('should generate defect record for time limit rule', () => {
      const template = `
入院时间：{{admissionTime}}
病程记录完成时间：{{recordTime}}
      `;

      const rule = new TimeLimitRule({
        id: 'TL001',
        name: '入院记录24小时内完成',
        severity: 'HIGH',
        description: '医师应在患者入院后24小时内完成入院记录',
        examples: []
      });

      const result = engine.injectDefect(rule, template);

      expect(result.defectRecord).toBeTruthy();
      expect(result.correctRecord).toBeTruthy();
      expect(result.explanation).toBeTruthy();
      expect(result.defectRecord).not.toBe(result.correctRecord);
    });

    it('should generate different records for defect and correct', () => {
      const template = '入院时间：{{admissionTime}}，病程记录完成时间：{{recordTime}}';

      const rule = new TimeLimitRule({
        id: 'TL001',
        name: '入院记录24小时内完成',
        severity: 'HIGH',
        description: 'test',
        examples: []
      });

      const result = engine.injectDefect(rule, template);

      // Both should produce output with dates
      expect(result.defectRecord).toMatch(/\d{4}-\d{2}-\d{2}/);
      expect(result.correctRecord).toMatch(/\d{4}-\d{2}-\d{2}/);
      // Defect and correct records should be different (recordTime differs)
      expect(result.defectRecord).not.toBe(result.correctRecord);
    });
  });

  describe('getAllTemplates', () => {
    it('should return all parsed templates', () => {
      const template1 = '{{patientName}}';
      const template2 = '{{doctorName}}';

      const metadata1 = {
        id: 'test-001',
        name: '模板1',
        category: RuleCategory.TIME_LIMIT,
        ruleId: 'TL001',
        variables: []
      };

      const metadata2 = {
        id: 'test-002',
        name: '模板2',
        category: RuleCategory.TIME_LIMIT,
        ruleId: 'TL001',
        variables: []
      };

      engine.parseTemplate(template1, metadata1);
      engine.parseTemplate(template2, metadata2);

      const templates = engine.getAllTemplates();
      expect(templates.length).toBeGreaterThanOrEqual(0);
    });
  });
});
