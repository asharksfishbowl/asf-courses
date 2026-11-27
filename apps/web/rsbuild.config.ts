import { defineConfig } from "@rsbuild/core";
import { pluginReact } from "@rsbuild/plugin-react";

export default defineConfig({
  plugins: [pluginReact()],
  server: {
    port: 3000,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:3867",
        changeOrigin: true,
      },
      "/content": {
        target: "http://127.0.0.1:3868",
        changeOrigin: true,
        pathRewrite: { "^/content": "" },
      },
    },
  },
  html: {
    title: "ASF Courses — Ship skills, not slides",
    meta: {
      description:
        "ASF Courses LMS: course catalog, builder, enrollments, and progress tracking.",
    },
  },
  source: {
    entry: {
      index: "./src/index.tsx",
    },
  },
});
