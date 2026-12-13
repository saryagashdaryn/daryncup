-- Remove only the confirmed reversed-name duplicate from the spring season.
-- Preserve the full removed registration so the correction is reversible.
CREATE TABLE IF NOT EXISTS registration_corrections_archive (
 id TEXT PRIMARY KEY NOT NULL,
 season TEXT NOT NULL,
 name TEXT NOT NULL,
 name_key TEXT NOT NULL,
 grade INTEGER NOT NULL,
 class_suffix TEXT NOT NULL,
 team TEXT NOT NULL,
 created_at TEXT NOT NULL,
 correction TEXT NOT NULL,
 archived_at TEXT NOT NULL
);

INSERT OR IGNORE INTO registration_corrections_archive
 (id,season,name,name_key,grade,class_suffix,team,created_at,correction,archived_at)
SELECT r.id,r.season,r.name,r.name_key,r.grade,r.class_suffix,r.team,r.created_at,
 'Confirmed duplicate: reversed given name and surname',strftime('%Y-%m-%dT%H:%M:%fZ','now')
FROM registrations AS r
WHERE r.season='spring-2027' AND r.grade=7 AND r.class_suffix='Ә'
 AND r.name='Нұрлыбай Нұрдидар'
 AND (SELECT COUNT(*) FROM registrations WHERE season='spring-2027' AND grade=7 AND class_suffix='Ә' AND name='Нұрлыбай Нұрдидар')=1
 AND (SELECT COUNT(*) FROM registrations WHERE season='spring-2027' AND grade=7 AND class_suffix='Ә' AND name='Нұрдидар Нұрлыбай')=1;

DELETE FROM registrations
WHERE season='spring-2027' AND grade=7 AND class_suffix='Ә'
 AND name='Нұрлыбай Нұрдидар'
 AND id IN (SELECT id FROM registration_corrections_archive WHERE correction='Confirmed duplicate: reversed given name and surname')
 AND (SELECT COUNT(*) FROM registrations WHERE season='spring-2027' AND grade=7 AND class_suffix='Ә' AND name='Нұрлыбай Нұрдидар')=1
 AND (SELECT COUNT(*) FROM registrations WHERE season='spring-2027' AND grade=7 AND class_suffix='Ә' AND name='Нұрдидар Нұрлыбай')=1;
