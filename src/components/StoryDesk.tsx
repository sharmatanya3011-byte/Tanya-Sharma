import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { BusinessQuestionAnswer, StoryNarrative } from '../types/hr';

interface StoryDeskProps {
  story: StoryNarrative;
  answers: BusinessQuestionAnswer[];
}

const DATA_DICTIONARY = [
  { group: 'Profile', cols: 'Employee_ID, Department, Job_Level, Location, Gender, Age' },
  { group: 'Job & Pay', cols: 'Tenure_Years, Annual_CTC_Lakh, Work_Mode, Commute_Minutes, Overtime' },
  {
    group: 'Experience',
    cols: 'Job_Satisfaction, Work_Life_Balance, Manager_Rating, Performance_Rating, Years_Since_Promotion, Training_Hours',
  },
  { group: 'Exit', cols: 'Attrition, Exit_Date, Exit_Type, Exit_Reason' },
];

export function StoryDesk({ story, answers }: StoryDeskProps) {
  const [showDictionary, setShowDictionary] = useState(false);

  return (
    <section id="story-desk" aria-label="Executive attrition story desk" className="space-y-6">
      {/* Main Story Panel: Headline, Context, Insight, Action */}
      <article className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="space-y-2 pb-5 border-b border-slate-200">
          <p className="text-xs font-medium text-slate-500">Executive Story Brief · Headline Finding</p>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-900 leading-snug text-balance">
            {story.headline}
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
          <div className="space-y-2">
            <h3 className="font-display text-sm font-semibold text-slate-900">01. Context</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{story.context}</p>
          </div>

          <div className="space-y-2">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              02. Insight <span className="font-normal text-slate-500">(Associations Observed)</span>
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">{story.insight}</p>
          </div>
        </div>

        {story.actions.length > 0 && (
          <div className="pt-5 border-t border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                03. Recommended HR Actions &amp; How Success Will Be Measured
              </h3>
              <p className="text-xs text-slate-500">
                Cohort &amp; process interventions only — no individual risk scoring, no demographic profiling.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {story.actions.map((act) => (
                <div
                  key={act.priority}
                  className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-800">{act.priority}</span>
                    </div>
                    <h4 className="font-display text-sm font-semibold text-slate-900 leading-snug">{act.title}</h4>
                    <p className="text-xs text-slate-500">Focus: {act.targetCohort}</p>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{act.actionDetail}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-200">
                    <p className="text-[11px] font-medium text-slate-500">Success Measure</p>
                    <p className="mt-0.5 text-xs font-medium text-teal-800 leading-relaxed">{act.successMetric}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </article>

      {/* Five Business Questions Answered */}
      <article className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Five Core Business Questions Answered
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Every figure updates live with your active filters and matches the KPI cards and charts above.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowDictionary((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <span>{showDictionary ? 'Hide' : 'View'} Methodology &amp; Data Dictionary</span>
            {showDictionary ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {showDictionary && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3 text-xs text-slate-600">
            <p>
              <strong className="text-slate-900">Attrition Rate Formula:</strong>{' '}
              <span className="font-mono">(Employees with Attrition = Yes ÷ Total Employees in Selection) × 100</span>
            </p>
            <p>
              <strong className="text-slate-900">Analytical Boundaries:</strong> Observed relationships indicate cohort
              associations rather than proven causal mechanisms. Recommendations target work design, onboarding,
              manager support, and compensation parity rather than scoring individuals or judging by gender or age.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {DATA_DICTIONARY.map((d) => (
                <div key={d.group} className="bg-white border border-slate-200 rounded-lg p-3">
                  <p className="font-semibold text-slate-800">{d.group}</p>
                  <p className="mt-1 font-mono text-[11px] text-slate-500 break-words">{d.cols}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="divide-y divide-slate-100">
          {answers.map((item) => (
            <div key={item.id} className="py-4 first:pt-0 last:pb-0 grid grid-cols-1 lg:grid-cols-12 gap-2 lg:gap-6">
              <div className="lg:col-span-5">
                <h4 className="font-display text-sm font-semibold text-slate-900">{item.question}</h4>
                <p className="mt-1 text-xs font-medium text-slate-700 tabular-nums">{item.summary}</p>
              </div>
              <p className="lg:col-span-7 text-sm text-slate-600 leading-relaxed tabular-nums">{item.detail}</p>
            </div>
          ))}
        </div>
      </article>
    </section>
  );
}
