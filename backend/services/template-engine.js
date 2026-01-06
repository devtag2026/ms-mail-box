const fs = require("fs");
const path = require("path");
const ejs = require("ejs");

const BASE = path.join(__dirname, "../views");

function loadTemplate(category, name) {
  const filePath = path.join(BASE, category, `${name}.ejs`);

  if (!fs.existsSync(filePath)) {
    throw new Error(`Template not found: ${category}/${name}`);
  }

  return fs.readFileSync(filePath, "utf8");
}

function renderTemplate(category, name, data) {
  const tmpl = loadTemplate(category, name);
  return ejs.render(tmpl, data);
}

function listTemplates() {
  const generalDir = path.join(BASE, "general");
  const projectDir = path.join(BASE, "project");

  const general = fs.readdirSync(generalDir)
    .filter(f => f.endsWith(".ejs"))
    .map(f => f.replace(".ejs", ""));

  const project = fs.readdirSync(projectDir)
    .filter(f => f.endsWith(".ejs"))
    .map(f => f.replace(".ejs", ""));

  return { general, project };
}

module.exports = {
  listTemplates,
  renderTemplate
};
