# chromatic-drift

Optical prism and mirror puzzle: bend and mix RGB light beams on a dark lab bench to illuminate target receptors in minimal moves.

## Live demo

After publishing, the site is served from GitHub Pages (GitHub Actions source).

## Development

```bash
test -f index.html && grep -qi '<title>' index.html && grep -qi 'viewport' index.html && grep -qi 'width=device-width' index.html && for f in *.js; do node --check "$f" || exit 1; done
```

## License

MIT
