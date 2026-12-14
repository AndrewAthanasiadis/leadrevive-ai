import { build } from "esbuild";
import { mkdir, writeFile } from "node:fs/promises";
await mkdir("docs", { recursive: true });
await build({
  stdin: {
    contents: `import {createRoot} from 'react-dom/client'
 import Workspace from './app/workspace'
 import './app/style.css'
 createRoot(document.getElementById('root')).render(<Workspace ai={false} account={null}/>)`,
    resolveDir: process.cwd(),
    loader: "tsx",
  },
  bundle: true,
  jsx: "automatic",
  outfile: "docs/demo.js",
  minify: true,
  legalComments: "external",
  define: {
    "process.env.NODE_ENV": '"production"',
    "process.env.NEXT_PUBLIC_SUPABASE_URL": "undefined",
    "process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY": "undefined",
  },
});
await writeFile(
  "docs/index.html",
  `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; style-src 'self' 'unsafe-inline'; object-src 'none'; form-action 'none'">
<title>LeadRevive AI | Interactive CRM demo</title>
<meta name="description" content="Explore 48 fictional leads, prioritize follow-ups and draft a reply. No signup required.">
<link rel="stylesheet" href="./demo.css"></head><body><div id="root"></div><script src="./demo.js"></script></body></html>`,
);
