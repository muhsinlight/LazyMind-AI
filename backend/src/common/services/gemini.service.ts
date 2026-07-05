import { Injectable, Logger, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { AppException } from '../exceptions/app.exception.js';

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
                  'Detailed and friendly productivity report (English, 3-5 paragraphs)',
              },
              reportData: {
                type: SchemaType.OBJECT,
                properties: {
                  totalHours: {
                    type: SchemaType.NUMBER,
                    description: 'Total duration in hours',
                  },
                  productivePercentage: {
                    type: SchemaType.NUMBER,
                    description: 'Estimated productive time percentage',
                  },
                  topCategory: {
                    type: SchemaType.STRING,
                    description: 'Most used category',
                  },
                  highlights: {
                    type: SchemaType.ARRAY,
                    items: { type: SchemaType.STRING },
                    description: 'Top 3 highlights',
                  },
                  suggestions: {
                    type: SchemaType.ARRAY,
                    items: { type: SchemaType.STRING },
                    description: '3 suggestions',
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

      const prompt = `You are a productivity analysis assistant. Analyze the user's computer usage data and generate a ${reportType === 'daily' ? 'daily' : reportType === 'weekly' ? 'weekly' : 'monthly'} report.

User: ${userName}
Report Type: ${reportType}
Total Duration: ${totalHours} hours

Usage by Category:
${categorySummary}

Most Used Applications:
${this.buildAppSummary(activities)}

Please fill in the data according to the specified JSON schema.`;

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
      throw new AppException(
        'An error occurred while generating the report',
        HttpStatus.BAD_GATEWAY,
        'report_generation_failed',
      );
    }
  }

  async categorizeApp(appName: string, windowTitle: string): Promise<string> {
    try {
      const prompt = `Determine the category of a computer activity with the app name "${appName}" and window title "${windowTitle}".
The category name should be a single word or a short group of words.
Please choose the most appropriate one from the following categories, or generate a very short English category name similar to them:
"Browser", "Development", "Entertainment", "Gaming", "Music/Entertainment", "Social Media", "Communication", "Productivity", "Office", "Design", "System".

Return only the category name in your response, do not add any other explanation, sentence or characters (like quotation marks etc.).`;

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
      return 'Other';
    }
  }

  private buildCategorySummary(activities: ActivityData[]): string {
    const categories = new Map<string, number>();
    for (const a of activities) {
      const cat = a.category || 'Uncategorized';
      categories.set(cat, (categories.get(cat) || 0) + a.duration);
    }

    return Array.from(categories.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([cat, dur]) => `- ${cat}: ${(dur / 3600).toFixed(1)} hours`)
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
      .map(([app, dur]) => `- ${app}: ${(dur / 3600).toFixed(1)} hours`)
      .join('\n');
  }
}
