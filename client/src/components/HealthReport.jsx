const STATUS_STYLES = {
  COMPLETE: { label: 'Complete', className: 'bg-sage-soft text-sage' },
  PARTIAL: { label: 'Partial — call ended early', className: 'bg-teal-soft text-teal-deep' },
  INCOMPLETE: { label: 'Incomplete', className: 'bg-coral-soft text-coral' },
};

function Field({ label, value }) {
  return (
    <div>
      <dt className="font-mono text-[11px] uppercase tracking-wide text-ink-soft/70">{label}</dt>
      <dd className="mt-1 font-body text-base text-ink">{value || 'Not provided'}</dd>
    </div>
  );
}

export default function HealthReport({ report, onRestart }) {
  if (!report) return null;

  const statusStyle = STATUS_STYLES[report.status] || STATUS_STYLES.PARTIAL;
  const symptoms = Array.isArray(report.associatedSymptoms) ? report.associatedSymptoms : [];
  const hasFlag = report.flaggedFollowUp && !/^none/i.test(report.flaggedFollowUp);

  return (
    <div className="mx-auto w-full max-w-xl rounded-3xl border border-line bg-paper p-8 shadow-xl">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="font-display text-2xl font-medium text-ink">Health Intake Report</h2>
        <span className={`rounded-full px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-wide ${statusStyle.className}`}>
          {statusStyle.label}
        </span>
      </div>

      <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="Patient Name" value={report.patientName} />
        <Field label="Duration" value={report.duration} />
        <div className="sm:col-span-2">
          <Field label="Chief Complaint" value={report.chiefComplaint} />
        </div>
        <Field label="Severity" value={report.severity} />
        <div>
          <dt className="font-mono text-[11px] uppercase tracking-wide text-ink-soft/70">Associated Symptoms</dt>
          <dd className="mt-1 font-body text-base text-ink">
            {symptoms.length ? symptoms.join(', ') : 'None reported'}
          </dd>
        </div>
      </dl>

      <div className="mt-6 border-t border-line pt-6">
        <dt className="font-mono text-[11px] uppercase tracking-wide text-ink-soft/70">Summary</dt>
        <dd className="mt-1 font-body text-sm leading-relaxed text-ink-soft">{report.summary}</dd>
      </div>

      <div className={`mt-5 rounded-xl p-4 ${hasFlag ? 'bg-coral-soft' : 'bg-mist'}`}>
        <dt className={`font-mono text-[11px] uppercase tracking-wide ${hasFlag ? 'text-coral' : 'text-ink-soft/70'}`}>
          Flagged Follow-Up
        </dt>
        <dd className={`mt-1 font-body text-sm ${hasFlag ? 'font-medium text-coral' : 'text-ink-soft'}`}>
          {report.flaggedFollowUp || 'None flagged'}
        </dd>
      </div>

      <button
        onClick={onRestart}
        className="mt-8 w-full rounded-full border border-line py-3 font-body text-sm font-medium text-ink-soft transition hover:border-teal hover:text-teal"
      >
        Start a new call
      </button>
    </div>
  );
}
