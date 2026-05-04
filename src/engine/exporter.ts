import * as fs from 'fs';
import * as path from 'path';

export interface ExportRecord {
  date: string;
  mode: string;
  score: number;
  correctRate: number;
  maxCombo: number;
  totalTime: number;
  ruleStats?: Record<string, { correct: number; total: number }>;
}

export interface ExportOptions {
  format: 'json' | 'csv' | 'markdown';
  outputPath?: string;
  filename?: string;
}

export class Exporter {
  private defaultExportPath: string;

  constructor(exportPath: string = './data/exports') {
    this.defaultExportPath = exportPath;
  }

  /**
   * 导出学习记录
   */
  export(record: ExportRecord, options: ExportOptions): string {
    const content = this.generateContent(record, options.format);
    const filepath = this.getFilepath(record, options);

    // 确保目录存在
    const dir = path.dirname(filepath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(filepath, content, 'utf-8');
    return filepath;
  }

  /**
   * 批量导出记录
   */
  exportBatch(records: ExportRecord[], options: ExportOptions): string[] {
    return records.map((record) => this.export(record, options));
  }

  /**
   * 生成导出内容
   */
  private generateContent(
    record: ExportRecord,
    format: 'json' | 'csv' | 'markdown'
  ): string {
    switch (format) {
      case 'json':
        return this.toJson(record);
      case 'csv':
        return this.toCsv(record);
      case 'markdown':
        return this.toMarkdown(record);
      default:
        return this.toJson(record);
    }
  }

  /**
   * JSON 格式
   */
  private toJson(record: ExportRecord): string {
    return JSON.stringify(record, null, 2);
  }

  /**
   * CSV 格式
   */
  private toCsv(record: ExportRecord): string {
    const header = '日期,模式,得分,正确率,最大连击,总用时';
    const ruleStatsStr = record.ruleStats
      ? Object.entries(record.ruleStats)
          .map(([rule, stats]) => `${rule}:${stats.correct}/${stats.total}`)
          .join(';')
      : '';

    const row = [
      record.date,
      record.mode,
      record.score,
      `${(record.correctRate * 100).toFixed(1)}%`,
      record.maxCombo,
      `${record.totalTime}s`,
      `"${ruleStatsStr}"`,
    ].join(',');

    return `${header}\n${row}`;
  }

  /**
   * Markdown 格式
   */
  private toMarkdown(record: ExportRecord): string {
    const lines = [
      `# 学习记录`,
      ``,
      `## 基本信息`,
      ``,
      `- **日期**: ${record.date}`,
      `- **模式**: ${record.mode}`,
      `- **得分**: ${record.score}`,
      `- **正确率**: ${(record.correctRate * 100).toFixed(1)}%`,
      `- **最大连击**: ${record.maxCombo}`,
      `- **总用时**: ${record.totalTime}秒`,
    ];

    if (record.ruleStats) {
      lines.push(``, `## 规则统计`);
      lines.push(``);
      lines.push(`| 规则ID | 正确数 | 总数 | 正确率 |`);
      lines.push(`|--------|--------|------|--------|`);

      for (const [ruleId, stats] of Object.entries(record.ruleStats)) {
        const rate =
          stats.total > 0 ? ((stats.correct / stats.total) * 100).toFixed(1) : '0.0';
        lines.push(`| ${ruleId} | ${stats.correct} | ${stats.total} | ${rate}% |`);
      }
    }

    lines.push(``, `---`, `*由病历质控辩论学习工具导出*`);
    return lines.join('\n');
  }

  /**
   * 获取导出文件路径
   */
  private getFilepath(record: ExportRecord, options: ExportOptions): string {
    const dir = options.outputPath || this.defaultExportPath;
    const filename =
      options.filename ||
      `${record.date}_${record.mode}_${record.score}.${options.format}`;

    // 确保文件名安全
    const safeFilename = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
    return path.join(dir, safeFilename);
  }

  /**
   * 获取默认导出路径
   */
  getDefaultExportPath(): string {
    return this.defaultExportPath;
  }

  /**
   * 检查导出路径是否存在
   */
  exportPathExists(): boolean {
    return fs.existsSync(this.defaultExportPath);
  }

  /**
   * 创建导出目录
   */
  ensureExportDir(): void {
    if (!fs.existsSync(this.defaultExportPath)) {
      fs.mkdirSync(this.defaultExportPath, { recursive: true });
    }
  }
}

// 单例导出
export const exporter = new Exporter();
