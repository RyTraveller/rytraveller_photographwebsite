# RyTraveller Photography Portfolio

A bilingual Chinese and English photography portfolio with a dark visual theme, fixed side navigation, zoomable interactive maps, and dedicated pages for travel, portraits, and events.

## Preview locally

Open `index.html` in a browser. This is a static site with no build step or dependencies.

## Project structure

- `index.html`, `styles.css`, and `app.js`: page structure, styling, and interactions.
- `content/site.js`: project details, cover images, image paths, and map coordinates.
- `content/maps.js` and `assets/maps/`: local vector map data.
- `content/zh-hans.js` and `content/en.js`: Chinese and English interface text.
- `images/`: image copies used by the website.
- `photos-source/`: original photo selection files. This folder is excluded by Git and should not be committed.
- `UPDATES.md`: project update log.
- `网站搭建交接说明.md`: site structure and design decisions.
- `照片筛选记录.md` and `封面与重点图速查.md`: photo selection and cover references.

## Publish the website

The repository stays private. Cloudflare Pages will publish only the files generated in `dist/`; project notes, README files, and original photo selections are not included.

For a Cloudflare Pages project connected to this private GitHub repository, use:

- Production branch: `main`
- Build command: `sh scripts/build-public.sh`
- Build output directory: `dist`
- Framework preset: none

Cloudflare will deploy new commits to `main` automatically. The site can use the free `*.pages.dev` address; a custom domain is optional.

## Editing projects

Update project titles, cover images, or image paths in `content/site.js`. Keep each image filename and relative path in sync with the files in `images/`.

## Photo and privacy review

Before publishing, confirm that subjects or their guardians have approved the photos. Review images, locations, school details, and contact information to ensure they are suitable for public display.
