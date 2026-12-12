module.exports = {
  apps: [
    {
      name: "insurance-policy-api",
      script: "./bin/www.js",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      restart_delay: 2000,
      max_restarts: 10,
      min_uptime: "10s",
      time: true,
    },
  ],
};