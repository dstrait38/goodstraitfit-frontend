import { useMemo } from 'react';
import { AlertTriangle, Lightbulb, CheckCircle, Scale, Layers, Clock, Shuffle } from 'lucide-react';
import { analyzeProgramIntelligence } from '../lib/programIntelligence';
import type { ProgramDetailResponse } from '../lib/programBuilder';
import styles from '../styles/ProgramInsights.module.css';

interface ProgramInsightsProps {
  program: ProgramDetailResponse;
}

const typeIcons = {
  warning: AlertTriangle,
  suggestion: Lightbulb,
  positive: CheckCircle,
};

const categoryIcons = {
  balance: Scale,
  volume: Layers,
  recovery: Clock,
  variety: Shuffle,
};

const typeStyles = {
  warning: styles.warning,
  suggestion: styles.suggestion,
  positive: styles.positive,
};

export default function ProgramInsights({ program }: ProgramInsightsProps) {
  const insights = useMemo(() => analyzeProgramIntelligence(program), [program]);

  if (insights.length === 0) return null;

  // Sort: warnings first, then suggestions, then positive
  const sortedInsights = [...insights].sort((a, b) => {
    const order = { warning: 0, suggestion: 1, positive: 2 };
    return order[a.type] - order[b.type];
  });

  const warningCount = insights.filter(i => i.type === 'warning').length;
  const suggestionCount = insights.filter(i => i.type === 'suggestion').length;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Lightbulb size={18} className={styles.headerIcon} />
        <h3 className={styles.title}>Program Insights</h3>
        {warningCount > 0 && (
          <span className={styles.badge}>{warningCount} issue{warningCount !== 1 ? 's' : ''}</span>
        )}
        {warningCount === 0 && suggestionCount > 0 && (
          <span className={`${styles.badge} ${styles.badgeSuggestion}`}>
            {suggestionCount} tip{suggestionCount !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      <div className={styles.insightList}>
        {sortedInsights.map((insight) => {
          const TypeIcon = typeIcons[insight.type];
          const CategoryIcon = categoryIcons[insight.category];

          return (
            <div
              key={insight.id}
              className={`${styles.insightCard} ${typeStyles[insight.type]}`}
            >
              <div className={styles.insightIcon}>
                <TypeIcon size={16} />
              </div>
              <div className={styles.insightContent}>
                <div className={styles.insightHeader}>
                  <span className={styles.insightTitle}>{insight.title}</span>
                  <CategoryIcon size={14} className={styles.categoryIcon} />
                </div>
                <p className={styles.insightDesc}>{insight.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
