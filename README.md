# NODE Development website

The main site for NODE Development, hosted on GitHub Pages at https://nodedevfivem.github.io

## Editing projects
All project info lives in `assets/js/data.js`. Set each project's `repo` to the GitHub repo that holds its Releases.
The site then reads the version, changelog, download link and download count from GitHub automatically.

## Owner console
`/admin/` is hidden and not linked. Open it by typing `nodeadmin` anywhere on the site (outside a text box),
or by triple-clicking the footer logo. It links to the Node Social Command Center, which has its own login.
Change the secret word in `data.js` (`adminSecret`).
