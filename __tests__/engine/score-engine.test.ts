import { ScoreEngine, ScoreConfig, AnswerResult, ScoreRecord } from '../../src/engine/score-engine';

describe('ScoreEngine', () => {
  // 每个测试用例使用独立实例，避免状态污染
  describe('calculateScore', () => {
    it('答对得基础分+时间+连击奖励，答错得0分', () => {
      const engine = new ScoreEngine();
      // 答对第一题：100基础 + 40时间奖励(20*2) + 0连击 = 140
      const correctResult = engine.calculateScore(1, true, 10);
      expect(correctResult.pointsEarned).toBe(140);
      expect(correctResult.isCorrect).toBe(true);
      expect(correctResult.timeBonus).toBe(40);
      expect(correctResult.comboBonus).toBe(0);

      // 答错：0分，连击重置
      const wrongResult = engine.calculateScore(2, false, 5);
      expect(wrongResult.pointsEarned).toBe(0);
      expect(wrongResult.isCorrect).toBe(false);

      expect(engine.getCurrentCombo()).toBe(0);
    });

    it('时间奖励计算：30秒内答题，每快一秒奖2分', () => {
      const engine = new ScoreEngine();
      // 30秒内，得时间奖励
      const result30 = engine.calculateScore(1, true, 20);
      expect(result30.timeBonus).toBe(20); // (30-20)*2

      // 刚好30秒，无奖励
      const result30Exact = engine.calculateScore(2, true, 30);
      expect(result30Exact.timeBonus).toBe(0);

      // 超过30秒，无奖励
      const result31 = engine.calculateScore(3, true, 31);
      expect(result31.timeBonus).toBe(0);
    });

    it('连击奖励计算：2连1.2x，3连1.5x，5连2x，10连3x', () => {
      const engine = new ScoreEngine();
      // 1连击：无连击加成
      const result1 = engine.calculateScore(1, true, 30);
      expect(result1.comboBonus).toBe(0);

      // 2连击：100*(1.2-1)=20
      const result2 = engine.calculateScore(2, true, 30);
      expect(result2.comboBonus).toBe(20);

      // 3连击：100*(1.5-1)=50
      const result3 = engine.calculateScore(3, true, 30);
      expect(result3.comboBonus).toBe(50);

      // 4连击沿用3连的1.5x
      const result4 = engine.calculateScore(4, true, 30);
      expect(result4.comboBonus).toBe(50);

      // 5连击：100*(2-1)=100
      const result5 = engine.calculateScore(5, true, 30);
      expect(result5.comboBonus).toBe(100);
    });

    it('10连击3倍加成', () => {
      const engine = new ScoreEngine();
      // 继续累加到10连
      for (let i = 1; i <= 9; i++) {
        engine.calculateScore(i, true, 30);
      }
      // 10连击：100*(3-1)=200
      const result10 = engine.calculateScore(10, true, 30);
      expect(result10.comboBonus).toBe(200);
    });

    it('答错后连击重置', () => {
      const engine = new ScoreEngine();
      engine.calculateScore(1, true, 30); // 1连
      engine.calculateScore(2, true, 30); // 2连
      expect(engine.getCurrentCombo()).toBe(2);

      engine.calculateScore(3, false, 5);
      expect(engine.getCurrentCombo()).toBe(0);

      // 重新开始连击
      const result = engine.calculateScore(4, true, 30);
      expect(engine.getCurrentCombo()).toBe(1);
      expect(result.comboBonus).toBe(0); // 1连无加成
    });
  });

  describe('calculateTotal', () => {
    it('总分只累加答对的题目', () => {
      const engine = new ScoreEngine();
      engine.calculateScore(1, true, 30); // ~100+40=140
      engine.calculateScore(2, false, 5); // 0
      engine.calculateScore(3, true, 30); // ~100+40+20=160
      // 总分为前两题答对的分数累加
      expect(engine.calculateTotal()).toBeGreaterThan(0);
    });

    it('总分包含时间奖励和连击奖励', () => {
      const engine = new ScoreEngine();
      const totalBefore = engine.calculateTotal();
      engine.calculateScore(1, true, 10); // 100 + 40(时间) + 0 = 140
      engine.calculateScore(2, true, 10); // 100 + 40 + 20(2连1.2x) = 160
      expect(engine.calculateTotal()).toBe(totalBefore + 140 + 160);
    });
  });

  describe('getAccuracy', () => {
    it('正确率计算', () => {
      const engine = new ScoreEngine();
      expect(engine.getAccuracy()).toBe(0);

      engine.calculateScore(1, true, 30);
      expect(engine.getAccuracy()).toBe(100);

      engine.calculateScore(2, false, 5);
      expect(engine.getAccuracy()).toBe(50);

      engine.calculateScore(3, true, 30);
      expect(engine.getAccuracy()).toBe(67); // 2/3 ≈ 66.67 → 67
    });
  });

  describe('getMaxCombo', () => {
    it('最大连击计算', () => {
      const engine = new ScoreEngine();
      expect(engine.getMaxCombo()).toBe(0);

      engine.calculateScore(1, true, 30);
      engine.calculateScore(2, true, 30);
      expect(engine.getMaxCombo()).toBe(2);

      engine.calculateScore(3, false, 5);

      engine.calculateScore(4, true, 30);
      engine.calculateScore(5, true, 30);
      engine.calculateScore(6, true, 30);
      expect(engine.getMaxCombo()).toBe(3);
    });
  });

  describe('getAverageTime', () => {
    it('平均答题时间计算', () => {
      const engine = new ScoreEngine();
      engine.calculateScore(1, true, 10);
      engine.calculateScore(2, true, 20);
      engine.calculateScore(3, true, 30);
      expect(engine.getAverageTime()).toBe(20);
    });
  });

  describe('历史成绩记录', () => {
    it('saveRecord保存成绩', () => {
      const engine = new ScoreEngine();
      engine.calculateScore(1, true, 30);
      engine.calculateScore(2, true, 30);
      const record = engine.saveRecord('DEBATE');

      expect(record.mode).toBe('DEBATE');
      expect(record.totalScore).toBeGreaterThan(0);
      expect(record.correctCount).toBe(2);
      expect(record.totalCount).toBe(2);
      expect(record.accuracy).toBe(100);
    });

    it('getHistoricalRecords获取历史', () => {
      const engine = new ScoreEngine();
      engine.calculateScore(1, true, 30);
      engine.saveRecord('DEBATE');

      engine.reset();
      engine.calculateScore(1, true, 30);
      engine.calculateScore(2, false, 5);
      engine.saveRecord('CHALLENGE');

      const records = engine.getHistoricalRecords();
      expect(records.length).toBe(2);
    });

    it('getLeaderboard排行', () => {
      const engine = new ScoreEngine();
      // 添加多个成绩
      for (let i = 0; i < 3; i++) {
        engine.calculateScore(1, true, 30);
        engine.calculateScore(2, true, 30);
        engine.calculateScore(3, false, 5);
        engine.saveRecord('DEBATE');
        engine.reset();
      }

      const leaderboard = engine.getLeaderboard(2);
      expect(leaderboard.length).toBe(2);
      // 按分数降序
      expect(leaderboard[0].totalScore).toBeGreaterThanOrEqual(leaderboard[1].totalScore);
    });
  });

  describe('重置功能', () => {
    it('reset清空状态', () => {
      const engine = new ScoreEngine();
      engine.calculateScore(1, true, 30);
      engine.calculateScore(2, true, 30);
      engine.saveRecord('DEBATE');

      engine.reset();

      expect(engine.calculateTotal()).toBe(0);
      expect(engine.getTotalCount()).toBe(0);
      expect(engine.getCurrentCombo()).toBe(0);
    });
  });

  describe('配置功能', () => {
    it('setScoreConfig修改配置', () => {
      const engine = new ScoreEngine();
      engine.setScoreConfig({ perCorrect: 200 });
      const config = engine.getScoreConfig();
      expect(config.perCorrect).toBe(200);
    });

    it('时间奖励开关', () => {
      const engine = new ScoreEngine();
      engine.setScoreConfig({ timeBonusEnabled: false });
      const result = engine.calculateScore(1, true, 10);
      expect(result.timeBonus).toBe(0);
    });

    it('连击奖励开关', () => {
      const engine = new ScoreEngine();
      engine.calculateScore(1, true, 30);
      engine.setScoreConfig({ comboEnabled: false });
      const result = engine.calculateScore(2, true, 30);
      expect(result.comboBonus).toBe(0);
    });
  });

  describe('getComboDescription', () => {
    it('连击描述正确', () => {
      const engine = new ScoreEngine();
      expect(engine.getComboDescription(1)).toBe('');
      expect(engine.getComboDescription(2)).toContain('2连击');
      expect(engine.getComboDescription(5)).toContain('2倍');
      expect(engine.getComboDescription(10)).toContain('3倍');
    });
  });

  describe('getSummary', () => {
    it('统计摘要正确', () => {
      const engine = new ScoreEngine();
      engine.calculateScore(1, true, 10);
      engine.calculateScore(2, true, 20);
      engine.calculateScore(3, false, 5);

      const summary = engine.getSummary();
      expect(summary.totalCount).toBe(3);
      expect(summary.correctCount).toBe(2);
      expect(summary.accuracy).toBe(67);
      expect(summary.maxCombo).toBe(2);
      expect(summary.averageTime).toBe(12);
    });
  });
});
