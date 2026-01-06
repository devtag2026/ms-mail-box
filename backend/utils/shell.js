const { exec } = require("child_process");

function runCommand(cmd) {
  return new Promise((resolve, reject) => {
    exec(cmd, { shell: true, maxBuffer: 1024 * 500 }, (err, stdout, stderr) => {
      if (err) return reject(stderr || err.message);
      resolve(stdout.trim());
    });
  });
}

module.exports = { runCommand };
