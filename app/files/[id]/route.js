// Serves course files only to members whose enrolment is active and whose week has opened.
import fs from 'node:fs';
import path from 'node:path';
import { currentUser } from '@/lib/auth.js';
import { one } from '@/lib/db.js';
import { activeEnrolment } from '@/lib/cohort.js';
import { isUnlocked } from '@/lib/schedule.js';

const TYPES = { '.pdf': 'application/pdf', '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', '.zip': 'application/zip', '.png': 'image/png', '.jpg': 'image/jpeg' };

export async function GET(req, { params }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) return new Response('Log in to download course files.', { status: 401 });
  const f = await one('select * from files where id = $1', [Number(id)]);
  if (!f) return new Response('Not found', { status: 404 });
  if (user.role !== 'admin') {
    const ae = await activeEnrolment(user.id);
    if (!ae || ae.cohort.id !== f.cohort_id) return new Response('This file is for enrolled members.', { status: 403 });
    if (f.module_id) {
      const m = await one('select * from modules where id = $1', [f.module_id]);
      if (m && !isUnlocked(ae.cohort, m)) return new Response('This week has not opened yet.', { status: 403 });
    }
  }
  const root = path.resolve(process.cwd(), 'storage');
  const full = path.resolve(root, f.storage_key);
  if (!full.startsWith(root + path.sep) || !fs.existsSync(full)) return new Response('File missing', { status: 404 });
  const ext = path.extname(full).toLowerCase();
  const name = path.basename(full).replace(/[^\w.-]/g, '_');
  return new Response(fs.readFileSync(full), {
    headers: {
      'Content-Type': TYPES[ext] || 'application/octet-stream',
      'Content-Disposition': `${ext === '.pdf' ? 'inline' : 'attachment'}; filename="${name}"`,
      'Cache-Control': 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
