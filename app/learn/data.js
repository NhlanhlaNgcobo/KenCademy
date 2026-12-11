import { q } from '@/lib/db.js';
import { activeEnrolment, modulesFor } from '@/lib/cohort.js';

export async function classroom(userId) {
  const ae = await activeEnrolment(userId);
  if (!ae) return null;
  const modules = await modulesFor(ae.cohort.id);
  const progress = await q(
    `select t.module_id, count(*)::int as total, count(d.task_id)::int as done
       from tasks t join modules m on m.id = t.module_id
       left join task_done d on d.task_id = t.id and d.user_id = $1
      where m.cohort_id = $2 group by t.module_id`, [userId, ae.cohort.id]);
  const scores = await q('select week from scorecards where user_id = $1 and cohort_id = $2', [userId, ae.cohort.id]);
  return { ...ae, modules, progress: Object.fromEntries(progress.map((p) => [p.module_id, p])), scored: new Set(scores.map((s) => s.week)) };
}
