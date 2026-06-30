import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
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
      const model = this.genAI.getGenerativeModel({
        model: this.modelName,
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: SchemaType.OBJECT,
            properties: {
              reportText: {
                type: SchemaType.STRING,
                description:
                  'Detaylı ve samimi bir verimlilik raporu (Türkçe, 3-5 paragraf)',
              },
              reportData: {
                type: SchemaType.OBJECT,
                properties: {
                  totalHours: {
                    type: SchemaType.NUMBER,
                    description: 'Toplam süre (saat bazında)',
                  },
                  productivePercentage: {
                    type: SchemaType.NUMBER,
                    description: 'Üretken süre yüzdesi tahmini',
                  },
                  topCategory: {
                    type: SchemaType.STRING,
                    description: 'En çok kullanılan kategori',
                  },
                  highlights: {
                    type: SchemaType.ARRAY,
                    items: { type: SchemaType.STRING },
                    description: 'Öne çıkan 3 madde',
                  },
                  suggestions: {
                    type: SchemaType.ARRAY,
                    items: { type: SchemaType.STRING },
                    description: '3 öneri',
                  },
                },
                required: [
                  'totalHours',
                  'productivePercentage',
                  'topCategory',
                  'highlights',
                  'suggestions',
                ],
              },
            },
            required: ['reportText', 'reportData'],
          },
        },
      });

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

Lütfen belirtilen JSON şemasına uygun olarak verileri doldur.`;

      const result = await model.generateContent(prompt);
      const response = result.response;
      const text = response.text();

      try {
        const parsed = JSON.parse(text);
        return {
          reportText: parsed.reportText || text,
          reportData: parsed.reportData || {},
        };
      } catch (e) {
        this.logger.warn(
          'Gemini response could not be parsed directly as JSON, trying regex fallback',
        );
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          try {
            const parsed = JSON.parse(jsonMatch[0]);
            return {
              reportText: parsed.reportText || text,
              reportData: parsed.reportData || {},
            };
          } catch (e2) {
            this.logger.error('Regex parse fallback failed too', e2);
          }
        }
        return {
          reportText: text,
          reportData: { raw: true, totalHours: Number(totalHours) },
        };
      }
    } catch (error) {
      this.logger.error('Gemini API error:', error);
      throw new ApiException(
        ErrorCode.RPT_GENERATION_FAILED,
        'Rapor oluşturulurken bir hata oluştu',
      );
    }
  }

  async categorizeApp(appName: string, windowTitle: string): Promise<string> {
    try {
      const prompt = `Uygulama adı "${appName}" ve pencere başlığı "${windowTitle}" olan bir bilgisayar aktivitesinin kategorisini belirle.
Kategori adı tek bir kelime veya kısa bir kelime grubu olmalıdır.
Lütfen sadece aşağıdaki kategorilerden en uygun olanını seç veya bunlara benzer çok kısa bir Türkçe kategori adı üret:
"Tarayıcı", "Geliştirme", "Eğlence", "Oyun", "Müzik/Eğlence", "Sosyal Medya", "İletişim", "Verimlilik", "Ofis", "Tasarım", "Sistem".

Yanıtında sadece kategori adını döndür, başka hiçbir açıklama, cümle veya işaret (tırnak işareti vb.) ekleme.`;

      const model = this.genAI.getGenerativeModel({
        model: this.modelName,
        generationConfig: {
          responseMimeType: 'text/plain',
        },
      });

      const result = await model.generateContent(prompt);
      const response = result.response;
      return response.text().trim().replace(/['"‘“`]/g, '');
    } catch (error) {
      this.logger.error('Gemini categorization error:', error);
      return 'Diğer';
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
