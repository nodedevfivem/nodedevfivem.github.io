# NODE Development website

The main site for NODE Development, hosted on GitHub Pages at https://nodedevfivem.github.io

## How it works
- Projects, icons, screenshots and stats come from the node-api Cloudflare Worker.
  Set its address as `apiBase` in `assets/js/data.js`.
- If the Worker can't be reached, the site shows the backup project list in `data.js`.
- Downloads come from each app's GitHub Releases.

## Admin panel
Go to `/admin/` and sign in. You can also type `nodeadmin` anywhere on the site,
or triple-click the footer logo.

## Map Creator
`/mapcreator/` is the FiveM house and interior builder. It uses the same sign-in as `/admin/`.
