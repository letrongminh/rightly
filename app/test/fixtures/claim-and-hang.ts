import { openDb } from '../../src/db/connect.ts';
import { migrate } from '../../src/db/migrate.ts';
import { claim } from '../../src/db/queue.ts';

const dbPath = process.argv[2];
if (!dbPath) {
  console.error('usage: claim-and-hang.ts <dbPath>');
  process.exit(2);
}

const db = openDb(dbPath, { busyTimeoutMs: 3000 });
migrate(db);

const job = claim(db, { workerId: 'child-kill9' }, new Date());
if (!job) {
  console.error('không có việc để nhận');
  process.exit(3);
}

process.stdout.write(
  `${JSON.stringify({ pid: process.pid, id: job.id, attempts: job.attempts, lease_token: job.lease_token })}\n`,
);

// Giữ tiến trình sống cho tới khi cha gửi SIGKILL.
setInterval(() => {}, 1000);
