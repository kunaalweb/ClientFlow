interface StatCardProps {
  icon: string;
  value: string;
  label: string;
  delta?: string;
  deltaNeg?: boolean;
}

export default function StatCard({ icon, value, label, delta, deltaNeg }: StatCardProps) {
  return (
    <div className="stat-card">
      <div className="stat-icon">
        <svg viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: icon }} />
      </div>
      {delta && <div className={`stat-delta ${deltaNeg ? 'neg' : ''}`}>{delta}</div>}
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}
