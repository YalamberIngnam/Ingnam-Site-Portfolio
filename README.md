# yalamberingnam.github.io

My personal website, hosted free on GitHub Pages. The finished pages sit at the top of this repository. What they are built from is in `_source`, which is not part of the live site.

## Change something

You need Node 18 or newer. There are no packages to install.

1. Edit `_source/content.mjs`. `projects` holds the projects: they show on the home page, and each one gets its own page. `earlier` is the short list below them. `timeline` is the study and work chart, `cv` is the full CV page, and `mri` is the MRI policy review. The remaining text on the home and research pages is in `_source/build.mjs`.
2. In the `_source` folder, run `node build.mjs ..` to rebuild the pages.
3. Commit and push. The live site updates in a minute or two.

To add a project, copy one block in `projects`, give it a new `slug` and rebuild.

Page layouts are in `_source/build.mjs`, the project drawings are in `_source/figures.mjs`, and styles are in `_source/src/assets/site.css`. Don't edit the pages at the top of the repository, because the next build replaces them.

**CV as PDF:** after changing the CV, open `cv.html` in Chrome, print it to PDF, save it over `_source/src/assets/Yalamber-Ingnam-CV.pdf` and rebuild.

**Using another address:** change `url` at the top of `_source/content.mjs` and rebuild, then set the domain under Settings, Pages.

## Fonts

Source Serif 4, IBM Plex (cut-down copies) and Public Sans, all under the SIL Open Font License.
