
export interface Competitor {
  name: string;
  price: string;
  rating: string;
  reviews?: string;
  isExpress: boolean;
  url?: string;
  sku?: string;
}

export interface BlueOceanRadar {
  expressPenetration: number;
  priceGaps: { range: string; density: 'High' | 'Medium' | 'Low' | 'Empty'; recommended: boolean }[];
  arabicSeo: { 
    englishCompetitors: number; 
    arabicCompetitors: number; 
    gapScore: number; 
    recommendedArabicKeywords: string[] 
  };
  marketSentiment: {
    negativeRatio: number;
    topPainPoint: string;
    fixDifficulty: 'Easy' | 'Hard';
  };
}

export interface ReviewAnalysis {
  painPoints: string[];
  delighters: string[];
  returnedReason: string;
}

export interface PPCStrategy {
  estimatedCPC: string;
  difficulty: string;
  topKeywords: string[];
  negativeKeywords: string[];
}

export interface ProductInsight {
  category: string;
  demandScore: number;
  competitionLevel?: string;
  profitMargin?: string;
  verdict: 'GO' | 'NO-GO' | 'CAUTION';
  verdictTitle: string;
  decisionPoint: string;
  recommendation?: string;
  risks?: string[];
  compliance?: string;
  suggestedRiskBuffer?: number;
  blueOceanScore: number;
  monthlyTrend?: { month: string; trend: number }[];
  arabicKeywords?: string[];
  launchWindow: string;
  bundleStrategy?: string;
  priceTier: { low: number; high: number };
  fbnSuitability: string;
  reviewAnalysis?: ReviewAnalysis;
  ppcStrategy?: PPCStrategy;
  blueOceanRadar?: BlueOceanRadar;
  competitors?: Competitor[];
  sources?: { title: string; uri: string }[];
  estimatedSpecs: {
    length: number;
    width: number;
    height: number;
    weightG: number;
  };
}

export interface CalculatorPrefill {
  sellingPrice: number;
  length: number;
  width: number;
  height: number;
  weightG: number;
  categoryName: string;
  commissionRate: number;
  sourceProduct?: string;
}

// New Strategic Dashboard Interfaces
export interface ExpressHeatmap {
  category: string;
  expressRatio: number;
  trend: 'UP' | 'DOWN' | 'STABLE';
  marketGap: string;
}

export interface SocialPulse {
  platform: 'TikTok' | 'Snapchat' | 'Instagram';
  trendTopic: string;
  keywords: string[];
  relevanceScore: number;
}

export interface ArbitrageOpportunity {
  product: string;
  noonPrice: number;
  amazonPrice: number;
  gapPercent: number;
  strategy: string;
}

export interface InventoryRisk {
  label: string;
  currentAge: number;
  profitImpact: string;
  action: string;
}

export interface SeasonalDNA {
  weatherAlert: string;
  religiousContext: string;
  consumerPsychology: string;
  inventoryAction: string;
}

export interface LogisticsMilestone {
    label: string;
    date: string;
    daysLeft: number;
    status: 'OPEN' | 'CLOSING' | 'CLOSED';
}

export interface ConsumerInsight {
    paymentMethods: string[];
    promotionNodes: string[];
    shoppingBehavior: string[];
}

export interface DailyBriefing {
    newsTicker: string[];
    campaignPhase: string;
    daysLeft: number;
    actionChecklist: string[];
    consumerInsights?: ConsumerInsight;
    logisticsDeadlines?: {
        seaFreightCutoff: LogisticsMilestone;
        airFreightCutoff: LogisticsMilestone;
        inboundDeadline: LogisticsMilestone;
    };
    // Advanced fields
    expressHeatmap?: ExpressHeatmap[];
    socialPulse?: SocialPulse[];
    arbitrage?: ArbitrageOpportunity[];
    inventoryRisk?: InventoryRisk[];
    seasonalDNA?: SeasonalDNA;
}

export interface MarketTrendItem {
    name: string;
    growthRate: string;
    reason: string;
    action: string;
}

export interface DashboardData {
    rising: MarketTrendItem[];
    saturated: MarketTrendItem[];
    briefing: DailyBriefing;
}

export enum ViewState {
  Dashboard = 'dashboard',
  Wizard = 'wizard',
  Calculator = 'calculator',
}

export enum Language {
  ZH = 'zh',
  EN = 'en',
  AR = 'ar'
}

/* Fix: Define CalculationResult interface to resolve import error in ProfitCalculator.tsx */
export interface CalculationResult {
  sellingPrice: number;
  costPrice: number;
  noonCommission: number;
  fulfillmentFee: number;
  headhaulCost: number;
  storageFee: number;
  vat: number;
  netProfit: number;
  margin: number;
  chargeableWeight: number;
  adSpend: number;
  returnLoss: number;
  breakEvenPrice: number;
  roi: number;
  totalFixedCosts: number;
  percentageCosts: number;
}
