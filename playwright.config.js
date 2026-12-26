export default {
  use: {
    baseURL: "http://127.0.0.1:4177",
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
  },
  webServer: {
    command:
      "npm run dev -- --host 127.0.0.1 --port 4177 --strictPort --bypass-lock",
    port: 4177,
  },
};
