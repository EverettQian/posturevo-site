import { defineConfig } from 'vite';
import { readFileSync, writeFileSync } from 'node:fs';
import process from 'node:process';

const repository = process.env.GITHUB_REPOSITORY?.split('/');
const isProjectPagesBuild = process.env.GITHUB_ACTIONS === 'true' && repository?.[1];

// Bundle the three fallback stills too, so the page works via file:// without WebGL.
export default defineConfig({
  base: isProjectPagesBuild ? `/${repository[1]}/` : '/',
  build: { copyPublicDir: false },
  plugins: [{
    name: 'spinetwin-portable',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const page = bundle['index.html'];
        const js = Object.values(bundle).filter(item => item.type === 'chunk');
        const style = Object.values(bundle).filter(item => item.fileName.endsWith('.css'));
        if (!page || js.length !== 1 || style.length !== 1 || js[0].imports.length || js[0].dynamicImports.length) {
          this.error('Expected one self-contained script and stylesheet.');
        }
        let code = js[0].code;
        for (const name of ['vest','sensor','open']) {
          const path = `./${name}.webp`;
          if (!code.includes(path)) this.error(`Missing poster: ${path}`);
          const poster = readFileSync(`public/${name}.webp`).toString('base64');
          code = code.replaceAll(path, `data:image/webp;base64,${poster}`);
        }
        let html = page.source
          .replace(/<link [^>]*href="[^"]+\.css"[^>]*>/, () => `<style>${style[0].source}</style>`)
          .replace(/<script [^>]*src="[^"]+\.js"[^>]*><\/script>/, () => `<script type="module">${code.replace(/<\/script/gi, '<\\/script')}</script>`);
        for (const name of ['team-yuhang', 'team-jinhong', 'team-yuechen']) {
          const path = `/${name}.webp`;
          if (!html.includes(path)) this.error(`Missing team portrait: ${path}`);
          const portrait = readFileSync(`public/${name}.webp`).toString('base64');
          html = html.replaceAll(path, `data:image/webp;base64,${portrait}`);
        }
        if (html.includes(js[0].fileName) || html.includes(style[0].fileName)) this.error('Unbundled assets in portable page.');
        page.source = html;
        writeFileSync('SpineTwin.html', html);
      }
    }
  }]
});
