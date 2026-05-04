import * as fs from 'fs';
import * as path from 'path';
import { Exporter, ExportRecord, ExportOptions } from '../../src/engine/exporter';

// Mock fs module
jest.mock('fs');

describe('Exporter', () => {
  let exporter: Exporter;
  let mockFs: jest.Mocked<typeof fs>;

  const mockRecord: ExportRecord = {
    date: '2026-04-28',
    mode: 'debate',
    score: 850,
    correctRate: 0.85,
    maxCombo: 5,
    totalTime: 120,
    ruleStats: {
      TL001: { correct: 3, total: 4 },
      ME002: { correct: 2, total: 2 },
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    exporter = new Exporter('/tmp/exports');
    mockFs = fs as jest.Mocked<typeof fs>;
  });

  describe('constructor', () => {
    it('should create exporter with default path', () => {
      const defaultExporter = new Exporter();
      expect(defaultExporter.getDefaultExportPath()).toBe('./data/exports');
    });

    it('should create exporter with custom path', () => {
      expect(exporter.getDefaultExportPath()).toBe('/tmp/exports');
    });
  });

  describe('export', () => {
    it('should export record as JSON by default', () => {
      const mockWriteFileSync = jest.spyOn(fs, 'writeFileSync');
      mockFs.existsSync.mockReturnValue(true);

      const options: ExportOptions = { format: 'json' };
      const filepath = exporter.export(mockRecord, options);

      expect(filepath).toContain('.json');
      expect(mockWriteFileSync).toHaveBeenCalled();
    });

    it('should create directory if not exists', () => {
      const mockMkdirSync = jest.spyOn(fs, 'mkdirSync');
      mockFs.existsSync.mockReturnValue(false);

      exporter.export(mockRecord, { format: 'json' });

      expect(mockMkdirSync).toHaveBeenCalled();
      const callArg = mockMkdirSync.mock.calls[0][0] as string;
      // On Windows, path becomes \tmp\exports, on Unix /tmp/exports
      expect(callArg).toMatch(/tmp.*exports/);
    });

    it('should export record as CSV', () => {
      const mockWriteFileSync = jest.spyOn(fs, 'writeFileSync');
      mockFs.existsSync.mockReturnValue(true);

      const options: ExportOptions = { format: 'csv' };
      const filepath = exporter.export(mockRecord, options);

      expect(filepath).toContain('.csv');
      expect(mockWriteFileSync).toHaveBeenCalled();
      const content = mockWriteFileSync.mock.calls[0][1] as string;
      expect(content).toContain('日期,模式,得分');
      expect(content).toContain('2026-04-28');
      expect(content).toContain('debate');
    });

    it('should export record as Markdown', () => {
      const mockWriteFileSync = jest.spyOn(fs, 'writeFileSync');
      mockFs.existsSync.mockReturnValue(true);

      const options: ExportOptions = { format: 'markdown' };
      const filepath = exporter.export(mockRecord, options);

      expect(filepath).toContain('.markdown');
      expect(mockWriteFileSync).toHaveBeenCalled();
      const content = mockWriteFileSync.mock.calls[0][1] as string;
      expect(content).toContain('# 学习记录');
      expect(content).toContain('## 基本信息');
      expect(content).toContain('**得分**: 850');
    });

    it('should use custom output path', () => {
      const mockWriteFileSync = jest.spyOn(fs, 'writeFileSync');
      mockFs.existsSync.mockReturnValue(true);

      const options: ExportOptions = {
        format: 'json',
        outputPath: '/custom/path',
      };
      exporter.export(mockRecord, options);

      const filepath = mockWriteFileSync.mock.calls[0][0] as string;
      expect(filepath).toMatch(/custom.*path/);
    });

    it('should use custom filename', () => {
      const mockWriteFileSync = jest.spyOn(fs, 'writeFileSync');
      mockFs.existsSync.mockReturnValue(true);

      const options: ExportOptions = {
        format: 'json',
        filename: 'custom-name.json',
      };
      exporter.export(mockRecord, options);

      const filepath = mockWriteFileSync.mock.calls[0][0] as string;
      expect(filepath).toContain('custom-name.json');
    });
  });

  describe('exportBatch', () => {
    it('should export multiple records', () => {
      const mockWriteFileSync = jest.spyOn(fs, 'writeFileSync');
      mockFs.existsSync.mockReturnValue(true);

      const records = [mockRecord, { ...mockRecord, date: '2026-04-27' }];
      const filepaths = exporter.exportBatch(records, { format: 'json' });

      expect(filepaths).toHaveLength(2);
      expect(mockWriteFileSync).toHaveBeenCalledTimes(2);
    });
  });

  describe('exportPathExists', () => {
    it('should return true if path exists', () => {
      mockFs.existsSync.mockReturnValue(true);
      expect(exporter.exportPathExists()).toBe(true);
    });

    it('should return false if path does not exist', () => {
      mockFs.existsSync.mockReturnValue(false);
      expect(exporter.exportPathExists()).toBe(false);
    });
  });

  describe('ensureExportDir', () => {
    it('should create directory if not exists', () => {
      const mockMkdirSync = jest.spyOn(fs, 'mkdirSync');
      mockFs.existsSync.mockReturnValue(false);

      exporter.ensureExportDir();

      expect(mockMkdirSync).toHaveBeenCalledWith('/tmp/exports', { recursive: true });
    });

    it('should not create directory if already exists', () => {
      const mockMkdirSync = jest.spyOn(fs, 'mkdirSync');
      mockFs.existsSync.mockReturnValue(true);

      exporter.ensureExportDir();

      expect(mockMkdirSync).not.toHaveBeenCalled();
    });
  });

  describe('edge cases', () => {
    it('should handle record without ruleStats', () => {
      const mockWriteFileSync = jest.spyOn(fs, 'writeFileSync');
      mockFs.existsSync.mockReturnValue(true);

      const recordWithoutStats: ExportRecord = {
        date: '2026-04-28',
        mode: 'debate',
        score: 100,
        correctRate: 1.0,
        maxCombo: 1,
        totalTime: 30,
      };

      exporter.export(recordWithoutStats, { format: 'markdown' });

      const content = mockWriteFileSync.mock.calls[0][1] as string;
      expect(content).not.toContain('## 规则统计');
    });

    it('should sanitize filename', () => {
      const mockWriteFileSync = jest.spyOn(fs, 'writeFileSync');
      mockFs.existsSync.mockReturnValue(true);

      const options: ExportOptions = {
        format: 'json',
        filename: 'unsafe:name*with?chars.json',
      };
      exporter.export(mockRecord, options);

      const filepath = mockWriteFileSync.mock.calls[0][0] as string;
      expect(filepath).toContain('unsafe_name_with_chars.json');
    });
  });
});
