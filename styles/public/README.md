# Public CSS Structure

`site.css` is now a full public manifest. It keeps the original cascade order and imports every public partial.

For runtime pages we now prefer page entry files:

- `home.css`
- `catalog.css`
- `product.css`
- `auth.css`
- `profile.css`
- `checkout.css`

## Partials

- `partials/01-home-motion.css`
  Home intro motion and early collection cleanup.
- `partials/02-catalog-surface.css`
  Catalog cards, filters, and early surface-level fixes.
- `partials/03-commerce-shell.css`
  Cart drawer, auth/profile/checkout shell rules, and related shared commerce UI.
- `partials/04-layout-refinements.css`
  Cross-page spacing, layout, and mid-stage refinements for public pages.
- `partials/05-ui-system.css`
  Design-system polish, glassmorphism pass, and shared UI overrides.
- `partials/06-reviews-system.css`
  Product reviews and moderation-related public review styles.
- `partials/07-header-system.css`
  Header, navigation, icon, and burger-menu iterations.
- `partials/08-core-display.css`
  Shared review-star presentation used outside home/catalog cards.
- `partials/08-showroom-and-cards.css`
  Showroom block, product card refresh, and card-divider refinements.
- `partials/09-home-sections.css`
  Home hero, features, testimonials, collection, and FAQ presentation.
- `partials/10-control-polish.css`
  Final control, outline, and catalog-panel polish.

## Next step

The next clean-up step is to trim cross-page leakage inside the partials themselves:

- move cart-only rules out of `03-commerce-shell.css`
- extract a dedicated `forms.css`
- separate shared product-card rules from home/catalog overrides
