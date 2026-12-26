import CustomerActionForm from './CustomerActionForm';
import { setServiceRemindersAction } from './actions';
import styles from './UserDashboard.module.css';

const titles = {
  requested: 'Service request received',
  confirmed: 'Service appointment confirmed',
  rescheduled: 'Visit time changed',
  in_progress: 'Service in progress',
  completed: 'Service completed',
  cancelled: 'Service appointment cancelled',
};

type Visit = { date: string; slot: string };
export interface ServiceFeed {
  enabled: boolean;
  events: (Visit & { id: string; kind: keyof typeof titles; at: string; confirmed: boolean })[];
  reminders: Visit[];
}

const eventTime = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

function schedule(visit: Visit) {
  return `${visit.date} · ${visit.slot} IST`;
}

export default function ServiceNotices({ feed }: { feed: ServiceFeed | null }) {
  if (!feed) return <p role="alert" className={styles.errorText}>
    Service updates and reminder preferences are unavailable. Refresh to try again.
  </p>;
  return (
    <>
      <div className={styles.noticeBox}>
        <strong>Dashboard reminders are {feed.enabled ? 'on' : 'off'}</strong>
        <p>Open or refresh this dashboard from 9 AM IST the day before a confirmed visit until the visit starts.
          Email reminders have a separate setting. Service updates stay available either way.</p>
        <CustomerActionForm action={setServiceRemindersAction} submitLabel={feed.enabled ? 'Turn off reminders' : 'Turn on reminders'}>
          <input type="hidden" name="reminders" value={feed.enabled ? 'off' : 'on'} />
        </CustomerActionForm>
      </div>
      <div className={styles.cardList}>
        {feed.reminders.map((visit, index) => (
          <article key={index} className={styles.recordCard}>
            <div><strong>Upcoming confirmed visit</strong><p>{schedule(visit)}</p></div>
          </article>
        ))}
      </div>
      <h3 className={styles.subheading}>Service updates from the last 90 days</h3>
      {feed.events.length === 0 && <p>No service updates in this period.</p>}
      <div className={styles.cardList}>
        {feed.events.map(event => (
          <article key={event.id} className={styles.recordCard}>
            <div>
              <strong>{titles[event.kind]}</strong>
              <p>{schedule(event)}</p>
              {(event.kind === 'requested' || event.kind === 'rescheduled') &&
                <p>{event.confirmed ? 'Confirmed for this time.' : 'Awaiting showroom confirmation.'}</p>}
              <div className={styles.recordMeta}>
                <time dateTime={event.at}>{eventTime.format(new Date(event.at))} IST</time>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
