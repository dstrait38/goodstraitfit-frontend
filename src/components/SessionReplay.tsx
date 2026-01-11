import { useMemo, useState } from 'react';
import {
  PlayCircle,
  Clock,
  Activity,
  AlertTriangle,
  CheckCircle,
  Info,
  ChevronDown,
} from 'lucide-react';
import {
  analyzeSessionReplay,
  formatTimeMinSec,
  type SessionReplayData,
  type SessionInsight,
} from '../lib/sessionReplayAnalysis';
import type { SessionLogResponse } from '../lib/sessionTracking';
import styles from '../styles/SessionReplay.module.css';

interface SessionReplayProps {
  session: SessionLogResponse;
  defaultExpanded?: boolean;
}

const severityStyles = {
  info: styles.insightInfo,
  warning: styles.insightWarning,
  positive: styles.insightPositive,
};

const severityIcons = {
  info: Info,
  warning: AlertTriangle,
  positive: CheckCircle,
};

export default function SessionReplay({ session, defaultExpanded = false }: SessionReplayProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  const replayData = useMemo<SessionReplayData>(() => {
    return analyzeSessionReplay(session);
  }, [session]);

  if (replayData.exerciseBlocks.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <PlayCircle size={18} className={styles.headerIcon} />
          <h3 className={styles.title}>Session Replay</h3>
        </div>
        <div className={styles.emptyState}>
          <Clock size={24} className={styles.emptyIcon} />
          <p className={styles.emptyText}>No set data available for replay.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <PlayCircle size={18} className={styles.headerIcon} />
        <h3 className={styles.title}>Session Replay</h3>
      </div>

      {/* Time Summary */}
      <div className={styles.timeSummary}>
        <div className={styles.timeItem}>
          <span className={styles.timeValue}>
            {formatTimeMinSec(replayData.totalActiveTime)}
          </span>
          <span className={styles.timeLabel}>Active Time</span>
        </div>
        <div className={styles.timeItem}>
          <span className={styles.timeValue}>
            {formatTimeMinSec(replayData.totalRestTime)}
          </span>
          <span className={styles.timeLabel}>Rest Time</span>
        </div>
        <div className={styles.timeItem}>
          <span className={styles.timeValue}>
            {replayData.exerciseBlocks.length}
          </span>
          <span className={styles.timeLabel}>Exercises</span>
        </div>
      </div>

      {/* Insights (always visible) */}
      {replayData.insights.length > 0 && (
        <div className={styles.insights}>
          {replayData.insights.map((insight) => (
            <InsightCard key={insight.id} insight={insight} />
          ))}
        </div>
      )}

      {/* Toggle for detailed timeline */}
      <button
        className={styles.toggleButton}
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? 'Hide Details' : 'Show Timeline'}
        <ChevronDown
          size={16}
          className={`${styles.toggleIcon} ${expanded ? styles.toggleIconExpanded : ''}`}
        />
      </button>

      {expanded && (
        <>
          {/* Timeline */}
          <div className={styles.timeline}>
            <div className={styles.timelineTrack} />
            {replayData.exerciseBlocks.map((block, index) => (
              <div key={`${block.exerciseName}-${block.order}`}>
                <div className={styles.exerciseBlock}>
                  <div className={styles.blockDot} />
                  <div className={styles.blockHeader}>
                    <span className={styles.blockName}>{block.exerciseName}</span>
                    <div className={styles.blockMeta}>
                      <span className={styles.blockDuration}>
                        {formatTimeMinSec(block.duration)}
                      </span>
                      {block.avgRPE !== null && (
                        <span className={styles.blockRPE}>
                          RPE {block.avgRPE.toFixed(1)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className={styles.blockSets}>
                    {block.sets.map((set) => (
                      <span
                        key={set.id}
                        className={`${styles.setChip} ${set.isPR ? styles.setChipPR : ''}`}
                      >
                        {set.weight && set.reps
                          ? `${set.weight}×${set.reps}`
                          : set.reps
                          ? `${set.reps} reps`
                          : `Set ${set.setNumber}`}
                        {set.isPR && ' PR'}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Rest period after this exercise */}
                {replayData.restPeriods[index] && (
                  <div className={styles.restPeriod}>
                    <div className={styles.restDot} />
                    <span className={styles.restLabel}>
                      {formatTimeMinSec(replayData.restPeriods[index].duration)} rest
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* RPE Trend Chart */}
          {replayData.rpeTrend.length >= 2 && (
            <div className={styles.rpeTrend}>
              <div className={styles.trendHeader}>
                <Activity size={14} />
                <h4 className={styles.trendTitle}>RPE Trend</h4>
              </div>
              <div className={styles.trendChart}>
                {replayData.rpeTrend.map((point) => {
                  // Scale RPE to bar height (RPE 5-10 maps to 10%-100%)
                  const minRPE = 5;
                  const maxRPE = 10;
                  const normalizedRPE = Math.max(0, Math.min(1, (point.avgRPE - minRPE) / (maxRPE - minRPE)));
                  const heightPercent = 10 + (normalizedRPE * 90);

                  return (
                    <div key={point.exerciseIndex} className={styles.trendBar}>
                      <div
                        className={styles.trendBarFill}
                        style={{ height: `${heightPercent}%` }}
                        title={`${point.exerciseName}: RPE ${point.avgRPE.toFixed(1)}`}
                      />
                      <span className={styles.trendBarLabel}>
                        {point.avgRPE.toFixed(1)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

interface InsightCardProps {
  insight: SessionInsight;
}

function InsightCard({ insight }: InsightCardProps) {
  const Icon = severityIcons[insight.severity];
  const styleClass = severityStyles[insight.severity];

  return (
    <div className={`${styles.insightCard} ${styleClass}`}>
      <Icon size={16} className={styles.insightIcon} />
      <p className={styles.insightMessage}>{insight.message}</p>
    </div>
  );
}
