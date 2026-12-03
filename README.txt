BUILT ON DISCIPLINE — TEST BUILD 0.2

CONTENTS
- index.html: responsive app prototype
- manifest.webmanifest: app identity and install display settings
- sw.js: basic offline caching service worker
- icon.svg: app icon

TRY IT
1. Open index.html in a modern browser to test the prototype.
2. Switch between Owner, Coach and Trainee preview roles.
3. Try Training (coach editor), People, Reports and Community.
4. Reports can be exported as JSON or CSV.

INSTALL-STYLE APP
For an Android "Add to Home screen" / standalone install experience, host this folder on an HTTPS static host (for example, a web host you control), then open its URL in Chrome and choose Install app or Add to Home screen. Opening the HTML file directly is useful for testing but does not install a PWA.

IMPORTANT
This is a front-end prototype. It uses local browser storage and sample data only. It does not yet include real login, cloud sync, invitations, server-side role security, payment handling, push notifications or a Play Store release. Those require a production backend, hosting and app publishing setup.
