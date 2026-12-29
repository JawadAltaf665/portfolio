# Portfolio

**Live: https://jawadaltaf665.github.io/portfolio/**

Personal site of Jawad Altaf, full-stack software engineer. One page, built around a 3D model of the stack: as you scroll, a request travels from the interface through the API and domain layers to the database.

![The opening screen](public/og.jpg)

## Built with

- **Angular 21**: standalone, zoneless components with signals, prerendered to static HTML
- **Three.js**: the glass stack, loaded after the text is readable and paused when off screen
- **GSAP ScrollTrigger**: scroll-linked motion
- No UI kit and no CSS framework

Dark and light themes are both lit separately in the 3D scene. Visitors who prefer reduced motion get a still version, and the page reads normally without WebGL or JavaScript.

## Where things are

| Path                          | What it holds                                                                         |
| ----------------------------- | ------------------------------------------------------------------------------------- |
| `src/app/content.ts`          | All text, links and project data. **Edit this to update the site.**                   |
| `src/app/stack/`              | The 3D scene (`stack-scene.ts`) and the component that ties it to scroll (`stack.ts`) |
| `src/app/pipeline/`           | The interactive hiring pipeline                                                       |
| `src/app/motion.directive.ts` | Scroll animations, used as `appMotion="tilt"`                                         |
| `src/styles.scss`             | Colours and type for both themes                                                      |

## Run it

```bash
npm install
npm start            # http://localhost:4200
npm run build:pages  # static build in dist/portfolio/browser
npm run deploy       # build and publish to GitHub Pages
```
