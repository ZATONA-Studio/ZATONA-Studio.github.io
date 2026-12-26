# Prototype V1 status report

## Implemented in this working copy
- Added a visible on-screen FPS monitor, including on touch/mobile layouts.
- Reduced the maximum renderer pixel ratio on coarse-pointer devices to reduce GPU load.
- Enabled ACES filmic tone mapping and retained the existing lightweight lighting/fog setup.
- Kept the existing input, bike physics, collision, chase camera, and gameplay flow intact.
- Added `CREDITS.md` documenting that no third-party assets were downloaded or added.

## Not implemented / not verified
- A real GLB motorcycle and rider have **not** been added. The current procedural model remains in place.
- No Mixamo animations, traffic vehicle GLBs, PBR texture packs, or HDRI were downloaded.
- No 200 m street redesign has been completed.
- Motorcycle/rider triangle count and total additional asset payload have not been validated against the target because no replacement model was added.
- 60 FPS has not been guaranteed or benchmarked on a physical phone.
- No physical-device two-minute ride or thermal-throttling test has been performed. This requires the owner to run the build on a real phone and share the recording/device details.
- A Git remote has not been configured.

## Build status
Build/typecheck could not be completed in this environment because dependency installation did not finish and `vite/client` is missing from the local `node_modules`. Run `npm ci`, then `npm run typecheck` and `npm run build` in an environment with package-registry access.


## Branding update
- Updated the visible Arabic title to "طيار الحتة" and English identity to "Tayar El Hetta".
- Updated HTML title/description, PWA manifest, package metadata, service-worker cache namespace, and deployment path documentation.
- Added `capacitor.config.ts` with appId `com.zatona.tayarelhetta` and appName `طيار الحتة`.
- Added local-save migration from `talabatak.save.v1` to `tayar-el-hetta.save.v1`; the old key is retained and not deleted.
- Capacitor CLI/dependencies are not present in the supplied package, so native Android configuration/build has not been run. The package ID is configured in the new Capacitor config but has not been registered or published.
