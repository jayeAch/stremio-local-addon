module.exports = {
  apps: [{
    name: 'droidfiles',
    script: 'bin/addon.js',
    cwd: __dirname,
    env: {
      PORT: 1222,
      FILE_PORT: 1223,
      HOST: '127.0.0.1',
      MEDIA_DIRS:'/storage/7F76-DCA5/Download:/storage/7F76-DCA5/Movies:/storage/7F76-DCA5/TV'
    },
    max_memory_restart: '100M',
    restart_delay: 5000,
    max_restarts: 10
  }]
}
