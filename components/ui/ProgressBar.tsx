interface ProgressBarProps {
  progress: number;
}

export function MilestoneBar({ progress }: ProgressBarProps) {
  const done = progress >= 100;
  return (
    <div className="ms-row">
      <span className="ms-label">Overall</span>
      <div className="ms-track">
        <div className={`ms-fill ${done ? 'done' : ''} ${progress === 0 ? 'zero' : ''}`} style={{ width: `${progress}%` }} />
      </div>
      <span className="ms-pct">{done ? 'Done' : `${progress}%`}</span>
    </div>
  );
}

export function BigProgressBar({ progress }: ProgressBarProps) {
  return (
    <div className="progress-bar-wrap">
      <div className="progress-bar-fill" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
    </div>
  );
}
