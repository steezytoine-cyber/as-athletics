# Build plan: references to tools

## What each reference needs

| Reference | What makes it hit | How we build it |
|---|---|---|
| 01 IronPulse | Kettlebell and dumbbell floating around huge type, big program cards, colour-block schedule | Real textured GLB models in React Three Fiber, outlined type layer behind them, bloom and depth of field |
| 02 Trainer transformation | One figure locked centre screen, body changes as you scroll, giant word behind, stats at the sides, light beams | Pre-rendered image sequence drawn to canvas and scrubbed by ScrollTrigger. Starting point: `design-taste-frontend/assets/scenes/scrubbed-transformation-sequence` |
| 03 Forge | Black and white statue-like body, camera pushes into red muscle fibre, clean data dashboard | Pre-rendered push-in sequence, crimson only on the muscle. Dashboard in SVG with motion |
| 04 3D equipment | One heavy object owns the screen, turns with scroll, swaps dumbbell to plate, product-style specs | GLB models, studio light panels, pinned ScrollTrigger timeline |

## Master prompt to tools

| Prompt section | Tools |
|---|---|
| 04 Design system | Tailwind tokens in `app/globals.css`, taste skill, impeccable |
| 06 Navigation | motion, Emil skills |
| 07 Hero | R3F, drei, postprocessing, Meshy or Blender GLB models |
| 08 Scroll story | GSAP ScrollTrigger, Lenis, image sequence |
| 09 Training explorer | R3F models, motion |
| 10 Method and quote | GSAP type reveals |
| 11 Results | Drag comparison, consented photos only |
| 12 Telemetry | SVG, motion |
| 13 Meet Dre | Real photography |
| 14 to 16 Booking | Phase 2, zod, sandbox provider |
| 26 3D assets | Blender 4.5 LTS clean-up, then glTF Transform compression |
| 27 and 28 Quality | Playwright screenshots, performance skills |

## Asset list, in order
1. Hex dumbbell: matte rubber heads, knurled steel handle, gold AS on the end caps
2. Kettlebell, worn cast iron
3. Bumper plate with gold AS lettering
4. Olympic barbell
5. Scroll film: dark gym, camera pushes into the dumbbell
6. Scroll film: body progression, labelled as an illustration
7. Real photos: Dre's portrait and the gym

Budgets: each web model under 2 MB, phone sequences around 90 frames, one live 3D scene at a time, still-image fallback for reduced motion.

## Phase 1 order
A. Models 1 to 3, then hero. **Review.**
B. Equipment showcase and scroll story. **Review.**
C. Explorer, method, results, telemetry, Meet Dre. **Review.**
Then Phase 2, booking.

## Still needed from Dre
Portrait, gym photos, services, credentials, gym name and contact, original logo file, Canvas Training's booking system, GrokBot account details.
