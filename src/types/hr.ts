export interface EmployeeRecord {
  Employee_ID: string;
  Department: string;
  Job_Level: string;
  Location: string;
  Gender: string;
  Age: number;
  Tenure_Years: number;
  Annual_CTC_Lakh: number;
  Work_Mode: string;
  Commute_Minutes: number;
  Overtime: 'Yes' | 'No';
  Job_Satisfaction: number;
  Work_Life_Balance: number;
  Manager_Rating: number;
  Performance_Rating: number;
  Years_Since_Promotion: number;
  Training_Hours: number;
  Attrition: 'Yes' | 'No';
  Exit_Date: string;
  Exit_Type: string;
  Exit_Reason: string;
}

export interface FilterState {
  department: string;
  jobLevel: string;
  location: string;
  workMode: string;
  overtime: string;
  exitType: string;
  search: string;
}

export interface CohortStat {
  label: string;
  total: number;
  exits: number;
  voluntaryExits: number;
  involuntaryExits: number;
  rate: number;
}

export interface ExitReasonStat {
  reason: string;
  count: number;
  shareOfExits: number;
}

export interface MonthlyExitPoint {
  monthKey: string;
  monthLabel: string;
  total: number;
  voluntary: number;
  involuntary: number;
}

export interface RecommendedAction {
  priority: string;
  title: string;
  targetCohort: string;
  actionDetail: string;
  successMetric: string;
}

export interface StoryNarrative {
  headline: string;
  context: string;
  insight: string;
  actions: RecommendedAction[];
}

export interface BusinessQuestionAnswer {
  id: string;
  question: string;
  summary: string;
  detail: string;
}

export interface AttritionAnalytics {
  totalHeadcount: number;
  totalExits: number;
  activeEmployees: number;
  attritionRate: number;
  voluntaryExits: number;
  involuntaryExits: number;
  voluntaryShareOfExits: number;
  avgTenureLeavers: number;
  avgTenureStayers: number;
  avgCtcLeavers: number;
  avgCtcStayers: number;
  avgPromoGapLeavers: number;
  avgPromoGapStayers: number;
  avgCommuteLeavers: number;
  avgCommuteStayers: number;
  avgTrainingLeavers: number;
  avgTrainingStayers: number;
  highPerfTotal: number;
  highPerfExits: number;
  highPerfRate: number;
  byDepartment: CohortStat[];
  byJobLevel: CohortStat[];
  byLocation: CohortStat[];
  byWorkMode: CohortStat[];
  byOvertime: CohortStat[];
  bySatisfaction: CohortStat[];
  byWorkLifeBalance: CohortStat[];
  byManagerRating: CohortStat[];
  byPerformanceRating: CohortStat[];
  byTenureBand: CohortStat[];
  byCtcBand: CohortStat[];
  byPromoGapBand: CohortStat[];
  exitReasonsAll: ExitReasonStat[];
  exitReasonsHighPerf: ExitReasonStat[];
  monthlyExits: MonthlyExitPoint[];
}
