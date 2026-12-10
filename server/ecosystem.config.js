// pm2 settings. Run from this folder:
//
//   pm2 start ecosystem.config.js              read-only chats only
//   pm2 start ecosystem.config.js --env full   also allow full-access chats
//   pm2 delete ops                             stop
//   pm2 logs ops                               logs (the first-time setup code is printed here)
//
// To switch between the two modes, run "pm2 delete ops" first, then start again.
// Run "pm2 save" after starting so the app comes back after a reboot.
const path = require("path");

// The port the app listens on. Set PORT before starting to use another one.
const PORT = process.env.PORT || "8080";

module.exports = {
  apps: [
    {
      name: "ops",
      cwd: __dirname,
      script: path.join(__dirname, ".venv/bin/python"),
      interpreter: "none",
      args: ["-m", "app.main"],
      env: { PORT, OPS_ALLOW_FULL_ACCESS: "0" },
      env_full: { PORT, OPS_ALLOW_FULL_ACCESS: "1" },
    },
  ],
};
