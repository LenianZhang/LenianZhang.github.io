# lenianzhang.github.io

Personal website of Lenian Zhang, built for the CSI205TC *Networking and
Distributed Computing* coursework (Question 2) and served with GitHub Pages.

## Structure

| File | Purpose |
|---|---|
| `index.html` | Single-page site: about, skills, projects, network lab, contact |
| `styles.css` | Responsive theme (dark/light), CSS custom properties, reduced-motion support |
| `script.js` | Theme persistence, canvas network animation, scroll reveal, connection panel |
| `favicon.svg` | Inline SVG icon |
| `.nojekyll` | Serve files as-is (skip Jekyll processing) |

## Deploy

The repository is named `<username>.github.io`, so GitHub Pages serves the
`main` branch at <https://lenianzhang.github.io> with no extra configuration.

## Local preview

```bash
python3 -m http.server 8000
# open http://localhost:8000
```
