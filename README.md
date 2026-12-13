# Mishkath — 3D portfolio

Next.js 16 · React 19 · React Three Fiber · Tailwind CSS 4 · Framer Motion

## Run it
```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static site in /out — deploy to Vercel, Netlify, GitHub Pages…
```

## Where things live
- `lib/content.ts` — all text: bio, stats, projects, experience, skills, contact
- `components/Avatar.tsx` — the 3D character: camera framing, head/eye tracking, blinking, breathing, expressions
- `components/Hero.tsx` — hero layout, click reactions + speech bubbles, sound toggle, loader
- `components/Sections.tsx` — work, about, experience, toolkit, contact
- `components/Covers.tsx` — illustrated project covers (swap for screenshots in `/public/projects` if you like)
- `public/models/mishkath.glb` — your MetaPerson avatar, compressed from 11.5 MB to 1.7 MB (meshopt + WebP)

## Tweaks
- **Face size / position**: in `Avatar.tsx`, the framing effect — `0.38` is the share of screen height the face takes on desktop, `faceScreenY` is how far from the top it sits.
- **Reactions**: edit `REACTIONS` in `Hero.tsx`; expressions are ARKit blendshape mixes in `EXPRESSIONS` (`Avatar.tsx`).
- **Model from a CDN**: set `NEXT_PUBLIC_MODEL_URL`.
- To replace the avatar, compress a new export with:
  `npx @gltf-transform/cli optimize in.glb public/models/mishkath.glb --compress meshopt --texture-compress webp --texture-size 1024 --simplify false`

## How the avatar was customised (white tee, darker hair, arms down)
`scripts/model/` holds the two Node scripts used on the original MetaPerson export:
```bash
cd scripts/model && npm i @gltf-transform/core @gltf-transform/extensions sharp three
node repose.mjs original.glb posed.glb      # bake an arms-down pose as the rest pose
node tee.mjs posed.glb tee.glb              # replace the suit with a white tee, darken hair
npx @gltf-transform/cli optimize tee.glb ../../public/models/mishkath.glb --compress meshopt --texture-compress webp --texture-size 1024 --simplify false --join false
```
In `tee.mjs`: shirt colour is `setBaseColorFactor`, hair darkness is the `dark` value in the hair section.
