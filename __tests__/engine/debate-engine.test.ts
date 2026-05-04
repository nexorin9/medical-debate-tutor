import { DebateEngine, DebateRoundState, DebateResult } from '../../src/engine/debate-engine';
import { Scenario, ScenarioOption } from '../../src/engine/scenario-generator';

/**
 * 创建测试用场景
 */
function createTestScenario(ruleId: string, optionIds: string[], correctIndex: number = 0): Scenario {
  const options: ScenarioOption[] = optionIds.map((id, index) => ({
    id,
    text: `选项 ${id}`,
    isCorrect: index === correctIndex,
    explanation: index === correctIndex ? '正确' : '错误'
  }));

  return {
    metadata: {
      id: `SC_${ruleId}_1`,
      title: `测试场景 ${ruleId}`,
      description: `规则 ${ruleId} 的测试场景`,
      category: 'TIME_LIMIT',
      ruleId,
      difficulty: 'MEDIUM',
      tags: ['测试']
    },
    defectRecord: '缺陷病历内容',
    correctRecord: '正确病历内容',
    explanation: '这是测试场景的说明',
    options
  };
}

describe('DebateEngine', () => {
  let engine: DebateEngine;

  beforeEach(() => {
    engine = new DebateEngine('DEBATE');
  });

  afterEach(() => {
    engine.reset();
  });

  describe('初始化和配置', () => {
    it('应该正确创建辩论引擎实例', () => {
      expect(engine).toBeInstanceOf(DebateEngine);
    });

    it('默认模式应为 DEBATE', () => {
      expect(engine.getMode()).toBe('DEBATE');
    });

    it('应该能设置自定义模式', () => {
      const learningEngine = new DebateEngine('LEARNING');
      expect(learningEngine.getMode()).toBe('LEARNING');
    });

    it('初始状态应无轮次', () => {
      expect(engine.getCurrentRoundNumber()).toBe(1);
      expect(engine.getTotalRounds()).toBe(0);
      expect(engine.getRemainingCount()).toBe(0);
    });
  });

  describe('场景队列管理', () => {
    it('应该能添加单个场景', () => {
      const scenario = createTestScenario('TL001', ['A', 'B', 'C', 'D'], 0);
      engine.addScenario(scenario);
      expect(engine.getTotalRounds()).toBe(1);
      expect(engine.getRemainingCount()).toBe(1);
    });

    it('应该能设置场景队列', () => {
      const scenarios = [
        createTestScenario('TL001', ['A', 'B', 'C', 'D'], 0),
        createTestScenario('TL002', ['A', 'B', 'C', 'D'], 1),
        createTestScenario('TL003', ['A', 'B', 'C', 'D'], 2)
      ];
      engine.setScenarioQueue(scenarios);
      expect(engine.getTotalRounds()).toBe(3);
      expect(engine.getRemainingCount()).toBe(3);
    });

    it('重置后应清空队列', () => {
      const scenario = createTestScenario('TL001', ['A', 'B', 'C', 'D'], 0);
      engine.addScenario(scenario);
      engine.reset();
      expect(engine.getTotalRounds()).toBe(0);
      expect(engine.getRemainingCount()).toBe(0);
    });
  });

  describe('辩论流程', () => {
    beforeEach(() => {
      const scenarios = [
        createTestScenario('TL001', ['A', 'B', 'C', 'D'], 0),
        createTestScenario('TL002', ['A', 'B', 'C', 'D'], 1),
        createTestScenario('TL003', ['A', 'B', 'C', 'D'], 2)
      ];
      engine.setScenarioQueue(scenarios);
    });

    it('开始辩论应创建第一轮', () => {
      const round = engine.startDebate();
      expect(round).not.toBeNull();
      expect(round?.roundId).toBe(1);
      expect(round?.state).toBe(DebateRoundState.READY);
    });

    it('showScenario 应切换到 PRESENTING 状态', () => {
      engine.startDebate();
      const round = engine.showScenario();
      expect(round?.state).toBe(DebateRoundState.PRESENTING);
    });

    it('enableAnswering 应切换到 ANSWERING 状态', () => {
      engine.startDebate();
      engine.showScenario();
      const round = engine.enableAnswering();
      expect(round?.state).toBe(DebateRoundState.ANSWERING);
    });

    it('evaluateChoice 应正确评判选择', () => {
      engine.startDebate();
      engine.showScenario();
      engine.enableAnswering();

      // 选项 A 是正确答案
      const result = engine.evaluateChoice('A');
      expect(result).not.toBeNull();
      expect(result?.isCorrect).toBe(true);
      expect(result?.correctAnswer).toBe('选项 A');
      expect(result?.points).toBeGreaterThan(0);
    });

    it('错误选择应返回 isCorrect 为 false', () => {
      engine.startDebate();
      engine.showScenario();
      engine.enableAnswering();

      // 选项 B 是错误答案（在 createTestScenario 中 correctIndex=0，所以 A 正确）
      const result = engine.evaluateChoice('B');
      expect(result).not.toBeNull();
      expect(result?.isCorrect).toBe(false);
      expect(result?.points).toBe(0);
    });

    it('showFeedback 应切换到 FEEDBACK 状态', () => {
      engine.startDebate();
      engine.showScenario();
      engine.enableAnswering();
      engine.evaluateChoice('A');
      const round = engine.showFeedback();
      expect(round?.state).toBe(DebateRoundState.FEEDBACK);
    });

    it('下一轮应创建新轮次', () => {
      engine.startDebate();
      engine.showScenario();
      engine.enableAnswering();
      engine.evaluateChoice('A');
      engine.showFeedback();

      const nextRound = engine.nextRound();
      expect(nextRound).not.toBeNull();
      expect(nextRound?.roundId).toBe(2);
    });

    it('所有题目完成后 isDebateComplete 应返回 true', () => {
      engine.startDebate();

      // 完成所有3轮
      for (let i = 0; i < 3; i++) {
        engine.showScenario();
        engine.enableAnswering();
        engine.evaluateChoice('A');
        engine.showFeedback();
        engine.nextRound(); // 每轮后都调用 nextRound，最后一轮调用后 currentRoundIndex=3 >= 3
      }

      expect(engine.isDebateComplete()).toBe(true);
    });
  });

  describe('评分计算', () => {
    it('正确答案应获得基础分数', () => {
      const scenarios = [
        createTestScenario('TL001', ['A', 'B', 'C', 'D'], 0)
      ];
      engine.setScenarioQueue(scenarios);
      engine.startDebate();
      engine.showScenario();
      engine.enableAnswering();

      const result = engine.evaluateChoice('A');
      expect(result?.points).toBeGreaterThanOrEqual(100);
    });

    it('错误答案应获得0分', () => {
      const scenarios = [
        createTestScenario('TL001', ['A', 'B', 'C', 'D'], 0)
      ];
      engine.setScenarioQueue(scenarios);
      engine.startDebate();
      engine.showScenario();
      engine.enableAnswering();

      const result = engine.evaluateChoice('B'); // B 是错误答案
      expect(result?.points).toBe(0);
    });

    it('快速回答应获得时间奖励', () => {
      const scenarios = [
        createTestScenario('TL001', ['A', 'B', 'C', 'D'], 0)
      ];
      engine.setScenarioQueue(scenarios);
      engine.setScoreConfig({ timeBonusEnabled: true });
      engine.startDebate();
      engine.showScenario();
      engine.enableAnswering();

      const result = engine.evaluateChoice('A');
      // 时间奖励在30秒内答题才有，此处时间很短应该有奖励
      expect(result?.points).toBeGreaterThan(100);
    });

    it('getResult 应返回正确统计', () => {
      const scenarios = [
        createTestScenario('TL001', ['A', 'B', 'C', 'D'], 0),
        createTestScenario('TL002', ['A', 'B', 'C', 'D'], 1),
        createTestScenario('TL003', ['A', 'B', 'C', 'D'], 2)
      ];
      engine.setScenarioQueue(scenarios);
      engine.startDebate();

      // 第一轮答对
      engine.showScenario();
      engine.enableAnswering();
      engine.evaluateChoice('A'); // 正确
      engine.showFeedback();
      engine.nextRound();

      // 第二轮答错
      engine.showScenario();
      engine.enableAnswering();
      engine.evaluateChoice('A'); // 错误（正确答案是 B）
      engine.showFeedback();
      engine.nextRound();

      // 第三轮答对
      engine.showScenario();
      engine.enableAnswering();
      engine.evaluateChoice('C'); // 正确
      engine.showFeedback();

      const result = engine.getResult();
      expect(result).not.toBeNull();
      expect(result?.totalRounds).toBe(3);
      expect(result?.correctAnswers).toBe(2);
      expect(result?.accuracy).toBe(67); // 2/3 = 66.67% ≈ 67%
    });
  });

  describe('选项生成', () => {
    beforeEach(() => {
      const scenarios = [
        createTestScenario('TL001', ['A', 'B', 'C', 'D'], 0)
      ];
      engine.setScenarioQueue(scenarios);
      engine.startDebate();
      engine.showScenario();
      engine.enableAnswering();
    });

    it('generateOptions 应返回选项数组', () => {
      const options = engine.generateOptions(true);
      expect(options).toBeInstanceOf(Array);
      expect(options.length).toBeGreaterThan(0);
    });

    it('generateOptions 打乱后应仍包含正确答案', () => {
      const options = engine.generateOptions(true);
      const hasCorrect = options.some(o => o.isCorrect);
      expect(hasCorrect).toBe(true);
    });
  });

  describe('连击计算', () => {
    it('getResult 应计算最大连击', () => {
      const scenarios = [
        createTestScenario('TL001', ['A', 'B', 'C', 'D'], 0),
        createTestScenario('TL002', ['A', 'B', 'C', 'D'], 1),
        createTestScenario('TL003', ['A', 'B', 'C', 'D'], 2),
        createTestScenario('TL004', ['A', 'B', 'C', 'D'], 3)
      ];
      engine.setScenarioQueue(scenarios);
      engine.startDebate();

      // 第一轮答对 (连击1)
      engine.showScenario();
      engine.enableAnswering();
      engine.evaluateChoice('A');
      engine.showFeedback();
      engine.nextRound();

      // 第二轮答对 (连击2)
      engine.showScenario();
      engine.enableAnswering();
      engine.evaluateChoice('B');
      engine.showFeedback();
      engine.nextRound();

      // 第三轮答错 (连击断)
      engine.showScenario();
      engine.enableAnswering();
      engine.evaluateChoice('A');
      engine.showFeedback();
      engine.nextRound();

      // 第四轮答对 (连击1)
      engine.showScenario();
      engine.enableAnswering();
      engine.evaluateChoice('D');
      engine.showFeedback();

      const result = engine.getResult();
      expect(result?.maxCombo).toBe(2);
    });
  });
});
