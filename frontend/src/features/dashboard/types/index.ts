export interface HourlyData {
  hour: string;
  minutes: number;
}

export interface CategoryData {
  name: string;
  value: number;
}

export interface LiveActivity {
  appName: string;
  windowTitle: string;
  category: string | null;
}
