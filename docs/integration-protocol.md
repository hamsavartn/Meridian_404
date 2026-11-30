# Integration Protocol — Project MERIDIAN

1. Shared interfaces live exclusively in `src/types/meridian.ts` and `src/data/*.ts`.
2. Dependent components consume typed props rather than duplicating state machines or color tokens.
3. No merge or milestone completes without:
   - `npm run lint` passing with 0 errors.
   - `npx tsc --noEmit` passing with 0 errors.
   - `npm run build` completing cleanly.
   - Live HTTP `404` & `200` checks verified on running Next.js server (`next start`) and production Vercel deployment.
