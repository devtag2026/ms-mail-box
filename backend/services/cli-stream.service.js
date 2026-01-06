// backend/services/cli-stream.service.js
const EventEmitter = require("events");
const { spawn } = require("child_process");

class CliStream extends EventEmitter {
  run(command, args = []) {
    const proc = spawn(command, args);

    proc.stdout.on("data", data => {
      this.emit("line", data.toString());
    });

    proc.stderr.on("data", data => {
      this.emit("line", data.toString());
    });

    proc.on("close", code => {
      this.emit("line", `CLI process exited with code ${code}`);
    });
  }
}

module.exports = new CliStream();
