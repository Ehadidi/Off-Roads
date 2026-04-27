module.exports = {
  apps: [
    {
      name: "off-roads-insurance-dashboard",
      script: "/home/offroads/provider.offroadsapp.com/node_modules/.bin/next",
      args: "start",
      cwd: "/home/offroads/provider.offroadsapp.com",
      exec_mode: "cluster",
      instances: 1,
      env: {
        PORT: "4989",
      },
    },
  ],
};
