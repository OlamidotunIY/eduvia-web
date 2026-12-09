export type CodeStudioTemplateId =
  | "python"
  | "node-ts"
  | "react-vite"
  | "express"
  | "vue-vite"
  | "nextjs";

export interface CodeStudioTemplate {
  id: CodeStudioTemplateId;
  label: string;
  runtime: "pyodide" | "webcontainer";
  entryFile: string;
  runCommand?: string;
  files: Record<string, string>;
}

export interface PersistedCodeWorkspace {
  templateId: CodeStudioTemplateId;
  files: Record<string, string>;
  activeFile: string;
}

export const CODE_STUDIO_TEMPLATES: Record<
  CodeStudioTemplateId,
  CodeStudioTemplate
> = {
  python: {
    id: "python",
    label: "Python Project",
    runtime: "pyodide",
    entryFile: "main.py",
    files: {
      "main.py": `from helpers import fibonacci

print("First 10 Fibonacci numbers:")
print(fibonacci(10))
`,
      "helpers.py": `def fibonacci(n: int) -> list[int]:
    seq = [0, 1]
    while len(seq) < n:
        seq.append(seq[-1] + seq[-2])
    return seq[:n]
`,
    },
  },
  "node-ts": {
    id: "node-ts",
    label: "Node.js / TypeScript",
    runtime: "webcontainer",
    entryFile: "index.mjs",
    runCommand: "node index.mjs",
    files: {
      "package.json": JSON.stringify(
        {
          name: "eduvia-node-project",
          type: "module",
          scripts: { start: "node index.mjs" },
        },
        null,
        2,
      ),
      "index.mjs": `const greeting = "Hello from Eduvia Code Studio (Node.js)!";
console.log(greeting);
console.log("Node version:", process.version);
`,
    },
  },
  "react-vite": {
    id: "react-vite",
    label: "React + Vite",
    runtime: "webcontainer",
    entryFile: "src/App.jsx",
    runCommand: "npm install && npm run dev",
    files: {
      "package.json": JSON.stringify(
        {
          name: "eduvia-react-app",
          private: true,
          type: "module",
          scripts: { dev: "vite --host" },
          dependencies: { react: "^18.3.1", "react-dom": "^18.3.1" },
          devDependencies: { "@vitejs/plugin-react": "^4.3.1", vite: "^5.4.0" },
        },
        null,
        2,
      ),
      "index.html": `<!doctype html>
<html lang="en">
  <head><meta charset="UTF-8" /><title>Eduvia React App</title></head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
`,
      "vite.config.js": `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ plugins: [react()] });
`,
      "src/main.jsx": `import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
ReactDOM.createRoot(document.getElementById('root')).render(<App />);
`,
      "src/App.jsx": `import { useState } from 'react';

export default function App() {
  const [count, setCount] = useState(0);
  return (
    <main style={{ fontFamily: 'system-ui', padding: 32 }}>
      <h1>Eduvia React Playground</h1>
      <button onClick={() => setCount((c) => c + 1)}>
        Count is {count}
      </button>
    </main>
  );
}
`,
    },
  },
  express: {
    id: "express",
    label: "Express API",
    runtime: "webcontainer",
    entryFile: "server.js",
    runCommand: "npm install && npm start",
    files: {
      "package.json": JSON.stringify(
        {
          name: "eduvia-express-api",
          type: "module",
          scripts: { start: "node server.js" },
          dependencies: { express: "^4.19.2" },
        },
        null,
        2,
      ),
      "server.js": `import express from 'express';

const app = express();
const PORT = 3001;

app.get('/', (_req, res) => {
  res.json({ message: 'Hello from Eduvia Express API!' });
});

app.listen(PORT, () => {
  console.log(\`Express server running on http://localhost:\${PORT}\`);
});
`,
    },
  },
  "vue-vite": {
    id: "vue-vite",
    label: "Vue + Vite",
    runtime: "webcontainer",
    entryFile: "src/App.vue",
    runCommand: "npm install && npm run dev",
    files: {
      "package.json": JSON.stringify(
        {
          name: "eduvia-vue-app",
          private: true,
          type: "module",
          scripts: { dev: "vite --host" },
          dependencies: { vue: "^3.5.0" },
          devDependencies: { "@vitejs/plugin-vue": "^5.1.0", vite: "^5.4.0" },
        },
        null,
        2,
      ),
      "index.html": `<!doctype html>
<html><body><div id="app"></div><script type="module" src="/src/main.js"></script></body></html>
`,
      "vite.config.js": `import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
export default defineConfig({ plugins: [vue()] });
`,
      "src/main.js": `import { createApp } from 'vue';
import App from './App.vue';
createApp(App).mount('#app');
`,
      "src/App.vue": `<script setup>
import { ref } from 'vue';
const count = ref(0);
</script>

<template>
  <main style="font-family: system-ui; padding: 32px">
    <h1>Eduvia Vue Playground</h1>
    <button @click="count++">Count: {{ count }}</button>
  </main>
</template>
`,
    },
  },
  nextjs: {
    id: "nextjs",
    label: "Next.js App",
    runtime: "webcontainer",
    entryFile: "pages/index.js",
    runCommand: "npm install && npm run dev",
    files: {
      "package.json": JSON.stringify(
        {
          name: "eduvia-nextjs-app",
          private: true,
          scripts: { dev: "next dev" },
          dependencies: {
            next: "14.2.5",
            react: "^18.3.1",
            "react-dom": "^18.3.1",
          },
        },
        null,
        2,
      ),
      "pages/index.js": `export default function Home() {
  return (
    <main style={{ fontFamily: 'system-ui', padding: 32 }}>
      <h1>Eduvia Next.js Playground</h1>
      <p>Edit pages/index.js to get started.</p>
    </main>
  );
}
`,
    },
  },
};

export function inferMonacoLanguage(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".py")) return "python";
  if (lower.endsWith(".ts") || lower.endsWith(".tsx")) return "typescript";
  if (lower.endsWith(".js") || lower.endsWith(".jsx") || lower.endsWith(".mjs"))
    return "javascript";
  if (lower.endsWith(".json")) return "json";
  if (lower.endsWith(".html") || lower.endsWith(".vue")) return "html";
  if (lower.endsWith(".css")) return "css";
  if (lower.endsWith(".md")) return "markdown";
  return "plaintext";
}
