import { DebateSession, createDebateSession } from '../../src/ui/debate-session';
import { DebateEngine, DebateRoundState } from '../../src/engine/debate-engine';
import { ScoreEngine } from '../../src/engine/score-engine';
import { Scenario, ScenarioOption } from '../../src/engine/scenario-generator';

// Mock inquirer and chalk before module imports
jest.mock('inquirer', () => ({
  prompt: jest.fn().mockResolvedValue({ continue: 'MENU' })
}));

jest.mock('chalk', () => ({
  default: {
    cyan: (text: string) => text,
    yellow: (text: string) => text,
    red: (text: string) => text,
    green: (text: string) => text,
    white: (text: string) => text,
    gray: (text: string) => text,
    magenta: (text: string) => text,
  },
  cyan: (text: string) => text,
  yellow: (text: string) => text,
  red: (text: string) => text,
  green: (text: string) => text,
  white: (text: string) => text,
  gray: (text: string) => text,
  magenta: (text: string) => text,
}));

describe('DebateSession', () => {
  let session: DebateSession;
  let mockScenario: Scenario;

  beforeEach(() => {
    jest.clearAllMocks();
    session = createDebateSession('DEBATE', 30, false);

    mockScenario = {
      metadata: {
        id: 'SC_TEST_001',
        title: '入院记录超时问题',
        description: '测试场景描述',
        category: 'TIME_LIMIT',
        ruleId: 'TL001',
        difficulty: 'MEDIUM',
        tags: ['TIME_LIMIT', 'HIGH']
      },
      defectRecord: '患者张三大病历...',
      correctRecord: '患者张三...入院记录符合规范',
      explanation: '违反入院记录24小时内完成的规定',
      options: [
        {
          id: 'A',
          text: '该病历存在质量问题，需要整改',
          isCorrect: true,
          explanation: '违反入院记录24小时内完成的规定'
        },
        {
          id: 'B',
          text: '该病历书写规范，无问题',
          isCorrect: false,
          explanation: '实际上该病历存在质量问题'
        }
      ]
    };
  });

  describe('initialization', () => {
    test('should create session with default values', () => {
      const state = session.getState();
      expect(state.isActive).toBe(false);
      expect(state.roundNumber).toBe(0);
      expect(state.score).toBe(0);
      expect(state.combo).toBe(0);
      expect(state.timeRemaining).toBe(30);
    });

    test('should create session with custom settings', () => {
      const customSession = createDebateSession('CHALLENGE', 15, true);
      const state = customSession.getState();
      expect(state.timeRemaining).toBe(15);
    });
  });

  describe('setScenarios', () => {
    test('should set scenarios and initialize state', () => {
      session.setScenarios([mockScenario]);
      const state = session.getState();
      expect(state.totalRounds).toBe(1);
      expect(state.roundNumber).toBe(0);
      expect(state.score).toBe(0);
      expect(state.combo).toBe(0);
    });
  });

  describe('getEngine', () => {
    test('should return the debate engine', () => {
      const engine = session.getEngine();
      expect(engine).toBeInstanceOf(DebateEngine);
    });
  });

  describe('reset', () => {
    test('should reset session state', () => {
      session.setScenarios([mockScenario]);
      session.reset();
      const state = session.getState();
      expect(state.isActive).toBe(false);
      expect(state.roundNumber).toBe(0);
      expect(state.score).toBe(0);
      expect(state.combo).toBe(0);
    });
  });

  describe('setTimeLimit', () => {
    test('should update time limit', () => {
      session.setTimeLimit(60);
      const state = session.getState();
      expect(state.timeRemaining).toBe(60);
    });
  });

  describe('setSoundEnabled', () => {
    test('should update sound setting', () => {
      session.setSoundEnabled(false);
      expect(() => session.setSoundEnabled(true)).not.toThrow();
    });
  });
});

describe('DebateSession with DebateEngine integration', () => {
  let session: DebateSession;
  let scenarios: Scenario[];

  beforeEach(() => {
    jest.clearAllMocks();
    session = createDebateSession('DEBATE', 30, false);

    scenarios = [
      {
        metadata: {
          id: 'SC_TL001',
          title: '入院记录超时问题',
          description: '测试场景1',
          category: 'TIME_LIMIT',
          ruleId: 'TL001',
          difficulty: 'MEDIUM',
          tags: ['TIME_LIMIT']
        },
        defectRecord: '缺陷病历内容1',
        correctRecord: '正确病历内容1',
        explanation: '违反入院记录24小时内完成的规定',
        options: [
          { id: 'A', text: '有问题', isCorrect: true, explanation: '解释1' },
          { id: 'B', text: '无问题', isCorrect: false, explanation: '解释2' }
        ]
      },
      {
        metadata: {
          id: 'SC_TL002',
          title: '抢救记录超时问题',
          description: '测试场景2',
          category: 'TIME_LIMIT',
          ruleId: 'TL002',
          difficulty: 'HARD',
          tags: ['TIME_LIMIT']
        },
        defectRecord: '缺陷病历内容2',
        correctRecord: '正确病历内容2',
        explanation: '违反抢救记录6小时内完成的规定',
        options: [
          { id: 'A', text: '有问题', isCorrect: true, explanation: '解释1' },
          { id: 'B', text: '无问题', isCorrect: false, explanation: '解释2' }
        ]
      }
    ];
  });

  test('should track score across rounds', () => {
    const engine = session.getEngine();
    engine.setScenarioQueue(scenarios);
    engine.startDebate();

    // Simulate correct answer
    const scoreEngine = new ScoreEngine();
    scoreEngine.calculateScore(1, true, 10);
    scoreEngine.calculateScore(2, true, 15);

    expect(scoreEngine.calculateTotal()).toBeGreaterThan(0);
    expect(scoreEngine.getCurrentCombo()).toBe(2);
    expect(scoreEngine.getAccuracy()).toBe(100);
  });
});

describe('DebateSession feedback display', () => {
  test('should generate correct feedback structure', () => {
    // Test feedback structure by checking score calculation
    const scoreEngine = new ScoreEngine();

    // Correct answer with time bonus
    const result1 = scoreEngine.calculateScore(1, true, 10);
    expect(result1.pointsEarned).toBeGreaterThan(100);
    expect(result1.timeBonus).toBeGreaterThan(0);
    expect(result1.comboBonus).toBe(0); // First answer has no combo

    // Another correct answer - should have combo
    const result2 = scoreEngine.calculateScore(2, true, 8);
    expect(result2.comboBonus).toBeGreaterThan(0);
    expect(scoreEngine.getCurrentCombo()).toBe(2);

    // Wrong answer - resets combo
    scoreEngine.calculateScore(3, false, 5);
    expect(scoreEngine.getCurrentCombo()).toBe(0);

    // Check max combo tracking
    expect(scoreEngine.getMaxCombo()).toBe(2);
  });

  test('should calculate combo multipliers correctly', () => {
    const scoreEngine = new ScoreEngine();

    // 2 combo - 1.2x
    scoreEngine.calculateScore(1, true, 10);
    scoreEngine.calculateScore(2, true, 10);
    expect(scoreEngine.getComboDescription(2)).toContain('1.2');

    scoreEngine.reset();

    // 5 combo - 2x
    for (let i = 1; i <= 5; i++) {
      scoreEngine.calculateScore(i, true, 10);
    }
    expect(scoreEngine.getComboDescription(5)).toContain('2');

    scoreEngine.reset();

    // 10 combo - 3x
    for (let i = 1; i <= 10; i++) {
      scoreEngine.calculateScore(i, true, 10);
    }
    expect(scoreEngine.getComboDescription(10)).toContain('3');
  });
});

describe('DebateSession timer behavior', () => {
  test('should initialize with correct time limit', () => {
    const session = createDebateSession('DEBATE', 45, false);
    const state = session.getState();
    expect(state.timeRemaining).toBe(45);
  });

  test('should respect different time limits', () => {
    const easySession = createDebateSession('DEBATE', 60, false);
    const hardSession = createDebateSession('DEBATE', 15, false);

    const easyState = easySession.getState();
    const hardState = hardSession.getState();

    expect(easyState.timeRemaining).toBe(60);
    expect(hardState.timeRemaining).toBe(15);
  });
});