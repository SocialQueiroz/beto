-- Verificar estrutura do team_members
SELECT 
  tm.id,
  tm.email,
  tm.company_id,
  c.name as company_name,
  c.plan
FROM team_members tm
LEFT JOIN companies c ON c.id = tm.company_id
LIMIT 5;
