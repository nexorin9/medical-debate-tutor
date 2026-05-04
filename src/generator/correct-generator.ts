import { QualityRule, CorrectRecord } from '../types/rule';

/**
 * 正确病历生成器
 * 生成符合规范的参考病历样本
 */
export class CorrectGenerator {
  /**
   * 根据规则生成正确病历
   * @param rule 质控规则
   */
  generateCorrectRecord(rule: QualityRule): CorrectRecord {
    const content = this.generateCorrectContent(rule);

    return {
      ruleId: rule.id,
      content
    };
  }

  /**
   * 生成正确内容
   */
  private generateCorrectContent(rule: QualityRule): string {
    const templates = this.getCorrectTemplates();

    switch (rule.category) {
      case 'TIME_LIMIT':
        return this.applyTimeLimitCorrect(rule, templates);
      case 'MUTUAL_EXCLUSION':
        return this.applyMutualExclusionCorrect(rule, templates);
      case 'COMPLETENESS':
        return this.applyCompletenessCorrect(rule, templates);
      default:
        return this.getGenericCorrectTemplate(rule);
    }
  }

  /**
   * 应用时限类正确病历
   */
  private applyTimeLimitCorrect(rule: QualityRule, templates: Record<string, string>): string {
    const timeLimitCorrectTemplates: Record<string, string> = {
      'TL001': `
【入院记录示例】符合规范
患者姓名：{{patientName}}，性别：{{patientGender}}，年龄：{{patientAge}}岁
入院时间：{{admissionTime}}
科室：{{department}}

主诉：{{chiefComplaint}}

入院记录：
患者因{{chiefComplaint}}入院。入院后完善相关检查，给予抗感染、对症支持治疗。
病历记录在患者入院后24小时内完成。

医师签名：{{doctorName}}
      `,
      'TL002': `
【抢救记录示例】符合规范
患者姓名：{{patientName}}，性别：{{patientGender}}，年龄：{{patientAge}}岁
抢救时间：{{rescueTime}}
科室：{{department}}

抢救记录：
患者于{{rescueTime}}突然出现意识丧失、心脏骤停，立即启动心肺复苏抢救流程。
抢救结束时间：{{recordTime}}（抢救结束后6小时内完成）

抢救医师签名：{{doctorName}}
      `,
      'TL003': `
【死亡讨论记录示例】符合规范
患者姓名：{{patientName}}，性别：{{patientGender}}，年龄：{{patientAge}}岁
死亡时间：{{deathTime}}
科室：{{department}}

死亡病例讨论记录：
患者因{{chiefComplaint}}入院，住院期间病情进展，于{{deathTime}}抢救无效死亡。
讨论在患者死亡后24小时内完成。

参与医师：{{doctorName}}等

主持人签名：{{doctorName}}
      `,
      'TL004': `
【手术记录示例】符合规范
患者姓名：{{patientName}}，性别：{{patientGender}}，年龄：{{patientAge}}岁
手术时间：{{surgeryTime}}
科室：{{department}}

手术记录：
患者在全麻下行{{surgeryName}}，手术过程顺利，术中出血约200ml。
手术记录在手术后24小时内完成。

手术医师签名：{{doctorName}}
      `,
      'TL005': `
【首次病程记录示例】符合规范
患者姓名：{{patientName}}，性别：{{patientGender}}，年龄：{{patientAge}}岁
入院时间：{{admissionTime}}
科室：{{department}}

首次病程记录：
患者因{{chiefComplaint}}入院。入院后完善相关检查，给予对症支持治疗。
病程记录在患者入院后8小时内完成。

主治医师签名：{{doctorName}}
      `,
      'TL006': `
【会诊记录示例】符合规范
患者姓名：{{patientName}}，性别：{{patientGender}}，年龄：{{patientAge}}岁
会诊时间：{{consultationTime}}
科室：{{department}}

会诊记录：
因患者病情复杂，请{{department}}会诊。
会诊意见：继续当前治疗方案，定期复查。
会诊记录后会诊结束后24小时内完成。

会诊医师签名：{{doctorName}}
      `
    };

    const template = timeLimitCorrectTemplates[rule.id];
    if (template) {
      return this.applyTemplateVariables(template);
    }

    return this.getGenericCorrectTemplate(rule);
  }

  /**
   * 应用互斥类正确病历
   */
  private applyMutualExclusionCorrect(rule: QualityRule, templates: Record<string, string>): string {
    return `
【正确诊断记录示例】符合规范
患者姓名：{{patientName}}，性别：{{patientGender}}，年龄：{{patientAge}}岁
入院时间：{{admissionTime}}
科室：{{department}}

诊断：{{diagnosis}}

主诉：{{chiefComplaint}}

病程记录：
患者入院后完善相关检查，明确诊断后给予对症治疗。
各项诊断信息相互一致，无逻辑矛盾。

医师签名：{{doctorName}}
    `;
  }

  /**
   * 应用完整性正确病历
   */
  private applyCompletenessCorrect(rule: QualityRule, templates: Record<string, string>): string {
    return `
【完整病历示例】符合规范
患者姓名：{{patientName}}，性别：{{patientGender}}，年龄：{{patientAge}}岁
入院时间：{{admissionTime}}
科室：{{department}}

主诉：{{chiefComplaint}}

入院记录：
患者因{{chiefComplaint}}入院。入院后完善相关检查，给予对症支持治疗。

知情同意：已签署手术/麻醉知情同意书

医师签名：{{doctorName}}（已签名）

病历信息完整，各项必填项均已填写。
    `;
  }

  /**
   * 获取通用正确模板
   */
  private getGenericCorrectTemplate(rule: QualityRule): string {
    return `
【正确病历示例】
规则：${rule.name}
描述：${rule.description}

该病历符合病历书写规范要求，无质量问题。

医师签名：${rule.name}责任人
    `;
  }

  /**
   * 应用模板变量（生成随机值）
   */
  private applyTemplateVariables(template: string): string {
    const variables: Record<string, string> = {
      '{{patientName}}': this.randomPatientName(),
      '{{patientGender}}': this.randomGender(),
      '{{patientAge}}': String(Math.floor(Math.random() * 60) + 18),
      '{{admissionTime}}': this.randomDateTime(new Date(), -24, 0),
      '{{department}}': this.randomDepartment(),
      '{{chiefComplaint}}': this.randomChiefComplaint(),
      '{{doctorName}}': this.randomDoctorName(),
      '{{rescueTime}}': this.randomDateTime(new Date(), -6, 0),
      '{{recordTime}}': this.randomDateTime(new Date(), -24, 0),
      '{{deathTime}}': this.randomDateTime(new Date(), -48, 0),
      '{{surgeryTime}}': this.randomDateTime(new Date(), -24, 0),
      '{{consultationTime}}': this.randomDateTime(new Date(), -24, 0),
      '{{diagnosis}}': this.randomDiagnosis(),
      '{{surgeryName}}': this.randomSurgeryName()
    };

    let result = template;
    for (const [key, value] of Object.entries(variables)) {
      result = result.replace(new RegExp(key.replace(/[{}]/g, '\\$&'), 'g'), value);
    }
    return result;
  }

  /**
   * 获取正确模板库
   */
  private getCorrectTemplates(): Record<string, string> {
    return {
      'TIME_LIMIT': '时限类正确模板',
      'MUTUAL_EXCLUSION': '互斥类正确模板',
      'COMPLETENESS': '完整性正确模板'
    };
  }

  /**
   * 随机生成患者姓名
   */
  private randomPatientName(): string {
    const surnames = ['张', '王', '李', '刘', '陈', '杨', '赵', '黄', '周', '吴'];
    const givenNames = ['伟', '芳', '娜', '敏', '静', '丽', '强', '磊', '军', '洋'];
    return surnames[Math.floor(Math.random() * surnames.length)] +
           givenNames[Math.floor(Math.random() * givenNames.length)] +
           givenNames[Math.floor(Math.random() * givenNames.length)];
  }

  /**
   * 随机生成性别
   */
  private randomGender(): string {
    return Math.random() > 0.5 ? '男' : '女';
  }

  /**
   * 随机生成日期时间
   */
  private randomDateTime(base: Date, rangeHours: number, baselineHours: number): string {
    const date = new Date(base);
    date.setHours(date.getHours() + baselineHours + Math.floor(Math.random() * rangeHours));
    return date.toISOString();
  }

  /**
   * 随机生成科室
   */
  private randomDepartment(): string {
    const departments = ['心内科', '呼吸科', '消化科', '神经内科', '骨科', '普外科', '妇产科', '儿科'];
    return departments[Math.floor(Math.random() * departments.length)];
  }

  /**
   * 随机生成主诉
   */
  private randomChiefComplaint(): string {
    const complaints = [
      '因"胸痛伴大汗2小时"入院',
      '因"咳嗽咳痰伴发热3天"入院',
      '因"腹痛腹胀2天"入院',
      '因"言语不利伴肢体麻木1天"入院',
      '因"右上腹痛伴恶心呕吐1天"入院'
    ];
    return complaints[Math.floor(Math.random() * complaints.length)];
  }

  /**
   * 随机生成医生姓名
   */
  private randomDoctorName(): string {
    const doctors = ['张明', '李华', '王强', '刘伟', '陈静', '杨洋', '赵敏', '周涛'];
    return doctors[Math.floor(Math.random() * doctors.length)];
  }

  /**
   * 随机生成诊断
   */
  private randomDiagnosis(): string {
    const diagnoses = [
      '急性心肌梗死',
      '肺炎',
      '胃溃疡',
      '脑梗死',
      '胆囊炎',
      '阑尾炎',
      '骨折',
      '妊娠状态'
    ];
    return diagnoses[Math.floor(Math.random() * diagnoses.length)];
  }

  /**
   * 随机生成手术名称
   */
  private randomSurgeryName(): string {
    const surgeries = [
      '腹腔镜胆囊切除术',
      '阑尾切除术',
      '冠状动脉支架置入术',
      '骨折切开复位内固定术',
      '子宫肌瘤剔除术'
    ];
    return surgeries[Math.floor(Math.random() * surgeries.length)];
  }

  /**
   * 批量生成正确记录
   */
  generateCorrectRecords(rules: QualityRule[]): CorrectRecord[] {
    return rules.map(rule => this.generateCorrectRecord(rule));
  }

  /**
   * 获取示例正确病历库
   */
  getExampleCorrectLibrary(): CorrectRecord[] {
    const exampleRules: QualityRule[] = [
      {
        id: 'TL001',
        name: '入院记录24小时内完成',
        category: 'TIME_LIMIT',
        severity: 'HIGH',
        description: '医师应在患者入院后24小时内完成入院记录',
        examples: [],
        checkLogic: ''
      },
      {
        id: 'TL002',
        name: '抢救记录6小时内完成',
        category: 'TIME_LIMIT',
        severity: 'CRITICAL',
        description: '抢救记录应在抢救结束后6小时内完成',
        examples: [],
        checkLogic: ''
      },
      {
        id: 'CM001',
        name: '基本信息和签名缺失',
        category: 'COMPLETENESS',
        severity: 'HIGH',
        description: '入院记录必须包含患者基本信息和医师签名',
        examples: [],
        checkLogic: ''
      }
    ];

    return this.generateCorrectRecords(exampleRules);
  }
}

export const correctGenerator = new CorrectGenerator();
