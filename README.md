![](.repo/images/repo/hero-logo.svg) 

# ✨ Main Website ✨
# alternatefutures.ai

The Alternate Futures company website, including the homepage, products, consulting services and blog.

## Setup

The [Dockerfile](Dockerfile) uses Node.js 20 and pnpm 10.12.1. With those versions installed, run the following from the repository root.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). Run `pnpm build` to generate the standalone Next.js application. The [CI checks](WORKFLOW.md#local-checks) also exercise the npm lockfile on Node.js 22.

## Deployment

Alternate Clouds runs the website as a standalone Next.js container on port 3000. GitHub Actions builds the image once for review and promotes the **same SHA-256 image digest** to production.

1. Open a non-draft pull request from this repository against `main`. [Check Alternate Clouds preview](.github/workflows/preview.yml) tests the PR head. For eligible runs, [Release website on Alternate Clouds](.github/workflows/deploy-production.yml) then builds the image and verifies a public preview. Open the link in the release run summary.
2. Review the preview before merging. Each preview deployment has a **120-minute runtime limit and a $1 budget cap**. Keep the branch current so the merged Git tree exactly matches the reviewed files.
3. A push to `main` triggers production verification. The release requires a successful preview receipt for that tree and a matching live preview. It verifies the deployed image and checks both [www.alternatefutures.ai](https://www.alternatefutures.ai) and [alternatefutures.ai](https://alternatefutures.ai). DNS stays unchanged.

For the first release or an expired preview, run **Check Alternate Clouds preview** on `main`. Wait for the follow-up preview deployment to succeed, then run **Release website on Alternate Clouds** on `main`. See [the release guide](WORKFLOW.md) for setup, verification and recovery.

## Project Structure

```
├── public/           # Static assets (images, fonts, icons)
├── src/
│   ├── app/         # Next.js App Router pages
│   │   ├── page.tsx           # Homepage
│   │   ├── blog/              # Blog, articles and RSS
│   │   ├── consulting/        # Consulting page
│   │   └── products/          # Products page
│   └── components/  # React components
├── styles.css       # Global styles
└── .next/          # Standalone build output (generated)
```

## Pages

- **Homepage (/)** - Company overview
- **Blog (/blog)** - Articles and RSS feed
- **Consulting (/consulting)** - Services and offerings
- **Products (/products)** - Product offerings including Web Services
- **Alternate Clouds (/products/clouds)** - Cloud infrastructure platform

## Related Repositories

This website showcases our products. For developer resources:

- **[CLI](https://github.com/alternatefutures/package-cloud-cli)** - Command-line interface for deploying to distributed infrastructure
- **[SDK](https://github.com/alternatefutures/package-cloud-sdk)** - Software development kit for programmatic access
- **[App](https://github.com/alternatefutures/web-app.alternatefutures.ai)** - Web application dashboard

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- Next.js standalone server output

## Performance Optimizations

This site is optimized for fast loading:

- **WOFF2 Fonts:** All fonts are served in WOFF2 format with TTF fallback (~60% smaller than TTF-only)
- **Font Preloading:** Critical fonts are preloaded to prevent layout shifts
- **Font Display Swap:** Uses `font-display: swap` to prevent invisible text during font loading
- **DNS Prefetching:** External domains (LinkedIn, Twitter) are prefetched
- **Compression:** Gzip compression enabled in Next.js config
- **Optimized Assets:** SVG icons and images optimized for web delivery

### Font Files

Located in `public/fonts/`:
- InstrumentSans (Regular, Medium, SemiBold) - Primary sans-serif font
- InstrumentSerif (Regular, Italic) - Used for hero text on consulting page

Both WOFF2 and TTF formats are included for maximum browser compatibility.

## Development Notes

### Font Tools
To regenerate or process fonts, use npx to run tools without installing them:
```bash
npx ttf2woff2 input.ttf output.woff2
npx glyphhanger --subset=*.ttf --formats=woff2
```

### Routing
Next.js serves the routes in [src/app](src/app). See [next.config.ts](next.config.ts) for redirects and HTTP headers.

## Documentation

### Project Policies
- **[LICENSE](LICENSE)** - GNU GPLv3 license for strong copyleft protection
- **[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)** - Community guidelines and standards
- **[CONTRIBUTING.md](CONTRIBUTING.md)** - How to contribute to this project
- **[SECURITY.md](SECURITY.md)** - Security policy and vulnerability reporting
- **[GOVERNANCE.md](GOVERNANCE.md)** - Project governance and decision-making

### Technical Documentation
- **[CHANGELOG.md](CHANGELOG.md)** - Version history and notable changes
- **[DEPENDENCIES.md](DEPENDENCIES.md)** - Complete dependency transparency
- **[REPRODUCIBLE_BUILDS.md](REPRODUCIBLE_BUILDS.md)** - Build verification instructions
- **[MIRRORS.md](MIRRORS.md)** - Access methods and censorship resistance
- **[WORKFLOW.md](WORKFLOW.md)** - Development workflow and branching strategy

### Privacy & Security
- **Privacy Policy**: Available at [/privacy](/privacy)
- **Security Headers**: Comprehensive CSP, frame protection, referrer policy
- **Consent-Based Analytics**: Google Analytics loads only after a visitor opts in; advertising signals are disabled

## Security Features

This project implements defense-in-depth security:

- ✅ **Content Security Policy** - Strict CSP preventing XSS attacks
- ✅ **Security Headers** - X-Frame-Options, X-Content-Type-Options, etc.
- ✅ **Referrer Policy** - No referrer leakage to external sites
- ✅ **DNS Prefetch Control** - Privacy-focused DNS handling
- ✅ **Limited External Resources** - Site assets are self-hosted; consented analytics is loaded from Google
- ✅ **Regular Audits** - Automated security scanning via Dependabot
- ✅ **Open Source** - Fully auditable codebase

## Privacy Commitment

Public-site analytics is **optional**:
- Google Analytics loads only after an explicit opt-in
- Google Signals and advertising personalization are disabled
- Administrative and login routes are excluded from analytics
- Visitors can change their choice on the privacy page
- Contact and access-request information is used only for the stated business purpose

See [Privacy Policy](/privacy) for full details.

## Community

- **Contributing**: See [CONTRIBUTING.md](CONTRIBUTING.md)
- **Discussions**: [GitHub Discussions](https://github.com/alternatefutures/web-alternatefutures.ai/discussions)
- **Issues**: [GitHub Issues](https://github.com/alternatefutures/web-alternatefutures.ai/issues)
- **Email**: system@alternatefutures.ai

## License

This project is licensed under the [GNU General Public License v3.0](LICENSE) - see the LICENSE file for details.

**TL;DR**: You can freely use, modify, and distribute this software, but any modifications must also be released under GNU GPLv3.
