const path = require('path');

module.exports = {
  apps: [{
    name: 'historias-clinicas-api',
    script: 'dist/main.js',
    cwd: path.join(__dirname, 'api'),
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 8001
    }
  }]
};
