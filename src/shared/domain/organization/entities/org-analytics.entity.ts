import type {
  FunnelStageDto,
  FunnelStatsDto,
  LessonCompletionBreakdownDto,
  OrgAnalyticsResponseDto,
  StudentChurnRiskDto,
  TeacherPerformanceDto,
  WeeklyLessonComparisonDto,
} from '@/shared/api/generated';

export type OrgAnalyticsProps = OrgAnalyticsResponseDto;

export class OrgAnalyticsData {
  readonly id: string;
  readonly orgId: string;
  readonly snapshotDate: string;
  readonly totalActiveStudents: number;
  readonly activeLearnersTrend: number;
  readonly activeLearnersSparkline: number[];
  readonly totalActiveTeachers: number;
  readonly activeTeachersTrend: number;
  readonly activeTeachersSparkline: number[];
  readonly totalLessonsThisMonth: number;
  readonly totalLessonsLastMonth: number;
  readonly lessonsTrend: number;
  readonly lessonsSparkline: number[];
  readonly avgLessonCompletionRate: number;
  readonly completionRateTrend: number;
  readonly completionRateSparkline: number[];
  readonly avgReportSubmissionTimeHours: number;
  readonly avgReportSubmissionTrend: number;
  readonly completionBreakdown: LessonCompletionBreakdownDto;
  readonly weeklyCompletedLessons: WeeklyLessonComparisonDto[];
  readonly teacherPerformance: TeacherPerformanceDto[];
  readonly studentChurnRisk: StudentChurnRiskDto[];
  readonly funnelStages: FunnelStageDto[];
  readonly funnelStats: FunnelStatsDto;
  readonly availableSnapshotDates: string[];
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor(props: OrgAnalyticsProps) {
    this.id = props.id;
    this.orgId = props.orgId;
    this.snapshotDate = props.snapshotDate;
    this.totalActiveStudents = props.totalActiveStudents;
    this.activeLearnersTrend = props.activeLearnersTrend;
    this.activeLearnersSparkline = props.activeLearnersSparkline ?? [];
    this.totalActiveTeachers = props.totalActiveTeachers;
    this.activeTeachersTrend = props.activeTeachersTrend;
    this.activeTeachersSparkline = props.activeTeachersSparkline ?? [];
    this.totalLessonsThisMonth = props.totalLessonsThisMonth;
    this.totalLessonsLastMonth = props.totalLessonsLastMonth;
    this.lessonsTrend = props.lessonsTrend;
    this.lessonsSparkline = props.lessonsSparkline ?? [];
    this.avgLessonCompletionRate = props.avgLessonCompletionRate;
    this.completionRateTrend = props.completionRateTrend;
    this.completionRateSparkline = props.completionRateSparkline ?? [];
    this.avgReportSubmissionTimeHours = props.avgReportSubmissionTimeHours;
    this.avgReportSubmissionTrend = props.avgReportSubmissionTrend;
    this.completionBreakdown = props.completionBreakdown;
    this.weeklyCompletedLessons = props.weeklyCompletedLessons ?? [];
    this.teacherPerformance = props.teacherPerformance ?? [];
    this.studentChurnRisk = props.studentChurnRisk ?? [];
    this.funnelStages = props.funnelStages ?? [];
    this.funnelStats = props.funnelStats;
    this.availableSnapshotDates = props.availableSnapshotDates ?? [];
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  static fromDto(dto: OrgAnalyticsResponseDto): OrgAnalyticsData {
    return new OrgAnalyticsData(dto);
  }

  get formattedSnapshotDate(): string {
    if (!this.snapshotDate) return '';
    try {
      const date = new Date(this.snapshotDate);
      return new Intl.DateTimeFormat('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(date);
    } catch {
      return this.snapshotDate;
    }
  }

  get formattedSubmissionTime(): string {
    return `${this.avgReportSubmissionTimeHours.toFixed(1)} hrs`;
  }

  get formattedCompletionRate(): string {
    return `${this.avgLessonCompletionRate.toFixed(1)}%`;
  }

  get hasEngagementData(): boolean {
    return (
      this.totalActiveStudents > 0 ||
      this.totalActiveTeachers > 0 ||
      this.totalLessonsThisMonth > 0
    );
  }
}
