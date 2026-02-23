-- CREATE DATABASE IF NOT EXISTS clinical_history;
SELECT 'CREATE DATABASE clinical_history' 
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'clinical_history')\gexec