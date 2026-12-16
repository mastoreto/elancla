-- D-17: printing or downloading a report needs `reports:export`, apart from reading the data.
-- The seeded treasurer and auditor get it (see SYSTEM_ROLE_PRESETS); roles created by hand do not.
INSERT INTO "role_permissions" ("roleId", "resource", "action", "scope")
SELECT r."id", 'reports', 'export', 'all'
FROM "roles" r
WHERE r."key" IN ('treasurer', 'auditor')
ON CONFLICT DO NOTHING;
