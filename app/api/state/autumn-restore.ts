import source from '../../../data/autumn-2026-source.json';

// Explicitly authorized restoration from the original Site's complete revision 13.
// Keep the former public record and apply this snapshot once, atomically.
export const AUTUMN_RESTORE_MARKER='restore:autumn-2026:source-revision-13';
export async function restoreAutumnSnapshot(db:D1Database){
 const done=await db.prepare('SELECT id FROM tournaments WHERE id=?').bind(AUTUMN_RESTORE_MARKER).first();
 if(done)return;
 const payload=JSON.stringify(source.data);
 await db.batch([
  db.prepare('INSERT OR IGNORE INTO tournaments (id,data,revision) SELECT ?,data,revision FROM tournaments WHERE id=? AND NOT EXISTS (SELECT 1 FROM tournaments WHERE id=?)').bind(AUTUMN_RESTORE_MARKER+':backup','daryn',AUTUMN_RESTORE_MARKER),
  db.prepare('INSERT OR IGNORE INTO tournaments (id,data,revision) VALUES (?,?,0)').bind('daryn',payload),
  db.prepare('UPDATE tournaments SET data=?,revision=revision+1 WHERE id=? AND NOT EXISTS (SELECT 1 FROM tournaments WHERE id=?)').bind(payload,'daryn',AUTUMN_RESTORE_MARKER),
  db.prepare('INSERT OR IGNORE INTO tournaments (id,data,revision) VALUES (?,?,0)').bind(AUTUMN_RESTORE_MARKER,JSON.stringify({source:'daryn-cup-basqaru-2026',sourceRevision:source.revision,teams:source.data.teams.length,players:source.data.players.length}))
 ]);
}
