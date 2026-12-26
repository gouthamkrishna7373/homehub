const path = require("path");
const Service = require("node-windows").Service;

const projectRoot = __dirname;
const service = new Service({
  name: "HumeHubService",
  description: "HumeHub React and Express application",
  script: path.join(projectRoot, "server.js"),
  workingDirectory: projectRoot,
  nodeOptions: [],
  env: [
    { name: "NODE_ENV", value: "production" },
  ],
});

service.on("install", () => service.start());
service.on("alreadyinstalled", () => service.start());
service.on("start", () => {
  console.log("HumeHubService installed and started.");
});
service.on("error", (error) => {
  console.error(error);
  process.exitCode = 1;
});

service.install();
