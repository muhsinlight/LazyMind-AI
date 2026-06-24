import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { ApiException, ErrorCode } from '../index.js';

export interface ActivityData {
  appName: string;
  windowTitle: string;
  category: string | null;
  duration: number;
  startTime: Date;
}

export interface ReportResult {
  reportText: string;
  reportData: Record<string, any>;
}

@Injectable()
export class GeminiService {
  private readonly genAI: GoogleGenerativeAI;
  private readonly modelName: string;
  private readonly logger = new Logger(GeminiService.name);

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY')!;
    this.modelName =
      this.configService.get<string>('GEMINI_MODEL') || 'gemini-2.5-flash';
    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  async generateReport(
    activities: ActivityData[],
    reportType: 'daily' | 'weekly' | 'monthly',
    userName: string,
  ): Promise<ReportResult> {
    try {
      const model = this.genAI.getGenerativeModel({ model: this.modelName });

      const categorySummary = this.buildCategorySummary(activities);
      const totalDuration = activities.reduce((sum, a) => sum + a.duration, 0);
      const totalHours = (totalDuration / 3600).toFixed(1);

      const prompt = `Sen bir verimlilik analiz asistanısın. Kullanıcının bilgisayar kullanım verilerini analiz edip ${reportType === 'daily' ? 'günlük' : reportType === 'weekly' ? 'haftalık' : 'aylık'} bir rapor oluştur.

Kullanıcı: ${userName}
Rapor Tipi: ${reportType}
Toplam Süre: ${totalHours} saat

Kategori Bazlı Kullanım:
${categorySummary}

En Çok Kullanılan Uygulamalar:
${this.buildAppSummary(activities)}

Lütfen aşağıdaki JSON formatında yanıt ver:
{
  "reportText": "Detaylı ve samimi bir verimlilik raporu (Türkçe, 3-5 paragraf)",
  "reportData": {
    "totalHours": ${totalHours},
    "productivePercentage": <üretken süre yüzdesi tahmini>,
    "topCategory": "<en çok kullanılan kategori>",
    "highlights": ["<öne çıkan 3 madde>"],
    "suggestions": ["<3 öneri>"]
  }
}

Sadece JSON döndür, başka bir şey ekleme.`;

      const result = await model.generateContent(prompt);
      const response = result.response;
      const text = response.text();

      // Parse JSON from response
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        this.logger.warn(
          'Gemini response could not be parsed as JSON, using raw text',
        );
        return {
          reportText: text,
          reportData: { raw: true, totalHours },
        };
      }

      const parsed = JSON.parse(jsonMatch[0]);
      return {
        reportText: parsed.reportText || text,
        reportData: parsed.reportData || {},
      };
    } catch (error) {
      this.logger.error('Gemini API error:', error);
      throw new ApiException(
        ErrorCode.RPT_GENERATION_FAILED,
        'Rapor oluşturulurken bir hata oluştu',
      );
    }
  }

  private buildCategorySummary(activities: ActivityData[]): string {
    const categories = new Map<string, number>();
    for (const a of activities) {
      const cat = a.category || 'Kategorisiz';
      categories.set(cat, (categories.get(cat) || 0) + a.duration);
    }

    return Array.from(categories.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([cat, dur]) => `- ${cat}: ${(dur / 3600).toFixed(1)} saat`)
      .join('\n');
  }

  private buildAppSummary(activities: ActivityData[]): string {
    const apps = new Map<string, number>();
    for (const a of activities) {
      apps.set(a.appName, (apps.get(a.appName) || 0) + a.duration);
    }

    return Array.from(apps.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([app, dur]) => `- ${app}: ${(dur / 3600).toFixed(1)} saat`)
      .join('\n');
  }
}
